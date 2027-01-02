import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminBlogForm } from "@/components/admin-blog-form";
import { requireAdmin } from "@/lib/admin-auth";
import { getPostById } from "@/lib/blog-store";
import { removeBlogPost } from "../actions";

export const metadata = { title: "Изменить статью" };

export default async function EditPost({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const query = await searchParams;
  const post = getPostById(Number(id));
  if (!post) return notFound();

  return (
    <main className="admin-page">
      <header className="admin-heading">
        <div><h1>{post.title}</h1><p><Link href="/admin/blog">Все статьи</Link></p></div>
      </header>
      <AdminBlogForm
        created={query.created === "1"}
        initial={{
          id: post.id, revision: post.revision,
          values: { title: post.title, slug: post.slug, summary: post.summary, body: post.body, cover: post.cover, published: post.published },
        }}
      />
      <form action={removeBlogPost} className="admin-actions">
        <input type="hidden" name="id" value={post.id} />
        <button className="admin-secondary" type="submit">Удалить статью</button>
      </form>
    </main>
  );
}
