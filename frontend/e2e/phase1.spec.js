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

test("guest mode does not restore a cached Supabase session across refresh", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("neet_edge_ig_accounts_v3", JSON.stringify({ sb_previous: { username: "student", cloud: true } }));
    localStorage.setItem("neet_edge_ig_current_user_v3", "sb_previous");
    localStorage.setItem("sb-anvqjeosykvkthrsafnz-auth-token", JSON.stringify({
      access_token: "expired-test-token", refresh_token: "invalid-test-token", token_type: "bearer", expires_in: 3600
    }));
  });
  await page.goto("/?mode=guest");
  await expect(page.locator("#dashboard")).toBeVisible();
  const firstLoad = await page.evaluate(() => ({
    currentUser: localStorage.getItem("neet_edge_ig_current_user_v3"),
    guestMarker: sessionStorage.getItem("neet_edge_guest_workspace_v1")
  }));
  expect(firstLoad.currentUser).toBeNull();
  expect(firstLoad.guestMarker).toBe("1");

  await page.reload();
  await expect(page.locator("#dashboard")).toBeVisible();
  const refreshed = await page.evaluate(() => ({
    currentUser: localStorage.getItem("neet_edge_ig_current_user_v3"),
    guestMarker: sessionStorage.getItem("neet_edge_guest_workspace_v1")
  }));
  expect(refreshed.currentUser).toBeNull();
  expect(refreshed.guestMarker).toBe("1");
});

test("NCERT tab opens and renders a stored PDF inside the app", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await page.locator('.side-nav [data-page="ncert"]').click();
  const panel = page.locator("#ncert .ne-pdf-panel");
  await expect(panel).toBeVisible();
  const firstPdf = panel.locator(".ne-pdf-item:not(:disabled)").first();
  await expect(firstPdf).toBeVisible();
  await firstPdf.click();
  await expect(panel.locator(".ne-pdf-reader")).toBeVisible();
  await expect(panel.locator(".ne-pdf-status")).toContainText("PDF opened successfully", { timeout: 90_000 });
  await expect.poll(() => panel.locator(".ne-pdf-page canvas").first().evaluate(canvas => canvas.width)).toBeGreaterThan(0);
  await expect(page).toHaveURL("http://127.0.0.1:4173/");
});

test("all primary sidebar tabs open without page errors", async ({ page }) => {
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto("/");
  const tabs = ["dashboard", "learning", "ncert", "practice", "mock", "mistakes", "performance", "simulator"];

  for (const tab of tabs) {
    const trigger = page.locator(`.side-nav [data-page="${tab}"]`).first();
    await expect(trigger, `sidebar trigger for ${tab}`).toBeVisible();
    await trigger.click();
    await expect(page.locator(`#${tab}`), `page panel for ${tab}`).toHaveClass(/active/, { timeout: 15_000 });
    await expect(page.locator(`#${tab}`)).toBeVisible();
  }

  expect(pageErrors, "uncaught browser errors while opening primary tabs").toEqual([]);
});


test("NCERT PDF reader opens on a narrow Android-sized viewport", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.locator('.side-nav [data-page="ncert"]').click();
  const panel = page.locator("#ncert .ne-pdf-panel");
  await expect(panel).toBeVisible();
  const firstPdf = panel.locator(".ne-pdf-item:not(:disabled)").first();
  await firstPdf.click();
  await expect(panel.locator(".ne-pdf-status")).toContainText("PDF opened successfully", { timeout: 90_000 });
  await expect.poll(() => panel.locator(".ne-pdf-page canvas").first().evaluate(canvas => canvas.width)).toBeGreaterThan(0);
  const bounds = await panel.locator(".ne-pdf-wrap").evaluate(el => {
    const r = el.getBoundingClientRect();
    return { width: r.width, right: r.right };
  });
  expect(bounds.width).toBeLessThanOrEqual(360);
  expect(bounds.right).toBeLessThanOrEqual(360);
});
