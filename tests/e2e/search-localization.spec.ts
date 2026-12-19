import { test, expect } from "@playwright/test";

test("search explains empty results in Chinese and preserves the query", async ({ page, request }) => {
  const companyResponse = await request.post("/api/companies", {
    data: { name: `搜索测试 ${Date.now()}` },
  });
  expect(companyResponse.ok()).toBe(true);
  const company = await companyResponse.json();

  await page.goto(`/${company.issuePrefix}/search`);
  const search = page.getByRole("textbox", { name: "搜索内容" });
  await expect(search).toBeVisible();
  await expect(page.getByText("输入内容以搜索组织信息。")).toBeVisible();
  await search.fill("不存在的搜索内容");
  await expect(page.getByText("未找到“不存在的搜索内容”的结果")).toBeVisible();
  await expect(search).toHaveValue("不存在的搜索内容");
  await page.getByRole("button", { name: "按状态筛选" }).click();
  await expect(page.getByRole("button", { name: /待办/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "排序搜索结果" }).click();
  await expect(page.getByText("最近更新", { exact: true })).toBeVisible();
});
