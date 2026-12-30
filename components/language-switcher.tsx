"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { localeCookie, type Locale } from "../lib/i18n";
import { useLocale, useT } from "./locale-provider";

const options: { value: Locale; label: string; name: string }[] = [
  { value: "ru", label: "RU", name: "Русский" },
  { value: "en", label: "EN", name: "English" },
];

export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(next: Locale) {
    if (next === locale) return;
    // A functional preference cookie for one year, no tracking.
    document.cookie = `${localeCookie}=${next}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.refresh());
  }

  return (
    <div className="lang-switch" role="group" aria-label={t("lang.label")} aria-busy={pending}>
      {options.map(({ value, label, name }) => (
        <button key={value} type="button" lang={value} aria-pressed={locale === value} title={name} aria-label={name}
          onClick={() => choose(value)}>
          {label}
        </button>
      ))}
    </div>
  );
}
