import { test, expect } from "../fixtures/test-base";

test.use({
  viewport: { width: 390, height: 844 },
  storageState: { cookies: [], origins: [] },
});

test("Persian admin layout uses RTL, Vazirmatn and a start-side mobile drawer", async ({ seed, page }) => {
  void seed;
  await page.context().clearCookies();
  await page.goto("/auth/signin");

  await expect(page.locator("html")).toHaveAttribute("lang", "fa");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  const fontFamily = await page.locator("body").evaluate((element) =>
    getComputedStyle(element).fontFamily.toLowerCase()
  );
  expect(fontFamily).toContain("vazirmatn");

  const emailInput = page.locator("#email");
  await expect(emailInput).toHaveAttribute("dir", "ltr");
  await emailInput.fill("admin@3dprinting.local");
  await page.getByLabel("گذرواژه").fill("admin123");
  await page.getByRole("button", { name: "ورود" }).click();
  await page.waitForURL("**/admin");

  await page.getByRole("button", { name: "باز کردن منو" }).click();
  const drawer = page.locator('[data-slot="sheet-content"]');
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveCSS("right", "0px");
  await expect(drawer).toHaveCSS("left", "auto");
  const drawerWidth = await drawer.evaluate((element) => element.getBoundingClientRect().width);
  expect(drawerWidth).toBeGreaterThan(0);
  expect(drawerWidth).toBeLessThan(390);

  await page.goto("/admin/planning");
  await page.getByRole("button", { name: "ماه" }).click();
  await expect(page.locator('[data-testid="planning-month-weekday"]').first()).toContainText("شنبه");
});
