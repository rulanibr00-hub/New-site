import "server-only";
import { createHmac } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import type { DatabaseSync } from "node:sqlite";
import { openBookings } from "./storage.mjs";
import { openSecret, sealSecret } from "./secret-box";

// A slot is a job the site needs done; a provider is a replaceable part that does it.
// New providers are added here and appear in the admin panel on their own.
export const webhookId = "webhook";

export class IntegrationError extends Error {}

export type WebhookSettings = {
  enabled: boolean;
  url: string;
  hasSecret: boolean;
  revision: number;
};

export type IntegrationEvent = { integration: string; at: string; ok: boolean; message: string };

type Row = { enabled: number; url: string; sealed_secret: Uint8Array | null; revision: number };

const initialized = new WeakSet<DatabaseSync>();
const sendTimeoutMs = 5000;
const maxUrlLength = 500;
const eventsKept = 30;

export function ensureIntegrations(db = openBookings()): DatabaseSync {
  if (initialized.has(db)) return db;
  db.exec(`
    CREATE TABLE IF NOT EXISTS integration_webhook (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)),
      url TEXT NOT NULL,
      sealed_secret BLOB,
      revision INTEGER NOT NULL CHECK (revision >= 0),
      CHECK (enabled = 0 OR url <> '')
    ) STRICT;
    INSERT INTO integration_webhook (id, enabled, url, revision) VALUES (1, 0, '', 0) ON CONFLICT(id) DO NOTHING;
    CREATE TABLE IF NOT EXISTS integration_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      integration TEXT NOT NULL,
      at TEXT NOT NULL,
      ok INTEGER NOT NULL CHECK (ok IN (0, 1)),
      message TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS integration_deliveries (
      integration TEXT NOT NULL,
      booking_id TEXT NOT NULL,
      PRIMARY KEY (integration, booking_id)
    ) STRICT;
  `);
  initialized.add(db);
  return db;
}

function read(db: DatabaseSync) {
  return db.prepare("SELECT enabled, url, sealed_secret, revision FROM integration_webhook WHERE id = 1").get() as Row;
}

export function getWebhookSettings(): WebhookSettings {
  const row = read(ensureIntegrations());
  return { enabled: row.enabled === 1, url: row.url, hasSecret: row.sealed_secret !== null, revision: row.revision };
}

export function listIntegrationEvents(): IntegrationEvent[] {
  const rows = ensureIntegrations().prepare("SELECT integration, at, ok, message FROM integration_events ORDER BY id DESC LIMIT ?").all(eventsKept) as
    { integration: string; at: string; ok: number; message: string }[];
  return rows.map((row) => ({ integration: row.integration, at: row.at, ok: row.ok === 1, message: row.message }));
}

export function logIntegrationEvent(db: DatabaseSync, integration: string, ok: boolean, message: string) {
  db.prepare("INSERT INTO integration_events (integration, at, ok, message) VALUES (?, ?, ?, ?)").run(integration, new Date().toISOString(), ok ? 1 : 0, message);
  db.prepare("DELETE FROM integration_events WHERE id NOT IN (SELECT id FROM integration_events ORDER BY id DESC LIMIT ?)").run(eventsKept);
}

export function privateAddress(address: string) {
  if (address.includes(":")) {
    const value = address.toLowerCase();
    return value === "::1" || value === "::" || /^f[cd]/.test(value) || /^fe[89ab]/.test(value) || value.startsWith("::ffff:");
  }
  const [a, b] = address.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

export function cleanWebhookUrl(value: string, label = "webhook", allowPrivate = false) {
  const text = value.trim();
  if (!text) return "";
  if (text.length > maxUrlLength || /[\u0000-\u001f\u007f\s]/.test(text)) throw new IntegrationError(`Проверьте адрес: ${label}.`);
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    throw new IntegrationError("Адрес должен выглядеть так: https://example.com.");
  }
  if ((url.protocol !== "https:" && !(allowPrivate && url.protocol === "http:")) || url.username || url.password) {
    throw new IntegrationError("Адрес должен начинаться с https:// и не содержать логин и пароль.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!allowPrivate && (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") ||
    (isIP(host) && privateAddress(host)) || (!isIP(host) && !host.includes(".")))) {
    throw new IntegrationError("Адрес должен вести на публичный сервер, а не во внутреннюю сеть.");
  }
  return url.toString();
}

