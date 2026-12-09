export type Locale = "fa" | "en";
export const LOCALES: Locale[] = ["fa", "en"];
export const DEFAULT_LOCALE: Locale = "fa";
export const LOCALE_COOKIE = "locale";

export function isValidLocale(value: string): value is Locale {
  return LOCALES.includes(value as Locale);
}

/** Resolve missing translations without returning an empty string. */
export function localeFallbacks(locale: Locale): Locale[] {
  return locale === "fa" ? ["fa", "en"] : ["en", "fa"];
}
