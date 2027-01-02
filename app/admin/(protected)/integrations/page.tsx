import { requireAdmin } from "@/lib/admin-auth";
import { getWebhookSettings, listIntegrationEvents } from "@/lib/integrations";
import { telegramDeliveryPaused } from "@/lib/telegram-notifications";
import { getTelegramSettings } from "@/lib/telegram-store";
import { TelegramSettingsForm } from "@/components/telegram-settings-form";
import { StorageSettingsForm } from "@/components/storage-settings-form";
import { WebhookSettingsForm } from "@/components/webhook-settings-form";
import { MailSettingsForm } from "@/components/mail-settings-form";
import { getMailSettings } from "@/lib/mail";
import { getStorageSettings } from "@/lib/storage-settings";
import { formatBookingTime } from "@/lib/admin-booking-store";
import "../settings/telegram.css";

export const metadata = { title: "Интеграции" };

export default async function IntegrationsPage() {
  await requireAdmin();
  const events = listIntegrationEvents();

  return (
    <main className="admin-page">
      <header className="admin-heading">
        <div>
          <h1>Интеграции</h1>
          <p>Подключайте и заменяйте внешние сервисы без правки кода. Ключи хранятся в зашифрованном виде и после сохранения не показываются.</p>
        </div>
      </header>
      <h2>Уведомления о заявках</h2>
      <TelegramSettingsForm settings={getTelegramSettings()} deliveryPaused={telegramDeliveryPaused} />
      <MailSettingsForm settings={getMailSettings()} />
      <WebhookSettingsForm settings={getWebhookSettings()} />
      <h2>Файлы и фото</h2>
      <StorageSettingsForm settings={getStorageSettings()} />
      <section className="admin-panel" aria-labelledby="integration-log">
        <h2 id="integration-log">Журнал почты и webhook</h2>
        {events.length ? (
          <ul>
            {events.map((event) => (
              <li key={`${event.at}-${event.message}`}>
                <time dateTime={event.at}>{formatBookingTime(event.at)}</time> · {event.integration === "mail" ? "почта" : "webhook"} · {event.ok ? "успешно" : "ошибка"} · {event.message}
              </li>
            ))}
          </ul>
        ) : <p className="admin-muted">Записей пока нет.</p>}
      </section>
    </main>
  );
}
