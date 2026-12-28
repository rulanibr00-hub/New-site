import Link from "next/link";
import { FaqText } from "@/components/page-text";
import { renderPageBody } from "@/lib/page-render";

export const metadata = {
  title: "Вопросы и ответы",
  description: "Как оформить заявку, как считается стоимость и что делать, если нужна помощь организатора.",
};
export const dynamic = "force-dynamic";

export default function Faq() {
  const { title, body } = renderPageBody("faq");
  return (
    <main className="shell info-page">
      <article>
        <h1>{title}</h1>
        <FaqText body={body} />
        <h2>Остались вопросы?</h2>
        <p>Напишите или позвоните организатору, контакты есть на странице «Контакты».</p>
        <Link className="button" href="/contacts">Перейти к контактам</Link>
      </article>
    </main>
  );
}