export function saveWebhookSettings(input: { enabled: boolean; url: string; secret: string; clearSecret: boolean }, expectedRevision: number): WebhookSettings {
  const url = cleanWebhookUrl(input.url);
  const secret = input.secret.trim();
  if (secret && (secret.length < 8 || secret.length > 200 || /[\u0000-\u001f\u007f]/.test(secret))) {
    throw new IntegrationError("Секрет подписи: от 8 до 200 символов без управляющих символов.");
  }
  if (input.clearSecret && secret) throw new IntegrationError("Выберите одно действие с секретом.");
  if (input.enabled && !url) throw new IntegrationError("Чтобы включить webhook, укажите адрес.");

  const db = ensureIntegrations();
  db.exec("BEGIN IMMEDIATE");
  try {
    const previous = read(db);
    if (!Number.isSafeInteger(expectedRevision) || previous.revision !== expectedRevision) {
      throw new IntegrationError("Настройки уже изменились. Обновите страницу и повторите попытку.");
    }
    const sealed = input.clearSecret ? null : secret ? sealSecret(secret, webhookId) : previous.sealed_secret;
    db.prepare("UPDATE integration_webhook SET enabled = ?, url = ?, sealed_secret = ?, revision = revision + 1 WHERE id = 1")
      .run(input.enabled ? 1 : 0, url, sealed);
    logIntegrationEvent(db, webhookId, true, input.enabled ? "Настройки сохранены, webhook включён." : "Настройки сохранены, webhook выключен.");
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return getWebhookSettings();
}

// Resolves the host and refuses addresses that lead into a private network.
export async function assertPublicHost(url: string) {
  const host = new URL(url).hostname.replace(/^\[|\]$/g, "");
  let addresses: { address: string }[];
  try {
    addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  } catch {
    throw new IntegrationError("Не удалось найти сервер по этому адресу. Проверьте адрес.");
  }
  if (!addresses.length || addresses.some(({ address }) => privateAddress(address))) {
    throw new IntegrationError("Адрес ведёт во внутреннюю сеть, это запрещено.");
  }
}

async function post(url: string, payload: unknown, sealed: Uint8Array | null) {
  const host = new URL(url).hostname.replace(/^\[|\]$/g, "");
  let addresses: { address: string }[];
  try {
    addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  } catch {
    return { ok: false, message: "Не удалось найти сервер по этому адресу. Проверьте адрес." };
  }
  if (!addresses.length || addresses.some(({ address }) => privateAddress(address))) {
    return { ok: false, message: "Адрес ведёт во внутреннюю сеть, отправка заблокирована." };
  }
  const body = JSON.stringify(payload);
  const headers: Record<string, string> = { "Content-Type": "application/json", "User-Agent": "too-tury-webhook/1" };
  if (sealed) {
    try {
      headers["X-Signature"] = `sha256=${createHmac("sha256", openSecret(sealed, webhookId)).update(body).digest("hex")}`;
    } catch {
      return { ok: false, message: "Не удалось прочитать сохранённый секрет подписи. Задайте его заново." };
    }
  }
  try {
    const response = await fetch(url, { method: "POST", headers, body, redirect: "manual", signal: AbortSignal.timeout(sendTimeoutMs) });
    await response.body?.cancel();
    return response.status >= 200 && response.status < 300
      ? { ok: true, message: `Сервер ответил ${response.status}.` }
      : { ok: false, message: `Сервер ответил ${response.status}. Проверьте адрес.` };
  } catch (error) {
    return { ok: false, message: (error as Error).name === "TimeoutError" ? "Сервер не ответил за 5 секунд." : "Не удалось подключиться к серверу." };
  }
}

export async function testWebhook() {
  const db = ensureIntegrations();
  const row = read(db);
  if (!row.url) return { ok: false, message: "Сначала сохраните адрес webhook." };
  let result;
  try {
    result = await post(row.url, { event: "test", sentAt: new Date().toISOString() }, row.sealed_secret);
  } catch {
    result = { ok: false, message: "Не удалось прочитать секрет подписи или проверить адрес." };
  }
  logIntegrationEvent(db, webhookId, result.ok, `Проверка: ${result.message}`);
  return result;
}

export type WebhookBooking = {
  id: string; tour_title: string; departure_date: string; days: number; people: number; with_guide: number;
  name: string; contact: string; total: number; created_at: string;
};

// Best effort: a failed webhook never blocks or fails a booking. Each booking is sent once.
export async function notifyBookingWebhook(bookingId: string) {
  const db = ensureIntegrations();
  const row = read(db);
  if (row.enabled !== 1 || !row.url) return;
  const booking = db.prepare(`SELECT id, tour_title, departure_date, days, people, with_guide, name, contact, total, created_at
    FROM bookings WHERE id = ?`).get(bookingId) as WebhookBooking | undefined;
  if (!booking) return;
  const first = db.prepare("INSERT OR IGNORE INTO integration_deliveries (integration, booking_id) VALUES (?, ?)").run(webhookId, bookingId);
  if (!first.changes) return;

  let result;
  try {
    result = await post(row.url, { event: "booking.created", sentAt: new Date().toISOString(), booking: { ...booking, with_guide: booking.with_guide === 1 } }, row.sealed_secret);
  } catch {
    result = { ok: false, message: "Не удалось прочитать секрет подписи или проверить адрес." };
  }
  logIntegrationEvent(db, webhookId, result.ok, `Заявка ${bookingId}: ${result.message}`);
}
