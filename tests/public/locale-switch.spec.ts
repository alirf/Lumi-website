import { test, expect } from "../fixtures/test-base";

test.describe("Locale switch — anonymous visitor", () => {
  test("landing page defaults to Persian and sets RTL document metadata", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/");

    await expect(page.getByRole("heading", { name: /ایده شما/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Switch to English/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Switch to Deutsch/i })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("switches to English and persists after reload", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/");

    await page.getByRole("button", { name: /Switch to English/i }).click();
    await expect(page.getByRole("heading", { name: /Your idea/i })).toBeVisible();
    await expect(page.getByText("Start print order").first()).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

    await page.reload();
    await expect(page.getByRole("heading", { name: /Your idea/i })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });

  test("switches across all three locales", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/");

    await page.getByRole("button", { name: /Switch to Deutsch/i }).click();
    await expect(page.getByRole("heading", { name: /Deine Idee/i })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");

    await page.getByRole("button", { name: /Switch to فارسی/i }).click();
    await expect(page.getByRole("heading", { name: /ایده شما/i })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("locale persists across navigation to auth page", async ({ page }) => {
    await page.context().clearCookies();
    await page.goto("/");

    await page.getByRole("button", { name: /Switch to English/i }).click();
    await expect(page.getByRole("heading", { name: /Your idea/i })).toBeVisible();

    await page.goto("/auth/signin");
    await expect(page.getByText("Sign in").first()).toBeVisible();
    await expect(page.getByText("Enter your credentials")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});
