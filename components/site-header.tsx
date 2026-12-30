"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Menu, Mountain, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LanguageSwitcher } from "./language-switcher";
import { useT } from "./locale-provider";
import type { MessageKey } from "../lib/i18n";

const links: { href: string; title: MessageKey }[] = [
  { href: "/#tours", title: "nav.catalog" },
  { href: "/blog", title: "nav.blog" },
  { href: "/about", title: "nav.about" },
  { href: "/faq", title: "nav.faq" },
  { href: "/contacts", title: "nav.contacts" },
];

export function SiteHeader({ siteName }: { siteName: string }) {
  const path = usePathname();
  const t = useT();
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) nav.current?.querySelector("a")?.focus();
  }, [open]);

  return (
    <header className="site-header" onKeyDown={(event) => {
      if (open && event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }}>
      <div className="shell header-inner">
        <Link href="/" className="wordmark" aria-label={t("home.aria", { name: siteName })} onClick={() => setOpen(false)}>
          <Mountain aria-hidden="true" />
          <span>{siteName}</span>
        </Link>
        <nav ref={nav} id="site-nav" className={open ? "site-nav is-open" : "site-nav"} aria-label={t("nav.main")}>
          {links.map(({ href, title }) => (
            <Link href={href} key={href} aria-current={path === href ? "page" : undefined} onClick={() => setOpen(false)}>
              {t(title)}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <LanguageSwitcher />
          <Link href="/favorites" className="favorites-nav" aria-label={t("nav.favorites")}
            aria-current={path === "/favorites" ? "page" : undefined} onClick={() => setOpen(false)}>
            <Heart aria-hidden="true" />
            <span>{t("nav.favorites")}</span>
          </Link>
          <button ref={toggle} type="button" className="menu-toggle" aria-expanded={open} aria-controls="site-nav"
            aria-label={open ? t("menu.close") : t("menu.open")} onClick={() => setOpen(!open)}>
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
