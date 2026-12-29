import { cleanVisitPath, cleanVisitSource } from "@/lib/visit-input";
import { recordVisit } from "@/lib/stats-store";
import { storageErrorCode } from "@/lib/storage.mjs";

export const runtime = "nodejs";

const maxBodyBytes = 1024;
const botPattern = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;

export async function POST(request: Request) {
  const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (botPattern.test(request.headers.get("user-agent") ?? "")) return done();
  if (Number(request.headers.get("content-length") ?? 0) > maxBodyBytes) return done();

  try {
    // sendBeacon posts text/plain, so the content type is not checked here.
    const text = await request.text();
    if (text.length > maxBodyBytes) return done();
    const data = JSON.parse(text) as Record<string, unknown>;
    const path = cleanVisitPath(data.path);
    if (path) recordVisit(path, cleanVisitSource(data.source), data.entry === true);
  } catch (error) {
    // Statistics must never break the site: bad input is ignored, storage errors are logged.
    if (!(error instanceof SyntaxError)) console.error("Не удалось записать посещение.", storageErrorCode(error));
  }
  return done();
}
