import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageText } from "@/components/page-text";
import { getPublishedPost } from "@/lib/blog-store";

export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bishkek" });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = getPublishedPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.summary,
    openGraph: { title: post.title, description: post.summary, type: "article" },
  };
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPublishedPost(slug);
  if (!post) return notFound();

  return (
    <main className="shell info-page">
      <article>
        <p><Link href="/blog">← Все статьи</Link></p>
        <h1>{post.title}</h1>
        {post.published_at && <time dateTime={post.published_at}>{dateFormat.format(new Date(post.published_at))}</time>}
        <PageText body={post.body} />
        <h2>Хотите поехать?</h2>
        <p>Выберите тур в каталоге или напишите организатору.</p>
        <Link className="button" href="/#tours">Смотреть туры</Link>
      </article>
    </main>
  );
}
