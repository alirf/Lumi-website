import { test, expect } from "../fixtures/test-base";
import { createTestCustomer, prismaTest } from "../fixtures/db";

test("customer locale is restored from the account and synced to the cookie on login", async ({ seed, page }) => {
  void seed;
  const email = "locale-customer@example.com";
  const customer = await createTestCustomer({ email, password: "passwort123" });

  // A stale browser cookie must not override a customer's saved preference.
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

  await page.getByRole("button", { name: /Switch to English/i }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

  const saved = await prismaTest.customer.findUnique({
    where: { id: customer.id },
    select: { locale: true },
  });
  expect(saved?.locale).toBe("en");

  // Simulate an old cookie after a later browser restart; login must restore EN.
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
