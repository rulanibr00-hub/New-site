import type { Metadata } from "next";
import Link from "next/link";
import { Newspaper } from "lucide-react";
import { EmptyState, PageHero } from "@/components/page-hero";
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
    <main className="shell info-wrap">
      <PageHero eyebrow={t("page.eyebrowBlog")} title={t("blog.title")} lede={t("blog.description")} />
      {locale === "en" && posts.length > 0 && <p className="admin-muted">{t("blog.ruOnly")}</p>}
      {posts.length ? (
        <div className="post-grid">
          {posts.map((post) => (
            <article className="post-card" key={post.id}>
              {post.cover
                ? <img className="post-card__cover" src={post.cover} alt="" loading="lazy" />
                : <div className="post-card__placeholder" aria-hidden="true"><Newspaper size={36} /></div>}
              <div className="post-card__body">
                {post.published_at && <time dateTime={post.published_at}>{dateFormat.format(new Date(post.published_at))}</time>}
                <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
                <p>{post.summary}</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Newspaper size={32} />} title={t("blog.emptyTitle")}>
          <p>{t("blog.emptyText")}</p>
          <div className="empty-state__actions">
            <Link className="button" href="/#tours">{t("notfound.link")}</Link>
          </div>
        </EmptyState>
      )}
    </main>
  );
}
