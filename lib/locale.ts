import "server-only";
import { cookies } from "next/headers";
import { localeCookie, readLocale, translator, type Locale } from "./i18n";

export async function getLocale(): Promise<Locale> {
  return readLocale((await cookies()).get(localeCookie)?.value);
}

export async function getT() {
  const locale = await getLocale();
  return { locale, t: translator(locale) };
}
