import { describe, expect, it } from "vitest";
import route from "@/pages/(csr)/year-in-review/+route";
import { onBeforePrerenderStart } from "@/pages/(csr)/year-in-review/+onBeforePrerenderStart";
import {
  getGameChartData,
  getLatestVersionTitle,
  getLatestVersionUploads,
  getRankingHighlights,
  getReviewWindow,
  getUploadHighlights,
  formatShare,
  monthlyRankChange,
  reviewGenres,
  reviewMonths,
  reviewMilestones,
  reviewRating,
  timeSlot,
} from "@/utils/yearInReview.ts";

describe("2026 年度总结", () => {
  it("展示非零小占比、完整曲风和两小时上传区间", () => {
    expect(formatShare(5, 1779)).toBe("<1%");
    expect(formatShare(0, 1779)).toBe("0%");
    expect(timeSlot(0)).toBe("00:00–01:59");
    expect(timeSlot(22)).toBe("22:00–23:59");
    const genres = reviewGenres({ maimai: 8, B: 7, C: 6, D: 5, E: 4, F: 3, POPSアニメ: 2 });
    expect(genres[6]).toEqual({ name: "流行 & 动漫", value: 2 });
  });

  it("按月份列出一首歌进过的月榜和当月名次", () => {
    expect(reviewMonths({ 11: [2, 1010], 6: [1010], 2: [], 1: [2] }, 1010)).toEqual([
      { month: 6, rank: 1 },
      { month: 11, rank: 2 },
    ]);
  });

  it("展示最长连冠，连续上榜优先选曾登顶却未进年榜的另一首曲目", () => {
    const months = {
      1: [1, 2],
      2: [1, 2],
      3: [2, 3],
      4: [3, 11, 2],
      5: [3, 11, 2],
      6: [3, 11],
      7: [11],
      8: [4, 11],
    };
    const annual = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(getRankingHighlights(months, annual, "游玩")).toMatchObject([
      { id: 3, title: "连续登顶", text: "4 月到 6 月，连续 3 个月拿下月榜冠军" },
      {
        id: 11,
        title: "连续 5 个月上榜",
        text: "4 月到 8 月稳居前三，7 月登顶，却与年榜前十擦肩而过",
      },
    ]);
  });

  it("连冠与三个月上榜各展示一首，跳过同一首曲目的其他纪录", () => {
    const months = { 3: [1], 4: [1, 2], 5: [2, 1], 6: [3, 2] };
    expect(getRankingHighlights(months, [1, 2, 3], "上传")).toMatchObject([
      { id: 1, title: "连续登顶", text: "3 月和 4 月连续拿下月榜冠军" },
      { id: 2, title: "连续三个月上榜", text: "4 月到 6 月稳居前三，5 月登顶" },
    ]);
  });

  it("个人榜按上传次数展示年榜冠军，缺月和空月均中断连冠", () => {
    expect(getRankingHighlights({ 1: [], 2: [] }, [1], "上传")).toEqual([]);
    const months = { 1: [1, 2], 2: [], 3: [1], 5: [1] };
    expect(getRankingHighlights(months, [2, 1], "上传")).toMatchObject([
      { id: 2, title: "年榜冠军", text: "月榜最高第 2 名，全年上传次数却排在第一" },
      { id: 1, title: "重返前三", text: "1 月上榜后，3 月再次进入月榜前三" },
    ]);
    expect(getRankingHighlights({ 1: [1, 2, 3], 2: [3] }, [1, 2, 3], "上传")).toMatchObject([
      { id: 3, title: "跃居榜首", text: "从 1 月的第 3 名升至 2 月的第 1 名" },
    ]);
  });

  it("按自然上月计算升降，区分首次进入前三和重返前三", () => {
    const months = { 1: [10, 20, 30], 2: [40, 20, 10], 3: [10, 20, 30] };
    expect(monthlyRankChange(months, 1, 10)).toBeUndefined();
    expect(monthlyRankChange(months, 2, 40)).toBe("new");
    expect(monthlyRankChange(months, 2, 10)).toBe(-2);
    expect(monthlyRankChange(months, 3, 10)).toBe(2);
    expect(monthlyRankChange(months, 3, 20)).toBe(0);
    expect(monthlyRankChange(months, 3, 30)).toBe("returning");
  });

  it("以首条记录为起点，首次达到的最高框色只计一次", () => {
    const result = reviewMilestones("chunithm", 15.25, 16.05, {
      "2026-04-12": 16.05,
      "2026-02-03": 16.01,
      "2026-03-01": 15.99,
      "2026-01-01": 15.4,
    });
    expect(result.milestone).toEqual({ date: "2026-02-03", threshold: 16, rating: 16.01 });
    expect(result.bestDay).toEqual({ date: "2026-02-03", gain: 0.61 });
    expect(result.next).toBe(16.25);
    const previous = reviewMilestones("maimai", 15000, 15001, {
      "2026-08-01": 14999,
      "2026-08-02": 15001,
    });
    expect(previous.milestone).toBeUndefined();
    expect(previous.next).toBe(15500);
  });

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
    ).toEqual({
      peak: "2026-01-31",
      peakUploads: 9,
      longest: 2,
      streakStart: "2026-01-31",
      streakEnd: "2026-02-01",
    });
    expect(getUploadHighlights({})).toBeNull();
  });
});

describe("YearInReview summary helpers", () => {
  it("按总结年份统计舞萌旧版新曲，兼容跨版本生成的存档", () => {
    const uploads = { 24000: 4, 25000: 5, 25500: 6, 26000: 7 };
    expect(getLatestVersionUploads("maimai", 2024, 25000, uploads)).toBe(4);
    expect(getLatestVersionUploads("maimai", 2025, 26000, uploads)).toBe(5);
    expect(getLatestVersionUploads("maimai", 2025, 25500, { 24000: 2 })).toBe(0);
  });

  it("中二节奏跨版本时分别使用两次快照的评分规则，即使新曲列表为空", () => {
    const score = {
      id: 456,
      song_name: "ケロ⑨destiny",
      level: "13+",
      level_index: 3,
      score: 1000000,
      rating: 14.8,
      over_power: 60,
      clear: "clear",
      full_combo: "",
      full_chain: "",
      rank: "ss",
      upload_time: "2025-01-31T12:00:00Z",
    };
    const bests = { bests: [score], selections: [], new_bests: [] };
    const before = { ...bests, uses_recent: true };
    const after = { ...bests, uses_recent: false };
    expect(
      reviewRating({
        game: "chunithm",
        year: 2025,
        rating_growth: { earliest_bests: before, latest_bests: after },
      }),
    ).toMatchObject({ start: 4.07, end: 0.29, usesRecent: true });
    expect(
      reviewRating({
        game: "chunithm",
        year: 2025,
        rating_growth: { earliest_bests: after, latest_bests: after },
      }),
    ).toMatchObject({ start: 0.29, end: 0.29, usesRecent: false });
    expect(
      reviewRating({
        game: "chunithm",
        year: 2025,
        rating_growth: { earliest_bests: bests, latest_bests: bests },
      }),
    ).toMatchObject({ start: 4.07, end: 4.07 });
  });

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
