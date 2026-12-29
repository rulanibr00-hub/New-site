import "server-only";
import type { DatabaseSync } from "node:sqlite";
import { ensureCatalog } from "./catalog-store";
import { getToday } from "./tours";

const initialized = new WeakSet<DatabaseSync>();
const dailyRowLimit = 3000;

export function ensureStats(db: DatabaseSync = ensureCatalog()) {
  if (initialized.has(db)) return db;
  db.exec(`
    CREATE TABLE IF NOT EXISTS visits (
      day TEXT NOT NULL,
      path TEXT NOT NULL,
      source TEXT NOT NULL,
      views INTEGER NOT NULL DEFAULT 0,
      sessions INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (day, path, source)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS booking_sources (
      booking_id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      day TEXT NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS booking_sources_by_day ON booking_sources (day);
  `);
  initialized.add(db);
  return db;
}

export function recordVisit(path: string, source: string, entry: boolean) {
  const db = ensureStats();
  const day = getToday();
  const known = db.prepare("SELECT 1 FROM visits WHERE day = ? AND path = ? AND source = ?").get(day, path, source);
  if (!known) {
    // Caps table growth if someone floods the endpoint with made-up paths or sources.
    const rows = db.prepare("SELECT COUNT(*) AS count FROM visits WHERE day = ?").get(day) as { count: number };
    if (rows.count >= dailyRowLimit) return;
  }
  db.prepare(`
    INSERT INTO visits (day, path, source, views, sessions) VALUES (?, ?, ?, 1, ?)
    ON CONFLICT(day, path, source) DO UPDATE SET views = views + 1, sessions = sessions + excluded.sessions
  `).run(day, path, source, entry ? 1 : 0);
}

export function recordBookingSource(db: DatabaseSync, bookingId: string, source: string) {
  db.prepare("INSERT OR IGNORE INTO booking_sources (booking_id, source, day) VALUES (?, ?, ?)")
    .run(bookingId, source, getToday());
}

function since(days: number) {
  const date = new Date(`${getToday()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - (days - 1));
  return date.toISOString().slice(0, 10);
}

export function readStats(days: number) {
  const db = ensureStats();
  const from = since(days);
  const totals = db.prepare("SELECT COALESCE(SUM(views), 0) AS views, COALESCE(SUM(sessions), 0) AS sessions FROM visits WHERE day >= ?")
    .get(from) as { views: number; sessions: number };
  const bookings = db.prepare("SELECT COUNT(*) AS count FROM booking_sources WHERE day >= ?").get(from) as { count: number };
  const sources = db.prepare(`
    SELECT s.source AS source, s.sessions AS sessions, s.views AS views, COALESCE(b.count, 0) AS bookings
    FROM (SELECT source, SUM(sessions) AS sessions, SUM(views) AS views FROM visits WHERE day >= ? GROUP BY source) s
    LEFT JOIN (SELECT source, COUNT(*) AS count FROM booking_sources WHERE day >= ? GROUP BY source) b ON b.source = s.source
    ORDER BY s.sessions DESC, s.views DESC LIMIT 30
  `).all(from, from) as { source: string; sessions: number; views: number; bookings: number }[];
  const pages = db.prepare(`
    SELECT path, SUM(views) AS views FROM visits WHERE day >= ? GROUP BY path ORDER BY views DESC LIMIT 15
  `).all(from) as { path: string; views: number }[];
  return { from, totals, bookings: bookings.count, sources, pages };
}
