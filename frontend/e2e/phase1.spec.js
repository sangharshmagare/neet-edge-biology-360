import { test, expect } from "@playwright/test";

test("desktop dashboard opens Learning Hub and student account modal", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#dashboard")).toBeVisible();
  await page.locator("#dashOpenLearning").click();
  await expect(page.locator("#learning")).toHaveClass(/active/);

  await page.locator("#accountBtn").click();
  await expect(page.locator("#authBackdrop")).toHaveClass(/open/);
  await expect(page.locator("#authUsernameInput")).toBeVisible();
  await expect(page.locator("#authPasswordInput")).toBeVisible();
  await expect(page.locator("#authSubmitBtn")).toBeVisible();
});

test("mobile account modal stays inside a 390px viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator("#accountBtn").click();
  await expect(page.locator("#authBackdrop")).toHaveClass(/open/);

  const bounds = await page.locator("#authBackdrop .modal").evaluate(el => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, width: r.width };
  });
  expect(bounds.left).toBeGreaterThanOrEqual(0);
  expect(bounds.right).toBeLessThanOrEqual(390);
  expect(bounds.width).toBeLessThanOrEqual(390);
});
