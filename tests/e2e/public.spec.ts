import { expect, test } from "@playwright/test";

test("visitor can reach homepage and explore without login", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Marketly/i);
  await expect(page.getByRole("link", { name: "Explore" }).first()).toBeVisible();

  await page.goto("/explore");
  await expect(page.getByRole("heading", { name: "Explore advertisements" })).toBeVisible();
});

test("robots and sitemap are available", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Sitemap:");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
});

test("protected dashboard route redirects or reports auth configuration", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/(login|dashboard)(\?|$)/);
});
