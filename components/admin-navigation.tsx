"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, CalendarCheck2, FileText, Map, Newspaper, Plug, Settings, Star } from "lucide-react";

const sections = [
  { href: "/admin/tours", text: "Туры", Icon: Map },
  { href: "/admin/bookings", text: "Заявки", Icon: CalendarCheck2 },
  { href: "/admin/reviews", text: "Отзывы", Icon: Star },
  { href: "/admin/integrations", text: "Интеграции", Icon: Plug },
  { href: "/admin/blog", text: "Блог", Icon: Newspaper },
  { href: "/admin/stats", text: "Статистика", Icon: Activity },
  { href: "/admin/pages", text: "Тексты", Icon: FileText },
  { href: "/admin/settings", text: "Настройки сайта", Icon: Settings },
];

export function AdminNavigation() {
  const path = usePathname();

  return (
    <nav className="admin-navigation" aria-label="Управление сайтом">
      {sections.map(({ href, text, Icon }) => {
        const current = path === href || path.startsWith(href + "/");
        return (
          <Link key={href} href={href} aria-current={current ? "page" : undefined}>
            <Icon aria-hidden="true" size={19} />
            <span>{text}</span>
          </Link>
        );
      })}
    </nav>
  );
}
