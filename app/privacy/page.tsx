import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { PageText } from "@/components/page-text";
import { getLocale } from "@/lib/locale";
import { renderPageBody } from "@/lib/page-render";

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === "en";
  return {
    title: en ? "Privacy policy" : "Политика конфиденциальности",
    description: en ? "What data we collect when you book or leave a review, why, and how to have it deleted." : "Какие данные мы собираем при оформлении заявки и отправке отзыва, зачем и как их удалить.",
  };
}
export const dynamic = "force-dynamic";

export default async function Privacy() {
  const { title, body } = renderPageBody("privacy", await getLocale());
  const en = (await getLocale()) === "en";
  return (
    <main className="shell info-wrap narrow">
      <PageHero eyebrow={en ? "Documents" : "Документы"} title={title} />
      <article className="legal">
        <PageText body={body} />
      </article>
    </main>
  );
}
