import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { assertPublicHost, cleanWebhookUrl, IntegrationError } from "./integrations";
import { checkS3, type S3Config } from "./s3";
import { openSecret, sealSecret } from "./secret-box";
import { openBookings } from "./storage.mjs";

// The "Files" slot: tour photos live on the server disk or in S3-compatible storage.
export type StorageSettings = {
  provider: "local" | "s3";
  endpoint: string;
  region: string;
  bucket: string;
  accessKey: string;
  hasSecret: boolean;
  revision: number;
};

type Row = { provider: "local" | "s3"; endpoint: string; region: string; bucket: string; access_key: string; sealed_secret: Uint8Array | null; revision: number };

const purpose = "storage-s3";
// A server owner running their own storage (for example MinIO) on a private network opts in with this variable.
const privateStorageAllowed = process.env.TOO_TURY_ALLOW_PRIVATE_STORAGE === "1";
const initialized = new WeakSet<DatabaseSync>();
const bucketPattern = /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/;
const regionPattern = /^[a-z0-9-]{1,30}$/;
const accessKeyPattern = /^[A-Za-z0-9/+=_.-]{8,128}$/;

export function ensureStorageSettings(db = openBookings()): DatabaseSync {
  if (initialized.has(db)) return db;
  db.exec(`
    CREATE TABLE IF NOT EXISTS integration_storage (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      provider TEXT NOT NULL CHECK (provider IN ('local', 's3')),
      endpoint TEXT NOT NULL,
      region TEXT NOT NULL,
      bucket TEXT NOT NULL,
      access_key TEXT NOT NULL,
      sealed_secret BLOB,
      revision INTEGER NOT NULL CHECK (revision >= 0)
    ) STRICT;
    INSERT INTO integration_storage (id, provider, endpoint, region, bucket, access_key, revision)
    VALUES (1, 'local', '', 'auto', '', '', 0) ON CONFLICT(id) DO NOTHING;
    CREATE TABLE IF NOT EXISTS media_files (
      filename TEXT PRIMARY KEY,
      backend TEXT NOT NULL,
      created_at TEXT NOT NULL
    ) STRICT;
  `);
  initialized.add(db);
  return db;
}

function read(db: DatabaseSync) {
  return db.prepare("SELECT provider, endpoint, region, bucket, access_key, sealed_secret, revision FROM integration_storage WHERE id = 1").get() as Row;
}

function view(row: Row): StorageSettings {
  return {
    provider: row.provider, endpoint: row.endpoint, region: row.region, bucket: row.bucket,
    accessKey: row.access_key, hasSecret: row.sealed_secret !== null, revision: row.revision,
  };
}

export function getStorageSettings(): StorageSettings {
  return view(read(ensureStorageSettings()));
}

function toConfig(row: Row, secretKey: string): S3Config | null {
  if (!row.endpoint || !row.bucket || !row.access_key || !secretKey) return null;
  return { endpoint: row.endpoint, region: row.region, bucket: row.bucket, accessKey: row.access_key, secretKey };
}

// The saved cloud settings stay usable for reading even when new uploads go to disk,
// so photos uploaded earlier keep opening.
export function readS3Config(): S3Config | null {
  const row = read(ensureStorageSettings());
  if (!row.sealed_secret) return null;
  try {
    return toConfig(row, openSecret(row.sealed_secret, purpose));
  } catch {
    return null;
  }
}

export function uploadsGoToCloud() {
  return read(ensureStorageSettings()).provider === "s3";
}

export function recordRemoteMedia(filename: string) {
  ensureStorageSettings().prepare("INSERT OR IGNORE INTO media_files (filename, backend, created_at) VALUES (?, 's3', ?)")
    .run(filename, new Date().toISOString());
}

export function isRemoteMedia(filename: string) {
  return ensureStorageSettings().prepare("SELECT 1 FROM media_files WHERE filename = ?").get(filename) !== undefined;
}

type Input = { provider: string; endpoint: string; region: string; bucket: string; accessKey: string; secretKey: string };

export async function saveStorageSettings(input: Input, expectedRevision: number) {
  const db = ensureStorageSettings();
  const previous = read(db);
  if (!Number.isSafeInteger(expectedRevision) || previous.revision !== expectedRevision) {
    throw new IntegrationError("Настройки уже изменились. Обновите страницу и повторите попытку.");
  }
  if (input.provider !== "local" && input.provider !== "s3") throw new IntegrationError("Выберите, где хранить фото.");

  const secret = input.secretKey.trim();
  if (secret && (secret.length < 8 || secret.length > 200 || /[\u0000-\u001f\u007f\s]/.test(secret))) {
    throw new IntegrationError("Секретный ключ: от 8 до 200 символов без пробелов.");
  }
  const endpoint = input.endpoint.trim() ? new URL(cleanWebhookUrl(input.endpoint, "адрес хранилища", privateStorageAllowed)).origin : "";
  const region = input.region.trim().toLowerCase() || "auto";
  const bucket = input.bucket.trim();
  const accessKey = input.accessKey.trim();
  if (!regionPattern.test(region)) throw new IntegrationError("Регион: латинские буквы, цифры и дефис, например auto или eu-central-1.");
  if (bucket && !bucketPattern.test(bucket)) throw new IntegrationError("Название бакета: строчные латинские буквы, цифры, точка и дефис, от 3 символов.");
  if (accessKey && !accessKeyPattern.test(accessKey)) throw new IntegrationError("Проверьте формат ключа доступа.");

  let sealed = previous.sealed_secret;
  let secretKey = "";
  if (secret) {
    secretKey = secret;
    sealed = sealSecret(secret, purpose);
  } else if (previous.sealed_secret) {
    try {
      secretKey = openSecret(previous.sealed_secret, purpose);
    } catch {
      throw new IntegrationError("Не удалось прочитать сохранённый секретный ключ. Введите его заново.");
    }
  }

  if (input.provider === "s3") {
    const config = toConfig({ ...previous, endpoint, region, bucket, access_key: accessKey }, secretKey);
    if (!config) throw new IntegrationError("Для облачного хранилища укажите адрес, бакет, ключ доступа и секретный ключ.");
    if (!privateStorageAllowed) await assertPublicHost(config.endpoint);
    const result = await checkS3(config);
    if (!result.ok) throw new IntegrationError(`Хранилище не включено. ${result.message}`);
  }

  const updated = db.prepare(`UPDATE integration_storage SET provider = ?, endpoint = ?, region = ?, bucket = ?, access_key = ?,
    sealed_secret = ?, revision = revision + 1 WHERE id = 1 AND revision = ?`)
    .run(input.provider, endpoint, region, bucket, accessKey, sealed, expectedRevision);
  if (!updated.changes) throw new IntegrationError("Настройки уже изменились. Обновите страницу и повторите попытку.");
  return getStorageSettings();
}

export async function testStorage(): Promise<{ ok: boolean; message: string }> {
  const config = readS3Config();
  if (!config) return { ok: false, message: "Облачное хранилище не настроено." };
  try {
    if (!privateStorageAllowed) await assertPublicHost(config.endpoint);
  } catch (error) {
    return { ok: false, message: (error as Error).message };
  }
  return checkS3(config);
}
