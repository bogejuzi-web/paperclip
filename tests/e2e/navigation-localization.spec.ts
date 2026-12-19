import { expect, test } from "@playwright/test";

test("localized production navigation and organization menu remain keyboard operable", async ({ page, request }) => {
  const response = await request.post("/api/companies", { data: { name: "导航测试组织" } });
  expect(response.ok()).toBe(true);
  const company = await response.json();
  try {
    const agent = await request.post(`/api/companies/${company.id}/agents`, { data: { name: "测试智能体", role: "ceo", adapterType: "process", adapterConfig: { command: "true" } } });
    expect(agent.ok()).toBe(true);
    await page.route("**/api/workspace-preferences/me", route => route.fulfill({ json: { userId: "local-board", coordinatorWorkspaceEnabled: false, updatedAt: null } }));
    await page.route("**/api/instance/settings/experimental", async route => {
      const response = await route.fetch();
      await route.fulfill({ response, json: { ...await response.json(), enableStreamlinedUi: false } });
    });
    await page.goto(`/${company.issuePrefix}/dashboard`);
    await expect(page.getByRole("link", { name: "跳至主要内容" })).toBeAttached();
    await expect(page.getByRole("link", { name: "仪表盘" })).toBeVisible();
    await expect(page.getByRole("button", { name: "新建任务", exact: true })).toBeVisible();
    const switcher = page.getByRole("button", { name: "打开 导航测试组织 的组织切换器" });
    await switcher.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "创建组织" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(switcher).toBeFocused();
    await page.getByRole("button", { name: "打开账户菜单" }).click();
    await expect(page.getByRole("link", { name: /文档/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "打开侧栏" }).click();
    await expect(page.getByRole("button", { name: "关闭侧栏" })).toBeVisible();
    await page.getByRole("button", { name: "关闭侧栏" }).click();
  } finally { await request.delete(`/api/companies/${company.id}`); }
});

test("coordinator more menu can pin a destination", async ({ page, request }) => {
  const response = await request.post("/api/companies", { data: { name: "协调导航测试" } });
  expect(response.ok()).toBe(true);
  const company = await response.json();
  try {
    const agent = await request.post(`/api/companies/${company.id}/agents`, { data: { name: "测试智能体", role: "ceo", adapterType: "process", adapterConfig: { command: "true" } } });
    expect(agent.ok()).toBe(true);
    await page.route("**/api/workspace-preferences/me", route => route.fulfill({ json: { userId: "local-board", coordinatorWorkspaceEnabled: true, updatedAt: null } }));
    await page.goto(`/${company.issuePrefix}/dashboard`);
    const nav = page.getByRole("navigation", { name: "工作区导航" });
    await nav.getByRole("button", { name: "更多工作区页面" }).click();
    const pin = page.getByRole("button", { name: "固定 产物", exact: true });
    await expect(pin).toBeEnabled();
    await pin.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: "取消固定 产物", exact: true }).first()).toBeVisible();
  } finally { await request.delete(`/api/companies/${company.id}`); }
});

test("home settings failure exposes a localized retry and recovers", async ({ page, request }) => {
  const response = await request.post("/api/companies", { data: { name: "设置重试测试" } });
  expect(response.ok()).toBe(true);
  const company = await response.json();
  try {
    const agent = await request.post(`/api/companies/${company.id}/agents`, { data: { name: "测试智能体", role: "ceo", adapterType: "process", adapterConfig: { command: "true" } } });
    expect(agent.ok()).toBe(true);
    let failing = true;
    await page.route("**/api/instance/settings/experimental", route => failing
      ? route.fulfill({ status: 500, json: { error: "Original settings failure" } })
      : route.continue());
    await page.goto(`/${company.issuePrefix}`);
    const alert = page.getByRole("alert").filter({ hasText: "无法加载设置" });
    await expect(alert).toBeVisible({ timeout: 30000 });
    await expect(alert).toContainText("Original settings failure");
    failing = false;
    await alert.getByRole("button", { name: "重试" }).click();
    await expect(page).toHaveURL(new RegExp(`/${company.issuePrefix}/dashboard$`));
    await expect(alert).toHaveCount(0);
  } finally { await request.delete(`/api/companies/${company.id}`); }
});
