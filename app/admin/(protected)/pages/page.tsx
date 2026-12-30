import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { editablePages, internalPages, type PageSlug } from "@/lib/page-content";
import { getPageText } from "@/lib/page-store";

export const metadata = { title: "Тексты страниц" };

export default async function PageTexts() {
  await requireAdmin();
  const slugs = Object.keys(editablePages) as PageSlug[];

  return (
    <main className="admin-page">
      <header className="admin-heading">
        <div>
          <h1>Тексты страниц</h1>
          <p>Здесь можно изменить тексты страниц сайта, блоки главной, сообщение клиенту и образец договора.</p>
        </div>
      </header>
      {slugs.map((slug) => {
        const page = getPageText(slug);
        return (
          <article className="admin-panel" key={slug}>
            <h2>{page.title}</h2>
            <p className="admin-muted">
              {page.custom ? "Текст изменён вами." : "Используется исходный текст."}
              {internalPages.includes(slug) ? " Используется в карточке заявки." : ` Страница на сайте: ${editablePages[slug].path}`}
            </p>
            <div className="admin-actions">
              <Link className="admin-button" href={`/admin/pages/${slug}`}>Изменить текст</Link>
              {!internalPages.includes(slug) && (
                <Link className="admin-secondary" href={editablePages[slug].path} target="_blank">Открыть на сайте</Link>
              )}
            </div>
          </article>
        );
      })}
    </main>
  );
}
