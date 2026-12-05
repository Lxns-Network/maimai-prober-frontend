import { describe, expect, it } from "vitest";
import { ChunithmScoreProps, MaimaiScoreProps } from "@/types/score";
import { ChunithmSongList, ChunithmSongProps } from "@/utils/api/song/chunithm.ts";
import { MaimaiSongList, MaimaiSongProps } from "@/utils/api/song/maimai.ts";
import {
  chartLevelSortKey,
  compareChartLevelKeys,
  compareScores,
  formatScoreGap,
  ratingGap,
  scoreGap,
} from "@/utils/scoreCompare.ts";

const maimai = (
  id: number,
  type: string,
  achievements: number,
  dx_rating = 0,
  level_index = 3,
): MaimaiScoreProps => ({
  id,
  type,
  level_index,
  achievements,
  dx_rating,
  song_name: `song ${id}`,
  level: "13",
  fc: "",
  fs: "",
  dx_score: 0,
  dx_star: 0,
  rate: "sss",
  upload_time: "2026-01-01T00:00:00Z",
});

const chunithm = (id: number, score: number): ChunithmScoreProps => ({
  id,
  score,
  level_index: 3,
  song_name: `song ${id}`,
  level: "13",
  rating: 0,
  over_power: 0,
  clear: "clear",
  full_combo: "",
  full_chain: "",
  rank: "sss",
  upload_time: "2026-01-01T00:00:00Z",
});

describe("compareScores", () => {
  it("pairs charts by id, chart type and difficulty", () => {
    const mine = [maimai(1, "dx", 100.5), maimai(1, "standard", 99), maimai(2, "dx", 97)];
    const theirs = [
      maimai(1, "dx", 100.1),
      maimai(1, "standard", 99.5),
      maimai(2, "dx", 97, 0, 2),
      maimai(3, "dx", 98, 250),
      maimai(4, "dx", 99, 300),
    ];

    const result = compareScores(mine, theirs);

    expect(result.ahead.map((pair) => pair.theirs.type)).toEqual(["dx"]);
    expect(result.ahead[0].gap).toBe(0.4);
    expect(result.behind.map((pair) => pair.theirs.type)).toEqual(["standard"]);
    expect(result.tied).toEqual([]);
    expect(result.onlyTheirs.map((score) => [score.id, score.level_index])).toEqual([
      [4, 3],
      [3, 3],
      [2, 2],
    ]);
    expect(result.onlyMineCount).toBe(1);
  });

  it("treats float noise in achievements as a tie", () => {
    const result = compareScores([maimai(1, "dx", 100.1 + 0.2)], [maimai(1, "dx", 100.3)]);
    expect(result.tied).toHaveLength(1);
    expect(result.ahead).toHaveLength(0);
  });

  it("orders the largest deficits and leads first", () => {
    const mine = [chunithm(1, 1_000_000), chunithm(2, 990_000), chunithm(3, 1_009_000)];
    const theirs = [chunithm(1, 1_005_000), chunithm(2, 1_000_000), chunithm(3, 1_001_000)];

    const result = compareScores(mine, theirs);

    expect(result.behind.map((pair) => pair.gap)).toEqual([-10_000, -5_000]);
    expect(result.ahead.map((pair) => pair.gap)).toEqual([8_000]);
  });

  it("ignores unplayed placeholder scores", () => {
    const result = compareScores([maimai(1, "dx", -1)], [maimai(1, "dx", 99), maimai(2, "dx", -1)]);
    expect(result.onlyTheirs.map((score) => score.id)).toEqual([1]);
    expect(result.onlyMineCount).toBe(0);
  });

  it("classifies by DX score when that metric is selected", () => {
    const mine = { ...maimai(1, "dx", 100.5), dx_score: 1_000 };
    const theirs = { ...maimai(1, "dx", 100.1), dx_score: 1_020 };

    expect(compareScores([mine], [theirs]).ahead).toHaveLength(1);
    const result = compareScores([mine], [theirs], "dx_score");
    expect(result.behind.map((pair) => pair.gap)).toEqual([-20]);
  });
});

