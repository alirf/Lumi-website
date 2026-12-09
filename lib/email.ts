import nodemailer from "nodemailer";
import type Mail from "nodemailer/lib/mailer";
import { getSettings, renderTemplate } from "@/lib/settings";
import { getRecipientLocale, getEmailWrappers, getEmailSignature, getLocalizedEmailSetting, getDefaultEmailCopy, getEmailDateLocale } from "@/lib/email-locale";
import type { Locale } from "@/i18n/locale";

// Cached Ethereal test account (created once per process)
let etherealTransport: nodemailer.Transporter | null = null;

async function getTransport(): Promise<nodemailer.Transporter | null> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host) {
    return nodemailer.createTransport({
      host,
      port: parseInt(process.env.SMTP_PORT ?? "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: user && pass ? { user, pass } : undefined,
      tls: { rejectUnauthorized: false },
    });
  }

  // Auto-create Ethereal test account for development
  if (!etherealTransport) {
    const testAccount = await nodemailer.createTestAccount();
    console.log("[email] Ethereal test account created:", testAccount.user);
    etherealTransport = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  }
  return etherealTransport;
}

async function sendMail(options: Mail.Options) {
  const transport = await getTransport();
  if (!transport) return;
  const info = await transport.sendMail(options);
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) {
    console.log("[email] Preview URL:", previewUrl);
  }
}

const BASE_URL = process.env.AUTH_URL ?? "http://localhost:3000";

function buildHtml(companyName: string, bodyHtml: string, signature: string, locale: Locale): string {
  const direction = locale === "fa" ? "rtl" : "ltr";
  const alignment = locale === "fa" ? "right" : "left";
  return `<div lang="${locale}" dir="${direction}" style="font-family:sans-serif;max-width:560px;margin:0 auto;direction:${direction};text-align:${alignment}">
  <div style="background:#6366f1;padding:20px 24px;border-radius:8px 8px 0 0">
    <h1 style="color:#fff;margin:0;font-size:18px">${escapeHtml(companyName)}</h1>
  </div>
  <div style="padding:24px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px">
    ${bodyHtml}
    <p style="color:#6b7280;font-size:13px;margin-top:32px">${escapeHtml(signature)}</p>
  </div>
</div>`;
}

