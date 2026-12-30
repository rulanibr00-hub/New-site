"use client";

import { useActionState, useEffect, useRef } from "react";
import { updatePageText, type PageState } from "@/app/admin/(protected)/pages/actions";
import { bookingPlaceholderKeys, pageBodyLimit, placeholderKeys } from "@/lib/page-content";

export function AdminPageForm({ slug, body, revision, custom }: { slug: string; body: string; revision: number; custom: boolean }) {
  const initial: PageState = { revision, custom, body };
  const [state, save, pending] = useActionState(updatePageText, initial);
  const message = useRef<HTMLParagraphElement>(null);

  useEffect(() => { message.current?.focus(); }, [state]);

  return (
    <form className="admin-settings" action={save} key={state.saved ? `${state.revision}-${state.custom}` : "edit"}>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="revision" value={state.revision} />
      {state.error && <p className="admin-error" tabIndex={-1} ref={message} role="alert">{state.error}</p>}
      {state.saved && <p className="admin-success" tabIndex={-1} ref={message} role="status">Сохранено.</p>}
      <fieldset className="admin-panel" disabled={pending}>
        <label className="admin-field">Текст страницы
          <textarea name="body" rows={26} maxLength={pageBodyLimit} required defaultValue={state.body ?? body} />
        </label>
        <p className="admin-muted">
          Заголовок раздела: строка, которая начинается с «## ». На главной название блока начинается с «# », а карточки с «## ». Пункт списка: строка, которая начинается с «- ». Абзацы разделяйте пустой строкой.
          На странице «Вопросы и ответы» каждый заголовок становится вопросом, а текст под ним ответом.
        </p>
        <p className="admin-muted">
          Данные организации можно вставлять так: {placeholderKeys.map((key) => `{{${key}}}`).join(", ")}.
          {(slug === "confirmation" || slug === "contract") && ` Данные заявки и тура: ${bookingPlaceholderKeys.map((key) => `{{${key}}}`).join(", ")}.`}
          Если значение не заполнено в настройках, строка с ним на сайте не показывается.
        </p>
      </fieldset>
      <div className="admin-actions">
        <button className="admin-button" type="submit" name="intent" value="save" disabled={pending}>{pending ? "Сохраняем…" : "Сохранить"}</button>
        {state.custom && (
          <button className="admin-secondary" type="submit" name="intent" value="reset" disabled={pending}
            formNoValidate>Сбросить к исходному тексту</button>
        )}
      </div>
    </form>
  );
}
