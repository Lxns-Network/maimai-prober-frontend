import {
  Avatar,
  type AvatarProps,
  Badge,
  type BadgeProps,
  Box,
  Center,
  Divider,
  Group,
  Image,
  Text,
} from "@mantine/core";
import { IconPhotoOff, IconUser } from "@tabler/icons-react";
import { type MouseEventHandler, type ReactNode } from "react";
import { EditAvatarButton } from "@/components/EditAvatarButton";
import { TrophyBadge } from "@/components/TrophyBadge";
import classes from "@/components/Profile/PlayerSummary.module.css";
import { Game } from "@/types/game";
import { ChunithmProfileCard, MaimaiProfileCard } from "@/types/friend";
import {
  getChunithmCharacterColor,
  getDeluxeRatingGradient,
  getRatingGradient,
} from "@/utils/color";
import { gameAvatarSrc, type GameAvatarProfile } from "@/utils/profile";

type MaimaiSummaryProfile = Pick<
  MaimaiProfileCard,
  "name" | "rating" | "course_rank" | "class_rank" | "star"
> & { trophy?: { name: string; color?: string }; icon?: { id: number } };

type ChunithmStatsProfile = Pick<
  ChunithmProfileCard,
  "level" | "reborn_count" | "class_emblem" | "over_power" | "over_power_progress"
>;

type ChunithmSummaryProfile = ChunithmStatsProfile &
  Pick<ChunithmProfileCard, "name" | "rating"> & {
    trophy?: { name: string; color?: string };
    character?: { id: number; level?: number };
  };

const TrophyLine = ({ trophy }: { trophy?: { name: string; color?: string } }) => {
  if (!trophy?.name) return null;
  return <TrophyBadge name={trophy.name} trophyColor={trophy.color ?? "normal"} miw={0} />;
};

export const GameAvatar = ({
  game,
  profile,
  size = 64,
  ...avatarProps
}: {
  game: Game;
  profile?: GameAvatarProfile;
  size?: number;
  component?: "a";
  href?: string;
  "aria-label"?: string;
  "data-vike"?: "false";
  onClick?: MouseEventHandler<HTMLAnchorElement>;
} & Omit<AvatarProps, "src" | "size">) => {
  const character = profile?.character;
  const src = gameAvatarSrc(game, profile);
  const placeholderSize = Math.round(size * 0.375);

  return (
    <Avatar
      src={src}
      size={size}
      radius="md"
      p={game === "chunithm" && character ? Math.round(size / 20) : undefined}
      className={classes.avatar}
      style={
        game === "chunithm" && character
          ? {
              backgroundImage: `url(/assets/chunithm/character/${getChunithmCharacterColor(character.level || 0)}.webp)`,
              backgroundSize: "cover",
            }
          : undefined
      }
      {...avatarProps}
    >
      {src ? <IconPhotoOff size={placeholderSize} /> : <IconUser size={placeholderSize} />}
    </Avatar>
  );
};

export const RatingBadge = ({
  game,
  rating,
  size = "sm",
  numberOnly = false,
}: {
  game: Game;
  rating: number;
  size?: BadgeProps["size"];
  numberOnly?: boolean;
}) => (
  <Badge
    variant="gradient"
    gradient={game === "maimai" ? getDeluxeRatingGradient(rating) : getRatingGradient(rating)}
    size={size}
    tt="none"
    style={{ flexShrink: 0 }}
  >
    {!numberOnly && (
      <Box component="span" visibleFrom="sm">
        {game === "maimai" ? "DX Rating " : "Rating "}
      </Box>
    )}
    {game === "maimai" ? rating : rating.toFixed(2)}
  </Badge>
);

export const PlayerAvatar = ({
  game,
  profile,
  size,
  onAvatarClick,
}: {
  game: Game;
  profile: GameAvatarProfile;
  size?: number;
  onAvatarClick?: () => void;
}) => {
  const avatar = <GameAvatar game={game} profile={profile} size={size} />;
  if (!onAvatarClick) return avatar;
  return (
    <EditAvatarButton onClick={onAvatarClick} radius="md">
      {avatar}
    </EditAvatarButton>
  );
};

const PlayerSummary = ({
  game,
  profile,
  onAvatarClick,
  children,
}: {
  game: Game;
  profile: MaimaiSummaryProfile | ChunithmSummaryProfile;
  onAvatarClick?: () => void;
  children: ReactNode;
}) => (
  <Group wrap="nowrap" align="center" gap="sm" className={classes.cardProfile}>
    <PlayerAvatar game={game} profile={profile} onAvatarClick={onAvatarClick} />
    <Box className={classes.cardGameDetails}>
      <Group gap={6} wrap="nowrap" mih={20}>
        <TrophyLine trophy={profile.trophy} />
        <RatingBadge game={game} rating={profile.rating} />
      </Group>
      <Text size="sm" fw={500} truncate="end" title={profile.name} miw={0} mt={8}>
        {profile.name}
      </Text>
      <Divider mt={2} mb={6} variant="dashed" />
      <Group mih={26} wrap="nowrap">
        {children}
      </Group>
    </Box>
  </Group>
);

