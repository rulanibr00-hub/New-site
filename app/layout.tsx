import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Mountain } from "lucide-react";
import { FavoritesProvider } from "@/components/favorites";
import { SiteHeader } from "@/components/site-header";
import { FloatingContact } from "@/components/floating-contact";
import { VisitTracker } from "@/components/visit-tracker";
import { LocaleProvider } from "@/components/locale-provider";
import { getSiteSettings } from "@/lib/catalog-store";
import { getLocale } from "@/lib/locale";
import { translator } from "@/lib/i18n";
import { instagramUrl, telegramUrl, whatsappUrl } from "@/lib/messengers";
import { publicSiteUrl } from "@/lib/site";
import { jsonLd, organizationData } from "@/lib/structured-data";
import "./globals.css";
import "./catalog.css";
import "./info.css";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const { name, tagline: savedTagline, demo } = getSiteSettings();
  const locale = await getLocale();
  const t = translator(locale);
  const tagline = locale === "en" && savedTagline === translator("ru")("hero.tagline") ? t("hero.tagline") : savedTagline;
  const site = publicSiteUrl(demo);
  const title = `${name} — ${t("site.titleSuffix")}`;
  return {
    ...(site && { metadataBase: site }),
    title: { default: title, template: `%s | ${name}` },
    description: tagline,
    robots: site ? undefined : { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: name,
      locale: locale === "en" ? "en_GB" : "ru_RU",
      title,
      description: tagline,
      ...(site && { images: [{ url: "/tours/hero.webp" }] }),
    },
    twitter: { card: "summary_large_image", title, description: tagline },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await connection();
  const settings = getSiteSettings();
  const locale = await getLocale();
  const t = translator(locale);
  const { name, demo, whatsapp, telegram, instagram } = settings;
  const site = publicSiteUrl(demo);
  return (
    <html lang={locale}>
      <body>
        {site && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organizationData(settings, site)) }} />}
        <LocaleProvider locale={locale}>
        <FavoritesProvider>
          <VisitTracker />
          <FloatingContact whatsapp={whatsapp} telegram={telegram} />
          <a href="#page-content" className="skip-link">{t("skip")}</a>
          <SiteHeader siteName={name} />
          {demo && (
            <div className="demo-notice">
              <p className="shell">{t("demo.notice")}</p>
            </div>
          )}
          <div id="page-content" className="page-content" tabIndex={-1}>
            {children}
          </div>
          <footer className="site-footer">
            <div className="shell footer-inner">
              <Link href="/" className="wordmark" aria-label={t("home.aria", { name })}>
                <Mountain aria-hidden="true" />
                <span>{name}</span>
              </Link>
              <nav aria-label={t("nav.info")}>
                <Link href="/#tours">{t("nav.catalog")}</Link>
                <Link href="/blog">{t("nav.blog")}</Link>
                <Link href="/about">{t("nav.about")}</Link>
                <Link href="/faq">{t("nav.faq")}</Link>
                <Link href="/contacts">{t("nav.contacts")}</Link>
                <Link href="/privacy">{t("nav.privacy")}</Link>
                <Link href="/terms">{t("nav.terms")}</Link>
                {whatsapp && <a href={whatsappUrl(whatsapp)} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                {telegram && <a href={telegramUrl(telegram)} target="_blank" rel="noopener noreferrer">Telegram</a>}
                {instagram && <a href={instagramUrl(instagram)} target="_blank" rel="noopener noreferrer">Instagram</a>}
              </nav>
            </div>
          </footer>
        </FavoritesProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
