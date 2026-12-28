import { PageText } from "@/components/page-text";
import { renderPageBody } from "@/lib/page-render";

export const metadata = {
  title: "Условия бронирования",
  description: "Как работает заявка на тур, оплата и отмена поездки.",
};
export const dynamic = "force-dynamic";

export default function Terms() {
  const { title, body } = renderPageBody("terms");
  return (
    <main className="shell info-page">
      <article>
        <h1>{title}</h1>
        <PageText body={body} />
      </article>
    </main>
  );
}
