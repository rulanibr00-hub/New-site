import { getT } from "@/lib/locale";

export default async function Loading() {
  const { t } = await getT();
  return (
    <main className="shell info-wrap" aria-busy="true">
      <p role="status" className="page-hero__lede">{t("loading")}</p>
    </main>
  );
}
