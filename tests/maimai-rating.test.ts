import { describe, expect, it } from "vitest";
import {
  calculateMaimaiRating,
  getMaimaiAllPerfectBonus,
  getMaimaiBest15Subtitle,
  requiredMaimaiAchievement,
} from "@/utils/maimai/rating.ts";

describe("maimai rating calculation", () => {
  it("matches base DX Rating formula and caps achievement at 100.5%", () => {
    expect(calculateMaimaiRating(14.0, 100.5)).toBeCloseTo(315.168, 6);
    expect(calculateMaimaiRating(14.0, 101.0)).toBeCloseTo(315.168, 6);
    expect(calculateMaimaiRating(14.0, 100.0)).toBeCloseTo(302.4, 6);
    expect(calculateMaimaiRating(14.0, 99.9999)).toBeCloseTo(299.5997004, 6);
  });

  it("adds integer bonus only when constant and achievement are positive", () => {
    const base = calculateMaimaiRating(14.0, 100.5);
    expect(calculateMaimaiRating(14.0, 100.5, 1)).toBeCloseTo(base + 1, 6);
    expect(calculateMaimaiRating(0, 100.5, 1)).toBe(0);
    expect(calculateMaimaiRating(14.0, 0, 1)).toBe(0);
  });

  it("gates ALL PERFECT bonus on 100.5000% and above", () => {
    expect(getMaimaiAllPerfectBonus(true, 101.0)).toBe(1);
    expect(getMaimaiAllPerfectBonus(true, 100.5)).toBe(1);
    expect(getMaimaiAllPerfectBonus(true, 100.4999)).toBe(0);
    expect(getMaimaiAllPerfectBonus(true, 100.0)).toBe(0);
    expect(getMaimaiAllPerfectBonus(true, 99.9999)).toBe(0);
    expect(getMaimaiAllPerfectBonus(false, 100.5)).toBe(0);
  });

  it("resolves required achievement with and without ALL PERFECT bonus", () => {
    expect(requiredMaimaiAchievement(13.3, 300, false)).toBeNull();
    expect(requiredMaimaiAchievement(13.3, 300, true)).toBe(100.5);
    expect(requiredMaimaiAchievement(14.0, 316, false)).toBeNull();
    expect(requiredMaimaiAchievement(14.0, 316, true)).toBe(100.5);
    expect(
      calculateMaimaiRating(14.0, 100.5, getMaimaiAllPerfectBonus(true, 100.5)),
    ).toBeGreaterThanOrEqual(316);

    expect(requiredMaimaiAchievement(13.8, 300, true)).toBe(
      requiredMaimaiAchievement(13.8, 300, false),
    );
    expect(requiredMaimaiAchievement(14.1, 300, true)).toBe(
      requiredMaimaiAchievement(14.1, 300, false),
    );
    expect(requiredMaimaiAchievement(15.0, 400, true)).toBeNull();
  });

  it("updates Best 15 subtitle starting at version 26000", () => {
    expect(getMaimaiBest15Subtitle(25500)).toBe("现版本最佳曲目");
    expect(getMaimaiBest15Subtitle(26000)).toBe("现版本及上一版本最佳曲目");
  });
});
