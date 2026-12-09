"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocale } from "@/i18n/set-locale-action";
import type { Locale } from "@/i18n/locale";

const LANGUAGES: { locale: Locale; label: string; name: string }[] = [
  { locale: "fa", label: "FA", name: "فارسی" },
  { locale: "en", label: "EN", name: "English" },
  { locale: "de", label: "DE", name: "Deutsch" },
];

export function LanguageSwitcher() {
  const locale = useLocale() as Locale;
  const t = useTranslations("common");
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function choose(next: Locale) {
    if (next === locale || isPending) return;
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground" aria-label={t("language") === "language" ? "Language" : t("language")}>
      {LANGUAGES.map((language, index) => (
        <span key={language.locale} className="flex items-center gap-1">
          {index > 0 && <span aria-hidden="true" className="opacity-40">|</span>}
          <button
            type="button"
            onClick={() => choose(language.locale)}
            disabled={isPending}
            aria-label={`Switch to ${language.name}`}
            aria-pressed={locale === language.locale}
            lang={language.locale}
            className={`transition-colors disabled:opacity-50 hover:text-foreground ${locale === language.locale ? "font-semibold text-foreground" : ""}`}
          >
            {language.label}
          </button>
        </span>
      ))}
    </div>
  );
}
