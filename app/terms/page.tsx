import type { Metadata } from "next";
import { PageText } from "@/components/page-text";
import { getLocale } from "@/lib/locale";
import { renderPageBody } from "@/lib/page-render";

export async function generateMetadata(): Promise<Metadata> {
  const en = (await getLocale()) === "en";
  return {
    title: en ? "Booking terms" : "Условия бронирования",
    description: en ? "How a tour request, payment and cancellation work." : "Как работает заявка на тур, оплата и отмена поездки.",
  };
}
export const dynamic = "force-dynamic";

export default async function Terms() {
  const { title, body } = renderPageBody("terms", await getLocale());
  return (
    <main className="shell info-page">
      <article>
        <h1>{title}</h1>
        <PageText body={body} />
      </article>
    </main>
  );
}
