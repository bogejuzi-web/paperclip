import { expect, test } from "@playwright/test";

test("first run reports creation errors and preserves names", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/companies", async route => {
    if (route.request().method() === "POST" && attempts++ === 0) {
      await route.fulfill({ status: 403, json: { error: "Company creation is managed by Paperclip Cloud", details: { code: "cloud_managed" } } });
    } else if (route.request().method() === "POST" && attempts === 2) {
      await route.fulfill({ status: 500, json: { error: "Third-party error 原样" } });
    } else {
      await route.continue();
    }
  });
  await page.goto("/onboarding");
  await expect(page.getByRole("heading", { name: "你的组织叫什么名字？" })).toBeVisible();
  const organization = page.getByRole("textbox", { name: "名称", exact: true });
  const next = page.getByRole("button", { name: "继续", exact: true });
  await organization.fill("   ");
  await expect(next).toBeDisabled();
  await organization.fill("验收组织 Test");
  await next.click();
  await expect(page.getByText("组织由 Paperclip Cloud 创建，请前往 Cloud 创建组织。")).toBeVisible();
  await expect(organization).toHaveValue("验收组织 Test");
  await next.click();
  await expect(page.getByText(/创建组织失败/)).toBeVisible();
  await expect(page.getByText(/Third-party error 原样/)).toBeVisible();
  await expect(organization).toHaveValue("验收组织 Test");
  await next.click();
  const agent = page.getByRole("textbox", { name: "智能体名称" });
  await expect(agent).toBeVisible();
  await agent.fill("");
  await expect(page.getByRole("button", { name: "下一步", exact: true })).toBeDisabled();
  await agent.fill("验收 Agent");
  await page.getByRole("button", { name: "下一步", exact: true }).click();
  await expect(page.getByRole("radiogroup", { name: "模型来源" })).toBeVisible();
});
