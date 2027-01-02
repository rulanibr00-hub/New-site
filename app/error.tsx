"use client";

import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/page-hero";
import { useT } from "@/components/locale-provider";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  return (
    <main className="shell info-wrap narrow">
      <EmptyState icon={<TriangleAlert size={32} />} title={t("error.title")}>
        <p>{t("error.text")}</p>
        <div className="empty-state__actions">
          <button type="button" className="button" onClick={() => reset()}>{t("error.retry")}</button>
          <Link className="button-secondary" href="/#tours">{t("notfound.link")}</Link>
        </div>
      </EmptyState>
    </main>
  );
}
