import { cookies } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getCustomerSessionFromCookies } from "@/lib/customer-auth";
import { DEFAULT_LOCALE, isValidLocale, type Locale } from "./locale";

/**
 * Account preference is authoritative for signed-in users. Anonymous visitors
 * use the locale cookie, then the Persian default.
 */
export async function getLocale(): Promise<Locale> {
  const session = await auth();
  if (session?.user?.id) {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { locale: true },
    });
    if (user && isValidLocale(user.locale)) return user.locale;
  }

  const customerSession = await getCustomerSessionFromCookies();
  if (customerSession?.id) {
    const customer = await prisma.customer.findUnique({
      where: { id: customerSession.id },
      select: { locale: true },
    });
    if (customer && isValidLocale(customer.locale)) return customer.locale;
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get("locale")?.value;
  return raw && isValidLocale(raw) ? raw : DEFAULT_LOCALE;
}
