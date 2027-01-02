import { createHash, createHmac } from "node:crypto";

// A minimal client for S3-compatible storage (Cloudflare R2, AWS S3, MinIO, Backblaze B2).
// It signs requests with AWS Signature V4 so no extra dependency is needed.
export type S3Config = { endpoint: string; region: string; bucket: string; accessKey: string; secretKey: string };

const requestTimeoutMs = 15_000;

const sha256 = (data: string | Uint8Array) => createHash("sha256").update(data).digest("hex");
const hmac = (key: string | Uint8Array, data: string) => createHmac("sha256", key).update(data).digest();

export function signS3Request(config: S3Config, method: string, key: string, body: Uint8Array | null, now = new Date()) {
  const base = new URL(config.endpoint);
  const path = `/${[config.bucket, ...key.split("/")].map(encodeURIComponent).join("/")}`;
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const day = amzDate.slice(0, 8);
  const payloadHash = sha256(body ?? "");
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";
  const canonical = [
    method, path, "",
    `host:${base.host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`,
    signedHeaders, payloadHash,
  ].join("\n");
  const scope = `${day}/${config.region}/s3/aws4_request`;
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
  const signingKey = hmac(hmac(hmac(hmac(`AWS4${config.secretKey}`, day), config.region), "s3"), "aws4_request");
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");
  return {
    url: `${base.origin}${path}`,
    headers: {
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: `AWS4-HMAC-SHA256 Credential=${config.accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    } as Record<string, string>,
  };
}

async function send(config: S3Config, method: string, key: string, body: Uint8Array | null, contentType?: string) {
  const { url, headers } = signS3Request(config, method, key, body);
  if (contentType) headers["Content-Type"] = contentType;
  return fetch(url, {
    method, headers, body: body as BodyInit | null | undefined, redirect: "manual",
    signal: AbortSignal.timeout(requestTimeoutMs),
  });
}

export async function s3Put(config: S3Config, key: string, body: Uint8Array, contentType: string) {
  const response = await send(config, "PUT", key, body, contentType);
  await response.body?.cancel();
  if (!response.ok) throw Object.assign(new Error(`S3 PUT ${response.status}`), { status: response.status });
}

export async function s3Get(config: S3Config, key: string, head = false) {
  const response = await send(config, head ? "HEAD" : "GET", key, null);
  if (response.status === 404 || response.status === 403 && head) {
    await response.body?.cancel();
    return null;
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw Object.assign(new Error(`S3 GET ${response.status}`), { status: response.status });
  }
  return response;
}

export async function s3Delete(config: S3Config, key: string) {
  const response = await send(config, "DELETE", key, null);
  await response.body?.cancel();
  if (!response.ok && response.status !== 404) throw Object.assign(new Error(`S3 DELETE ${response.status}`), { status: response.status });
}

// Writes, reads back and removes a small test object.
export async function checkS3(config: S3Config): Promise<{ ok: boolean; message: string }> {
  const key = `tour-media/.check-${Date.now()}.txt`;
  const payload = Buffer.from("too-tury check");
  try {
    await s3Put(config, key, payload, "text/plain");
    const read = await s3Get(config, key);
    const same = read && Buffer.from(await read.arrayBuffer()).equals(payload);
    await s3Delete(config, key);
    return same ? { ok: true, message: "Подключение работает: тестовый файл записан, прочитан и удалён." }
      : { ok: false, message: "Файл записался, но прочитать его не удалось." };
  } catch (error) {
    const status = (error as { status?: number }).status;
    if (status === 403) return { ok: false, message: "Хранилище отклонило ключи или права доступа (403). Проверьте ключ и секрет." };
    if (status === 404) return { ok: false, message: "Бакет не найден (404). Проверьте название бакета и адрес." };
    if (status) return { ok: false, message: `Хранилище ответило ошибкой ${status}.` };
    return { ok: false, message: (error as Error).name === "TimeoutError" ? "Хранилище не ответило вовремя." : "Не удалось подключиться к хранилищу. Проверьте адрес." };
  }
}
