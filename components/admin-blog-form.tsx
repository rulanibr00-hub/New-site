"use client";

import { useActionState, useEffect, useRef } from "react";
import { saveBlogPost, type BlogState } from "@/app/admin/(protected)/blog/actions";
import { blogLimits } from "@/lib/blog-limits";

export function AdminBlogForm({ initial, created }: { initial: BlogState; created?: boolean }) {
  const [state, save, pending] = useActionState(saveBlogPost, initial);
  const message = useRef<HTMLParagraphElement>(null);
  useEffect(() => { message.current?.focus(); }, [state]);
  const { values } = state;

  return (
    <form className="admin-settings" action={save} key={state.saved ? `saved-${state.revision}` : `edit-${state.id}`}>
      <input type="hidden" name="revision" value={state.revision} />
      {state.error && <p className="admin-error" tabIndex={-1} ref={message} role="alert">{state.error}</p>}
      {(state.saved || created) && !state.error && <p className="admin-success" tabIndex={-1} ref={message} role="status">Сохранено.</p>}
      <fieldset className="admin-panel" disabled={pending}>
        <label className="admin-field">Заголовок
          <input name="title" required maxLength={blogLimits.title} defaultValue={values.title} />
        </label>
        <label className="admin-field">Адрес страницы (необязательно)
          <input name="slug" maxLength={blogLimits.slug} defaultValue={values.slug} placeholder="chto-vzyat-v-pohod" />
        </label>
        <label className="admin-field">Краткое описание (для списка и поиска)
          <textarea name="summary" rows={3} required maxLength={blogLimits.summary} defaultValue={values.summary} />
        </label>
        <label className="admin-field">Текст статьи
          <textarea name="body" rows={24} required maxLength={blogLimits.body} defaultValue={values.body} />
        </label>
        <p className="admin-muted">
          Подзаголовок: строка, которая начинается с «## ». Пункт списка: строка, которая начинается с «- ». Абзацы разделяйте пустой строкой.
          Адрес можно оставить пустым: он создастся из заголовка. После публикации не меняйте его, иначе старая ссылка перестанет работать.
        </p>
        <label className="admin-field admin-checkbox">
          <input type="checkbox" name="published" defaultChecked={values.published} /> Опубликовать на сайте
        </label>
      </fieldset>
      <div className="admin-actions">
        <button className="admin-button" type="submit" disabled={pending}>{pending ? "Сохраняем…" : "Сохранить"}</button>
      </div>
    </form>
  );
}
