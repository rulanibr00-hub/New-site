import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageForm } from "@/components/admin-page-form";
import { requireAdmin } from "@/lib/admin-auth";
import { isPageSlug } from "@/lib/page-content";
import { getPageText } from "@/lib/page-store";

export const metadata = { title: "Изменить текст" };

export default async function EditPageText({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  const { slug } = await params;
  if (!isPageSlug(slug)) return notFound();
  const page = getPageText(slug);

  return (
    <main className="admin-page">
      <header className="admin-heading">
        <div>
          <h1>{page.title}</h1>
          <p><Link href="/admin/pages">Все тексты</Link></p>
        </div>
      </header>
      <AdminPageForm slug={slug} body={page.body} revision={page.revision} custom={page.custom} />
    </main>
  );
}
