import { test, expect } from "@playwright/test";
test("sign in once", async ({ page }) => {
  await page.goto("/espace-client/mon-abonnement");
  await expect(page).toHaveURL(/connexion/);
  await page.getByLabel("Mot de passe").fill(process.env.DEMO_PASSWORD!);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("Panier Famille Bio")).toBeVisible();
  await page.context().storageState({ path: "playwright/.auth/user.json" });
});
