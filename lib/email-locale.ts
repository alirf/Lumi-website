import { prisma } from "@/lib/db";

export async function getRecipientLocale(email: string): Promise<string> {
  const user = await prisma.user.findUnique({ where: { email }, select: { locale: true } });
  if (user) return user.locale;
  const customer = await prisma.customer.findUnique({ where: { email }, select: { locale: true } });
  return customer?.locale ?? "fa";
}

export function localeSuffix(locale: string): "_de" | "_en" | "_fa" {
  return locale === "en" ? "_en" : locale === "fa" ? "_fa" : "_de";
}

const EMAIL_WRAPPERS = {
  fa: {
    greeting: (name: string) => `سلام ${name}،`,
    closing: "با احترام",
    trackLink: "پیگیری سفارش",
    resetLink: "بازنشانی گذرواژه",
    surveyLink: "ثبت بازخورد",
    approvalLink: "تأیید سفارش",
    verifyLink: "تأیید نشانی ایمیل",
    inviteLink: "ایجاد حساب کاربری",
  },
  de: {
    greeting: (name: string) => `Hallo ${name},`,
    closing: "Mit freundlichen Grüßen",
    trackLink: "Auftrag verfolgen",
    resetLink: "Passwort zurücksetzen",
    surveyLink: "Jetzt Feedback geben",
    approvalLink: "Jetzt Freigabe erteilen",
    verifyLink: "E-Mail-Adresse bestätigen",
    inviteLink: "Konto jetzt anlegen",
  },
  en: {
    greeting: (name: string) => `Hello ${name},`,
    closing: "Kind regards",
    trackLink: "Track order",
    resetLink: "Reset password",
    surveyLink: "Give feedback now",
    approvalLink: "Grant approval now",
    verifyLink: "Confirm email address",
    inviteLink: "Create account now",
  },
} as const;

export function getEmailWrappers(locale: string) {
  return EMAIL_WRAPPERS[locale === "en" ? "en" : locale === "fa" ? "fa" : "de"];
}
