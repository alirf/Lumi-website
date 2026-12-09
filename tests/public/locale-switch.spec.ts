import { test, expect } from "../fixtures/test-base";

test.describe("Locale switch — anonymous visitor", () => {
  test("landing page defaults to Persian and sets RTL document metadata", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/");

    await expect(page.getByRole("heading", { name: /ایده شما/i })).toBeVisible();
    await expect(page.locator('[data-locale="en"]')).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("switches to English and persists after reload", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/");

    await page.locator('[data-locale="en"]').click();
    await expect(page.getByRole("heading", { name: /Your idea/i })).toBeVisible();
    await expect(page.getByText("Start print order").first()).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

    await page.reload();
    await expect(page.getByRole("heading", { name: /Your idea/i })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("unsupported legacy German locale cookie falls back to Persian", async ({ page }) => {
    await page.context().clearCookies();
    await page.context().addCookies([
      { name: "locale", value: "de", domain: "localhost", path: "/" },
    ]);
    await page.goto("/");

    await expect(page.getByRole("heading", { name: /ایده شما/i })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator('[data-locale="de"]')).toHaveCount(0);
  });

  test("locale persists across navigation to auth page", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/");

    await page.locator('[data-locale="en"]').click();
    await expect(page.getByRole("heading", { name: /Your idea/i })).toBeVisible();

    await page.goto("/auth/signin");
    await expect(page.getByText("Sign in").first()).toBeVisible();
    await expect(page.getByText("Enter your credentials")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});
