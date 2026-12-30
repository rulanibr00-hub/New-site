import Link from "next/link";
import { listPublishedPosts } from "@/lib/blog-store";

export const metadata = {
  title: "Блог",
  description: "Советы путешественникам: маршруты, сезоны, что взять с собой и как подготовиться к поездке по Кыргызстану.",
};
export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bishkek" });

export default function Blog() {
  const posts = listPublishedPosts();
  return (
    <main className="shell info-page">
      <h1>Блог</h1>
      {posts.length ? (
        <div className="blog-list">
          {posts.map((post) => (
            <article key={post.id}>
              <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
              {post.published_at && <time dateTime={post.published_at}>{dateFormat.format(new Date(post.published_at))}</time>}
              <p>{post.summary}</p>
            </article>
          ))}
        </div>
      ) : <p>Статьи скоро появятся.</p>}
    </main>
  );
}
