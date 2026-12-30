import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { listAllPosts } from "@/lib/blog-store";
import { formatBookingTime } from "@/lib/admin-booking-store";
import { storageErrorCode } from "@/lib/storage.mjs";

export const metadata = { title: "Блог" };

export default async function AdminBlog() {
  await requireAdmin();
  let posts: ReturnType<typeof listAllPosts> | undefined;
  try {
    posts = listAllPosts();
  } catch (error) {
    console.error("Не удалось прочитать статьи.", storageErrorCode(error));
  }

  return (
    <main className="admin-page">
      <header className="admin-heading">
        <h1>Блог</h1>
        <Link className="admin-button" href="/admin/blog/new">Новая статья</Link>
      </header>
      {!posts ? (
        <p className="admin-error" role="alert">Не удалось загрузить статьи. Обновите страницу.</p>
      ) : posts.length ? posts.map((post) => (
        <article className="admin-panel" key={post.id}>
          <h2><Link href={`/admin/blog/${post.id}`}>{post.title}</Link></h2>
          <p className="admin-muted">
            {post.published ? "Опубликована" : "Черновик"} · изменена <time dateTime={post.updated_at}>{formatBookingTime(post.updated_at)}</time>
            {post.published && <> · <Link href={`/blog/${post.slug}`} target="_blank">Открыть на сайте</Link></>}
          </p>
        </article>
      )) : <p className="admin-muted">Статей пока нет. Напишите первую: она поможет людям находить сайт через поиск.</p>}
    </main>
  );
}
