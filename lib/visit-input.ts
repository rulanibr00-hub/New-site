// Shared by the browser and the server: no storage, no framework imports.
const controls = /[\u0000-\u001f\u007f-\u009f]/u;

export function cleanVisitPath(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 300) return null;
  const path = value.split(/[?#]/, 1)[0];
  if (!path.startsWith("/") || path.length > 200 || controls.test(path)) return null;
  if (/^\/(admin|api|_next|media)(\/|$)/.test(path)) return null;
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

export function cleanVisitSource(value: unknown): string {
  if (typeof value !== "string") return "direct";
  const source = value.trim().toLowerCase().replace(/^www\./, "");
  if (!source || source.length > 60 || controls.test(source)) return "direct";
  return source;
}

export const sourceStorageKey = "tt-source";
export const entryStorageKey = "tt-entry";

// First touch of a browser session: utm_source, otherwise the referring site, otherwise "direct".
export function detectVisitSource(): string {
  try {
    const stored = window.sessionStorage.getItem(sourceStorageKey);
    if (stored) return cleanVisitSource(stored);
    const utm = new URLSearchParams(window.location.search).get("utm_source");
    let source = "direct";
    if (utm) source = utm;
    else if (document.referrer) {
      const host = new URL(document.referrer).host;
      if (host && host !== window.location.host) source = host;
    }
    source = cleanVisitSource(source);
    window.sessionStorage.setItem(sourceStorageKey, source);
    return source;
  } catch {
    return "direct";
  }
}
