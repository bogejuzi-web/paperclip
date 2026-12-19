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


test("real results, retry, mobile filters and navigation", async ({ page, request }) => {
  const company = await (await request.post("/api/companies", { data: { name: `搜索流程 ${Date.now()}` } })).json();
  const issueResponse = await request.post(`/api/companies/${company.id}/issues`, { data: { title: "独特搜索目标", status: "todo" } });
  expect(issueResponse.ok()).toBe(true);
  const issue = await issueResponse.json();
  await page.setViewportSize({ width: 390, height: 844 });
  test.setTimeout(60000);
  let failSearch = true;
  await page.route(`**/api/companies/${company.id}/search**`, async (route) => {

    if (failSearch) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await route.fulfill({ status: 400, body: "Bad request" });
    } else await route.continue();
  });
  await page.goto(`/${company.issuePrefix}/search`);
  await page.getByRole("textbox", { name: "搜索内容" }).fill("独特搜索目标");
  await expect(page.getByTestId("search-loading")).toBeVisible();
  await expect(page.getByRole("button", { name: "重试" })).toBeVisible({ timeout: 25000 });
  failSearch = false;
  await page.getByRole("button", { name: "重试" }).click();
  await expect(page.getByTestId("search-results")).toContainText("1 条结果");
  await page.getByRole("button", { name: "筛选", exact: true }).click();
  await expect(page.getByTestId("search-filter-sheet")).toContainText("状态");
  await page.getByRole("button", { name: "取消", exact: true }).click();
  await page.getByRole("link", { name: /独特搜索目标/ }).click();
  await expect(page).toHaveURL(new RegExp(issue.identifier));
});
