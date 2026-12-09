import { prisma } from "@/lib/db";
import { isValidLocale, localeFallbacks, type Locale } from "@/i18n/locale";

export async function getRecipientLocale(email: string): Promise<Locale> {
  const user = await prisma.user.findUnique({ where: { email }, select: { locale: true } });
  if (user && isValidLocale(user.locale)) return user.locale;

  const customer = await prisma.customer.findUnique({ where: { email }, select: { locale: true } });
  return customer && isValidLocale(customer.locale) ? customer.locale : "fa";
}

export function localeSuffix(locale: Locale): "_en" | "_fa" {
  return `_${locale}`;
}

/**
 * Resolve a localized setting without losing the legacy unsuffixed setting.
 * Language-specific values are preferred in the requested locale's fallback
 * order; the old unsuffixed value is used only after all localized values.
 */
function defaultKeyForSetting(key: string): string | undefined {
  const aliases: Record<string, string> = {
    email_phase_subject: "phase_subject",
    email_phase_body: "phase_body",
    email_reject_subject: "reject_subject",
    email_reject_body: "reject_body",
    email_onhold_subject: "onhold_subject",
    email_onhold_body: "onhold_body",
    email_confirm_subject: "confirm_subject",
    email_confirm_body: "confirm_body",
    email_reset_subject: "reset_subject",
    email_reset_body: "reset_body",
    survey_email_subject: "survey_subject",
    survey_email_body: "survey_body",
    email_verification_design_subject: "verification_design_subject",
    email_verification_design_body: "verification_design_body",
    email_verification_price_subject: "verification_price_subject",
    email_verification_price_body: "verification_price_body",
    email_customer_verify_subject: "customer_verify_subject",
    email_customer_verify_body: "customer_verify_body",
    email_customer_invite_subject: "customer_invite_subject",
    email_customer_invite_body: "customer_invite_body",
    email_team_invite_subject: "team_invite_subject",
    email_team_invite_body: "team_invite_body",
    email_customer_message_subject: "customer_message_subject",
    email_customer_message_body: "customer_message_body",
    email_quote_subject: "quote_subject",
    email_quote_body: "quote_body",
    email_invoice_subject: "invoice_subject",
    email_invoice_body: "invoice_body",
  };

  if (aliases[key]) return aliases[key];
  if (/^email_payment_reminder_.+_subject$/.test(key)) return "payment_reminder_subject";
  if (/^email_payment_reminder_.+_body$/.test(key)) return "payment_reminder_body";
  return undefined;
}

export function getLocalizedEmailSetting(
  settings: Record<string, string>,
  key: string,
  locale: Locale,
): string | undefined {
  // A configured value in the requested language always wins.
  const requested = settings[`${key}_${locale}`]?.trim();
  if (requested) return settings[`${key}_${locale}`];

  // Prefer built-in Persian copy when no custom Persian template is configured.
  if (locale === "fa") {
    const defaultKey = defaultKeyForSetting(key);
    const persianDefault = defaultKey ? PERSIAN_EMAIL_DEFAULTS[defaultKey]?.trim() : undefined;
    if (persianDefault) return PERSIAN_EMAIL_DEFAULTS[defaultKey!];
  }

  for (const candidate of localeFallbacks(locale).slice(1)) {
    const value = settings[`${key}_${candidate}`]?.trim();
    if (value) return settings[`${key}_${candidate}`];
  }
  const legacy = settings[key]?.trim();
  return legacy ? settings[key] : undefined;
}

export function getEmailDateLocale(locale: Locale): string {
  return locale === "fa" ? "fa-IR-u-ca-persian" : "en-GB";
}

