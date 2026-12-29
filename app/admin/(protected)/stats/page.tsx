import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { readStats } from "@/lib/stats-store";
import { storageErrorCode } from "@/lib/storage.mjs";

export const metadata = { title: "Статистика" };

const periods = [7, 30, 90] as const;

function percent(part: number, whole: number) {
  return whole > 0 ? `${Math.round((part / whole) * 1000) / 10}%` : "—";
}

export default async function Stats({ searchParams }: { searchParams: Promise<{ days?: string | string[] }> }) {
  await requireAdmin();
  const query = await searchParams;
  const requested = Number(Array.isArray(query.days) ? query.days[0] : query.days);
  const days = (periods as readonly number[]).includes(requested) ? requested : 30;
  let stats: ReturnType<typeof readStats> | undefined;

  try {
    stats = readStats(days);
  } catch (error) {
    console.error("Не удалось прочитать статистику.", storageErrorCode(error));
  }

  return (
    <main className="admin-page">
      <header className="admin-heading">
        <div>
          <h1>Статистика</h1>
          <p>Посещения считаются без cookie и IP-адресов. Показаны данные за последние {days} дн.</p>
        </div>
      </header>
      <nav className="admin-actions admin-booking-filters" aria-label="Период">
        {periods.map((period) => (
          <Link key={period} aria-current={period === days ? "page" : undefined}
            className={period === days ? "admin-button" : "admin-secondary"} href={`/admin/stats?days=${period}`}>
            {period} дней
          </Link>
        ))}
      </nav>
      {!stats ? (
        <p className="admin-error" role="alert">Не удалось загрузить статистику. Обновите страницу.</p>
      ) : (
        <>
          <section className="admin-panel" aria-label="Итоги">
            <h2>Итоги</h2>
            <p>Визиты: <strong>{stats.totals.sessions}</strong>. Просмотры страниц: <strong>{stats.totals.views}</strong>. Заявки: <strong>{stats.bookings}</strong>. Из визитов в заявки: <strong>{percent(stats.bookings, stats.totals.sessions)}</strong>.</p>
            <p className="admin-muted">Визит считается один раз за сеанс в браузере. Заявки без источника (отправленные до включения счётчика) сюда не попадают.</p>
          </section>
          <section className="admin-panel" aria-label="Источники">
            <h2>Откуда приходят гости</h2>
            {stats.sources.length ? (
              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead><tr><th>Источник</th><th>Визиты</th><th>Просмотры</th><th>Заявки</th><th>Конверсия</th></tr></thead>
                  <tbody>
                    {stats.sources.map((row) => (
                      <tr key={row.source}>
                        <td>{row.source === "direct" ? "Напрямую или не определён" : row.source}</td>
                        <td>{row.sessions}</td><td>{row.views}</td><td>{row.bookings}</td><td>{percent(row.bookings, row.sessions)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p>Данных пока нет. Они появятся после первых посещений.</p>}
            <p className="admin-muted">Чтобы отличать свои публикации, добавляйте к ссылкам метку, например <code>?utm_source=instagram</code> или <code>?utm_source=telegram</code>.</p>
          </section>
          <section className="admin-panel" aria-label="Страницы">
            <h2>Популярные страницы</h2>
            {stats.pages.length ? (
              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead><tr><th>Страница</th><th>Просмотры</th></tr></thead>
                  <tbody>{stats.pages.map((row) => <tr key={row.path}><td>{row.path}</td><td>{row.views}</td></tr>)}</tbody>
                </table>
              </div>
            ) : <p>Данных пока нет.</p>}
          </section>
        </>
      )}
    </main>
  );
}
