import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageText } from "@/components/page-text";
import { getPublishedPost } from "@/lib/blog-store";
import { getT } from "@/lib/locale";

export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bishkek" });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPublishedPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.summary,
    openGraph: { title: post.title, description: post.summary, type: "article", ...(post.cover && { images: [{ url: post.cover }] }) },
  };
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPublishedPost(slug);
  if (!post) return notFound();
  const { t } = await getT();

  return (
    <main className="shell info-wrap narrow">
      <article className="article">
        <Link className="article__back" href="/blog">{t("blog.all")}</Link>
        <h1>{post.title}</h1>
        {post.published_at && <time dateTime={post.published_at}>{dateFormat.format(new Date(post.published_at))}</time>}
        {post.cover && <img className="blog-cover" src={post.cover} alt={post.title} />}
        <div className="article-body"><PageText body={post.body} /></div>
      </article>
      <section className="cta-panel" aria-labelledby="want-heading">
        <h2 id="want-heading">{t("blog.want")}</h2>
        <p>{t("blog.wantText")}</p>
        <Link className="button" href="/#tours">{t("blog.see")}</Link>
      </section>
    </main>
  );
}
