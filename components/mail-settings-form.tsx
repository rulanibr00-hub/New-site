"use client";

import { useActionState } from "react";
import { checkMail, updateMail } from "@/app/admin/(protected)/integrations/actions";
import type { MailSettings } from "@/lib/mail";

export function MailSettingsForm({ settings }: { settings: MailSettings }) {
  const [saved, save, saving] = useActionState(updateMail, null);
  const [tested, test, testing] = useActionState(checkMail, null);
  const busy = saving || testing;

  return (
    <details className="admin-panel" open={settings.enabled}>
      <summary>Почта: письма о заявках и клиентам</summary>
      <p className="admin-muted">
        Сайт отправляет письма через почтовый ящик по протоколу SMTP: ящик на вашем хостинге, Gmail, Яндекс или почтовый сервис.
        Вам придёт письмо о каждой новой заявке, а в карточке подтверждённой заявки появится кнопка «Отправить клиенту на почту».
        Для Gmail и Яндекса нужен пароль приложения, а не обычный пароль от аккаунта.
      </p>
      <form action={save} key={settings.revision}>
        <input type="hidden" name="revision" value={settings.revision} />
        {saved && <p className={saved.ok ? "admin-success" : "admin-error"} role={saved.ok ? "status" : "alert"}>{saved.message}</p>}
        <fieldset disabled={busy} aria-label="Параметры почты">
          <div className="admin-grid">
            <label className="admin-field">Почтовый сервер (SMTP)
              <input name="host" maxLength={253} placeholder="smtp.gmail.com" autoComplete="off" spellCheck={false} defaultValue={settings.host} />
            </label>
            <label className="admin-field">Порт
              <input name="port" type="number" min={1} max={65535} defaultValue={settings.port} />
            </label>
            <label className="admin-field">Защита соединения
              <select name="security" defaultValue={settings.security}>
                <option value="tls">SSL/TLS (обычно порт 465)</option>
                <option value="starttls">STARTTLS (обычно порт 587)</option>
              </select>
            </label>
            <label className="admin-field">Логин
              <input name="username" maxLength={200} autoComplete="off" spellCheck={false} defaultValue={settings.username} />
            </label>
            <label className="admin-field">Пароль {settings.hasPassword ? "(задан, введите новый, чтобы заменить)" : ""}
              <input name="password" type="password" maxLength={300} autoComplete="new-password" />
            </label>
            <label className="admin-field">Адрес отправителя
              <input name="fromAddress" type="email" maxLength={254} placeholder="info@example.com" defaultValue={settings.fromAddress} />
            </label>
            <label className="admin-field">Имя отправителя
              <input name="fromName" maxLength={80} placeholder="Тоо Туры" defaultValue={settings.fromName} />
            </label>
            <label className="admin-field">Куда присылать новые заявки
              <input name="notifyTo" type="email" maxLength={254} placeholder="manager@example.com" defaultValue={settings.notifyTo} />
            </label>
          </div>
          <label className="admin-field admin-checkbox"><input type="checkbox" name="enabled" defaultChecked={settings.enabled} /> Отправлять письма</label>
          {settings.hasPassword && (
            <label className="admin-field admin-checkbox"><input type="checkbox" name="clearPassword" /> Удалить сохранённый пароль</label>
          )}
        </fieldset>
        <div className="admin-actions">
          <button className="admin-button" type="submit" disabled={busy}>{saving ? "Сохраняем…" : "Сохранить"}</button>
        </div>
      </form>
      <form action={test} className="admin-actions">
        <button className="admin-secondary" type="submit" disabled={busy || !settings.enabled}>{testing ? "Отправляем…" : "Отправить тестовое письмо"}</button>
        {tested && <span className={tested.ok ? "admin-success" : "admin-error"} role="status">{tested.message}</span>}
      </form>
    </details>
  );
}
