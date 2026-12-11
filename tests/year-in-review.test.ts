import { describe, expect, it } from "vitest";
import {
  getGameChartData,
  getLatestVersionTitle,
  getLatestVersionUploads,
} from "@/utils/yearInReview.ts";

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
    expect(getLatestVersionTitle("chunithm", 2024)).toBe("中二节奏 2025");
    expect(getLatestVersionTitle("chunithm", 2025)).toBe("中二节奏 2026");
    expect(getLatestVersionTitle("chunithm", 2026)).toBe("中二节奏 2027");
  });
});
