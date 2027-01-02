import type { ReactNode } from "react";

// A shared heading block for the information pages (contacts, FAQ, blog, legal texts).
export function PageHero({ eyebrow, title, lede }: { eyebrow?: string; title: string; lede?: ReactNode }) {
  return (
    <header className="page-hero">
      {eyebrow && <p className="page-hero__eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {lede && <p className="page-hero__lede">{lede}</p>}
    </header>
  );
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <section className="empty-state">
      <span className="empty-state__icon" aria-hidden="true">{icon}</span>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
