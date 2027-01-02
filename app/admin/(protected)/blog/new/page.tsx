import Link from "next/link";
import { AdminBlogForm } from "@/components/admin-blog-form";
import { requireAdmin } from "@/lib/admin-auth";

export const metadata = { title: "Новая статья" };

export default async function NewPost() {
  await requireAdmin();
  return (
    <main className="admin-page">
      <header className="admin-heading">
        <div><h1>Новая статья</h1><p><Link href="/admin/blog">Все статьи</Link></p></div>
      </header>
      <AdminBlogForm initial={{ id: null, revision: 0, values: { title: "", slug: "", summary: "", body: "", cover: "", published: false } }} />
    </main>
  );
}
