import Link from "next/link";
import { Compass } from "lucide-react";
import { EmptyState } from "@/components/page-hero";
import { getT } from "@/lib/locale";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <main className="shell info-wrap narrow">
      <EmptyState icon={<Compass size={34} />} title={t("notfound.title")}>
        <p className="page-hero__eyebrow">{t("notfound.eyebrow")}</p>
        <p>{t("notfound.text")}</p>
        <div className="empty-state__actions">
          <Link className="button" href="/#tours">{t("notfound.link")}</Link>
          <Link className="button-secondary" href="/contacts">{t("notfound.contacts")}</Link>
        </div>
      </EmptyState>
    </main>
  );
}
