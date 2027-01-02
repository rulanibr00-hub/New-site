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
    <main className="shell info-page">
      <article>
        <p><Link href="/blog">{t("blog.all")}</Link></p>
        <h1>{post.title}</h1>
        {post.cover && <img className="blog-cover" src={post.cover} alt={post.title} />}
        {post.published_at && <time dateTime={post.published_at}>{dateFormat.format(new Date(post.published_at))}</time>}
        <PageText body={post.body} />
        <h2>{t("blog.want")}</h2>
        <p>{t("blog.wantText")}</p>
        <Link className="button" href="/#tours">{t("blog.see")}</Link>
      </article>
    </main>
  );
}
