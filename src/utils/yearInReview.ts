import type { ReviewBests, YearInReviewProps } from "@/pages/public/YearInReview";
import { truncateChunithmValue } from "@/utils/chunithm/rating";
import tags from "@/data/tags.json";
import { Game } from "@/types/game";

export const reviewCardSize = { width: 1080, height: 1568 };

export function getReviewWindow(year: number, now = Date.now()) {
  const opensAt = Date.parse(`${year + 1}-01-01T00:00:00+08:00`);
  const closesAt = Date.parse(`${year + 2}-01-01T00:00:00+08:00`);
  return { opensAt, closesAt, upcoming: now < opensAt, expired: now >= closesAt };
}

/** 单日上传量或连续上传天数并列时，取年内最早的记录。 */
export function getUploadHighlights(daily: Record<string, number>) {
  const dates = Object.keys(daily).sort();
  if (dates.length === 0) return null;

  let peak = dates[0];
  let start = 0;
  let longest = 1;
  let streakStart = 0;
  for (let i = 1; i < dates.length; i++) {
    if (daily[dates[i]] > daily[peak]) peak = dates[i];
    if (Date.parse(dates[i]) - Date.parse(dates[i - 1]) !== 24 * 60 * 60 * 1000) start = i;
    const length = i - start + 1;
    if (length > longest) {
      longest = length;
      streakStart = start;
    }
  }
  return {
    peak,
    peakUploads: daily[peak],
    longest,
    streakStart: dates[streakStart],
    streakEnd: dates[streakStart + longest - 1],
  };
}

export interface YearChartVersionItem {
  id: number;
  name: string;
  value: number;
  color: string;
}

export function getGameChartData(game: Game, year: number): YearChartVersionItem[] {
  const versions: Array<{ id: number; name: string; color: string }> = [];

  if (game === "maimai") {
    const baseData: YearChartVersionItem[] = [
      { id: 24000, name: "舞萌 DX 2024 谱面", value: 0, color: "blue.6" },
      { id: 23000, name: "舞萌 DX 2023 谱面", value: 0, color: "grape.6" },
      { id: 22000, name: "舞萌 DX 2022 谱面", value: 0, color: "indigo.6" },
      { id: 21000, name: "舞萌 DX 2021 谱面", value: 0, color: "red.6" },
      { id: 20000, name: "舞萌 DX 谱面", value: 0, color: "yellow.6" },
      { id: 10000, name: "其它", value: 0, color: "gray.6" },
    ];

    if (year >= 2026) {
      versions.push({ id: 26000, name: "舞萌 DX 2027 谱面", color: "pink.6" });
      versions.push({ id: 25500, name: "舞萌 DX 2026 谱面", color: "teal.6" });
    }
    if (year >= 2025) {
      versions.push({ id: 25000, name: "舞萌 DX 2025 谱面", color: "cyan.6" });
    }

    return [...versions.map((item) => ({ ...item, value: 0 })), ...baseData];
  }

  const baseData: YearChartVersionItem[] = [
    { id: 22000, name: "LUMINOUS 谱面", value: 0, color: "pink.6" },
    { id: 21500, name: "SUN PLUS 谱面", value: 0, color: "orange.7" },
    { id: 21000, name: "SUN 谱面", value: 0, color: "orange.6" },
    { id: 20500, name: "NEW PLUS 谱面", value: 0, color: "yellow.7" },
    { id: 20000, name: "NEW 谱面", value: 0, color: "yellow.6" },
    { id: 10000, name: "其它", value: 0, color: "gray.6" },
  ];

  if (year >= 2026) {
    versions.push({ id: 24500, name: "X-VERSE-X 谱面", color: "teal.6" });
    versions.push({ id: 24000, name: "X-VERSE 谱面", color: "cyan.6" });
  }
  if (year >= 2025) {
    versions.push({ id: 23000, name: "VERSE 谱面", color: "violet.6" });
    versions.push({ id: 22500, name: "LUMINOUS PLUS 谱面", color: "grape.6" });
  }

  return [...versions.map((item) => ({ ...item, value: 0 })), ...baseData];
}

export function getLatestVersionUploads(
  game: Game,
  year: number,
  latestVersion: number,
  playerTotalUploads: Record<number, number>,
): number {
  if (game === "maimai") {
    if (year === 2024) return playerTotalUploads[24000] ?? 0;
    if (year === 2025) return playerTotalUploads[25000] ?? 0;
    if (latestVersion >= 26000) {
      return (playerTotalUploads[25500] || 0) + (playerTotalUploads[latestVersion] || 0);
    }
    return playerTotalUploads[latestVersion] || 0;
  }

  const minVersion = year === 2024 ? 21000 : year === 2025 ? 22500 : latestVersion;
  return Object.entries(playerTotalUploads).reduce((sum, [version, value]) => {
    if (parseInt(version, 10) >= minVersion) {
      return sum + value;
    }
    return sum;
  }, 0);
}

