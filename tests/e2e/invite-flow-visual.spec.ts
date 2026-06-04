import { expect, test } from "@playwright/test";

test("teacher can add students and students can join by passcode", async ({ page }) => {
  await page.goto("/auth/sign-in");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Manage writing assignments" })).toBeVisible();

  await page.goto("/educator/assignments/asg_climate");
  await expect(page.getByRole("heading", { name: "Climate Change: Policy vs. Action" })).toBeVisible();
  await expect(page.getByText("Student passcode")).toBeVisible();
  await expect(page.getByLabel("Add student accounts")).toBeVisible();

  await page.getByLabel("Add student accounts").fill("jamie@example.edu, newstudent@example.edu");
  await page.getByRole("button", { name: "Add students" }).click();
  await expect(page.getByText("1 added directly, 1 pending passcode invite")).toBeVisible();
  await page.screenshot({ path: "test-results/invite-teacher-panel.png", fullPage: true });

  await page.getByRole("button", { name: "Prof." }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.goto("/auth/sign-in");
  await page.getByLabel("Email").fill("jamie@example.edu");
  await page.getByLabel("Password").fill("Password123!");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "My Assignments" })).toBeVisible();
  await expect(page.getByLabel("Join with link or passcode")).toBeVisible();
  await page.getByLabel("Join with link or passcode").fill("CLIMATE1");
  await page.getByRole("button", { name: "Join assignment" }).click();
  await expect(page.getByRole("heading", { name: "Climate Change: Policy vs. Action" })).toBeVisible();
  await page.screenshot({ path: "test-results/invite-student-join.png", fullPage: true });
});
