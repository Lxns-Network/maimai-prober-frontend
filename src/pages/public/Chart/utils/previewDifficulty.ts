import type { AvailableDifficulties, ChartDifficulty } from "@lxns-network/maimai-chart-engine";

/** BUDDY 链接中的 0 / 1 表示左右分轨，对应 Simai 的 2 / 102。 */
export function previewDifficultyIndex(difficulty: ChartDifficulty) {
  return difficulty === 102 ? 1 : difficulty - 2;
}

export function selectPreviewDifficulty(available: AvailableDifficulties, index?: string) {
  const tracks = (Object.keys(available).map(Number) as ChartDifficulty[]).filter(
    (track) => available[track],
  );
  const requested = tracks.find((track) => String(previewDifficultyIndex(track)) === index);
  return requested ?? (available[102] && available[2] ? 2 : tracks.pop());
}
