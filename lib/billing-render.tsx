import { renderToBuffer } from "@react-pdf/renderer";
import { BillingDocumentPDF, type BillingBranding, type BillingDocumentData } from "@/components/billing/BillingDocumentPDF";
import type { Locale } from "@/i18n/locale";

/**
 * The current billing PDF template embeds only Latin-capable Helvetica fonts.
 * Until an Arabic-script font is embedded in the PDF renderer, Persian
 * recipients receive the English PDF rather than a document with missing or
 * broken Persian glyphs. Email subject/body and UI localization remain Persian.
 */
function pdfLocale(locale: Locale): "de" | "en" {
  return locale === "fa" ? "en" : locale;
}

export async function renderQuotePdf(opts: {
  document: BillingDocumentData;
  branding: BillingBranding;
  locale: Locale;
}): Promise<Buffer> {
  return renderToBuffer(
    <BillingDocumentPDF
      kind="quote"
      document={opts.document}
      branding={opts.branding}
      locale={pdfLocale(opts.locale)}
    />
  );
}

export async function renderInvoicePdf(opts: {
  document: BillingDocumentData;
  branding: BillingBranding;
  locale: Locale;
}): Promise<Buffer> {
  return renderToBuffer(
    <BillingDocumentPDF
      kind="invoice"
      document={opts.document}
      branding={opts.branding}
      locale={pdfLocale(opts.locale)}
    />
  );
}
