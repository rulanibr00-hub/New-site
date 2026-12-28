import { PageText } from "@/components/page-text";
import { renderPageBody } from "@/lib/page-render";

export const metadata = {
  title: "Политика конфиденциальности",
  description: "Какие данные мы собираем при оформлении заявки и отправке отзыва, зачем и как их удалить.",
};
export const dynamic = "force-dynamic";

export default function Privacy() {
  const { title, body } = renderPageBody("privacy");
  return (
    <main className="shell info-page">
      <article>
        <h1>{title}</h1>
        <PageText body={body} />
      </article>
    </main>
  );
}
