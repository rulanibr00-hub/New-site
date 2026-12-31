import "server-only";
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from "node:crypto";
import { closeSync, constants, fstatSync, fsyncSync, linkSync, openSync, readSync, realpathSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { assertPrivateDataDirectory, privateDataDirectory } from "./storage.mjs";

// Encrypts integration keys with AES-256-GCM. The master key is a random 32-byte
// file in the private data directory, created on first use and never shown in the admin panel.
const keyFile = "secrets.key";

function loadKey(path: string) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
  try {
    const info = fstatSync(fd);
    if (!info.isFile() || info.size !== 32 || (process.platform !== "win32" && (info.mode & 0o077) !== 0)) {
      throw new Error("Invalid secrets key file");
    }
    const key = Buffer.alloc(32);
    if (readSync(fd, key, 0, key.length, 0) !== key.length) throw new Error("Invalid secrets key length");
    return key;
  } finally {
    closeSync(fd);
  }
}

function masterKey(create: boolean) {
  const directory = realpathSync(/* turbopackIgnore: true */ privateDataDirectory());
  assertPrivateDataDirectory(directory);
  if (process.platform !== "win32" && (statSync(directory).mode & 0o022) !== 0) {
    throw new Error("Unsafe secrets key directory");
  }
  const path = join(directory, keyFile);
  try {
    return loadKey(path);
  } catch (error) {
    if (!create || (error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  const staging = join(directory, `.secrets-key-${randomUUID()}`);
  const fd = openSync(staging, "wx", 0o600);
  try {
    try {
      writeFileSync(fd, randomBytes(32));
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    try {
      linkSync(staging, path);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
  } finally {
    unlinkSync(staging);
  }
  return loadKey(path);
}

// `purpose` binds a sealed value to its place, so it cannot be moved to another integration.
export function sealSecret(plain: string, purpose: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", masterKey(true), nonce);
  cipher.setAAD(Buffer.from(`too-tury.secret.v1:${purpose}`));
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), data]);
}

export function openSecret(sealed: Uint8Array, purpose: string) {
  const decipher = createDecipheriv("aes-256-gcm", masterKey(false), sealed.subarray(0, 12));
  decipher.setAuthTag(sealed.subarray(12, 28));
  decipher.setAAD(Buffer.from(`too-tury.secret.v1:${purpose}`));
  return Buffer.concat([decipher.update(sealed.subarray(28)), decipher.final()]).toString("utf8");
}