export function getLatestVersionTitle(game: Game, year: number, latestVersion?: number): string {
  switch (year) {
    case 2024:
      return game === "maimai" ? "舞萌 DX 2024" : "中二节奏 2025";
    case 2025:
      return game === "maimai" ? "舞萌 DX 2025" : "中二节奏 2026";
    case 2026:
      if (game === "maimai" && latestVersion === 26000) return "舞萌 DX 2026 和 2027";
      return game === "maimai" ? "舞萌 DX 2026" : "中二节奏 2027";
    default:
      return "";
  }
}

export function formatShare(value: number, total: number) {
  if (value === 0) return "0%";
  const percentage = (value / total) * 100;
  return percentage < 1 ? "<1%" : Number(percentage.toFixed(1)) + "%";
}

export function timeSlot(hour: number) {
  return String(hour).padStart(2, "0") + ":00–" + String(hour + 1).padStart(2, "0") + ":59";
}

export const monthDay = (date: string) =>
  `${Number(date.slice(5, 7))} 月 ${Number(date.slice(8))} 日`;

export function rankedCounts(counts: Record<string, number> = {}) {
  return Object.entries(counts)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);
}

const genreNames: Record<string, string> = {
  maimai: "舞萌",
  niconicoボーカロイド: "niconico",
  ゲームバラエティ: "其他游戏",
  オンゲキCHUNITHM: "音击中二",
  東方Project: "东方Project",
  POPSアニメ: "流行 & 动漫",
  宴会場: "宴会场",
};

export function reviewGenres(counts?: Record<string, number>) {
  return rankedCounts(counts).map(([name, value]) => ({ name: genreNames[name] ?? name, value }));
}

export function reviewTags(weights: Record<number, number> = {}) {
  return tags.tags
    .map((tag) => ({
      id: tag.id,
      group: tag.group_id,
      name: tag.localized_name["zh-Hans"],
      description: tag.localized_description["zh-Hans"].replace(/~~/g, ""),
      weight: weights[tag.id],
    }))
    .filter((tag) => tag.weight > 0)
    .sort((a, b) => b.weight - a.weight);
}

export function reviewMonths(timeline: YearInReviewProps["player_song_timeline"], id: number) {
  return Object.entries(timeline)
    .map(([month, ids]) => ({ month: Number(month), rank: (ids ?? []).indexOf(id) + 1 }))
    .filter((item) => item.rank > 0);
}

function snapshotRating(bests: ReviewBests, year: number) {
  if ("standard" in bests) {
    return { value: bests.standard_total + bests.dx_total, usesRecent: false };
  }
  const best30 = bests.bests ?? [];
  const new20 = bests.new_bests ?? [];
  const usesRecent = bests.uses_recent ?? (year === 2025 && new20.length === 0);
  if (usesRecent && best30.length) {
    const sum = best30.reduce((total, score) => total + score.rating, 0);
    return { value: truncateChunithmValue((sum + best30[0].rating * 10) / 40), usesRecent };
  }
  const sum = [...best30, ...new20].reduce(
    (total, score) => total + (year === 2026 ? truncateChunithmValue(score.rating) : score.rating),
    0,
  );
  return { value: truncateChunithmValue(sum / 50), usesRecent: false };
}

export function reviewRating({
  game,
  year,
  rating_growth,
}: Pick<YearInReviewProps, "game" | "year" | "rating_growth">) {
  if (!rating_growth?.earliest_bests || !rating_growth.latest_bests) return null;
  const start = snapshotRating(rating_growth.earliest_bests, year);
  const end = snapshotRating(rating_growth.latest_bests, year);
  const digits = game === "maimai" ? 0 : 2;
  const format = (n: number) =>
    n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return {
    start: start.value,
    end: end.value,
    usesRecent: start.usesRecent || end.usesRecent,
    format,
  };
}

export function reviewMilestones(
  game: Game,
  start: number,
  end: number,
  daily: Record<string, number> = {},
) {
  const mai = game === "maimai";
  const thresholds = mai
    ? [1000, 2000, 4000, 7000, 10000, 12000, 13000, 14000, 14500, 15000]
    : [4, 7, 10, 12, 13.25, 14.5, 15.25, 16];
  const step = mai ? 500 : 0.25;
  const next = thresholds.find((t) => t > end) ?? (Math.floor(end / step) + 1) * step;
  const descending = thresholds.slice().reverse();
  let previous = start;
  let high = start;
  let bestDay: { date: string; gain: number } | undefined;
  let milestone: { date: string; threshold: number; rating: number } | undefined;
  for (const date of Object.keys(daily).sort()) {
    const rating = daily[date];
    const gain = Number((rating - previous).toFixed(2));
    if (gain > (bestDay?.gain ?? 0)) bestDay = { date, gain };
    const threshold = descending.find((t) => t > high && t <= rating);
    if (threshold !== undefined) milestone = { date, threshold, rating };
    high = Math.max(rating, high);
    previous = rating;
  }
  return { bestDay, milestone, next };
}
