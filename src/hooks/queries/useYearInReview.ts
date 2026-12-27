import { useQuery } from "@tanstack/react-query";
import { Game } from "@/types/game";
import { YearInReviewProps } from "@/pages/public/YearInReview.tsx";
import { useEffect, useState } from "react";
import { getReviewWindow } from "@/utils/yearInReview.ts";
import { isTokenUndefined } from "@/utils/session";
import { queryKeys } from "./queryKeys.ts";

const MAX_TIMEOUT_MS = 2 ** 31 - 1;

export const useYearInReview = (game: Game, year: number, shareToken?: string, agree?: boolean) => {
  const [now, setNow] = useState(Date.now);
  const { upcoming, expired, opensAt, closesAt } = getReviewWindow(year, now);
  useEffect(() => {
    if (shareToken || expired) return;
    const nextBoundary = upcoming ? opensAt : closesAt;
    const delay = Math.min(nextBoundary - Date.now(), MAX_TIMEOUT_MS);
    const timer = window.setTimeout(() => setNow(Date.now()), delay);
    return () => window.clearTimeout(timer);
  }, [now, upcoming, expired, opensAt, closesAt, shareToken]);

  const { data, error, isLoading, refetch } = useQuery<YearInReviewProps>({
    queryKey: queryKeys.player.yearInReview(game, year, shareToken, agree),
    enabled: !!shareToken || (!upcoming && !isTokenUndefined()),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return {
    data,
    isLoading,
    error,
    refetch,
    upcoming: upcoming && !shareToken,
    expired,
  };
};
