import { ArrowRight, Calculator, ListChecks, MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getT } from "@/lib/locale";
import { localizeTour } from "@/lib/tours";
import { getPublishedTour, getSiteSettings } from "@/lib/catalog-store";
import { defaultAboutImage } from "@/lib/site";
import "./about.css";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t("about.title") };
}

const tripDetails = [
  { icon: MapPin, title: "about.meetingTitle", description: "about.meetingText" },
  { icon: ListChecks, title: "about.programTitle", description: "about.programText" },
  { icon: Calculator, title: "about.priceTitle", description: "about.priceText" },
] as const;

export default async function About() {
  await connection();
  const { locale, t } = await getT();
  const { name, about, aboutImage, aboutImageCaption } = getSiteSettings();
  const cover = aboutImage || defaultAboutImage;
  const caption = aboutImageCaption || (aboutImage ? "" : t("about.caption"));
  const published = getPublishedTour("ala-archa", { includeRouteTrack: false });
  const example = published && localizeTour(published, locale);
  const paragraphs = about.trim().split(/\n\s*\n/).filter(Boolean);

  return (
    <main className="shell about-page">
      <section className="about-hero" aria-labelledby="about-heading">
        <div className="about-hero__copy">
          <h1 id="about-heading"><span>{t("about.heroTitle")}</span> «{name}»</h1>
          <p>{t("about.heroText")}</p>
        </div>
        <figure className="about-hero__figure">
          <div className="about-hero__image">
            <Image
              src={cover}
              alt={aboutImage ? "" : t("about.imageAlt")}
              fill
              sizes="(max-width: 780px) calc(100vw - 32px), (max-width: 1368px) 55vw, 735px"
              fetchPriority="high"
              unoptimized={cover.startsWith("/media/")}
            />
          </div>
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      </section>

      {paragraphs.length > 0 && (
        <section className="about-story" aria-labelledby="about-story-heading">
          <div className="about-story__copy">
            <h2 id="about-story-heading">{t("about.do")}</h2>
            {paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
          <div className="about-story__image">
            <Image
              src="/tours/ala-archa-trail.webp"
              alt={t("about.trailAlt")}
              fill
              sizes="(max-width: 780px) calc(100vw - 32px), (max-width: 1368px) 40vw, 550px"
            />
          </div>
        </section>
      )}

      <section className="about-details" aria-labelledby="about-details-heading">
        <h2 id="about-details-heading">{t("about.before")}</h2>
        <ul className="about-details__list">
          {tripDetails.map(({ icon: Icon, title, description }) => (
            <li key={title} className="about-details__item">
              <span className="about-details__icon"><Icon aria-hidden="true" size={23} /></span>
              <h3>{t(title)}</h3>
              <p>{t(description)}</p>
            </li>
          ))}
        </ul>
        {example && (
          <Link className="about-link" href={"/tours/" + example.slug}>
            {t("about.example", { title: example.title })} <ArrowRight aria-hidden="true" size={18} />
          </Link>
        )}
      </section>

      <div className="about-actions">
        <p>{t("about.after")}</p>
        <div className="about-actions__links">
          <Link className="button" href="/#tours">{t("about.choose")} <ArrowRight aria-hidden="true" size={18} /></Link>
          <Link className="about-link" href="/contacts">{t("about.contact")}</Link>
        </div>
      </div>
    </main>
  );
}
