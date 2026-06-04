import { expect, test } from "@playwright/test";

test("educator can reach assignment detail and review workspace", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /educator entry/i }).click();
  await page.getByLabel("Email").fill("prof@example.edu");
  await page.getByLabel("Password").fill("password");
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByRole("heading", { name: /manage writing assignments/i })).toBeVisible();
  await page.getByRole("link", { name: /open/i }).first().click();
  await expect(page.getByText(/assignment detail/i)).toBeVisible();
  await page.getByRole("link", { name: /review/i }).first().click();
  await expect(page.getByRole("heading", { name: /review workspace/i })).toBeVisible();
});

test("student can enter workspace and view history", async ({ page }) => {
  await page.goto("/auth/sign-in");
  await page.getByLabel("Email").fill("jamie@example.edu");
  await page.getByLabel("Password").fill("password");
  await page.getByRole("button", { name: /continue/i }).click();
  await expect(page.getByRole("heading", { name: /my assignments/i })).toBeVisible();
  await page.getByRole("link", { name: /open/i }).first().click();
  await page.getByRole("button", { name: /enter writing workspace/i }).click();
  await expect(page.getByLabel("Draft editor")).toBeVisible();
  await page.goto("/student/history/asg_climate");
  await expect(page.getByRole("heading", { name: /writing history/i })).toBeVisible();
});
