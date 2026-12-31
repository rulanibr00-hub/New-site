"use client";

import { useActionState } from "react";
import { checkWebhook, updateWebhook } from "@/app/admin/(protected)/integrations/actions";
import type { WebhookSettings } from "@/lib/integrations";

export function WebhookSettingsForm({ settings }: { settings: WebhookSettings }) {
  const [saved, save, saving] = useActionState(updateWebhook, null);
  const [tested, test, testing] = useActionState(checkWebhook, null);
  const current = saved?.ok ? { ...settings, ...saved } : settings;
  const busy = saving || testing;

  return (
    <details className="admin-panel" open={settings.enabled}>
      <summary>Webhook: передача заявок во внешний сервис</summary>
      <p className="admin-muted">
        Каждая новая заявка отправляется на ваш адрес в формате JSON. Так можно подключить Make, Zapier, n8n, CRM или таблицу.
        Если задан секрет, запрос подписывается заголовком X-Signature (HMAC SHA-256 от тела запроса).
      </p>
      <form action={save} key={current.revision}>
        <input type="hidden" name="revision" value={current.revision} />
        {saved && <p className={saved.ok ? "admin-success" : "admin-error"} role={saved.ok ? "status" : "alert"}>{saved.message}</p>}
        <fieldset disabled={busy} aria-label="Параметры webhook">
          <div className="admin-grid">
            <label className="admin-field">Адрес (https)
              <input name="url" type="url" maxLength={500} placeholder="https://example.com/hook" autoComplete="off" spellCheck={false} defaultValue={current.url} />
            </label>
            <label className="admin-field">Секрет подписи {current.hasSecret ? "(задан, введите новый, чтобы заменить)" : "(необязательно)"}
              <input name="secret" type="password" maxLength={200} autoComplete="new-password" />
            </label>
          </div>
          <label className="admin-field admin-checkbox"><input type="checkbox" name="enabled" defaultChecked={current.enabled} /> Отправлять заявки</label>
          {current.hasSecret && (
            <label className="admin-field admin-checkbox"><input type="checkbox" name="clearSecret" /> Удалить сохранённый секрет</label>
          )}
        </fieldset>
        <div className="admin-actions">
          <button className="admin-button" type="submit" disabled={busy}>{saving ? "Сохраняем…" : "Сохранить"}</button>
        </div>
      </form>
      <form action={test} className="admin-actions">
        <button className="admin-secondary" type="submit" disabled={busy || !current.url}>{testing ? "Проверяем…" : "Проверить подключение"}</button>
        {tested && <span className={tested.ok ? "admin-success" : "admin-error"} role="status">{tested.message}</span>}
      </form>
    </details>
  );
}
