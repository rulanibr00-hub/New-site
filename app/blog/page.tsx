import type { Metadata } from "next";
import Link from "next/link";
import { listPublishedPosts } from "@/lib/blog-store";
import { getT } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("blog.title"), description: t("blog.description") };
}
export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bishkek" });

export default async function Blog() {
  const { locale, t } = await getT();
  const posts = listPublishedPosts();
  return (
    <main className="shell info-page">
      <h1>{t("blog.title")}</h1>
      {locale === "en" && posts.length > 0 && <p>{t("blog.ruOnly")}</p>}
      {posts.length ? (
        <div className="blog-list">
          {posts.map((post) => (
            <article key={post.id}>
              {post.cover && <Link href={`/blog/${post.slug}`} tabIndex={-1} aria-hidden="true"><img className="blog-cover" src={post.cover} alt="" loading="lazy" /></Link>}
              <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
              {post.published_at && <time dateTime={post.published_at}>{dateFormat.format(new Date(post.published_at))}</time>}
              <p>{post.summary}</p>
            </article>
          ))}
        </div>
      ) : <p>{t("blog.soon")}</p>}
    </main>
  );
}
