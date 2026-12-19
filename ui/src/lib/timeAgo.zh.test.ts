import { afterEach, describe, expect, it, vi } from "vitest";
import { timeAgoZh } from "./timeAgo";

describe("timeAgoZh", () => {
  afterEach(() => vi.useRealTimers());
  it("formats recent and older activity in Chinese", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-19T12:00:00Z"));
    expect(timeAgoZh("2026-12-19T11:59:30Z")).toBe("刚刚");
    expect(timeAgoZh("2026-12-19T11:55:00Z")).toBe("5 分钟前");
    expect(timeAgoZh("2026-12-18T12:00:00Z")).toBe("1 天前");
    expect(timeAgoZh("2026-10-19T12:00:00Z")).toBe("2 个月前");
  });
});
