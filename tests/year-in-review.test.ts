import { describe, expect, it } from "vitest";
import route from "@/pages/(csr)/year-in-review/+route";
import { onBeforePrerenderStart } from "@/pages/(csr)/year-in-review/+onBeforePrerenderStart";
import {
  getGameChartData,
  getLatestVersionTitle,
  getLatestVersionUploads,
  getReviewWindow,
  getUploadHighlights,
} from "@/utils/yearInReview.ts";

describe("2026 年度总结", () => {
  it("同时支持个人、分享路由和预渲染入口", () => {
    expect(onBeforePrerenderStart()).toContain("/year-in-review/2026");
    expect(route({ urlPathname: "/year-in-review/2026" })).toEqual({
      routeParams: { year: "2026" },
    });
    expect(route({ urlPathname: "/year-in-review/2026/demo" })).toEqual({
      routeParams: { year: "2026", "*": "demo" },
    });
    expect(route({ urlPathname: "/year-in-review/2027" })).toBe(false);
  });

  it("按北京时间从次年元旦开放生成，持续一个自然年", () => {
    const midnight = Date.parse("2026-12-31T16:00:00Z");
    expect(getReviewWindow(2026, midnight - 1).upcoming).toBe(true);
    expect(getReviewWindow(2026, midnight)).toMatchObject({ upcoming: false, expired: false });
    expect(getReviewWindow(2025, midnight).expired).toBe(true);
  });

  it("跨月累计连续上传天数，跳过空白日期，并列时取最早日期", () => {
    expect(
      getUploadHighlights({
        "2026-02-01": 9,
        "2026-01-31": 9,
        "2026-02-03": 2,
        "2026-02-04": 3,
      }),
    ).toEqual({ peak: "2026-01-31", peakUploads: 9, longest: 2, streakStart: "2026-01-31" });
    expect(getUploadHighlights({})).toBeNull();
  });
});

describe("YearInReview summary helpers", () => {
  it("returns descending version buckets with distinct colors for maimai 2026", () => {
    const chart = getGameChartData("maimai", 2026);
    expect(chart.map((item) => item.id)).toEqual([
      26000, 25500, 25000, 24000, 23000, 22000, 21000, 20000, 10000,
    ]);
    expect(new Set(chart.map((item) => item.color)).size).toBe(chart.length);
  });

  it("returns descending version buckets with distinct colors for chunithm 2026", () => {
    const chart = getGameChartData("chunithm", 2026);
    expect(chart.map((item) => item.id)).toEqual([
      24500, 24000, 23000, 22500, 22000, 21500, 21000, 20500, 20000, 10000,
    ]);
    expect(new Set(chart.map((item) => item.color)).size).toBe(chart.length);
  });

  it("omits newer versions for earlier review years", () => {
    expect(getGameChartData("maimai", 2024).map((item) => item.id)).toEqual([
      24000, 23000, 22000, 21000, 20000, 10000,
    ]);
    expect(getGameChartData("maimai", 2025).map((item) => item.id)).toEqual([
      25000, 24000, 23000, 22000, 21000, 20000, 10000,
    ]);
    expect(getGameChartData("chunithm", 2025).map((item) => item.id)).toEqual([
      23000, 22500, 22000, 21500, 21000, 20500, 20000, 10000,
    ]);
  });

  it("computes latest version uploads consistently for maimai 25500 and 26000", () => {
    const uploads = { 25000: 10, 25500: 25, 26000: 7 };
    expect(getLatestVersionUploads("maimai", 2026, 25500, uploads)).toBe(25);
    expect(getLatestVersionUploads("maimai", 2026, 26000, uploads)).toBe(32);
  });

  it("computes latest version uploads by release wave for chunithm", () => {
    const uploads = { 20500: 5, 21000: 6, 22000: 7, 22500: 8, 23000: 9, 24000: 11, 24500: 4 };
    expect(getLatestVersionUploads("chunithm", 2024, 22000, uploads)).toBe(45);
    expect(getLatestVersionUploads("chunithm", 2025, 23000, uploads)).toBe(32);
    expect(getLatestVersionUploads("chunithm", 2026, 24000, uploads)).toBe(15);
    expect(getLatestVersionUploads("chunithm", 2026, 24500, uploads)).toBe(4);
  });

  it("maps review year titles including 2026", () => {
    expect(getLatestVersionTitle("maimai", 2024)).toBe("舞萌 DX 2024");
    expect(getLatestVersionTitle("maimai", 2025)).toBe("舞萌 DX 2025");
    expect(getLatestVersionTitle("maimai", 2026)).toBe("舞萌 DX 2026");
    expect(getLatestVersionTitle("maimai", 2026, 26000)).toBe("舞萌 DX 2026 和 2027");
    expect(getLatestVersionTitle("chunithm", 2024)).toBe("中二节奏 2025");
    expect(getLatestVersionTitle("chunithm", 2025)).toBe("中二节奏 2026");
    expect(getLatestVersionTitle("chunithm", 2026)).toBe("中二节奏 2027");
  });
});
