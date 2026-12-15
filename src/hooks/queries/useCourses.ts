import { useQuery } from "@tanstack/react-query";
import type { Game } from "@/types/game";
import type { CollectionRequiredSongProps } from "@/types/player";
import type { MaimaiSongProps } from "@/utils/api/song/maimai";
import { queryKeys } from "./queryKeys";
import { resourceQueryFn } from "./queryFn";

export interface CourseSong extends Pick<CollectionRequiredSongProps, "id" | "title"> {
  type?: "standard" | "dx";
  difficulty: number;
}

export interface CourseLevelRange {
  min_level: number;
  max_level: number;
  difficulties?: number[];
}

export interface Course {
  id: number;
  name: string;
  category: string;
  course_rank?: number;
  life: number;
  recover: number;
  damage: Record<string, number>;
  songs?: CourseSong[];
  level_ranges?: CourseLevelRange[];
  pools?: CourseSong[][];
}

const excludedLockTypes = new Set([2, 3, 4, 5]);

export function getExcludedMaimaiCharts(
  songs: MaimaiSongProps[],
  range: CourseLevelRange,
  nextVersion: number | null,
): CourseSong[] {
  const excluded: CourseSong[] = [];
  for (const song of songs) {
    if (song.disabled) continue;
    for (const type of ["standard", "dx"] as const) {
      for (const chart of song.difficulties[type]) {
        if (!chart.lock_type || !excludedLockTypes.has(chart.lock_type)) continue;
        if (nextVersion !== null && chart.version >= nextVersion) continue;
        if (!range.difficulties?.includes(chart.difficulty)) continue;
        if (chart.level_value < range.min_level || chart.level_value > range.max_level) continue;
        excluded.push({ id: song.id, title: song.title, type, difficulty: chart.difficulty });
      }
    }
  }
  return excluded;
}

export const useCourses = (game: Game) =>
  useQuery<{ courses: Course[] }>({
    queryKey: queryKeys.courses.list(game),
    queryFn: resourceQueryFn,
  });
