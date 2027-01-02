"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminAction } from "@/lib/admin-auth";
import { deletePost, getPostById, savePost } from "@/lib/blog-store";
import { CatalogError } from "@/lib/catalog-store";
import { storageErrorCode } from "@/lib/storage.mjs";

export type BlogState = {
  id: number | null;
  revision: number;
  values: { title: string; slug: string; summary: string; body: string; cover: string; published: boolean };
  error?: string;
  saved?: boolean;
};

function refresh(slug?: string) {
  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin/blog");
  if (slug) revalidatePath(`/blog/${slug}`);
}

export async function saveBlogPost(previous: BlogState, form: FormData): Promise<BlogState> {
  await requireAdminAction();
  const text = (name: string) => (typeof form.get(name) === "string" ? (form.get(name) as string) : "");
  const values = {
    title: text("title"), slug: text("slug"), summary: text("summary"), body: text("body"), cover: text("cover"),
    published: form.get("published") === "on",
  };
  const revision = Number(form.get("revision"));
  if (!Number.isSafeInteger(revision) || revision < 0) return { ...previous, values, error: "Обновите страницу и попробуйте ещё раз." };

  let created: number | null = null;
  try {
    const old = previous.id === null ? undefined : getPostById(previous.id);
    const saved = savePost(values, previous.id, revision);
    refresh(saved.slug);
    if (old && old.slug !== saved.slug) revalidatePath(`/blog/${old.slug}`);
    if (previous.id === null) created = saved.id;
    else return { id: saved.id, revision: saved.revision, saved: true, values: { ...values, slug: saved.slug } };
  } catch (error) {
    if (error instanceof CatalogError) return { ...previous, values, error: error.message };
    console.error("Не удалось сохранить статью.", storageErrorCode(error));
    return { ...previous, values, error: "Не удалось сохранить статью. Попробуйте ещё раз." };
  }
  redirect(`/admin/blog/${created}?created=1`);
}

export async function removeBlogPost(form: FormData) {
  await requireAdminAction();
  const id = Number(form.get("id"));
  if (Number.isSafeInteger(id) && id > 0) {
    try {
      const post = getPostById(id);
      deletePost(id);
      refresh(post?.slug);
    } catch (error) {
      console.error("Не удалось удалить статью.", storageErrorCode(error));
    }
  }
  redirect("/admin/blog");
}
