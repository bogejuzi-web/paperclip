import { expect, test } from "@playwright/test";

test("restores the task draft after a rejected create", async ({ page, request }) => {
  const response = await request.post("/api/companies", { data: { name: "Task localization failure" } });
  expect(response.ok()).toBeTruthy();
  const company = await response.json();
  try {
    await page.goto(`/${company.issuePrefix}/issues`);
    await page.getByRole("button", { name: "新建任务", exact: true }).first().click();
    const dialog = page.getByRole("dialog", { name: "新建任务" });
    await dialog.getByRole("textbox", { name: "editable markdown" }).fill("用户输入 remains intact");
    await page.route(`**/api/companies/${company.id}/issues`, async route => {
      if (route.request().method() === "POST") await route.fulfill({ status: 422, json: { error: "Validation from server" } });
      else await route.continue();
    });
    await dialog.getByRole("button", { name: /创建任务/ }).click();
    await expect(dialog.getByRole("alert")).toContainText("无法创建任务");
    await expect(dialog.getByRole("alert")).toContainText("Validation from server");
    await expect(dialog.getByRole("textbox", { name: "editable markdown" })).toContainText("用户输入 remains intact");
  } finally {
    await request.patch(`/api/companies/${company.id}`, { data: { status: "archived" } });
  }
});
