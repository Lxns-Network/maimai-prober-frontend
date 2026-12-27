import { Game } from "@/types/game";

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
  let streakStart = dates[0];
  for (let i = 1; i < dates.length; i++) {
    if (daily[dates[i]] > daily[peak]) peak = dates[i];
    if (Date.parse(dates[i]) - Date.parse(dates[i - 1]) !== 24 * 60 * 60 * 1000) start = i;
    const length = i - start + 1;
    if (length > longest) {
      longest = length;
      streakStart = dates[start];
    }
  }
  return { peak, peakUploads: daily[peak], longest, streakStart };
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