export async function sendPhaseChangeEmail({
  customerEmail,
  customerName,
  phaseName,
  trackingToken,
}: {
  customerEmail: string;
  customerName: string;
  phaseName: string;
  trackingToken: string;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(customerEmail),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const trackingUrl = `${BASE_URL}/track/${trackingToken}`;
  const vars = { customerName, phaseName, trackingUrl };

  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "email_phase_subject", locale) ?? getDefaultEmailCopy(locale, "phase_subject") ?? "Your order status has changed: {{phaseName}}",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "email_phase_body", locale) ?? getDefaultEmailCopy(locale, "phase_body") ??
      "The status of your 3D print order has been updated:\nNew status: {{phaseName}}",
    vars
  );

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(customerName))}</p>
    ${bodyText.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p><a href="${trackingUrl}" style="color:#6366f1">${wrap.trackLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: customerEmail,
    subject,
    text: [wrap.greeting(customerName), "", bodyText, "", `${wrap.trackLink}: ${trackingUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendOrderRejectedEmail({
  customerEmail,
  customerName,
  reason,
  trackingToken,
}: {
  customerEmail: string;
  customerName: string;
  reason: string;
  trackingToken: string;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(customerEmail),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const trackingUrl = `${BASE_URL}/track/${trackingToken}`;
  const vars = { customerName, reason, trackingUrl };

  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "email_reject_subject", locale) ?? getDefaultEmailCopy(locale, "reject_subject") ?? "Update on your 3D print order",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "email_reject_body", locale) ?? getDefaultEmailCopy(locale, "reject_body") ??
      "Unfortunately, we cannot accept your order.\n\nReason: {{reason}}",
    vars
  );

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(customerName))}</p>
    ${bodyText.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")}`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: customerEmail,
    subject,
    text: [wrap.greeting(customerName), "", bodyText, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendOrderOnHoldEmail({
  customerEmail,
  customerName,
  trackingToken,
}: {
  customerEmail: string;
  customerName: string;
  trackingToken: string;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(customerEmail),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const trackingUrl = `${BASE_URL}/track/${trackingToken}`;
  const vars = { customerName, trackingUrl };

  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "email_onhold_subject", locale) ?? getDefaultEmailCopy(locale, "onhold_subject") ?? "Your order has been placed on hold",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "email_onhold_body", locale) ?? getDefaultEmailCopy(locale, "onhold_body") ??
      "We would be happy to handle your order, but we currently have no available capacity. Your order has been placed on the waiting list, and we will contact you as soon as we can begin.",
    vars
  );

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(customerName))}</p>
    ${bodyText.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p><a href="${trackingUrl}" style="color:#6366f1">${wrap.trackLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: customerEmail,
    subject,
    text: [wrap.greeting(customerName), "", bodyText, "", `${wrap.trackLink}: ${trackingUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendOrderConfirmationEmail({
  customerEmail,
  customerName,
  trackingToken,
}: {
  customerEmail: string;
  customerName: string;
  trackingToken: string;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(customerEmail),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const trackingUrl = `${BASE_URL}/track/${trackingToken}`;
  const vars = { customerName, trackingUrl };

  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "email_confirm_subject", locale) ?? getDefaultEmailCopy(locale, "confirm_subject") ?? "Your 3D print order has been received",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "email_confirm_body", locale) ?? getDefaultEmailCopy(locale, "confirm_body") ??
      "Thank you for submitting your order. We have received it and will review it as soon as possible.",
    vars
  );

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(customerName))}</p>
    ${bodyText.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p><a href="${trackingUrl}" style="color:#6366f1">${wrap.trackLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: customerEmail,
    subject,
    text: [wrap.greeting(customerName), "", bodyText, "", `${wrap.trackLink}: ${trackingUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendPasswordResetEmail({
  email,
  name,
  resetUrl,
}: {
  email: string;
  name: string;
  resetUrl: string;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(email),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const vars = { name, resetUrl };

  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "email_reset_subject", locale) ?? getDefaultEmailCopy(locale, "reset_subject") ?? "Reset your password",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "email_reset_body", locale) ?? getDefaultEmailCopy(locale, "reset_body") ??
      "A password reset was requested for your account.\n\nThis link is valid for one hour. If you did not make this request, you can ignore this email.",
    vars
  );

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(name))}</p>
    ${bodyText.split("\n").filter((l) => l.length > 0).map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p><a href="${resetUrl}" style="color:#6366f1">${wrap.resetLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: email,
    subject,
    text: [wrap.greeting(name), "", bodyText, "", `${wrap.resetLink}: ${resetUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendSurveyEmail({
  customerEmail,
  customerName,
  surveyToken,
}: {
  customerEmail: string;
  customerName: string;
  surveyToken: string;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(customerEmail),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const surveyUrl = `${BASE_URL}/survey/${surveyToken}`;
  const vars = { customerName, surveyUrl };

  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "survey_email_subject", locale) ?? getDefaultEmailCopy(locale, "survey_subject") ?? "How was your 3D printing experience?",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "survey_email_body", locale) ?? getDefaultEmailCopy(locale, "survey_body") ??
      "We would appreciate your feedback. The survey takes only 1–2 minutes to complete.",
    vars
  );

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(customerName))}</p>
    ${bodyText.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p><a href="${surveyUrl}" style="color:#6366f1;font-weight:bold">${wrap.surveyLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: customerEmail,
    subject,
    text: [wrap.greeting(customerName), "", bodyText, "", `${wrap.surveyLink}: ${surveyUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendVerificationEmail({
  customerEmail,
  customerName,
  verificationToken,
  type,
  trackingToken,
  priceEstimate,
}: {
  customerEmail: string;
  customerName: string;
  verificationToken: string;
  type: "DESIGN_REVIEW" | "PRICE_APPROVAL";
  trackingToken: string;
  priceEstimate?: number;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(customerEmail),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const trackingUrl = `${BASE_URL}/track/${trackingToken}`;
  const price = priceEstimate != null ? priceEstimate.toFixed(2) : "0.00";
  const vars = { customerName, trackingUrl, price };

  void verificationToken;

  let subject: string;
  let bodyText: string;

  if (type === "DESIGN_REVIEW") {
    subject = renderTemplate(
      getLocalizedEmailSetting(settings, "email_verification_design_subject", locale) ?? getDefaultEmailCopy(locale, "verification_design_subject") ?? "Designfreigabe erforderlich",
      vars
    );
    bodyText = renderTemplate(
      getLocalizedEmailSetting(settings, "email_verification_design_body", locale) ?? getDefaultEmailCopy(locale, "verification_design_body") ??
        "Your design files are ready and awaiting your approval.\n\nPlease visit your order page to approve or reject the design.",
      vars
    );
  } else {
    subject = renderTemplate(
      getLocalizedEmailSetting(settings, "email_verification_price_subject", locale) ?? getDefaultEmailCopy(locale, "verification_price_subject") ?? "Angebotsfreigabe erforderlich: {{price}} €",
      vars
    );
    bodyText = renderTemplate(
      getLocalizedEmailSetting(settings, "email_verification_price_body", locale) ?? getDefaultEmailCopy(locale, "verification_price_body") ??
        "Your quote for {{price}} € is awaiting your approval.\n\nPlease visit your order page to approve or reject the quote.",
      vars
    );
  }

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(customerName))}</p>
    ${bodyText.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p><a href="${trackingUrl}" style="color:#6366f1;font-weight:bold">${wrap.approvalLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: customerEmail,
    subject,
    text: [wrap.greeting(customerName), "", bodyText, "", `${wrap.approvalLink}: ${trackingUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendCustomerPasswordResetEmail({
  email,
  name,
  resetUrl,
}: {
  email: string;
  name: string;
  resetUrl: string;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(email),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const bodyTextEn = "You requested a password reset for your customer account.\nThis link is valid for one hour. If you did not make this request, you can ignore this email.";
  const subjectEn = "Reset your customer account password";

  const bodyText = locale === "fa" ? getDefaultEmailCopy(locale, "customer_reset_body")! : bodyTextEn;
  const subject = locale === "fa" ? getDefaultEmailCopy(locale, "customer_reset_subject")! : subjectEn;

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(name))}</p>
    ${bodyText.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p><a href="${resetUrl}" style="color:#6366f1">${wrap.resetLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: email,
    subject,
    text: [wrap.greeting(name), "", bodyText, "", `${wrap.resetLink}: ${resetUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendCustomerVerificationEmail({
  email,
  name,
  verificationUrl,
}: {
  email: string;
  name: string;
  verificationUrl: string;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(email),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const vars = { name, verificationUrl, companyName };
  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "email_customer_verify_subject", locale) ?? getDefaultEmailCopy(locale, "customer_verify_subject") ?? "{{companyName}}: Konto bestätigen",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "email_customer_verify_body", locale) ?? getDefaultEmailCopy(locale, "customer_verify_body") ??
      "Hello {{name}},\n\nPlease confirm your email address to activate your account.\nThis link is valid for 24 hours.",
    vars
  );

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(name))}</p>
    ${bodyText.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p><a href="${verificationUrl}" style="color:#6366f1;font-weight:bold">${wrap.verifyLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: email,
    subject,
    text: [bodyText, "", `${wrap.verifyLink}: ${verificationUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendCustomerInviteEmail({
  email,
  inviteUrl,
  expiresInDays,
}: {
  email: string;
  inviteUrl: string;
  expiresInDays: number;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(email),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const vars = { companyName, inviteUrl, expiresInDays: String(expiresInDays) };
  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "email_customer_invite_subject", locale) ?? getDefaultEmailCopy(locale, "customer_invite_subject") ?? "{{companyName}}: Your customer portal invitation",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "email_customer_invite_body", locale) ?? getDefaultEmailCopy(locale, "customer_invite_body") ??
      "You have been invited to create an account in the {{companyName}} customer portal.\n\nUse the link below to create your account. This invitation is valid for {{expiresInDays}} days and can only be used once.",
    vars
  );

  // No name: an invite is addressed to an email we know nothing else about.
  const bodyHtml = `
    ${bodyText.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p><a href="${inviteUrl}" style="color:#6366f1;font-weight:bold">${wrap.inviteLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: email,
    subject,
    text: [bodyText, "", `${wrap.inviteLink}: ${inviteUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendTeamInviteEmail({
  email,
  inviteUrl,
  expiresInDays,
}: {
  email: string;
  inviteUrl: string;
  expiresInDays: number;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(email),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const vars = { companyName, inviteUrl, expiresInDays: String(expiresInDays) };
  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "email_team_invite_subject", locale) ?? getDefaultEmailCopy(locale, "team_invite_subject") ?? "{{companyName}}: Your team invitation",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "email_team_invite_body", locale) ?? getDefaultEmailCopy(locale, "team_invite_body") ??
      "You have been invited to join the {{companyName}} team.\n\nUse the link below to create your account. This invitation is valid for {{expiresInDays}} days and can only be used once.",
    vars
  );

  // No name: an invite is addressed to an email we know nothing else about.
  const bodyHtml = `
    ${bodyText.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p><a href="${inviteUrl}" style="color:#6366f1;font-weight:bold">${wrap.inviteLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: email,
    subject,
    text: [bodyText, "", `${wrap.inviteLink}: ${inviteUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendCustomerMessageEmail({
  customerEmail,
  customerName,
  trackingToken,
  messageBody,
}: {
  customerEmail: string;
  customerName: string;
  trackingToken: string;
  messageBody: string;
}) {
  const [settings, locale] = await Promise.all([
    getSettings(),
    getRecipientLocale(customerEmail),
  ]);
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const trackingUrl = `${BASE_URL}/track/${trackingToken}`;
  const vars = { customerName, messageBody, trackingUrl, companyName };

  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "email_customer_message_subject", locale) ?? getDefaultEmailCopy(locale, "customer_message_subject") ?? "A message about your order at {{companyName}}",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "email_customer_message_body", locale) ?? getDefaultEmailCopy(locale, "customer_message_body") ??
      "We have a message about your 3D print order:\n\n{{messageBody}}\n\nYou can view the latest status of your order at any time:",
    vars
  );

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(customerName))}</p>
    ${bodyText.split("\n").map((line) => line ? `<p>${escapeHtml(line)}</p>` : "<br>").join("")}
    <p><a href="${trackingUrl}" style="color:#6366f1">${wrap.trackLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: customerEmail,
    subject,
    text: [wrap.greeting(customerName), "", bodyText, "", `${wrap.trackLink}: ${trackingUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
  });
}

export async function sendQuoteEmail({
  customerEmail,
  customerName,
  verificationToken,
  trackingToken,
  quoteId,
  quoteNumber,
  totalCents,
}: {
  customerEmail: string;
  customerName: string;
  verificationToken: string;
  trackingToken: string;
  quoteId: string;
  quoteNumber: string;
  totalCents: number;
}) {
  const [settings, rawLocale] = await Promise.all([
    getSettings(),
    getRecipientLocale(customerEmail),
  ]);
  const locale = rawLocale;
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const trackingUrl = `${BASE_URL}/track/${trackingToken}`;
  const price = (totalCents / 100).toLocaleString(getEmailDateLocale(locale), {
    style: "currency",
    currency: "EUR",
  });
  const vars = { customerName, trackingUrl, quoteNumber, price };

  void verificationToken;

  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "email_quote_subject", locale) ?? getDefaultEmailCopy(locale, "quote_subject") ?? "Quote {{quoteNumber}} from {{companyName}}",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "email_quote_body", locale) ?? getDefaultEmailCopy(locale, "quote_body") ??
      "A new quote has been created for you. You can find the details in the attached PDF.\n\nUse the link below to approve or reject the quote.",
    vars
  );

  // Render PDF
  let pdfBuffer: Buffer | null = null;
  try {
    const { renderQuotePdf } = await import("@/lib/billing-render");
    const { buildBranding, quoteToDocumentData } = await import("@/lib/billing-pdf");
    const { prisma } = await import("@/lib/db");

    const fullQuote = await prisma.quote.findUnique({
      where: { id: quoteId },
      include: {
        items: true,
        order: { select: { customerName: true, customerEmail: true } },
      },
    });
    if (fullQuote) {
      const branding = await buildBranding(settings);
      const localizedFooter = getLocalizedEmailSetting(settings, "billing_footer", locale);
      if (localizedFooter) branding.footer = localizedFooter;
      const doc = quoteToDocumentData(
        {
          ...fullQuote,
          items: fullQuote.items.map((i) => ({
            position: i.position,
            description: i.description,
            quantity: Number(i.quantity.toString()),
            unitPriceCents: i.unitPriceCents,
            taxRatePercent: Number(i.taxRatePercent.toString()),
          })),
        },
        quoteNumber
      );
      pdfBuffer = await renderQuotePdf({ document: doc, branding, locale });
    }
  } catch (err) {
    console.error("[email] Quote PDF render failed:", err);
  }

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(customerName))}</p>
    ${bodyText.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")}
    <p><a href="${trackingUrl}" style="color:#6366f1;font-weight:bold">${wrap.approvalLink}</a></p>`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: customerEmail,
    subject,
    text: [wrap.greeting(customerName), "", bodyText, "", `${wrap.approvalLink}: ${trackingUrl}`, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
    attachments: pdfBuffer
      ? [{ filename: `${quoteNumber}.pdf`, content: pdfBuffer, contentType: "application/pdf" }]
      : undefined,
  });
}

export async function sendInvoiceEmail({
  customerEmail,
  customerName,
  invoiceId,
  invoiceNumber,
  totalCents,
  dueAt,
  pdfBuffer,
}: {
  customerEmail: string;
  customerName: string;
  invoiceId: string;
  invoiceNumber: string;
  totalCents: number;
  dueAt: Date | null;
  pdfBuffer?: Buffer | null;
}) {
  void invoiceId;
  const [settings, rawLocale] = await Promise.all([
    getSettings(),
    getRecipientLocale(customerEmail),
  ]);
  const locale = rawLocale;
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);

  const price = (totalCents / 100).toLocaleString(getEmailDateLocale(locale), {
    style: "currency",
    currency: "EUR",
  });
  const dueDate = dueAt
    ? dueAt.toLocaleDateString(getEmailDateLocale(locale))
    : "";
  const vars = { customerName, invoiceNumber, price, dueDate, companyName };

  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, "email_invoice_subject", locale) ?? getDefaultEmailCopy(locale, "invoice_subject") ?? "Invoice {{invoiceNumber}}",
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, "email_invoice_body", locale) ?? getDefaultEmailCopy(locale, "invoice_body") ??
      "Your invoice {{invoiceNumber}} for {{price}} is attached.\nPayment due: {{dueDate}}.\n\nThank you for your order.",
    vars
  );

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(customerName))}</p>
    ${bodyText.split("\n").map((line) => line ? `<p>${escapeHtml(line)}</p>` : "<br>").join("")}`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: customerEmail,
    subject,
    text: [wrap.greeting(customerName), "", bodyText, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
    attachments: pdfBuffer
      ? [{ filename: `${invoiceNumber}.pdf`, content: pdfBuffer, contentType: "application/pdf" }]
      : undefined,
  });
}

export async function sendPaymentReminderEmail({
  customerEmail,
  customerName,
  invoiceNumber,
  stage,
  totalCents,
  outstandingCents,
  feeCents,
  dueAt,
  pdfBuffer,
}: {
  customerEmail: string;
  customerName: string;
  invoiceNumber: string;
  stage: 0 | 1 | 2 | 3;
  totalCents: number;
  outstandingCents: number;
  feeCents: number;
  dueAt: Date | null;
  pdfBuffer?: Buffer | null;
}) {
  const [settings, rawLocale] = await Promise.all([
    getSettings(),
    getRecipientLocale(customerEmail),
  ]);
  const locale = rawLocale;
  const companyName = settings.company_name ?? "3D Print CMS";
  const signature = getEmailSignature(settings, locale);
  const contactEmail = settings.contact_email ?? "noreply@3dprinting.local";
  const wrap = getEmailWrappers(locale);
  const stageKey = stage === 0 ? "pre" : String(stage);

  const fmt = (cents: number) =>
    (cents / 100).toLocaleString(getEmailDateLocale(locale), {
      style: "currency",
      currency: "EUR",
    });

  const vars = {
    customerName,
    invoiceNumber,
    price: fmt(totalCents),
    outstanding: fmt(outstandingCents),
    fee: fmt(feeCents),
    newTotal: fmt(outstandingCents + feeCents),
    dueDate: dueAt ? dueAt.toLocaleDateString(getEmailDateLocale(locale)) : "",
    companyName,
  };

  const subject = renderTemplate(
    getLocalizedEmailSetting(settings, `email_payment_reminder_${stageKey}_subject`, locale) ?? getDefaultEmailCopy(locale, "payment_reminder_subject") ??
      `Erinnerung: ${invoiceNumber}`,
    vars
  );
  const bodyText = renderTemplate(
    getLocalizedEmailSetting(settings, `email_payment_reminder_${stageKey}_body`, locale) ?? getDefaultEmailCopy(locale, "payment_reminder_body") ??
      "",
    vars
  );

  const bodyHtml = `
    <p>${escapeHtml(wrap.greeting(customerName))}</p>
    ${bodyText.split("\n").map((line) => line ? `<p>${escapeHtml(line)}</p>` : "<br>").join("")}`;

  await sendMail({
    from: `${companyName} <${contactEmail}>`,
    to: customerEmail,
    subject,
    text: [wrap.greeting(customerName), "", bodyText, "", wrap.closing, signature].join("\n"),
    html: buildHtml(companyName, bodyHtml, signature, locale),
    attachments: pdfBuffer
      ? [{ filename: `${invoiceNumber}.pdf`, content: pdfBuffer, contentType: "application/pdf" }]
      : undefined,
  });
}

function escapeHtml(str: string) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
