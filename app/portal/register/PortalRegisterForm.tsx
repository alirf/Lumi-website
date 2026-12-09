"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

export function PortalRegisterForm({
  inviteToken,
  inviteEmail,
}: {
  inviteToken?: string;
  /** Set for address-bound invites: the account must use this address. */
  inviteEmail?: string;
} = {}) {
  const router = useRouter();
  const t = useTranslations("portal");
  const tc = useTranslations("common");
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: inviteEmail ?? "",
    password: "",
    confirm: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.password !== form.confirm) {
      toast.error(tc("password_mismatch"));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/portal/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
          ...(inviteToken ? { inviteToken } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const messages: Record<string, string> = {
          INVALID_INPUT: t("register_invalid_input"),
          REGISTRATION_CLOSED: t("register_closed_error"),
          INVITE_REQUIRED: t("register_invite_required_error"),
          INVITE_INVALID: t("register_invite_invalid_error"),
          INVITE_USED: t("register_invite_used_error"),
          INVITE_EXPIRED: t("register_invite_expired_error"),
          INVITE_EMAIL_MISMATCH: t("register_invite_email_mismatch_error"),
          EMAIL_ALREADY_REGISTERED: t("register_email_already_registered"),
        };
        toast.error(messages[json.errorCode] ?? t("register_failed"));
        return;
      }
      router.push("/portal");
      router.refresh();
    } catch {
      toast.error(t("register_failed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tc("register")}</CardTitle>
        <CardDescription>{t("register_subtitle")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">{tc("name")}</Label>
            <Input
              id="name"
              type="text"
              placeholder={t("register_name_placeholder")}
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
              autoComplete="name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">{tc("email")}</Label>
            <Input
              id="email"
              type="email"
              placeholder={t("register_email_placeholder")}
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              required
              autoComplete="email"
              readOnly={Boolean(inviteEmail)}
              className={inviteEmail ? "bg-muted" : undefined}
            />
            {inviteEmail && (
              <p className="text-xs text-muted-foreground">{t("register_invite_email_locked")}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">{tc("password")}</Label>
            <Input
              id="password"
              type="password"
              placeholder={tc("min_6_chars")}
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              minLength={6}
              required
              autoComplete="new-password"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">{tc("password_confirm")}</Label>
            <Input
              id="confirm"
              type="password"
              placeholder={tc("password_repeat")}
              value={form.confirm}
              onChange={(e) => setForm((p) => ({ ...p, confirm: e.target.value }))}
              minLength={6}
              required
              autoComplete="new-password"
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? t("register_creating") : t("register_cta")}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {t("register_already_have")}{" "}
            <Link href="/portal/signin" className="text-primary hover:underline">
              {tc("signin")}
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
