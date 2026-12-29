import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Game } from "@/types/game";
import { YearInReviewProps } from "@/pages/public/YearInReview.tsx";
import { useEffect, useState } from "react";
import { getReviewWindow } from "@/utils/yearInReview.ts";
import { isTokenUndefined } from "@/utils/session";
import { queryKeys } from "./queryKeys.ts";

const MAX_TIMEOUT_MS = 2 ** 31 - 1;

export function isReviewPending(error: Error | null) {
  return error?.message === "site year in review pending";
}

export function useReviewWindow(year: number, shareToken?: string) {
  const [now, setNow] = useState(Date.now);
  const { upcoming, expired, opensAt, closesAt } = getReviewWindow(year, now);
  useEffect(() => {
    if (shareToken || expired) return;
    const nextBoundary = upcoming ? opensAt : closesAt;
    const delay = Math.min(nextBoundary - Date.now(), MAX_TIMEOUT_MS);
    const timer = window.setTimeout(() => setNow(Date.now()), delay);
    return () => window.clearTimeout(timer);
  }, [now, upcoming, expired, opensAt, closesAt, shareToken]);
  return { upcoming: upcoming && !shareToken, expired };
}

export const useYearInReview = (game: Game, year: number, shareToken?: string, agree?: boolean) => {
  const { upcoming, expired } = useReviewWindow(year, shareToken);
  const queryClient = useQueryClient();
  const queryKey = queryKeys.player.yearInReview(game, year, shareToken, agree);

  const { data, error, isLoading, refetch } = useQuery<YearInReviewProps>({
    queryKey,
    enabled: !!shareToken || (!upcoming && !isTokenUndefined()),
    staleTime: Infinity,
    refetchInterval: ({ state }) => (isReviewPending(state.error) ? 10_000 : false),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return {
    data,
    setShareToken: (token: string) =>
      queryClient.setQueryData<YearInReviewProps>(queryKey, (review) =>
        review ? { ...review, share_token: token } : undefined,
      ),
    isLoading,
    waitingForSite: isReviewPending(error),
    error,
    refetch,
    upcoming,
    expired,
  };
};
