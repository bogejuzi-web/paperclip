// @vitest-environment jsdom

import { act, lazy } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DeferredOverlay } from "./DeferredOverlay";

const captureBrowserExceptionMock = vi.hoisted(() => vi.fn());

vi.mock("../lib/sentry", () => ({
  captureBrowserException: (...args: unknown[]) => captureBrowserExceptionMock(...args),
}));

function OverlayBoom(): never {
  throw new Error("overlay exploded");
}

describe("DeferredOverlay", () => {
  let container: HTMLDivElement;
  let root: Root;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    consoleErrorSpy.mockRestore();
    captureBrowserExceptionMock.mockClear();
  });

  it("shows a cancelable loading state while the dialog loads", () => {
    const Pending = lazy(() => new Promise<never>(() => {}));
    const onClose = vi.fn();
    act(() => root.render(<DeferredOverlay requested title="新建项目" onClose={onClose}><Pending /></DeferredOverlay>));
    expect(document.body.textContent).toContain("正在加载新建项目…");
    const cancel = Array.from(document.querySelectorAll("button")).find((button) => button.textContent === "取消");
    expect(cancel).toBeTruthy();
    act(() => cancel!.click());
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("reports an overlay failure with its boundary and component stack", () => {
    act(() => {
      root.render(
        <DeferredOverlay requested title="新建任务" onClose={() => {}}>
          <OverlayBoom />
        </DeferredOverlay>,
      );
    });

    expect(document.body.textContent).toContain("无法打开新建任务");
    expect(document.body.textContent).toContain("关闭此窗口以继续操作。请刷新页面后重试。");
    expect(captureBrowserExceptionMock).toHaveBeenCalledTimes(1);
    expect(captureBrowserExceptionMock).toHaveBeenCalledWith(expect.any(Error), {
      boundary: "overlay",
      componentStack: expect.stringContaining("OverlayBoom"),
    });
  });
});
