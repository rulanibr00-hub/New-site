import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import type { DatabaseSync } from "node:sqlite";
import nodemailer from "nodemailer";
import { ensureIntegrations, IntegrationError, logIntegrationEvent, privateAddress, type WebhookBooking } from "./integrations";
import { openSecret, sealSecret } from "./secret-box";

// The "Mail" slot: outgoing email over SMTP (your hosting mailbox, Gmail, Yandex, Mailgun SMTP and so on).
export type MailSettings = {
  enabled: boolean;
  host: string;
  port: number;
  security: "tls" | "starttls";
  username: string;
  hasPassword: boolean;
  fromAddress: string;
  fromName: string;
  notifyTo: string;
  revision: number;
};

type Row = {
  enabled: number; host: string; port: number; security: "tls" | "starttls"; username: string;
  sealed_password: Uint8Array | null; from_address: string; from_name: string; notify_to: string; revision: number;
};

export const mailId = "mail";
const purpose = "mail-smtp";
const emailPattern = /^[^\s@<>",;:()[\]\\]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?\.[A-Za-z]{2,}$/;
const hostPattern = /^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?$/;
const controls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u;
// A server owner using a mail relay inside a private network opts in with this variable.
const privateMailAllowed = process.env.TOO_TURY_ALLOW_PRIVATE_MAIL === "1";
const initialized = new WeakSet<DatabaseSync>();

function db() {
  const database = ensureIntegrations();
  if (!initialized.has(database)) {
    database.exec(`
      CREATE TABLE IF NOT EXISTS integration_mail (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)),
        host TEXT NOT NULL,
        port INTEGER NOT NULL,
        security TEXT NOT NULL CHECK (security IN ('tls', 'starttls')),
        username TEXT NOT NULL,
        sealed_password BLOB,
        from_address TEXT NOT NULL,
        from_name TEXT NOT NULL,
        notify_to TEXT NOT NULL,
        revision INTEGER NOT NULL CHECK (revision >= 0)
      ) STRICT;
      INSERT INTO integration_mail (id, enabled, host, port, security, username, from_address, from_name, notify_to, revision)
      VALUES (1, 0, '', 465, 'tls', '', '', '', '', 0) ON CONFLICT(id) DO NOTHING;
    `);
    initialized.add(database);
  }
  return database;
}

function read(database: DatabaseSync) {
  return database.prepare(`SELECT enabled, host, port, security, username, sealed_password, from_address, from_name, notify_to, revision
    FROM integration_mail WHERE id = 1`).get() as Row;
}

function view(row: Row): MailSettings {
  return {
    enabled: row.enabled === 1, host: row.host, port: row.port, security: row.security, username: row.username,
    hasPassword: row.sealed_password !== null, fromAddress: row.from_address, fromName: row.from_name,
    notifyTo: row.notify_to, revision: row.revision,
  };
}

export function getMailSettings() {
  return view(read(db()));
}

export function mailIsReady() {
  const row = read(db());
  return row.enabled === 1 && Boolean(row.host && row.from_address);
}

type Input = {
  enabled: boolean; host: string; port: string; security: string; username: string; password: string;
  clearPassword: boolean; fromAddress: string; fromName: string; notifyTo: string;
};

export function saveMailSettings(input: Input, expectedRevision: number) {
  const host = input.host.trim().toLowerCase();
  const port = Number(input.port);
  const username = input.username.trim();
  const password = input.password;
  const fromAddress = input.fromAddress.trim();
  const fromName = input.fromName.trim();
  const notifyTo = input.notifyTo.trim();

  if (host && !hostPattern.test(host)) throw new IntegrationError("Адрес почтового сервера: например smtp.gmail.com.");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new IntegrationError("Порт: число от 1 до 65535, обычно 465 или 587.");
  if (input.security !== "tls" && input.security !== "starttls") throw new IntegrationError("Выберите защиту соединения.");
  if (username.length > 200 || controls.test(username)) throw new IntegrationError("Проверьте логин.");
  if (password && (password.length > 300 || controls.test(password))) throw new IntegrationError("Проверьте пароль.");
  if (input.clearPassword && password) throw new IntegrationError("Выберите одно действие с паролем.");
  if (fromAddress && !emailPattern.test(fromAddress)) throw new IntegrationError("Проверьте адрес отправителя.");
  if (fromName.length > 80 || controls.test(fromName) || /["<>]/.test(fromName)) throw new IntegrationError("Имя отправителя: до 80 символов без кавычек и скобок.");
  if (notifyTo && !emailPattern.test(notifyTo)) throw new IntegrationError("Проверьте адрес для уведомлений.");
  if (input.enabled && (!host || !fromAddress)) throw new IntegrationError("Чтобы включить почту, укажите сервер и адрес отправителя.");

  const database = db();
  database.exec("BEGIN IMMEDIATE");
  try {
    const previous = read(database);
    if (!Number.isSafeInteger(expectedRevision) || previous.revision !== expectedRevision) {
      throw new IntegrationError("Настройки уже изменились. Обновите страницу и повторите попытку.");
    }
    const sealed = input.clearPassword ? null : password ? sealSecret(password, purpose) : previous.sealed_password;
    database.prepare(`UPDATE integration_mail SET enabled = ?, host = ?, port = ?, security = ?, username = ?, sealed_password = ?,
      from_address = ?, from_name = ?, notify_to = ?, revision = revision + 1 WHERE id = 1`)
      .run(input.enabled ? 1 : 0, host, port, input.security, username, sealed, fromAddress, fromName, notifyTo);
    logIntegrationEvent(database, mailId, true, input.enabled ? "Настройки сохранены, почта включена." : "Настройки сохранены, почта выключена.");
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
  return getMailSettings();
}

async function publicAddress(host: string) {
  if (privateMailAllowed) return host;
  const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true }).catch(() => []);
  if (!addresses.length) throw new IntegrationError("Не удалось найти почтовый сервер. Проверьте адрес.");
  if (addresses.some(({ address }) => privateAddress(address))) throw new IntegrationError("Адрес почтового сервера ведёт во внутреннюю сеть, это запрещено.");
  return addresses[0].address;
}

export type MailMessage = { to: string; subject: string; text: string };

function describeError(error: unknown) {
  const code = (error as { code?: string; responseCode?: number }).code;
  const response = (error as { responseCode?: number }).responseCode;
  if (error instanceof IntegrationError) return error.message;
  if (code === "EAUTH" || response === 535) return "Сервер отклонил логин или пароль.";
  if (code === "ETIMEDOUT" || code === "ESOCKET" && /timed? ?out/i.test((error as Error).message)) return "Почтовый сервер не ответил вовремя.";
  if (code === "ECONNREFUSED" || code === "ECONNECTION") return "Не удалось подключиться к почтовому серверу. Проверьте адрес, порт и защиту соединения.";
  if (code === "ESOCKET" || code === "ETLS") return "Не удалось установить защищённое соединение. Проверьте порт и тип защиты.";
  if (code === "EENVELOPE" || response === 550 || response === 553) return "Сервер не принял адрес отправителя или получателя.";
  return "Письмо не отправлено. Проверьте настройки почты.";
}

export async function sendMail(message: MailMessage, event: string): Promise<{ ok: boolean; message: string }> {
  const database = db();
  const row = read(database);
  let result: { ok: boolean; message: string };
  try {
    if (row.enabled !== 1 || !row.host || !row.from_address) throw new IntegrationError("Почта не настроена.");
    if (!emailPattern.test(message.to)) throw new IntegrationError("Проверьте адрес получателя.");
    const password = row.sealed_password ? openSecret(row.sealed_password, purpose) : "";
    const address = await publicAddress(row.host);
    const transport = nodemailer.createTransport({
      host: address, port: row.port, secure: row.security === "tls", requireTLS: row.security === "starttls",
      auth: row.username ? { user: row.username, pass: password } : undefined,
      tls: { servername: row.host },
      connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000,
    });
    await transport.sendMail({
      from: row.from_name ? { name: row.from_name, address: row.from_address } : row.from_address,
      to: message.to, subject: message.subject.replace(/[\r\n]+/g, " ").slice(0, 200), text: message.text,
    });
    result = { ok: true, message: "Письмо отправлено." };
  } catch (error) {
    result = { ok: false, message: describeError(error) };
  }
  logIntegrationEvent(database, mailId, result.ok, `${event}: ${result.message}`);
  return result;
}

export async function sendTestMail() {
  const row = read(db());
  const to = row.notify_to || row.from_address;
  if (!to) return { ok: false, message: "Сначала сохраните адрес отправителя." };
  return sendMail({ to, subject: "Проверка почты", text: "Это тестовое письмо. Если вы его видите, почта на сайте настроена правильно." }, "Проверка");
}

const dateText = new Intl.DateTimeFormat("ru-RU", { dateStyle: "long", timeZone: "UTC" });

// Tells the organizer about a new booking. Best effort: a failed email never blocks a booking, and each booking is sent once.
export async function notifyBookingMail(bookingId: string) {
  const database = db();
  const row = read(database);
  if (row.enabled !== 1 || !row.host || !row.from_address || !row.notify_to) return;
  const booking = database.prepare(`SELECT id, tour_title, departure_date, days, people, with_guide, name, contact, total, created_at
    FROM bookings WHERE id = ?`).get(bookingId) as WebhookBooking | undefined;
  if (!booking) return;
  const first = database.prepare("INSERT OR IGNORE INTO integration_deliveries (integration, booking_id) VALUES (?, ?)").run(mailId, bookingId);
  if (!first.changes) return;

  const text = [
    `Новая заявка ${booking.id}`, "",
    `Тур: ${booking.tour_title}`,
    `Дата выезда: ${dateText.format(new Date(booking.departure_date))}`,
    `Длительность: ${booking.days} дн.`,
    `Участников: ${booking.people}${booking.with_guide === 1 ? ", с гидом" : ""}`,
    `Стоимость: ${booking.total} сом`, "",
    `Имя: ${booking.name}`, `Контакт: ${booking.contact}`, "",
    "Подтвердите заявку в панели управления.",
  ].join("\n");
  await sendMail({ to: row.notify_to, subject: `Новая заявка ${booking.id}: ${booking.tour_title}`, text }, `Заявка ${bookingId}`);
}

export function isEmailAddress(value: string) {
  return emailPattern.test(value.trim());
}
