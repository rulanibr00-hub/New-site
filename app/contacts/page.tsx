import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Camera, Clock, Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import type { ReactNode } from "react";
import { PageHero } from "@/components/page-hero";
import { getT } from "@/lib/locale";
import { getSiteSettings } from "@/lib/catalog-store";
import { organizationDetails } from "@/lib/organization";
import { translate } from "@/lib/i18n";
import { instagramUrl, telegramUrl, whatsappUrl } from "@/lib/messengers";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("contacts.title"), description: t("contacts.lede") };
}
export const dynamic = "force-dynamic";

type Card = { key: string; icon: ReactNode; label: string; value: string; action?: string; href?: string; external?: boolean };

export default async function Contacts() {
  const { locale, t } = await getT();
  const settings = getSiteSettings();
  const { email, phone, whatsapp, telegram, instagram, workHours, address } = settings;
  const addressLabel = translate(locale, "org.address");
  const details = organizationDetails(settings, locale).filter(({ label }) => label !== addressLabel);

  const cards: Card[] = [];
  if (phone) cards.push({ key: "phone", icon: <Phone size={22} />, label: t("contacts.phone"), value: phone, action: t("contacts.call"), href: "tel:" + phone.replace(/[^+\d]/g, "") });
  if (whatsapp) cards.push({ key: "whatsapp", icon: <MessageCircle size={22} />, label: "WhatsApp", value: whatsapp, action: t("contacts.write"), href: whatsappUrl(whatsapp), external: true });
  if (telegram) cards.push({ key: "telegram", icon: <Send size={22} />, label: "Telegram", value: "@" + telegram, action: t("contacts.write"), href: telegramUrl(telegram), external: true });
  if (instagram) cards.push({ key: "instagram", icon: <Camera size={22} />, label: "Instagram", value: "@" + instagram, action: t("contacts.write"), href: instagramUrl(instagram), external: true });
  if (email) cards.push({ key: "email", icon: <Mail size={22} />, label: t("contacts.email"), value: email, action: t("contacts.write"), href: "mailto:" + email });
  if (address) cards.push({ key: "address", icon: <MapPin size={22} />, label: t("contacts.address"), value: address, action: t("contacts.openMap"), href: "https://www.openstreetmap.org/search?query=" + encodeURIComponent(address.replace(/\n/g, ", ")), external: true });
  if (workHours) cards.push({ key: "hours", icon: <Clock size={22} />, label: t("contacts.hours"), value: workHours });

  const steps = [1, 2, 3] as const;

  return (
    <main className="shell info-wrap">
      <PageHero eyebrow={t("contacts.eyebrow")} title={t("contacts.title")} lede={t("contacts.lede")} />

      {cards.length > 0 && (
        <ul className="contact-cards">
          {cards.map(({ key, icon, label, value, action, href, external }) => {
            const inner = (
              <>
                <span className="contact-card__icon" aria-hidden="true">{icon}</span>
                <span className="contact-card__label">{label}</span>
                <span className="contact-card__value">{value}</span>
                {action ? <span className="contact-card__action">{action} <ArrowRight size={16} aria-hidden="true" /></span> : <span />}
              </>
            );
            return (
              <li key={key}>
                {href
                  ? <a className="contact-card" href={href} {...(external && { target: "_blank", rel: "noopener noreferrer" })}>{inner}</a>
                  : <div className="contact-card">{inner}</div>}
              </li>
            );
          })}
        </ul>
      )}

      <section className="cta-panel" aria-labelledby="fast-heading">
        <h2 id="fast-heading">{t("contacts.fast")}</h2>
        <p>{t("contacts.fastText")}</p>
        <Link className="button" href="/#tours">{t("contacts.toTours")} <ArrowRight size={18} aria-hidden="true" /></Link>
      </section>

      <section className="info-section" aria-labelledby="how-heading">
        <h2 id="how-heading">{t("contacts.how")}</h2>
        <ol className="steps">
          {steps.map((step) => (
            <li key={step}>
              <h3>{t(`contacts.step${step}`)}</h3>
              <p>{t(`contacts.step${step}Text`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {details.length > 0 && (
        <section className="info-section" aria-labelledby="details-heading">
          <h2 id="details-heading">{t("contacts.details")}</h2>
          <div className="details-card">
            <dl>
              {details.map(({ label, value }) => (
                <div key={label}><dt>{label}</dt><dd style={{ whiteSpace: "pre-line" }}>{value}</dd></div>
              ))}
            </dl>
          </div>
        </section>
      )}
    </main>
  );
}
