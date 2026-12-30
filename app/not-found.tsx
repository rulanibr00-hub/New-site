import Link from "next/link";
import { getT } from "@/lib/locale";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <main className="shell info-page">
      <article>
        <h1>{t("notfound.title")}</h1>
        <p>{t("notfound.text")}</p>
        <Link className="button" href="/#tours">{t("notfound.link")}</Link>
      </article>
    </main>
  );
}
