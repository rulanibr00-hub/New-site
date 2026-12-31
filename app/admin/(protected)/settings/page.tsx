import { requireAdmin } from "@/lib/admin-auth";
import { getSiteSettings } from "@/lib/catalog-store";
import Link from "next/link";
import { SiteSettingsForm } from "@/components/site-settings-form";

export const metadata = { title: "Настройки сайта" };

export default async function SiteSettingsPage() {
  await requireAdmin();

  return (
    <main className="admin-page">
      <header className="admin-heading">
        <div>
          <h1>Настройки сайта</h1>
          <p>Изменения появятся на публичных страницах после сохранения.</p>
        </div>
      </header>
      <SiteSettingsForm settings={getSiteSettings()} />
      <p className="admin-muted">Уведомления Telegram и webhook перенесены в раздел <Link href="/admin/integrations">«Интеграции»</Link>.</p>
    </main>
  );
}
