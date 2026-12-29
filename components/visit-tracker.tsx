"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { detectVisitSource, entryStorageKey } from "../lib/visit-input";

export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname.startsWith("/admin") || navigator.doNotTrack === "1") return;
    let entry = false;
    try {
      if (!window.sessionStorage.getItem(entryStorageKey)) {
        window.sessionStorage.setItem(entryStorageKey, "1");
        entry = true;
      }
    } catch {
      // Storage can be blocked; the visit is still counted as a page view.
    }
    const body = JSON.stringify({ path: pathname, source: detectVisitSource(), entry });
    try {
      if (!navigator.sendBeacon?.("/api/visit", body)) {
        void fetch("/api/visit", { method: "POST", body, keepalive: true }).catch(() => {});
      }
    } catch {
      // Counting is best effort.
    }
  }, [pathname]);

  return null;
}
