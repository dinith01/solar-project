import { test, expect } from "@playwright/test";

/**
 * End-to-end dashboard tests.
 *
 * Requires a configured Supabase project (.env.local) plus two test users:
 *   - TEST_VIEWER_EMAIL / TEST_VIEWER_PASSWORD (role: viewer, the default)
 *   - TEST_ADMIN_EMAIL  / TEST_ADMIN_PASSWORD  (role: admin, promoted via
 *     `update profiles set role = 'admin' where email = ...`)
 *
 * Skips automatically if these aren't set, since they can't be faked
 * without a real backend.
 */
const VIEWER_EMAIL = process.env.TEST_VIEWER_EMAIL;
const VIEWER_PASSWORD = process.env.TEST_VIEWER_PASSWORD;
const ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD;

const hasCredentials = Boolean(VIEWER_EMAIL && VIEWER_PASSWORD && ADMIN_EMAIL && ADMIN_PASSWORD);

async function login(page: import("@playwright/test").Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("/dashboard");
}

test("unauthenticated visitors are redirected to /login", async ({ page }) => {
  await page.goto("/dashboard");
  await page.waitForURL("/login");
  await expect(page.getByRole("heading", { name: "Solar Grid Monitor" })).toBeVisible();
});

test.describe("viewer session", () => {
  test.skip(!hasCredentials, "TEST_VIEWER_EMAIL/PASSWORD not configured");

  test("sees node cards and read-only relay state", async ({ page }) => {
    await login(page, VIEWER_EMAIL!, VIEWER_PASSWORD!);

    await expect(page.getByText("Solar Generation")).toBeVisible();
    await expect(page.getByText("House 1")).toBeVisible();
    await expect(page.getByText("House 2")).toBeVisible();
    await expect(page.getByText("House 3")).toBeVisible();

    // Viewers see plain text relay state, not the admin Cut off/Reconnect buttons.
    await expect(page.getByRole("button", { name: /cut off|reconnect/i })).toHaveCount(0);
  });
});

test.describe("admin session", () => {
  test.skip(!hasCredentials, "TEST_ADMIN_EMAIL/PASSWORD not configured");

  test("can open the relay confirmation dialog", async ({ page }) => {
    await login(page, ADMIN_EMAIL!, ADMIN_PASSWORD!);

    const toggle = page.getByRole("button", { name: /cut off|reconnect/i }).first();
    await expect(toggle).toBeVisible();
    await toggle.click();

    await expect(page.getByText(/Cut off power\?|Reconnect power\?/)).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
  });
});
