"use client";

import Link from "next/link";
import { useT } from "@/components/locale-provider";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  return (
    <main className="shell info-page">
      <article>
        <h1>{t("error.title")}</h1>
        <p>{t("error.text")}</p>
        <button type="button" className="button" onClick={() => reset()}>{t("error.retry")}</button>{" "}
        <Link href="/#tours">{t("notfound.link")}</Link>
      </article>
    </main>
  );
}
