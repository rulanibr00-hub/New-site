import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { blogLimits, slugify } from "./blog-limits";
import { CatalogError, ensureCatalog } from "./catalog-store";
import { isStoredTourMediaPath } from "./tour-media";

export type BlogPost = {
  id: number;
  slug: string;
  title: string;
  summary: string;
  body: string;
  cover: string;
  published: boolean;
  published_at: string | null;
  updated_at: string;
  revision: number;
};

type Row = Omit<BlogPost, "published"> & { published: number };

const initialized = new WeakSet<DatabaseSync>();
const controls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/u;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const columns = "id, slug, title, summary, body, cover, published, published_at, updated_at, revision";

function db() {
  const database = ensureCatalog();
  if (!initialized.has(database)) {
    database.exec(`
      CREATE TABLE IF NOT EXISTS blog_posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        summary TEXT NOT NULL,
        body TEXT NOT NULL,
        published INTEGER NOT NULL CHECK (published IN (0, 1)),
        published_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        revision INTEGER NOT NULL CHECK (revision > 0)
      ) STRICT;
    `);
    const hasCover = (database.prepare("PRAGMA table_info(blog_posts)").all() as { name: string }[]).some((column) => column.name === "cover");
    if (!hasCover) database.exec("ALTER TABLE blog_posts ADD COLUMN cover TEXT NOT NULL DEFAULT ''");
    initialized.add(database);
  }
  return database;
}


function toPost(row: Row): BlogPost {
  return { ...row, published: row.published === 1 };
}

export { slugify };

export function listPublishedPosts(): BlogPost[] {
  const rows = db().prepare(`SELECT ${columns} FROM blog_posts WHERE published = 1 ORDER BY published_at DESC, id DESC`).all() as Row[];
  return rows.map(toPost);
}

export function listAllPosts(): BlogPost[] {
  const rows = db().prepare(`SELECT ${columns} FROM blog_posts ORDER BY updated_at DESC, id DESC`).all() as Row[];
  return rows.map(toPost);
}

export function getPublishedPost(slug: string): BlogPost | undefined {
  if (!slugPattern.test(slug)) return undefined;
  const row = db().prepare(`SELECT ${columns} FROM blog_posts WHERE slug = ? AND published = 1`).get(slug) as Row | undefined;
  return row && toPost(row);
}

export function getPostById(id: number): BlogPost | undefined {
  if (!Number.isSafeInteger(id) || id <= 0) return undefined;
  const row = db().prepare(`SELECT ${columns} FROM blog_posts WHERE id = ?`).get(id) as Row | undefined;
  return row && toPost(row);
}

export type BlogInput = { title: unknown; slug: unknown; summary: unknown; body: unknown; cover?: unknown; published: unknown };

// A cover photo is public only while its article is published.
export function isBlogCover(path: string) {
  return db().prepare("SELECT 1 FROM blog_posts WHERE published = 1 AND cover = ? LIMIT 1").get(path) !== undefined;
}

function text(value: unknown, label: string, max: number, required: boolean) {
  const result = typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "";
  if (required && !result) throw new CatalogError(`Заполните поле «${label}».`);
  if (result.length > max) throw new CatalogError(`Поле «${label}» слишком длинное: не больше ${max} символов.`);
  if (controls.test(result)) throw new CatalogError(`В поле «${label}» есть недопустимые символы.`);
  return result;
}

export function savePost(input: BlogInput, id: number | null, expectedRevision: number): BlogPost {
  const title = text(input.title, "Заголовок", blogLimits.title, true);
  const summary = text(input.summary, "Краткое описание", blogLimits.summary, true);
  const body = text(input.body, "Текст статьи", blogLimits.body, true);
  const rawSlug = text(input.slug, "Адрес", blogLimits.slug, false).toLowerCase();
  const slug = rawSlug || slugify(title);
  if (!slug || !slugPattern.test(slug)) {
    throw new CatalogError("Адрес статьи: только латинские буквы, цифры и дефис. Оставьте поле пустым, и адрес создастся из заголовка.");
  }
  const cover = typeof input.cover === "string" ? input.cover.trim() : "";
  if (cover && !isStoredTourMediaPath(cover)) throw new CatalogError("Обложка: загрузите фотографию заново.");
  const published = input.published === true;
  const now = new Date().toISOString();
  const database = db();
  const taken = "Статья с таким адресом уже есть. Измените адрес.";
  const stale = "Статья уже изменена. Обновите страницу и повторите действие.";

  try {
    if (id === null) {
      const added = database.prepare(
        `INSERT INTO blog_posts (slug, title, summary, body, cover, published, published_at, created_at, updated_at, revision)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      ).run(slug, title, summary, body, cover, published ? 1 : 0, published ? now : null, now, now);
      return getPostById(Number(added.lastInsertRowid))!;
    }
    const updated = database.prepare(
      `UPDATE blog_posts SET slug = ?, title = ?, summary = ?, body = ?, cover = ?, published = ?,
         published_at = CASE WHEN ? = 1 THEN COALESCE(published_at, ?) ELSE published_at END,
         updated_at = ?, revision = revision + 1
       WHERE id = ? AND revision = ?`,
    ).run(slug, title, summary, body, cover, published ? 1 : 0, published ? 1 : 0, now, now, id, expectedRevision);
    if (!updated.changes) throw new CatalogError(stale);
    return getPostById(id)!;
  } catch (error) {
    if (error instanceof Error && /UNIQUE/i.test(error.message)) throw new CatalogError(taken);
    throw error;
  }
}

export function deletePost(id: number) {
  db().prepare("DELETE FROM blog_posts WHERE id = ?").run(id);
}