describe("score gap formatting", () => {
  it("formats from the current player's point of view", () => {
    expect(scoreGap(maimai(1, "dx", 99.5), maimai(1, "dx", 100.25))).toBe(-0.75);
    expect(formatScoreGap("maimai", -0.75)).toBe("-0.7500%");
    expect(formatScoreGap("chunithm", 12_345)).toBe("+12,345");
    expect(formatScoreGap("chunithm", 0)).toBe("");
    expect(formatScoreGap("maimai", 1_234, "dx_score")).toBe("+1,234");
  });
});

describe("ratingGap", () => {
  it("measures how much rating the current player would gain by matching the friend", () => {
    expect(ratingGap(maimai(1, "dx", 99.5, 280), maimai(1, "dx", 100.5, 300))).toBe(-20);
    expect(ratingGap(undefined, maimai(1, "dx", 100.5, 300))).toBe(-300);
  });

  it("rounds CHUNITHM rating noise", () => {
    const mine = { ...chunithm(1, 1_000_000), rating: 16.1 };
    const theirs = { ...chunithm(1, 1_005_000), rating: 16.3 };
    expect(ratingGap(mine, theirs)).toBe(-0.2);
  });
});

describe("chart level sorting", () => {
  const sortedIds = <T extends MaimaiScoreProps | ChunithmScoreProps>(
    songList: MaimaiSongList | ChunithmSongList,
    scores: T[],
    descending: boolean,
  ) =>
    scores
      .map((score) => ({ score, key: chartLevelSortKey(songList, score) }))
      .sort((a, b) => compareChartLevelKeys(a.key, b.key, descending))
      .map(({ score }) => score.id);

  it("orders UTAGE charts by their nominal level after charts with a constant", () => {
    const songList = new MaimaiSongList();
    songList.songs = [
      { id: 1, difficulties: { dx: [{ level: "13+", level_value: 13.7 }] } },
      { id: 2, difficulties: { dx: [{ level: "14", level_value: 14.2 }] } },
      { id: 100001, difficulties: { utage: [{ level: "13?", level_value: 0 }] } },
      { id: 100002, difficulties: { utage: [{ level: "14+?", level_value: 0 }] } },
      { id: 100003, difficulties: { utage: [{ level: "14?", level_value: 0 }] } },
    ] as unknown as MaimaiSongProps[];
    const scores = [
      maimai(100001, "utage", 100, 0, 0),
      maimai(999, "dx", 100, 0, 0),
      maimai(1, "dx", 100, 0, 0),
      maimai(100002, "utage", 100, 0, 0),
      maimai(2, "dx", 100, 0, 0),
      maimai(100003, "utage", 100, 0, 0),
    ];

    expect(sortedIds(songList, scores, true)).toEqual([2, 1, 100002, 100003, 100001, 999]);
    expect(sortedIds(songList, scores, false)).toEqual([1, 2, 100001, 100003, 100002, 999]);
  });

  it("orders WORLD'S END charts by star count after charts with a constant", () => {
    const songList = new ChunithmSongList();
    songList.songs = [
      { id: 10, difficulties: [{ difficulty: 3, level: "14+", level_value: 14.5 }] },
      { id: 8000, difficulties: [{ difficulty: 5, level: "0", level_value: 0, star: 3 }] },
      { id: 8001, difficulties: [{ difficulty: 5, level: "0", level_value: 0, star: 5 }] },
    ] as unknown as ChunithmSongProps[];
    const scores = [
      { ...chunithm(8000, 1_000_000), level_index: 5 },
      { ...chunithm(8001, 1_000_000), level_index: 5 },
      chunithm(10, 1_000_000),
    ];

    expect(sortedIds(songList, scores, true)).toEqual([10, 8001, 8000]);
    expect(sortedIds(songList, scores, false)).toEqual([10, 8000, 8001]);
  });
});
