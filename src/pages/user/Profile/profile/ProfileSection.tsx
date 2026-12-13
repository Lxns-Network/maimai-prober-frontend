import { Stack } from "@mantine/core";
import { PlayerSection } from "@/components/Profile/PlayerSection.tsx";
import { PlayerHeatmapSection } from "@/components/Profile/PlayerHeatmapSection.tsx";
import { YearInReviewSection } from "@/components/Profile/YearInReviewSection.tsx";
import { QueryErrorState } from "@/components/QueryErrorState";
import { usePlayer } from "@/hooks/queries/usePlayer";
import useGame from "@/hooks/useGame";

export const ProfileSection = () => {
  const [game] = useGame();
  const { player, error, invalidate } = usePlayer(game);
  return (
    <Stack gap="md">
      {error && !player ? (
        <QueryErrorState title="玩家信息加载失败" description={error} onRetry={invalidate} />
      ) : (
        <>
          <PlayerSection />
          <PlayerHeatmapSection />
        </>
      )}
      <YearInReviewSection />
    </Stack>
  );
};
