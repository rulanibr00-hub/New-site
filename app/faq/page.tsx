import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { FaqText } from "@/components/page-text";
import { getT } from "@/lib/locale";
import { renderPageBody } from "@/lib/page-render";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("faq.title"), description: t("faq.description") };
}
export const dynamic = "force-dynamic";

export default async function Faq() {
  const { locale, t } = await getT();
  const { title, body } = renderPageBody("faq", locale);
  return (
    <main className="shell info-wrap narrow">
      <PageHero eyebrow={t("page.eyebrowFaq")} title={title} lede={t("faq.description")} />
      <FaqText body={body} />
      <section className="cta-panel" aria-labelledby="faq-more">
        <h2 id="faq-more">{t("faq.more")}</h2>
        <p>{t("faq.moreText")}</p>
        <Link className="button" href="/contacts">{t("faq.toContacts")} <ArrowRight size={18} aria-hidden="true" /></Link>
      </section>
    </main>
  );
}
