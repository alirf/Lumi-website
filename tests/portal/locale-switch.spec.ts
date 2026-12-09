import { test, expect } from "../fixtures/test-base";
import { createTestCustomer, prismaTest } from "../fixtures/db";

test("customer locale is restored from the account and synced to the cookie on login", async ({ seed, page }) => {
  void seed;
  const email = "locale-customer@example.com";
  const customer = await createTestCustomer({ email, password: "passwort123" });

  // An unsupported legacy locale cookie must not override a customer's saved preference.
  await page.context().addCookies([
    { name: "locale", value: "de", domain: "localhost", path: "/" },
  ]);

  const login = await page.request.post("/api/portal/auth/signin", {
    data: { email, password: "passwort123" },
  });
  expect(login.ok()).toBeTruthy();
  expect((await page.context().cookies()).find((cookie) => cookie.name === "locale")?.value).toBe("fa");

  await page.goto("/portal");
  await expect(page.getByRole("heading", { name: "سفارش‌های من" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  await page.locator('[data-locale="en"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

  const saved = await prismaTest.customer.findUnique({
    where: { id: customer.id },
    select: { locale: true },
  });
  expect(saved?.locale).toBe("en");

  // Simulate an unsupported legacy cookie after a later browser restart; login must restore EN.
  await page.context().addCookies([
    { name: "locale", value: "de", domain: "localhost", path: "/" },
  ]);
  const secondLogin = await page.request.post("/api/portal/auth/signin", {
    data: { email, password: "passwort123" },
  });
  expect(secondLogin.ok()).toBeTruthy();
  expect((await page.context().cookies()).find((cookie) => cookie.name === "locale")?.value).toBe("en");

  await page.goto("/portal");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "My orders" })).toBeVisible();
});


test("new customer registration keeps the language selected before signup", async ({ seed, page }) => {
  void seed;
  await page.context().clearCookies();
  await page.goto("/portal/register");

  await page.locator('[data-locale="en"]').click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  const response = await page.request.post("/api/portal/auth/register", {
    data: {
      name: "Locale Registration",
      email: "locale-registration@example.com",
      password: "passwort123",
    },
  });
  expect(response.ok()).toBeTruthy();

  const customer = await prismaTest.customer.findUnique({
    where: { email: "locale-registration@example.com" },
    select: { locale: true },
  });
  expect(customer?.locale).toBe("en");
  expect((await page.context().cookies()).find((cookie) => cookie.name === "locale")?.value).toBe("en");

  await page.goto("/portal");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});
