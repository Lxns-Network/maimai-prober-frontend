import { rankData } from "@/data/scoreRanks.ts";
import { MaimaiScoreHistory } from "./maimai/ScoreHistory.tsx";
import { ChunithmScoreHistory } from "./chunithm/ScoreHistory.tsx";
import { ChunithmScoreProps, MaimaiScoreProps } from "@/types/score";
import { Game } from "@/types/game";
import { Center, Loader } from "@mantine/core";
import { IconDoorEnter } from "@tabler/icons-react";
import { EmptyState } from "@/components/EmptyState.tsx";
import { QueryErrorState } from "@/components/QueryErrorState";
import { isMissingScore } from "@/utils/errors";
import { useScoreHistory } from "@/hooks/queries/useScoreHistory.ts";

export const ScoreHistory = ({
  game,
  score,
  minRank,
  isBuddy,
}: {
  game: Game;
  score: MaimaiScoreProps | ChunithmScoreProps | null;
  minRank: string;
  isBuddy: boolean;
}) => {
  const isLoggedOut = !localStorage.getItem("token");
  const { historyScores, isLoading, error, refetch } = useScoreHistory(game, score);

  if (isLoggedOut) {
    return <EmptyState icon={IconDoorEnter} title="请登录后查看历史记录" py={0} />;
  }

  if (!score || isLoading) {
    return (
      <Center>
        <Loader />
      </Center>
    );
  }

  if (error && !historyScores.length && !isMissingScore(error)) {
    return <QueryErrorState title="历史记录加载失败" description={error} onRetry={refetch} />;
  }

  return (
    <>
      {game === "maimai" ? (
        <MaimaiScoreHistory
          scores={historyScores as MaimaiScoreProps[]}
          isBuddy={isBuddy}
          minAchievements={rankData.maimai[minRank as keyof typeof rankData.maimai]}
        />
      ) : (
        <ChunithmScoreHistory
          scores={historyScores as ChunithmScoreProps[]}
          minScore={rankData.chunithm[minRank as keyof typeof rankData.chunithm]}
        />
      )}
    </>
  );
};
