// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QueryErrorState, QueryPlaceholder, QueryStaleHint } from "./QueryView";

describe("shared query presentation", () => {
  let container: HTMLDivElement;
  let root: Root;
  beforeEach(() => { container = document.createElement("div"); document.body.appendChild(container); root = createRoot(container); });
  afterEach(() => { act(() => root.unmount()); container.remove(); });

  it("keeps a server message intact and retries only when enabled", () => {
    const retry = vi.fn();
    const error = { status: 400, body: { message: "Provider says: try later" } };
    act(() => root.render(<QueryErrorState error={error} onRetry={retry} />));
    expect(container.textContent).toContain("Provider says: try later");
    const button = container.querySelector("button")!;
    expect(button.textContent).toContain("重试");
    act(() => button.click());
    expect(retry).toHaveBeenCalledOnce();
    act(() => root.render(<QueryErrorState error={error} onRetry={retry} retrying />));
    expect(button.disabled).toBe(true);
    expect(button.textContent).toContain("正在重试…");
    act(() => button.click());
    expect(retry).toHaveBeenCalledOnce();
  });

  it("localizes generated fallback copy without translating caller actions or server messages", () => {
    act(() => root.render(<QueryErrorState error={{ status: 500 }} />));
    expect(container.textContent).toContain("发生错误");
    expect(container.textContent).toContain("发生意外错误，请重试。");
    act(() => root.render(<QueryErrorState error={{ status: 400, body: { message: "Upstream detail" } }} action="load custom data" />));
    expect(container.textContent).toContain("load custom data");
    expect(container.textContent).toContain("Upstream detail");
    act(() => root.render(<QueryErrorState error={{ status: 500 }} action="加载设置" locale="zh-CN" />));
    expect(container.textContent).toContain("无法加载设置");
    act(() => root.render(<QueryErrorState error={{ status: 403 }} onRetry={() => {}} />));
    expect(container.querySelector("button")).toBeNull();
  });

  it("presents loading and stale states and preserves a caller-provided label", () => {
    act(() => root.render(<><QueryPlaceholder /><QueryStaleHint /></>));
    expect(container.querySelector('[role="status"][aria-busy="true"]')?.getAttribute("aria-label")).toBe("加载中");
    expect(container.textContent).toContain("重新连接期间已暂停更新…");
    act(() => root.render(<QueryPlaceholder label="Provider custom label" />));
    expect(container.querySelector('[role="status"]')?.getAttribute("aria-label")).toBe("Provider custom label");
  });
});
