"use server";

import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/admin-auth";
import { IntegrationError, saveWebhookSettings, testWebhook } from "@/lib/integrations";
import { saveMailSettings, sendTestMail } from "@/lib/mail";
import { saveStorageSettings, testStorage } from "@/lib/storage-settings";

export type WebhookResult = { ok: boolean; message: string; revision?: number; url?: string; enabled?: boolean; hasSecret?: boolean } | null;

export async function updateWebhook(_previous: WebhookResult, form: FormData): Promise<WebhookResult> {
  await requireAdminAction();
  const text = (name: string) => (typeof form.get(name) === "string" ? (form.get(name) as string) : "");
  const revision = /^\d+$/.test(text("revision")) ? Number(text("revision")) : NaN;
  try {
    const saved = saveWebhookSettings(
      { enabled: form.get("enabled") === "on", url: text("url"), secret: text("secret"), clearSecret: form.get("clearSecret") === "on" },
      revision,
    );
    revalidatePath("/admin/integrations");
    return { ok: true, message: "Сохранено.", revision: saved.revision, url: saved.url, enabled: saved.enabled, hasSecret: saved.hasSecret };
  } catch (error) {
    if (error instanceof IntegrationError) return { ok: false, message: error.message };
    console.error("Не удалось сохранить webhook.");
    return { ok: false, message: "Не удалось сохранить настройки. Попробуйте ещё раз." };
  }
}

export async function checkWebhook(): Promise<WebhookResult> {
  await requireAdminAction();
  try {
    const result = await testWebhook();
    revalidatePath("/admin/integrations");
    return result;
  } catch {
    console.error("Не удалось проверить webhook.");
    return { ok: false, message: "Не удалось выполнить проверку. Попробуйте ещё раз." };
  }
}

export type StorageResult = { ok: boolean; message: string } | null;

export async function updateStorage(_previous: StorageResult, form: FormData): Promise<StorageResult> {
  await requireAdminAction();
  const text = (name: string) => (typeof form.get(name) === "string" ? (form.get(name) as string) : "");
  const revision = /^\d+$/.test(text("revision")) ? Number(text("revision")) : NaN;
  try {
    await saveStorageSettings({
      provider: text("provider"), endpoint: text("endpoint"), region: text("region"), bucket: text("bucket"),
      accessKey: text("accessKey"), secretKey: text("secretKey"),
    }, revision);
    revalidatePath("/admin/integrations");
    return { ok: true, message: "Сохранено." };
  } catch (error) {
    if (error instanceof IntegrationError) return { ok: false, message: error.message };
    console.error("Не удалось сохранить настройки хранилища.");
    return { ok: false, message: "Не удалось сохранить настройки. Попробуйте ещё раз." };
  }
}

export async function checkStorage(): Promise<StorageResult> {
  await requireAdminAction();
  try {
    return await testStorage();
  } catch {
    console.error("Не удалось проверить хранилище.");
    return { ok: false, message: "Не удалось выполнить проверку. Попробуйте ещё раз." };
  }
}

export type MailResult = { ok: boolean; message: string } | null;

export async function updateMail(_previous: MailResult, form: FormData): Promise<MailResult> {
  await requireAdminAction();
  const text = (name: string) => (typeof form.get(name) === "string" ? (form.get(name) as string) : "");
  const revision = /^\d+$/.test(text("revision")) ? Number(text("revision")) : NaN;
  try {
    saveMailSettings({
      enabled: form.get("enabled") === "on", host: text("host"), port: text("port"), security: text("security"),
      username: text("username"), password: text("password"), clearPassword: form.get("clearPassword") === "on",
      fromAddress: text("fromAddress"), fromName: text("fromName"), notifyTo: text("notifyTo"),
    }, revision);
    revalidatePath("/admin/integrations");
    return { ok: true, message: "Сохранено." };
  } catch (error) {
    if (error instanceof IntegrationError) return { ok: false, message: error.message };
    console.error("Не удалось сохранить настройки почты.");
    return { ok: false, message: "Не удалось сохранить настройки. Попробуйте ещё раз." };
  }
}

export async function checkMail(): Promise<MailResult> {
  await requireAdminAction();
  try {
    const result = await sendTestMail();
    revalidatePath("/admin/integrations");
    return result;
  } catch {
    console.error("Не удалось отправить тестовое письмо.");
    return { ok: false, message: "Не удалось выполнить проверку. Попробуйте ещё раз." };
  }
}
