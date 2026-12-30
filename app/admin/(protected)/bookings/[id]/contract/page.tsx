import Link from "next/link";
import { notFound } from "next/navigation";
import { PageText } from "@/components/page-text";
import { PrintButton } from "@/components/print-button";
import { getBooking, isBookingId } from "@/lib/admin-booking-store";
import { requireAdmin } from "@/lib/admin-auth";
import { renderBookingText } from "@/lib/page-render";

export const metadata = { title: "Договор" };

export default async function BookingContract({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isBookingId(id)) return notFound();
  const booking = getBooking(id);
  if (!booking) return notFound();
  const { body } = renderBookingText("contract", booking);

  return (
    <main className="admin-page contract-page">
      <div className="no-print">
        <Link className="admin-back-link" href={`/admin/bookings/${id}`}>К заявке</Link>
        <p className="admin-muted">
          Это образец. Перед использованием покажите шаблон юристу и при необходимости измените его в разделе «Тексты».
          Пустые данные организации заполняются в «Настройках сайта».
        </p>
        <div className="admin-actions"><PrintButton /></div>
      </div>
      <article className="contract-text"><PageText body={body} /></article>
    </main>
  );
}
