import type { Metadata } from "next";
import Link from "next/link";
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
    <main className="shell info-page">
      <article>
        <h1>{title}</h1>
        <FaqText body={body} />
        <h2>{t("faq.more")}</h2>
        <p>{t("faq.moreText")}</p>
        <Link className="button" href="/contacts">{t("faq.toContacts")}</Link>
      </article>
    </main>
  );
}
