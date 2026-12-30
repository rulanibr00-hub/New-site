import type { Metadata } from "next";
import { LocaleProvider } from "@/components/locale-provider";
import "./admin.css";

export const metadata: Metadata = {
  title: "Управление сайтом",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <LocaleProvider locale="ru"><div className="admin-root">{children}</div></LocaleProvider>;
}
