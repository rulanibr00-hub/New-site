import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Mountain } from "lucide-react";
import { FavoritesProvider } from "@/components/favorites";
import { SiteHeader } from "@/components/site-header";
import { FloatingContact } from "@/components/floating-contact";
import { VisitTracker } from "@/components/visit-tracker";
import { getSiteSettings } from "@/lib/catalog-store";
import { instagramUrl, telegramUrl, whatsappUrl } from "@/lib/messengers";
import { publicSiteUrl } from "@/lib/site";
import { jsonLd, organizationData } from "@/lib/structured-data";
import "./globals.css";
import "./catalog.css";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  const { name, tagline, demo } = getSiteSettings();
  const site = publicSiteUrl(demo);
  const title = `${name} — туры по Кыргызстану`;
  return {
    ...(site && { metadataBase: site }),
    title: { default: title, template: `%s | ${name}` },
    description: tagline,
    robots: site ? undefined : { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: name,
      locale: "ru_RU",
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
  const { name, demo, whatsapp, telegram, instagram } = settings;
  const site = publicSiteUrl(demo);
  return (
    <html lang="ru">
      <body>
        {site && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organizationData(settings, site)) }} />}
        <FavoritesProvider>
          <VisitTracker />
          <FloatingContact whatsapp={whatsapp} telegram={telegram} />
          <a href="#page-content" className="skip-link">К содержанию</a>
          <SiteHeader siteName={name} />
          {demo && (
            <div className="demo-notice">
              <p className="shell">Демонстрационный каталог. Программы, цены, график выездов и оценки приведены для примера.</p>
            </div>
          )}
          <div id="page-content" className="page-content" tabIndex={-1}>
            {children}
          </div>
          <footer className="site-footer">
            <div className="shell footer-inner">
              <Link href="/" className="wordmark" aria-label={`${name}, главная`}>
                <Mountain aria-hidden="true" />
                <span>{name}</span>
              </Link>
              <nav aria-label="Информация">
                <Link href="/#tours">Каталог туров</Link>
                <Link href="/about">О нас</Link>
                <Link href="/faq">Вопросы и ответы</Link>
                <Link href="/contacts">Контакты</Link>
                <Link href="/privacy">Конфиденциальность</Link>
                <Link href="/terms">Условия бронирования</Link>
                {whatsapp && <a href={whatsappUrl(whatsapp)} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                {telegram && <a href={telegramUrl(telegram)} target="_blank" rel="noopener noreferrer">Telegram</a>}
                {instagram && <a href={instagramUrl(instagram)} target="_blank" rel="noopener noreferrer">Instagram</a>}
              </nav>
            </div>
          </footer>
        </FavoritesProvider>
      </body>
    </html>
  );
}
