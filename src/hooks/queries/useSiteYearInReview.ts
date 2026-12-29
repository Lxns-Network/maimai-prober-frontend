import { createContext, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "./queryKeys";
import { isReviewPending } from "./useYearInReview";

interface GameReview {
  charts: {
    days: number;
    regular: number;
    special: number;
    updated: number;
    songs: number;
    revival: { id: number; days: number; date: string; ties: number };
    master: { id: number; notes: number };
    genre: { name: string; count: number };
    biggest: { date: string; count: number };
    hardest: { value: number; ids: number[] };
  };
  aliases: {
    authors: number;
    submitted: number;
    approved: number;
    id: number;
    alias: string;
    votes: number;
  };
  comments: { texts: number; id: number; participants: number };
  ranking: { top: Record<number, number>; months: Record<number, Record<number, number>> };
  rating: { from: number; count: number }[];
}

export interface SiteReview {
  through: string;
  snapshot: string;
  previousAccounts: number;
  registration: Record<string, number>;
  bindings: { maimai: number; chunithm: number; both: number };
  developers: number;
  newApps: number;
  previousReview: { accounts: number; reports: number };
  dailyScores: { date: string; maimai: number; chunithm: number }[];
  weeklyScores: { maimai: number[]; chunithm: number[] }[];
  maimai: GameReview;
  chunithm: GameReview;
}

export const SiteReviewContext = createContext<SiteReview | null>(null);

export function useSiteReview() {
  const report = useContext(SiteReviewContext);
  if (!report) throw new Error("SiteReviewContext is missing");
  return report;
}

export function useSiteYearInReview() {
  return useQuery<SiteReview>({
    queryKey: queryKeys.config.siteYearInReview(2026),
    staleTime: ({ state }) => (state.data?.through === "2026-12-31" ? Infinity : 60_000),
    refetchInterval: ({ state: { data, error } }) => {
      if (isReviewPending(error)) return 10_000;
      if (!data || data.through === "2026-12-31") return false;
      // 截至昨天的快照在下一个北京时间零点才会过期。
      const next = Date.parse(data.through + "T00:00:00+08:00") + 2 * 86_400_000;
      return Math.min(86_400_000, Math.max(30_000, next - Date.now()));
    },
  });
}
