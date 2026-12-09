export type Locale = "fa" | "de" | "en";
export const LOCALES: Locale[] = ["fa", "en", "de"];
export const DEFAULT_LOCALE: Locale = "fa";
export const LOCALE_COOKIE = "locale";

export function isValidLocale(value: string): value is Locale {
  return LOCALES.includes(value as Locale);
}

/** Resolve missing translations without returning an empty string. */
export function localeFallbacks(locale: Locale): Locale[] {
  if (locale === "fa") return ["fa", "en", "de"];
  if (locale === "en") return ["en", "de", "fa"];
  return ["de", "en", "fa"];
}