export const MaimaiSummary = ({
  profile,
  onAvatarClick,
}: {
  profile: MaimaiSummaryProfile;
  onAvatarClick?: () => void;
}) => (
  <PlayerSummary game="maimai" profile={profile} onAvatarClick={onAvatarClick}>
    <Group gap={4} wrap="nowrap">
      <Image
        src={`/assets/maimai/course_rank/${profile.course_rank || 0}.webp`}
        alt=""
        h={22}
        w="auto"
        fallbackSrc="/assets/maimai/course_rank/0.webp"
      />
      <Box h={22} w={44} style={{ overflow: "hidden" }}>
        <Image src={`/assets/maimai/class_rank/${profile.class_rank || 0}.webp`} alt="" mt={-3} />
      </Box>
      <Group gap={1} wrap="nowrap" ml={2}>
        <Image src="/assets/maimai/icon_star.webp" alt="" h={18} w="auto" />
        <Text size="xs" fw={600}>
          ×{profile.star}
        </Text>
      </Group>
    </Group>
  </PlayerSummary>
);

const ChunithmLevel = ({
  level,
  rebornCount,
  compact = false,
}: {
  level: number;
  rebornCount: number;
  compact?: boolean;
}) => {
  const starSize = compact ? 22 : 28;
  return (
    <Group gap={0} wrap="nowrap">
      <Center
        role="img"
        aria-label={`转生 ${rebornCount} 次`}
        h={starSize}
        w={starSize}
        c="dark"
        fz={compact ? "xs" : "md"}
        fw={500}
        style={{
          background: "url(/assets/chunithm/reborn_star.webp) center / contain no-repeat",
          filter: rebornCount ? undefined : "grayscale(100%)",
        }}
      >
        {rebornCount}
      </Center>
      <Text mt={compact ? 4 : 8} fz={compact ? "xs" : "md"}>
        Lv.
        <Text span fz={compact ? "sm" : "xl"} fw={compact ? 600 : 500} ml={compact ? 2 : 4} lh="md">
          {level}
        </Text>
      </Text>
    </Group>
  );
};

export const ChunithmStats = ({
  profile,
  compact = false,
}: {
  profile: ChunithmStatsProfile;
  compact?: boolean;
}) => {
  const emblem = profile.class_emblem;
  return (
    <Group gap={compact ? "sm" : "md"} wrap="nowrap" w="max-content" mih={compact ? undefined : 40}>
      <ChunithmLevel level={profile.level} rebornCount={profile.reborn_count} compact={compact} />
      {emblem && (emblem.base !== 0 || emblem.medal !== 0) && (
        <Center pos="relative">
          {emblem.base !== 0 && (
            <Image
              src={`/assets/chunithm/class_emblem/base/${emblem.base}.webp`}
              alt="段位底板"
              h={compact ? 15 : 24}
              w="auto"
            />
          )}
          {emblem.medal !== 0 && (
            <Image
              src={`/assets/chunithm/class_emblem/medal/${emblem.medal}.webp`}
              alt="段位徽章"
              h={compact ? 25 : 40}
              w="auto"
              pos={emblem.base ? "absolute" : "static"}
            />
          )}
        </Center>
      )}
      <Box>
        {!compact && (
          <Text fz="xs" c="dimmed">
            Over Power
          </Text>
        )}
        <Text mt={compact ? 4 : 0} fz="xs" textWrap="nowrap">
          {compact && "OP"}
          <Text span fz="sm" fw={600} ml={compact ? 4 : 0} lh="md">
            {profile.over_power.toFixed(compact ? 1 : 2)}
          </Text>
          <Text span fz="xs" ml={4} c="dimmed">
            ({profile.over_power_progress.toFixed(2)}%)
          </Text>
        </Text>
      </Box>
    </Group>
  );
};

export const ChunithmSummary = ({
  profile,
  onAvatarClick,
}: {
  profile: ChunithmSummaryProfile;
  onAvatarClick?: () => void;
}) => (
  <PlayerSummary game="chunithm" profile={profile} onAvatarClick={onAvatarClick}>
    <ChunithmStats profile={profile} compact />
  </PlayerSummary>
);
