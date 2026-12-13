import { ReactNode } from "react";
import { Box, Group, Loader, Space, Stack, Text, Title } from "@mantine/core";
import { EmptyState } from "@/components/EmptyState.tsx";
import { ScoreList } from "@/components/Scores/ScoreList.tsx";
import { useBests } from "@/hooks/queries/useBests.ts";
import { IconDatabaseOff } from "@tabler/icons-react";
import { QueryErrorState } from "@/components/QueryErrorState";
import { isMissingScore } from "@/utils/errors";
import { RatingConstantAnalysis } from "@/components/Scores/RatingConstantAnalysis.tsx";
import { useActiveResourceVersion } from "@/hooks/queries/useSiteConfig.ts";
import useGame from "@/hooks/useGame.ts";
import { ChunithmScoreProps, MaimaiScoreProps } from "@/types/score";
import { getMaimaiBest15Subtitle } from "@/utils/maimai/rating.ts";

export function BestsGroup({
  title,
  subtitle,
  scores,
  readOnly,
  renderFooter,
}: {
  title: string;
  subtitle: string;
  scores: (MaimaiScoreProps | ChunithmScoreProps)[];
  readOnly?: boolean;
  renderFooter?: (score: MaimaiScoreProps | ChunithmScoreProps) => ReactNode;
}) {
  return (
    <Box>
      <Title order={3}>{title}</Title>
      <Text fz="sm" c="dimmed" mb="md">
        {subtitle}
      </Text>
      {scores.length > 0 ? (
        <ScoreList scores={scores} readOnly={readOnly} renderFooter={renderFooter} />
      ) : (
        <EmptyState icon={IconDatabaseOff} title="暂无成绩" />
      )}
    </Box>
  );
}

export const ScoreBestsSection = () => {
  const [game] = useGame();
  const { bests, isLoading, error, refetch } = useBests(game);
  const activeMaimaiVersion = useActiveResourceVersion("maimai");

  if (isLoading) {
    return (
      <Group justify="center" mt="md" mb="md">
        <Loader />
      </Group>
    );
  }

  if (error && !bests && !isMissingScore(error)) {
    return <QueryErrorState title="最佳成绩加载失败" description={error} onRetry={refetch} />;
  }

  if (!bests) {
    return <EmptyState icon={IconDatabaseOff} title="没有获取到任何最佳成绩" />;
  }

  return (
    <>
      <RatingConstantAnalysis bests={bests} />
      <Space h="md" />
      <Stack gap="lg">
        {"dx" in bests && (
          <BestsGroup
            title="Best 15"
            subtitle={getMaimaiBest15Subtitle(activeMaimaiVersion)}
            scores={bests.dx}
          />
        )}
        {"standard" in bests && (
          <BestsGroup title="Best 35" subtitle="旧版本最佳曲目" scores={bests.standard} />
        )}
        {"bests" in bests && (
          <BestsGroup title="Best 30" subtitle="评分对象曲（最高）" scores={bests.bests} />
        )}
        {"selections" in bests && (
          <BestsGroup
            title="Selection 10"
            subtitle="候选评分对象曲（最高）"
            scores={bests.selections}
          />
        )}
        {"new_bests" in bests && (
          <BestsGroup title="New 20" subtitle="评分对象曲（新曲）" scores={bests.new_bests} />
        )}
      </Stack>
    </>
  );
};
