"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocale } from "@/i18n/set-locale-action";
import type { Locale } from "@/i18n/locale";

const LANGUAGES: { locale: Locale; label: string; ariaLabelKey: "switch_to_fa" | "switch_to_en" | "switch_to_de" }[] = [
  { locale: "fa", label: "FA", ariaLabelKey: "switch_to_fa" },
  { locale: "en", label: "EN", ariaLabelKey: "switch_to_en" },
  { locale: "de", label: "DE", ariaLabelKey: "switch_to_de" },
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
    <div role="group" className="flex items-center gap-1 text-xs font-medium text-muted-foreground" aria-label={t("language")}>
      {LANGUAGES.map((language, index) => (
        <span key={language.locale} className="flex items-center gap-1">
          {index > 0 && <span aria-hidden="true" className="opacity-40">|</span>}
          <button
            type="button"
            onClick={() => choose(language.locale)}
            disabled={isPending}
            aria-label={t(language.ariaLabelKey)}
            data-locale={language.locale}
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