export function getEmailSignature(settings: Record<string, string>, locale: Locale): string {
  for (const candidate of localeFallbacks(locale)) {
    const value = settings[`company_signature_${candidate}`]?.trim();
    if (value) return settings[`company_signature_${candidate}`];
  }
  if (settings.company_signature?.trim()) return settings.company_signature;
  if (locale === "fa") return "تیم چاپ سه‌بعدی شما";
  return "Your 3D Print Team";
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

export function getEmailWrappers(locale: Locale) {
  return EMAIL_WRAPPERS[locale];
}

const PERSIAN_EMAIL_DEFAULTS: Record<string, string> = {
  phase_subject: "وضعیت سفارش شما تغییر کرد: {{phaseName}}",
  phase_body: "وضعیت سفارش چاپ سه‌بعدی شما به‌روزرسانی شد:\nوضعیت جدید: {{phaseName}}",
  reject_subject: "سفارش چاپ سه‌بعدی شما پذیرفته نشد",
  reject_body: "متأسفانه امکان پذیرش سفارش شما را نداریم.\n\nدلیل: {{reason}}",
  onhold_subject: "سفارش شما در صف انتظار قرار گرفت",
  onhold_body: "با کمال میل سفارش شما را انجام می‌دهیم، اما در حال حاضر ظرفیت خالی نداریم. سفارش شما در صف انتظار قرار گرفته است و به‌محض امکان شروع کار اطلاع می‌دهیم.",
  confirm_subject: "سفارش چاپ سه‌بعدی شما ثبت شد",
  confirm_body: "از ثبت سفارش شما سپاسگزاریم! سفارش را دریافت کردیم و در اسرع وقت بررسی خواهیم کرد.",
  reset_subject: "بازنشانی گذرواژه",
  reset_body: "درخواست بازنشانی گذرواژه ثبت شده است.\n\nاین پیوند به مدت یک ساعت معتبر است. اگر شما این درخواست را نداده‌اید، این ایمیل را نادیده بگیرید.",
  survey_subject: "تجربه چاپ سه‌بعدی شما چگونه بود؟",
  survey_body: "از اینکه نظرتان را با ما در میان بگذارید سپاسگزار می‌شویم. تکمیل نظرسنجی فقط ۱ تا ۲ دقیقه زمان می‌برد.",
  verification_design_subject: "تأیید طراحی لازم است",
  verification_design_body: "فایل‌های طراحی شما آماده شده‌اند و در انتظار تأیید شما هستند.\n\nبرای تأیید یا رد طراحی، لطفاً به صفحه سفارش خود مراجعه کنید.",
  verification_price_subject: "تأیید پیش‌فاکتور لازم است: {{price}} €",
  verification_price_body: "پیش‌فاکتور شما به مبلغ {{price}} € در انتظار تأیید است.\n\nبرای تأیید یا رد پیش‌فاکتور، لطفاً به صفحه سفارش خود مراجعه کنید.",
  customer_reset_subject: "بازنشانی گذرواژه حساب مشتری",
  customer_reset_body: "درخواست بازنشانی گذرواژه حساب مشتری شما ثبت شده است.\nاین پیوند به مدت یک ساعت معتبر است. اگر شما این درخواست را نداده‌اید، این ایمیل را نادیده بگیرید.",
  customer_verify_subject: "{{companyName}}: تأیید حساب کاربری",
  customer_verify_body: "سلام {{name}}،\n\nبرای فعال‌کردن حساب خود، لطفاً نشانی ایمیل‌تان را تأیید کنید.\nاین پیوند به مدت ۲۴ ساعت معتبر است.",
  customer_invite_subject: "{{companyName}}: دعوت به پرتال مشتریان",
  customer_invite_body: "شما دعوت شده‌اید تا در پرتال مشتریان {{companyName}} حساب کاربری ایجاد کنید.\n\nاز طریق پیوند زیر می‌توانید حساب خود را بسازید. این دعوت‌نامه {{expiresInDays}} روز اعتبار دارد و فقط یک بار قابل استفاده است.",
  team_invite_subject: "{{companyName}}: دعوت به همکاری در تیم",
  team_invite_body: "شما دعوت شده‌اید به‌عنوان عضو تیم با {{companyName}} همکاری کنید.\n\nاز طریق پیوند زیر می‌توانید حساب خود را بسازید. این دعوت‌نامه {{expiresInDays}} روز اعتبار دارد و فقط یک بار قابل استفاده است.",
  customer_message_subject: "پیام جدید درباره سفارش شما در {{companyName}}",
  customer_message_body: "پیامی درباره سفارش چاپ سه‌بعدی شما داریم:\n\n{{messageBody}}\n\nمی‌توانید آخرین وضعیت سفارش خود را در هر زمان مشاهده کنید:",
  quote_subject: "پیش‌فاکتور {{quoteNumber}} از {{companyName}}",
  quote_body: "پیش‌فاکتور جدیدی برای شما صادر شده است. جزئیات را در فایل PDF پیوست می‌توانید مشاهده کنید.\n\nاز طریق پیوند زیر می‌توانید پیش‌فاکتور را تأیید یا رد کنید.",
  invoice_subject: "صورتحساب {{invoiceNumber}}",
  invoice_body: "صورتحساب شماره {{invoiceNumber}} به مبلغ {{price}} در پیوست ارسال شده است.\nمهلت پرداخت: {{dueDate}}.\n\nاز سفارش شما سپاسگزاریم.",
  payment_reminder_subject: "یادآوری پرداخت: {{invoiceNumber}}",
  payment_reminder_body: "یادآوری می‌کنیم که مبلغ باقی‌مانده صورتحساب {{invoiceNumber}} هنوز پرداخت نشده است.\nمبلغ قابل پرداخت: {{outstanding}}\nمهلت پرداخت: {{dueDate}}",
};

const ENGLISH_EMAIL_DEFAULTS: Record<string, string> = {
  "phase_subject": "Your order status has changed: {{phaseName}}",
  "phase_body": "The status of your 3D print order has been updated:\nNew status: {{phaseName}}",
  "reject_subject": "Update on your 3D print order",
  "reject_body": "Unfortunately, we cannot accept your order.\n\nReason: {{reason}}",
  "onhold_subject": "Your order has been placed on hold",
  "onhold_body": "We would be happy to handle your order, but we currently have no available capacity. Your order has been placed on the waiting list, and we will contact you as soon as we can begin.",
  "confirm_subject": "Your 3D print order has been received",
  "confirm_body": "Thank you for submitting your order. We have received it and will review it as soon as possible.",
  "reset_subject": "Reset your password",
  "reset_body": "A password reset was requested for your account.\n\nThis link is valid for one hour. If you did not make this request, you can ignore this email.",
  "survey_subject": "How was your 3D printing experience?",
  "survey_body": "We would appreciate your feedback. The survey takes only 1–2 minutes to complete.",
  "verification_design_subject": "Design approval required",
  "verification_design_body": "Your design files are ready and awaiting your approval.\n\nPlease visit your order page to approve or reject the design.",
  "verification_price_subject": "Quote approval required: {{price}} €",
  "verification_price_body": "Your quote for {{price}} € is awaiting your approval.\n\nPlease visit your order page to approve or reject the quote.",
  "customer_reset_subject": "Reset your customer account password",
  "customer_reset_body": "You requested a password reset for your customer account.\nThis link is valid for one hour. If you did not make this request, you can ignore this email.",
  "customer_verify_subject": "{{companyName}}: Confirm your account",
  "customer_verify_body": "Hello {{name}},\n\nPlease confirm your email address to activate your account.\nThis link is valid for 24 hours.",
  "customer_invite_subject": "{{companyName}}: Your customer portal invitation",
  "customer_invite_body": "You have been invited to create an account in the {{companyName}} customer portal.\n\nUse the link below to create your account. This invitation is valid for {{expiresInDays}} days and can only be used once.",
  "team_invite_subject": "{{companyName}}: Your team invitation",
  "team_invite_body": "You have been invited to join the {{companyName}} team.\n\nUse the link below to create your account. This invitation is valid for {{expiresInDays}} days and can only be used once.",
  "customer_message_subject": "A message about your order at {{companyName}}",
  "customer_message_body": "We have a message about your 3D print order:\n\n{{messageBody}}\n\nYou can view the latest status of your order at any time:",
  "quote_subject": "Quote {{quoteNumber}} from {{companyName}}",
  "quote_body": "A new quote has been created for you. You can find the details in the attached PDF.\n\nUse the link below to approve or reject the quote.",
  "invoice_subject": "Invoice {{invoiceNumber}}",
  "invoice_body": "Your invoice {{invoiceNumber}} for {{price}} is attached.\nPayment due: {{dueDate}}.\n\nThank you for your order.",
  "payment_reminder_subject": "Payment reminder: {{invoiceNumber}}",
  "payment_reminder_body": "This is a reminder that the outstanding balance on invoice {{invoiceNumber}} has not yet been paid.\nAmount due: {{outstanding}}\nPayment due: {{dueDate}}"
};

export function getDefaultEmailCopy(locale: Locale, key: string): string | undefined {
  return locale === "fa" ? PERSIAN_EMAIL_DEFAULTS[key] : ENGLISH_EMAIL_DEFAULTS[key];
}
