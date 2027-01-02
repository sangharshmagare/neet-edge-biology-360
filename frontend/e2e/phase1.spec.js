import { test, expect } from "@playwright/test";

test("desktop dashboard opens Learning Hub and complete account controls", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#dashboard")).toBeVisible();
  await page.locator("#dashOpenLearning").click();
  await expect(page.locator("#learning")).toHaveClass(/active/);

  await page.locator("#accountBtn").click();
  await expect(page.locator("#authBackdrop")).toHaveClass(/open/);
  await page.locator('#authTabs [data-amode="login"]').click();
  await expect(page.locator("#authUsernameInput")).toBeVisible();
  await expect(page.locator("#authPasswordInput")).toBeVisible();
  await expect(page.locator("#authGoogleBtn")).toBeVisible();
  await expect(page.locator("#authForgotBtn")).toBeVisible();
  await expect(page.locator("#authPhoneLoginToggle")).toBeVisible();

  await page.locator('#authTabs [data-amode="signup"]').click();
  await expect(page.locator("#authNameWrap")).toBeVisible();
  await expect(page.locator("#authPhoneWrap")).toBeVisible();
  await expect(page.locator("#authConfirmWrap")).toBeVisible();
});

test("email address is not stripped by legacy username validation", async ({ page }) => {
  await page.goto("/");
  await page.locator("#accountBtn").click();
  await page.locator("#authUsernameInput").fill("student@example.com");
  await expect(page.locator("#authUsernameInput")).toHaveValue("student@example.com");
});

test("mobile account modal stays inside a 390px viewport and OTP stays in-app", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator("#accountBtn").click();
  await expect(page.locator("#authBackdrop")).toHaveClass(/open/);
  await page.locator('#authTabs [data-amode="login"]').click();

  const bounds = await page.locator("#authBackdrop .modal").evaluate(el => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, width: r.width };
  });
  expect(bounds.left).toBeGreaterThanOrEqual(0);
  expect(bounds.right).toBeLessThanOrEqual(390);
  expect(bounds.width).toBeLessThanOrEqual(390);

  await page.locator("#authPhoneLoginToggle").click();
  await expect(page.locator("#authPhoneLoginWrap")).toBeVisible();
  await expect(page.locator("#authOtpPhoneInput")).toBeVisible();
  await expect(page).toHaveURL("http://127.0.0.1:4173/");
});
