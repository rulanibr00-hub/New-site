import { getT } from "@/lib/locale";

export default async function Loading() {
  const { t } = await getT();
  return (
    <main className="shell info-page" aria-busy="true">
      <p role="status">{t("loading")}</p>
    </main>
  );
}
