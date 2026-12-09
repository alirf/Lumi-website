"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Printer, LogOut } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

interface Props {
  companyName: string;
  customerName?: string;
}

export function PortalNav({ companyName, customerName }: Props) {
  const router = useRouter();
  const t = useTranslations("nav");

  async function handleSignOut() {
    await fetch("/api/portal/auth/signout", { method: "POST" });
    router.push("/portal/signin");
    router.refresh();
  }

  return (
    <nav className="border-b bg-background">
      <div className="container mx-auto flex flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-4 sm:py-4 max-w-4xl">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link href="/" className="flex min-w-0 items-center gap-2 hover:opacity-80 transition-opacity">
            <Printer className="h-5 w-5 text-primary" />
            <span className="max-w-[7rem] truncate font-semibold sm:max-w-none">{companyName}</span>
          </Link>
          <span className="text-muted-foreground">/</span>
          <Link href="/portal" className="text-sm font-medium hover:text-primary transition-colors">
            {t("my_account")}
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <LanguageSwitcher />
          {customerName ? (
            <>
              <span className="text-sm text-muted-foreground hidden sm:inline">
                {t("hello_customer", { name: customerName })}
              </span>
              <Button variant="ghost" size="sm" onClick={handleSignOut} className="gap-2">
                <LogOut className="h-4 w-4" />
                {t("signout")}
              </Button>
            </>
          ) : (
            <Link href="/portal/signin">
              <Button size="sm">{t("signin")}</Button>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
