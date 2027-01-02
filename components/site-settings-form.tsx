"use client";

import { ImagePlus } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { updateSiteSettings } from "@/app/admin/(protected)/settings/actions";
import { supportedImageTypes, uploadAdminImage } from "@/lib/admin-media-upload";
import type { SiteSettings } from "@/lib/catalog-store";
import { orgRoles } from "@/lib/org-roles";
import { defaultAboutImage } from "@/lib/site";

export function SiteSettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, save, pending] = useActionState(updateSiteSettings, { revision: settings.revision });
  const [values, setValues] = useState(settings);
  const message = useRef<HTMLParagraphElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const photoInFlight = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  useEffect(() => { message.current?.focus(); }, [state]);

  function change<K extends keyof SiteSettings>(field: K, value: SiteSettings[K]) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }

  async function uploadPhoto(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file || pending || photoInFlight.current) return;

    photoInFlight.current = true;
    setUploading(true);
    setUploadError("");
    try {
      change("aboutImage", await uploadAdminImage(file));
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Не удалось загрузить фотографию. Попробуйте ещё раз.");
    } finally {
      photoInFlight.current = false;
      setUploading(false);
    }
  }

  return (
    <form className="admin-settings" action={save} onReset={(event) => event.preventDefault()}
      onSubmit={(event) => { if (photoInFlight.current) event.preventDefault(); }}>
      <input type="hidden" name="revision" value={state.revision} />
      <input type="hidden" name="demo" value={values.demo ? "on" : "off"} />
      <input type="hidden" name="aboutImage" value={values.aboutImage} />
      {state.error && <p className="admin-error" tabIndex={-1} ref={message} role="alert">{state.error}</p>}
      {state.saved && <p className="admin-success" tabIndex={-1} ref={message} role="status">Настройки сохранены.</p>}
      <fieldset className="admin-panel" disabled={pending}>
        <h2>Публичные страницы</h2>
        <div className="admin-grid">
          <label className="admin-field">Название сайта
            <input name="name" maxLength={70} required value={values.name} onChange={(event) => change("name", event.target.value)} />
          </label>
          <label className="admin-field">Заголовок главной
            <input name="headline" maxLength={120} required value={values.headline} onChange={(event) => change("headline", event.target.value)} />
          </label>
          <label className="admin-field admin-field-wide">Подзаголовок главной
            <input name="tagline" maxLength={240} required value={values.tagline} onChange={(event) => change("tagline", event.target.value)} />
          </label>
        </div>
      </fieldset>
      <fieldset className="admin-panel" disabled={pending}>
        <h2>Страница «О нас»</h2>
        <div className="admin-grid">
          <label className="admin-field admin-field-wide">Текст страницы «О нас»
            <textarea name="about" rows={6} maxLength={6000} value={values.about} onChange={(event) => change("about", event.target.value)} />
          </label>
          <div className="admin-about-photo">
            <img className="admin-media-preview" src={values.aboutImage || defaultAboutImage} alt="Предпросмотр фотографии страницы «О нас»" />
            <div className="admin-media-actions">
              <button type="button" className="admin-secondary" disabled={uploading} onClick={() => photoInput.current?.click()}>
                <ImagePlus size={17} aria-hidden="true" /> {values.aboutImage ? "Заменить фотографию" : "Загрузить фотографию"}
              </button>
              {values.aboutImage && <button type="button" className="admin-secondary" disabled={uploading}
                onClick={() => {
                  setValues((previous) => ({ ...previous, aboutImage: "", aboutImageCaption: "" }));
                  setUploadError("");
                }}>Вернуть стандартное фото</button>}
            </div>
            <input hidden ref={photoInput} type="file" accept={supportedImageTypes} aria-label="Файл фотографии для страницы «О нас»"
              disabled={uploading} onChange={(event) => void uploadPhoto(event.currentTarget)} />
            <p className="admin-media-note">JPEG, PNG или WebP, до 8 МБ и 25 Мп.</p>
            {uploading && <p className="admin-media-note" role="status">Загружаем фотографию…</p>}
            {uploadError && <p className="admin-error admin-media-error" role="alert">{uploadError}</p>}
          </div>
          <label className="admin-field">Подпись к фотографии
            <input name="aboutImageCaption" maxLength={200} value={values.aboutImageCaption}
              onChange={(event) => change("aboutImageCaption", event.target.value)} />
          </label>
        </div>
      </fieldset>
      <fieldset className="admin-panel" disabled={pending}>
        <h2>Контакты и публикация</h2>
        <div className="admin-grid">
          <label className="admin-field">Электронная почта
            <input name="email" type="email" maxLength={254} value={values.email} onChange={(event) => change("email", event.target.value)} />
          </label>
          <label className="admin-field">Телефон
            <input name="phone" type="tel" maxLength={48} value={values.phone} onChange={(event) => change("phone", event.target.value)} />
          </label>
          <label className="admin-field">WhatsApp
            <input name="whatsapp" type="tel" maxLength={48} placeholder="+996 555 123 456" value={values.whatsapp} onChange={(event) => change("whatsapp", event.target.value)} />
          </label>
          <label className="admin-field">Telegram
            <input name="telegram" maxLength={120} placeholder="username" value={values.telegram} onChange={(event) => change("telegram", event.target.value)} />
          </label>
          <label className="admin-field">Instagram
            <input name="instagram" maxLength={120} placeholder="username" value={values.instagram} onChange={(event) => change("instagram", event.target.value)} />
          </label>
          <label className="admin-field">Часы работы
            <input name="workHours" maxLength={200} placeholder="Пн–Сб, 9:00–19:00" value={values.workHours} onChange={(event) => change("workHours", event.target.value)} />
          </label>
        </div>
        <p className="admin-muted">Номер WhatsApp укажите в международном формате. В Telegram и Instagram можно вставить имя пользователя или ссылку на профиль.</p>
        <label className="admin-check">
          <input type="checkbox" checked={values.demo} onChange={(event) => change("demo", event.target.checked)} />
          <span>Демонстрационный режим</span>
        </label>
        <p className="admin-muted">В деморежиме посетители видят отметку о тестовом каталоге. Перед выключением проверьте опубликованные программы, цены, даты и контакты.</p>
      </fieldset>
      <fieldset className="admin-panel" disabled={pending || uploading}>
        <h2>Данные организации</h2>
        <p className="admin-muted">Эти данные подставляются в политику конфиденциальности, условия бронирования и показываются на странице «Контакты». Пустые поля на сайте не выводятся.</p>
        <div className="admin-grid">
          <label className="admin-field">Юридическое название
            <input name="legalName" maxLength={200} placeholder="ОсОО или ИП, как в документах" value={values.legalName} onChange={(event) => change("legalName", event.target.value)} />
          </label>
          <label className="admin-field">Статус
            <select name="orgRole" value={values.orgRole} onChange={(event) => change("orgRole", event.target.value as SiteSettings["orgRole"])}>
              {Object.entries(orgRoles).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="admin-field">ИНН
            <input name="taxId" maxLength={40} value={values.taxId} onChange={(event) => change("taxId", event.target.value)} />
          </label>
          <label className="admin-field">Регистрационные данные
            <input name="registration" maxLength={200} placeholder="Номер и дата регистрации" value={values.registration} onChange={(event) => change("registration", event.target.value)} />
          </label>
          <label className="admin-field">Адрес
            <input name="address" maxLength={300} value={values.address} onChange={(event) => change("address", event.target.value)} />
          </label>
          <label className="admin-field">Номер в реестре или лицензии
            <input name="licenseNumber" maxLength={200} value={values.licenseNumber} onChange={(event) => change("licenseNumber", event.target.value)} />
          </label>
          <label className="admin-field admin-field-wide">Страхование туристов
            <textarea name="insurance" rows={3} maxLength={1000} placeholder="Страховая компания, номер полиса или договора, что покрывает" value={values.insurance} onChange={(event) => change("insurance", event.target.value)} />
          </label>
        </div>
      </fieldset>
      <div className="admin-actions">
        <button className="admin-button" type="submit" disabled={pending || uploading}>{pending ? "Сохраняем…" : "Сохранить настройки"}</button>
      </div>
    </form>
  );
}
