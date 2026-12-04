import { expect, it } from "vitest";
import {
  getAvailableDifficulties,
  parseSimaiChart,
} from "../packages/maimai-chart-engine/src/core/parser/SimaiParser";
import {
  previewDifficultyIndex,
  selectPreviewDifficulty,
} from "../src/pages/public/Chart/utils/previewDifficulty";

it("opens each BUDDY link on its own track and keeps the side in a shared link", () => {
  const text = "&bpm=120\n&lv_2=12?\n&inote_2=1,2,\n&lv_102=13?\n&des_102=right\n&inote_102=8,";
  const available = getAvailableDifficulties(text);
  expect(available).toEqual({ 2: true, 102: true });
  expect(selectPreviewDifficulty(available)).toBe(2);
  const left = parseSimaiChart(text, selectPreviewDifficulty(available, "0"));
  const right = parseSimaiChart(text, selectPreviewDifficulty(available, "1"));
  expect(left.notes.map((note) => note.position)).toEqual([1, 2]);
  expect(right.notes.map((note) => note.position)).toEqual([8]);
  expect(right.level.lv_102).toBe("13?");
  expect(right.designer).toBe("right");
  expect(previewDifficultyIndex(right.difficulty!)).toBe(1);
});

it("still resolves an ordinary difficulty index and defaults to the highest available", () => {
  const available = { 2: true, 3: true, 5: true };
  expect(selectPreviewDifficulty(available, "1")).toBe(3);
  expect(selectPreviewDifficulty(available)).toBe(5);
  expect(selectPreviewDifficulty({})).toBeUndefined();
});
