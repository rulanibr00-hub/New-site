import "server-only";
import { randomBytes } from "node:crypto";
import { s3Get, s3Put } from "./s3";
import { isRemoteMedia, readS3Config, recordRemoteMedia, uploadsGoToCloud } from "./storage-settings";
import { isTourMediaFilename, isWebp, maxTourMediaBytes, openTourMedia, saveTourMedia } from "./tour-media";

const prefix = "tour-media/";

// Saves a photo where the admin chose: server disk or S3-compatible storage. Returns its public path.
export async function storeTourMedia(bytes: Buffer) {
  if (!uploadsGoToCloud()) return saveTourMedia(bytes);
  if (!isWebp(bytes) || bytes.length > maxTourMediaBytes) throw new Error("Invalid encoded tour media");
  const config = readS3Config();
  if (!config) throw new Error("Cloud storage is not configured");

  const filename = `${randomBytes(16).toString("hex")}.webp`;
  await s3Put(config, `${prefix}${filename}`, bytes, "image/webp");
  recordRemoteMedia(filename);
  return `/media/${filename}`;
}

export type OpenMedia = { size: number; stream(): ReadableStream<Uint8Array>; close(): Promise<void> };

export async function openMedia(filename: string, head: boolean): Promise<OpenMedia | null> {
  if (!isTourMediaFilename(filename)) return null;

  const local = await openTourMedia(filename);
  if (local) {
    return {
      size: local.size,
      stream: () => local.file.readableWebStream({ autoClose: true }) as unknown as ReadableStream<Uint8Array>,
      close: () => local.file.close(),
    };
  }

  if (!isRemoteMedia(filename)) return null;
  const config = readS3Config();
  if (!config) return null;
  const response = await s3Get(config, `${prefix}${filename}`, head);
  if (!response) return null;
  const size = Number(response.headers.get("content-length"));
  if (!Number.isSafeInteger(size) || size < 12 || size > maxTourMediaBytes) {
    await response.body?.cancel();
    return null;
  }
  return {
    size,
    stream: () => response.body as ReadableStream<Uint8Array>,
    close: async () => { await response.body?.cancel().catch(() => {}); },
  };
}
