import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { CatalogError, ensureCatalog } from "./catalog-store";
import { defaultPages, editablePages, pageBodyLimit, type PageSlug } from "./page-content";

type PageRow = { slug: string; body: string; revision: number };
export type PageText = { slug: PageSlug; title: string; body: string; revision: number; custom: boolean };

const initialized = new WeakSet<DatabaseSync>();
const controls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u;

function db() {
  const database = ensureCatalog();
  if (!initialized.has(database)) {
    database.exec(`
      CREATE TABLE IF NOT EXISTS site_pages (
        slug TEXT PRIMARY KEY,
        body TEXT NOT NULL,
        revision INTEGER NOT NULL CHECK (revision > 0),
        updated_at TEXT NOT NULL
      ) STRICT;
    `);
    initialized.add(database);
  }
  return database;
}

export function getPageText(slug: PageSlug): PageText {
  const row = db().prepare("SELECT slug, body, revision FROM site_pages WHERE slug = ?").get(slug) as PageRow | undefined;
  return {
    slug,
    title: editablePages[slug].title,
    body: row ? row.body : defaultPages[slug],
    revision: row ? row.revision : 0,
    custom: Boolean(row),
  };
}

export function savePageText(slug: PageSlug, input: unknown, expectedRevision: number): PageText {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) throw new CatalogError("Не удалось определить версию текста.");
  if (typeof input !== "string") throw new CatalogError("Введите текст страницы.");
  const body = input.replace(/\r\n?/g, "\n").trim();
  if (!body) throw new CatalogError("Текст страницы не может быть пустым. Чтобы вернуть исходный текст, нажмите «Сбросить».");
  if (body.length > pageBodyLimit) throw new CatalogError(`Текст слишком длинный: не больше ${pageBodyLimit} символов.`);
  if (controls.test(body)) throw new CatalogError("В тексте есть недопустимые символы.");

  const now = new Date().toISOString();
  const database = db();
  const stale = "Текст уже изменён. Обновите страницу и повторите действие.";
  if (expectedRevision === 0) {
    const added = database.prepare("INSERT INTO site_pages (slug, body, revision, updated_at) VALUES (?, ?, 1, ?) ON CONFLICT(slug) DO NOTHING")
      .run(slug, body, now);
    if (!added.changes) throw new CatalogError(stale);
  } else {
    const updated = database.prepare("UPDATE site_pages SET body = ?, revision = revision + 1, updated_at = ? WHERE slug = ? AND revision = ?")
      .run(body, now, slug, expectedRevision);
    if (!updated.changes) throw new CatalogError(stale);
  }
  return getPageText(slug);
}

export function resetPageText(slug: PageSlug) {
  db().prepare("DELETE FROM site_pages WHERE slug = ?").run(slug);
}
