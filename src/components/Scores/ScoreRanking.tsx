import { Game } from "@/types/game";
import { ChunithmScoreProps, MaimaiScoreProps } from "@/types/score";
import { Center, Divider, Loader, Stack, Text } from "@mantine/core";
import { IconCloudUpload, IconDatabaseOff, IconDoorEnter } from "@tabler/icons-react";
import { EmptyState } from "@/components/EmptyState.tsx";
import { QueryErrorState } from "@/components/QueryErrorState";
import { isMissingScore } from "@/utils/errors";
import { usePlayer } from "@/hooks/queries/usePlayer.ts";
import { useScoreRanking } from "@/hooks/queries/useScoreRanking.ts";
import { RankingRow } from "./RankingRow.tsx";

export const ScoreRanking = ({
  game,
  score,
}: {
  game: Game;
  score: MaimaiScoreProps | ChunithmScoreProps | null;
}) => {
  const isLoggedOut = !localStorage.getItem("token");
  const {
    player,
    isLoading: playerLoading,
    error: playerError,
    invalidate: reloadPlayer,
  } = usePlayer(game);
  const { rankingScores, isLoading, error, refetch } = useScoreRanking(game, score);

  if (!isLoggedOut && playerError && !player) {
    return (
      <QueryErrorState title="玩家信息加载失败" description={playerError} onRetry={reloadPlayer} />
    );
  }

  if (isLoggedOut || (!player && !playerLoading)) {
    return (
      <EmptyState
        icon={isLoggedOut ? IconDoorEnter : IconCloudUpload}
        title={isLoggedOut ? "请登录后查看排行" : "请同步游戏数据后查看排行"}
        py={0}
      />
    );
  }

  if (!score || playerLoading || isLoading) {
    return (
      <Center>
        <Loader />
      </Center>
    );
  }

  if (error && !rankingScores.length && !isMissingScore(error)) {
    return <QueryErrorState title="排行加载失败" description={error} onRetry={refetch} />;
  }

  if (rankingScores.length === 0) {
    return <EmptyState icon={IconDatabaseOff} title="暂无排行数据" py={0} />;
  }

  return (
    <Stack gap="xs">
      {rankingScores.map((rankingScore, index) => (
        <div
          key={`${game}:${score.id}:${"type" in score && score.type}:${score.level_index}:${index}`}
        >
          {rankingScore.ranking > 11 && (
            <Divider
              variant="dashed"
              labelPosition="center"
              label={`相差 ${rankingScore.ranking - rankingScores[index - 1].ranking} 名`}
              mb="xs"
            />
          )}
          <RankingRow
            rank={rankingScore.ranking}
            achievements={rankingScore.achievements}
            score={rankingScore.score}
            highlighted={rankingScore.is_self}
            pos={rankingScore.ranking > 10 ? "sticky" : undefined}
            bottom={16}
            name={
              <Text lineClamp={1} c={rankingScore.player_name ? undefined : "dimmed"}>
                {rankingScore.player_name || "[已隐藏]"}
              </Text>
            }
          />
        </div>
      ))}
      <Text fz="xs" c="dimmed">
        ※ 该排行榜基于落雪咖啡屋 maimai DX 查分器数据，结果仅供参考。
      </Text>
    </Stack>
  );
};
