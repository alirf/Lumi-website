import { test, expect } from "../fixtures/test-base";
import { prismaTest } from "../fixtures/db";

test.use({ storageState: "tests/.auth/admin.json" });

test.describe("Locale switch — admin user", () => {
  test("new admin account uses Persian by default", async ({ seed, page }) => {
    void seed;
    await page.context().clearCookies();
    await page.goto("/auth/signin");

    await page.getByLabel("ایمیل").fill("admin@3dprinting.local");
    await page.getByLabel("گذرواژه").fill("admin123");
    await page.getByRole("button", { name: /ورود/i }).click();
    await page.waitForURL("**/admin");

    await expect(page.getByRole("heading", { name: "داشبورد" })).toBeVisible();
    await expect(page.getByText("نمای کلی سفارش‌ها و فعالیت‌های در جریان")).toBeVisible();
    await expect(page.getByText("سفارش‌ها و تولید", { exact: false })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("admin locale preference is persisted in the account and cookie", async ({ seed, page }) => {
    void seed;
    await page.context().clearCookies();
    await page.goto("/auth/signin");
    await page.getByLabel("ایمیل").fill("admin@3dprinting.local");
    await page.getByLabel("گذرواژه").fill("admin123");
    await page.getByRole("button", { name: /ورود/i }).click();
    await page.waitForURL("**/admin");

    await page.getByRole("button", { name: /Switch to English/i }).click();
    await expect(page.getByText("Orders & Production", { exact: false })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    expect((await page.context().cookies()).find((cookie) => cookie.name === "locale")?.value).toBe("en");
    const englishPreference = await prismaTest.user.findUnique({
      where: { email: "admin@3dprinting.local" },
      select: { locale: true },
    });
    expect(englishPreference?.locale).toBe("en");

    await page.getByRole("button", { name: /Switch to Deutsch/i }).click();
    await expect(page.getByText("Aufträge & Produktion", { exact: false })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");

    await page.getByRole("button", { name: /Switch to فارسی/i }).click();
    await expect(page.getByText("سفارش‌ها و تولید", { exact: false })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    expect((await page.context().cookies()).find((cookie) => cookie.name === "locale")?.value).toBe("fa");
    const persianPreference = await prismaTest.user.findUnique({
      where: { email: "admin@3dprinting.local" },
      select: { locale: true },
    });
    expect(persianPreference?.locale).toBe("fa");

    await page.reload();
    await expect(page.getByRole("heading", { name: "داشبورد" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });
});
