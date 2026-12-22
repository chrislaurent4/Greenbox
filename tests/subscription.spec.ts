import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.goto("/espace-client/mon-abonnement");
});
test("weekly to monthly survives reload", async ({ page }) => {
  const select = page.getByRole("combobox");
  await expect(select).toHaveValue("weekly");
  await expect(page.locator(".order")).toHaveCount(5);
  await page.screenshot({ path: "test-results/desktop.png", fullPage: true });
  await select.selectOption("monthly");
  await page.getByText("Enregistrer", { exact: true }).click();
  await expect(page.getByText("Fréquence enregistrée.")).toBeVisible();
  await expect(page.locator("label b")).toHaveText("Mensuelle");
  await page.reload();
  await expect(select).toHaveValue("monthly");
});
test("server error restores the previous frequency", async ({ page }) => {
  const label = page.locator("label b");
  const initial = await label.innerText();
  await page.getByRole("combobox").selectOption("biweekly");
  await page.getByText("Enregistrer", { exact: true }).click();
  await expect(page.getByText(/Modification impossible/)).toBeVisible();
  await expect(label).toHaveText(initial);
  await page.reload();
  await expect(label).toHaveText(initial);
});
test("favorite persists on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const heart = page.getByRole("button", { name: /Favori.*Carottes/ });
  const initial = await heart.getAttribute("aria-pressed");
  await heart.click();
  await expect(heart).toHaveAttribute(
    "aria-pressed",
    String(initial !== "true"),
  );
  await page.reload();
  await expect(heart).toHaveAttribute(
    "aria-pressed",
    String(initial !== "true"),
  );
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", initial!);
  await expect(page.locator(".order")).toHaveCount(5);
  expect(
    await page.locator("body").evaluate((b) => b.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
});
test("expired business token redirects to login", async ({ page, request }) => {
  await expect(page.getByRole("combobox")).toBeVisible();
  const res = await request.post("http://127.0.0.1:4057/test/expire", {
    data: { password: process.env.DEMO_PASSWORD },
  });
  expect(res.ok()).toBe(true);
  await page.getByText("Enregistrer", { exact: true }).click();
  await expect(page).toHaveURL(/\/connexion/);
});
