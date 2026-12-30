import Link from "next/link";
import { listPublishedTours } from "../lib/catalog-store";
import { instagramUrl, telegramUrl, whatsappUrl } from "../lib/messengers";
import { parseBlocks, type PageBlock } from "../lib/page-content";
import { renderPageBody } from "../lib/page-render";
import { listLatestReviews } from "../lib/review-store";
import { getSiteSettings } from "../lib/catalog-store";
import { intlTag, translator, type Locale } from "../lib/i18n";
import { localizeTour } from "../lib/tours";

type Card = { title: string; text: string };

// First heading is the section title, every following heading is a card.
function cards(body: string): { title: string; items: Card[]; intro: string } {
  let title = "";
  let intro = "";
  const items: Card[] = [];
  for (const block of parseBlocks(body) as PageBlock[]) {
    if (block.type === "heading") {
      if (block.level === 1) title = block.text;
      else items.push({ title: block.text, text: "" });
    } else if (items.length) {
      const last = items[items.length - 1];
      const text = block.type === "list" ? block.items.join("\n") : block.text;
      last.text = last.text ? `${last.text}\n${text}` : text;
    } else {
      intro = intro ? `${intro}\n${block.type === "list" ? block.items.join("\n") : block.text}` : block.type === "list" ? block.items.join("\n") : block.text;
    }
  }
  return { title, items, intro };
}

export function HomeSections({ locale = "ru" }: { locale?: Locale }) {
  const t = translator(locale);
  const dateFormat = new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "long", timeZone: "Asia/Bishkek" });
  const settings = getSiteSettings();
  const steps = cards(renderPageBody("homeSteps", locale).body);
  const why = cards(renderPageBody("homeWhy", locale).body);
  const help = cards(renderPageBody("homeHelp", locale).body);
  const titles = new Map(listPublishedTours().map((tour) => [tour.slug, localizeTour(tour, locale).title]));
  const reviews = listLatestReviews(3).filter((review) => titles.has(review.tour_slug));
  const { whatsapp, telegram, instagram } = settings;

  return (
    <>
      {steps.items.length > 0 && (
        <section className="shell home-section" aria-labelledby="home-steps-title">
          <h2 id="home-steps-title">{steps.title}</h2>
          <ol className="home-cards">
            {steps.items.map((card) => (
              <li key={card.title}><h3>{card.title}</h3><p style={{ whiteSpace: "pre-line" }}>{card.text}</p></li>
            ))}
          </ol>
        </section>
      )}
      {why.items.length > 0 && (
        <section className="shell home-section" aria-labelledby="home-why-title">
          <h2 id="home-why-title">{why.title}</h2>
          <ul className="home-cards">
            {why.items.map((card) => (
              <li key={card.title}><h3>{card.title}</h3><p style={{ whiteSpace: "pre-line" }}>{card.text}</p></li>
            ))}
          </ul>
        </section>
      )}
      {reviews.length > 0 && (
        <section className="shell home-section" aria-labelledby="home-reviews-title">
          <h2 id="home-reviews-title">{t("home.reviews")}</h2>
          <ul className="home-cards">
            {reviews.map((review) => (
              <li key={review.id}>
                <p className="home-review-stars" role="img" aria-label={t("tour.reviewAria", { n: review.rating })}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</p>
                <p style={{ whiteSpace: "pre-line" }}>{review.body.length > 220 ? `${review.body.slice(0, 220).trimEnd()}…` : review.body}</p>
                <p className="home-review-meta">
                  <strong>{review.author}</strong>
                  {review.verified === 1 && ` · ${t("home.verified")}`}
                  {" · "}<Link href={`/tours/${review.tour_slug}`}>{titles.get(review.tour_slug)}</Link>
                  {" · "}<time dateTime={review.created_at}>{dateFormat.format(new Date(review.created_at))}</time>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {help.title && (
        <section className="shell home-section home-help" aria-labelledby="home-help-title">
          <h2 id="home-help-title">{help.title}</h2>
          {help.intro && <p style={{ whiteSpace: "pre-line" }}>{help.intro}</p>}
          <div className="home-help-actions">
            {whatsapp && <a className="button" href={whatsappUrl(whatsapp, t("home.helpMessage"))} target="_blank" rel="noopener noreferrer">{t("home.writeWhatsapp")}</a>}
            {telegram && <a className="button" href={telegramUrl(telegram, t("home.helpMessage"))} target="_blank" rel="noopener noreferrer">{t("home.writeTelegram")}</a>}
            {instagram && <a className="button" href={instagramUrl(instagram)} target="_blank" rel="noopener noreferrer">Instagram</a>}
            {!whatsapp && !telegram && <Link className="button" href="/contacts">{t("home.contacts")}</Link>}
          </div>
        </section>
      )}
    </>
  );
}
