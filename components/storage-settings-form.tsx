"use client";

import { useActionState, useState } from "react";
import { checkStorage, updateStorage } from "@/app/admin/(protected)/integrations/actions";
import type { StorageSettings } from "@/lib/storage-settings";

export function StorageSettingsForm({ settings }: { settings: StorageSettings }) {
  const [saved, save, saving] = useActionState(updateStorage, null);
  const [tested, test, testing] = useActionState(checkStorage, null);
  const [provider, setProvider] = useState(settings.provider);
  const busy = saving || testing;

  return (
    <details className="admin-panel" open={settings.provider === "s3"}>
      <summary>Файлы: где хранить фото туров</summary>
      <p className="admin-muted">
        По умолчанию фото лежат на диске сервера. Если хостинг стирает диск при перезапуске или нужна быстрая отдача,
        подключите S3-совместимое хранилище: Cloudflare R2, Amazon S3, Backblaze B2, MinIO.
        Перед включением сайт проверит подключение. Ранее загруженные фото остаются на месте и продолжают открываться.
      </p>
      <form action={save} key={settings.revision}>
        <input type="hidden" name="revision" value={settings.revision} />
        {saved && <p className={saved.ok ? "admin-success" : "admin-error"} role={saved.ok ? "status" : "alert"}>{saved.message}</p>}
        <fieldset disabled={busy} aria-label="Параметры хранилища">
          <label className="admin-field">Куда сохранять новые фото
            <select name="provider" value={provider} onChange={(event) => setProvider(event.target.value as "local" | "s3")}>
              <option value="local">Диск сервера</option>
              <option value="s3">Облачное хранилище (S3)</option>
            </select>
          </label>
          <div className="admin-grid">
            <label className="admin-field">Адрес (endpoint)
              <input name="endpoint" type="url" maxLength={300} placeholder="https://<id>.r2.cloudflarestorage.com" autoComplete="off" spellCheck={false} defaultValue={settings.endpoint} />
            </label>
            <label className="admin-field">Бакет
              <input name="bucket" maxLength={63} placeholder="tour-photos" autoComplete="off" spellCheck={false} defaultValue={settings.bucket} />
            </label>
            <label className="admin-field">Регион
              <input name="region" maxLength={30} placeholder="auto" autoComplete="off" spellCheck={false} defaultValue={settings.region} />
            </label>
            <label className="admin-field">Ключ доступа (Access key)
              <input name="accessKey" maxLength={128} autoComplete="off" spellCheck={false} defaultValue={settings.accessKey} />
            </label>
            <label className="admin-field">Секретный ключ {settings.hasSecret ? "(задан, введите новый, чтобы заменить)" : ""}
              <input name="secretKey" type="password" maxLength={200} autoComplete="new-password" />
            </label>
          </div>
        </fieldset>
        <div className="admin-actions">
          <button className="admin-button" type="submit" disabled={busy}>{saving ? "Проверяем и сохраняем…" : "Сохранить"}</button>
        </div>
      </form>
      <form action={test} className="admin-actions">
        <button className="admin-secondary" type="submit" disabled={busy || !settings.hasSecret}>{testing ? "Проверяем…" : "Проверить подключение"}</button>
        {tested && <span className={tested.ok ? "admin-success" : "admin-error"} role="status">{tested.message}</span>}
      </form>
    </details>
  );
}
