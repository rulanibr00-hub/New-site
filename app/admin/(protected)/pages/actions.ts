"use server";

import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/admin-auth";
import { CatalogError } from "@/lib/catalog-store";
import { defaultPages, editablePages, isPageSlug } from "@/lib/page-content";
import { resetPageText, savePageText } from "@/lib/page-store";
import { storageErrorCode } from "@/lib/storage.mjs";

export type PageState = { revision: number; custom: boolean; body?: string; error?: string; saved?: boolean };

export async function updatePageText(previous: PageState, form: FormData): Promise<PageState> {
  await requireAdminAction();
  const slug = form.get("slug");
  const revision = Number(form.get("revision"));
  const body = form.get("body");
  if (!isPageSlug(slug) || !Number.isSafeInteger(revision) || revision < 0) {
    return { ...previous, error: "Обновите страницу и попробуйте ещё раз." };
  }

  try {
    if (form.get("intent") === "reset") {
      resetPageText(slug);
      revalidatePath(editablePages[slug].path);
      return { revision: 0, custom: false, saved: true, body: defaultPages[slug] };
    }
    const saved = savePageText(slug, body, revision);
    revalidatePath(editablePages[slug].path);
    return { revision: saved.revision, custom: true, saved: true, body: saved.body };
  } catch (error) {
    const text = typeof body === "string" ? body : previous.body;
    if (error instanceof CatalogError) return { ...previous, body: text, error: error.message };
    console.error("Не удалось сохранить текст страницы.", storageErrorCode(error));
    return { ...previous, body: text, error: "Не удалось сохранить текст. Попробуйте ещё раз." };
  }
}
