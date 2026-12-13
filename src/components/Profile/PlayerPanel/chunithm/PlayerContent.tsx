import { ChunithmPlayerProps } from "@/types/player";
import { Divider, Flex, Group, Text, Box } from "@mantine/core";
import { TrophyBadge } from "@/components/TrophyBadge.tsx";
import { ChunithmStats, PlayerAvatar, RatingBadge } from "@/components/Profile/PlayerSummary.tsx";

type ChunithmPlayerCardFields = Pick<
  ChunithmPlayerProps,
  "name" | "rating" | "level" | "reborn_count" | "character" | "over_power" | "over_power_progress"
> & {
  trophy?: { name: string; color?: string };
  class_emblem?: { base: number; medal: number };
};

interface PlayerContentProps {
  player: ChunithmPlayerCardFields;
  onAvatarClick?: () => void;
}

export const ChunithmPlayerContent = ({ player, onAvatarClick }: PlayerContentProps) => {
  return (
    <Group wrap="nowrap">
      <PlayerAvatar game="chunithm" profile={player} size={94} onAvatarClick={onAvatarClick} />
      <Box pr="md">
        <Flex gap="xs" mb={8}>
          {player.trophy && (
            <TrophyBadge name={player.trophy.name} trophyColor={player.trophy.color || "normal"} />
          )}
          <RatingBadge game="chunithm" rating={player.rating} size="md" />
        </Flex>

        <Text fz="lg" fw={500}>
          {player.name}
        </Text>
        <Divider mb={10} variant="dashed" />
        <ChunithmStats profile={player} />
      </Box>
    </Group>
  );
};
