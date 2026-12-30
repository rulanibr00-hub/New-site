import type { Metadata } from "next";
import Link from "next/link";
import { getT } from "@/lib/locale";
import { getSiteSettings } from "@/lib/catalog-store";
import { organizationDetails } from "@/lib/organization";
import { instagramUrl, telegramUrl, whatsappUrl } from "@/lib/messengers";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("contacts.title") };
}
export const dynamic = "force-dynamic";

export default async function Contacts() {
  const { locale, t } = await getT();
  const settings = getSiteSettings();
  const { email, phone, whatsapp, telegram, instagram } = settings;
  const details = organizationDetails(settings, locale);

  return (
    <main className="shell info-page">
      <article>
        <h1>{t("contacts.title")}</h1>
        {email && <p>{t("contacts.writeUs")}<a href={"mailto:" + email}>{email}</a>.</p>}
        {phone && <p>{t("contacts.callUs")}<a href={"tel:" + phone.replace(/[^+\d]/g, "")}>{phone}</a>.</p>}
        {(whatsapp || telegram || instagram) && (
          <p className="contact-messengers">
            {t("contacts.messengers")}{" "}
            {whatsapp && <a href={whatsappUrl(whatsapp)} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
            {whatsapp && (telegram || instagram) && ", "}
            {telegram && <a href={telegramUrl(telegram)} target="_blank" rel="noopener noreferrer">Telegram</a>}
            {telegram && instagram && ", "}
            {instagram && <a href={instagramUrl(instagram)} target="_blank" rel="noopener noreferrer">Instagram</a>}
            .
          </p>
        )}
        {details.length > 0 && (
          <>
            <h2>{t("contacts.details")}</h2>
            <dl className="org-details">
              {details.map(({ label, value }) => (
                <div key={label}><dt>{label}</dt><dd style={{ whiteSpace: "pre-line" }}>{value}</dd></div>
              ))}
            </dl>
          </>
        )}
        <h2>{t("contacts.organizer")}</h2>
        <p>{t("contacts.organizerText")}</p>
        <Link className="button" href="/#tours">{t("contacts.toTours")}</Link>
      </article>
    </main>
  );
}
