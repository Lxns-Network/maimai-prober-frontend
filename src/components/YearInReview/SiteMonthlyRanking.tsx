import { useEffect, useState } from "react";
import {
  ActionIcon,
  Anchor,
  Avatar,
  Badge,
  Box,
  Card,
  Divider,
  Flex,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title,
  UnstyledButton,
  useMantineTheme,
} from "@mantine/core";
import {
  useDocumentVisibility,
  useIntersection,
  useMediaQuery,
  useReducedMotion,
} from "@mantine/hooks";
import {
  IconArrowDownRight,
  IconArrowUpRight,
  IconCrown,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconTrophy,
} from "@tabler/icons-react";
import { AnimatePresence, motion } from "motion/react";
import useSongListStore from "@/hooks/useSongListStore";
import { ASSET_URL } from "@/main";
import type { Game } from "@/types/game";
import { getRankMedalColor } from "@/utils/color";
import { songUrl } from "@/utils/gameQuery";
import { monthlyRankChange } from "@/utils/yearInReview";
import { ReviewJacket } from "./ReviewSong";
import { RankingJacket } from "./SongRankingSection";

const monthDuration = 3500;

export interface MonthlyPlayback {
  month: number;
  paused?: boolean;
  selected?: { game: Game; id: number };
}

function RankChange({
  change,
  rank,
}: {
  change: ReturnType<typeof monthlyRankChange>;
  rank: number;
}) {
  if (change === undefined) return null;
  if (change === "new") return <Badge variant="light">新上榜</Badge>;
  if (change === "returning")
    return (
      <Badge color="grape" variant="light">
        重返前三
      </Badge>
    );
  if (change === 0) {
    return rank === 1 ? (
      <Badge color="yellow" variant="light" leftSection={<IconCrown size={14} />}>
        蝉联冠军
      </Badge>
    ) : (
      <Badge color="gray" variant="light">
        持平
      </Badge>
    );
  }
  const Icon = change > 0 ? IconArrowUpRight : IconArrowDownRight;
  return (
    <Badge color={change > 0 ? "teal" : "red"} variant="light" leftSection={<Icon size={14} />}>
      {change > 0 ? "上升" : "下降"} {Math.abs(change)} 名
    </Badge>
  );
}

export function SiteMonthlyRanking({
  game,
  timeline,
  counts,
  playback,
  onChange,
}: {
  game: Game;
  timeline: Record<number, number[]>;
  counts: Record<number, Record<number, number>>;
  playback: MonthlyPlayback;
  onChange: (next: MonthlyPlayback) => void;
}) {
  const { selected } = playback;
  const months = Object.keys(timeline).map(Number);
  const month = timeline[playback.month] ? playback.month : months[0];
  const nextMonth = months[(months.indexOf(month) + 1) % months.length];
  const songs = useSongListStore((state) => state[game]);
  const theme = useMantineTheme();
  const compact = !useMediaQuery(`(min-width: ${theme.breakpoints.sm})`, undefined, {
    getInitialValueInEffect: false,
  });
  const reduced = useReducedMotion(undefined, { getInitialValueInEffect: false });
  const visibility = useDocumentVisibility();
  const { ref, entry } = useIntersection({ threshold: 0.5 });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = playback.paused ?? reduced;
  const playing =
    months.length > 1 &&
    !paused &&
    !hovered &&
    !focused &&
    visibility === "visible" &&
    (entry?.intersectionRatio ?? 0) >= 0.5;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      onChange({ month: nextMonth, paused: playback.paused });
    }, monthDuration);
    return () => window.clearTimeout(timer);
  }, [nextMonth, onChange, playback.paused, playing]);

  return (
    <Card ref={ref} withBorder radius="md" shadow="md" p={{ base: "md", sm: "xl" }}>
      <Group justify="space-between">
        <Title order={2} lh={1} fw={900} aria-live={paused ? "polite" : "off"}>
          <Text span inherit fz={36} c="var(--mantine-primary-color-light-color)">
            {month}
          </Text>{" "}
          月
        </Title>
        <ActionIcon
          size="lg"
          radius="xl"
          variant="light"
          aria-label={paused ? "播放月榜" : "暂停月榜"}
          onClick={() => onChange({ month, paused: !paused })}
        >
          {paused ? <IconPlayerPlayFilled size={18} /> : <IconPlayerPauseFilled size={18} />}
        </ActionIcon>
      </Group>
      <Flex
        pos="relative"
        direction={compact ? "column" : "row"}
        gap={compact ? "sm" : "lg"}
        my={compact ? "lg" : "xl"}
        mih={compact ? undefined : 304}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse") setHovered(true);
        }}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {timeline[month].map((id, index) => {
            const rank = index + 1;
            const song = songs.find(id);
            const plays = counts[month][id].toLocaleString();
            const size = compact ? 80 : 144;
            return (
              <motion.div
                key={id}
                layout={reduced ? false : "position"}
                layoutDependency={month}
                initial={reduced ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{
                  opacity: 0,
                  y: -12,
                  pointerEvents: "none",
                  transition: { duration: reduced ? 0 : 0.18 },
                }}
                transition={{
                  duration: reduced ? 0 : 0.36,
                  delay: reduced ? 0 : 0.12 + index * 0.05,
                  layout: { duration: 0.48, ease: "easeInOut" },
                }}
                style={{
                  flex: compact ? undefined : 1,
                  minWidth: 0,
                  order: compact ? index : [1, 0, 2][index],
                  marginTop: compact ? 0 : index * 24,
                  zIndex: 3 - index,
                }}
              >
                <Flex
                  align="center"
                  direction={compact ? "row" : "column"}
                  gap="md"
                  mih={compact ? 92 : undefined}
                >
                  <Box w={size} pos="relative">
                    <ReviewJacket
                      game={game}
                      id={id}
                      highlighted={selected?.game === game && selected.id === id}
                      label={`${month} 月第 ${rank} 名 · 游玩 ${plays} 次`}
                    >
                      <RankingJacket game={game} id={songs.getSongResourceId(id)} size={size} />
                    </ReviewJacket>
                    <Badge
                      pos="absolute"
                      style={{ pointerEvents: "none" }}
                      top={-8}
                      left={-6}
                      size={compact ? "md" : "xl"}
                      color={getRankMedalColor(rank)}
                      leftSection={<IconTrophy size={compact ? 13 : 17} />}
                    >
                      {rank}
                    </Badge>
                  </Box>
                  <Box
                    component={motion.div}
                    key={rank}
                    initial={reduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.32, duration: 0.2 }}
                    flex={compact ? 1 : undefined}
                    w={compact ? undefined : "100%"}
                    miw={0}
                    pos="relative"
                    ta={compact ? "left" : "center"}
                  >
                    <Stack gap={3}>
                      <Anchor
                        href={songUrl(game, id)}
                        c="inherit"
                        underline="hover"
                        fw={700}
                        fz={{
                          base: "clamp(var(--mantine-font-size-sm), 4.35vw, var(--mantine-font-size-md))",
                          lg: "lg",
                        }}
                        lh={1.25}
                        lineClamp={2}
                        style={{ overflowWrap: "anywhere" }}
                        title={song?.title}
                      >
                        {song?.title ?? "曲目 #" + id}
                      </Anchor>
                      <Text size="sm" c="dimmed" truncate title={song?.artist}>
                        {song?.artist}
                      </Text>
                      <Group gap={6} justify={compact ? "start" : "center"} mt={4}>
                        <Text size="sm" fw={600}>
                          {plays} 次
                        </Text>
                        <RankChange rank={rank} change={monthlyRankChange(timeline, month, id)} />
                      </Group>
                    </Stack>
                  </Box>
                </Flex>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </Flex>
      <Divider mb="lg" />
      <SimpleGrid cols={{ base: 6, sm: 12 }} spacing="xs" verticalSpacing="sm">
        {months.map((value) => {
          const champion = timeline[value][0];
          const current = month === value;
          return (
            <UnstyledButton
              key={value}
              title={`${value} 月冠军 · ${songs.find(champion)?.title ?? "曲目 #" + champion}`}
              aria-pressed={current}
              onClick={() => onChange({ month: value, paused: true })}
            >
              <Stack gap={6} align="center" opacity={current ? 1 : 0.7}>
                <Box
                  w="100%"
                  maw={52}
                  style={{
                    aspectRatio: "1",
                    outline: current ? "2px solid var(--mantine-primary-color-filled)" : undefined,
                    outlineOffset: 2,
                    borderRadius: "var(--mantine-radius-sm)",
                  }}
                >
                  <Avatar
                    src={`${ASSET_URL}/${game}/jacket/${songs.getSongResourceId(champion)}.png!webp`}
                    alt=""
                    radius="sm"
                    size="100%"
                    miw={0}
                    mih={0}
                  />
                </Box>
                <Text
                  fw={current ? 800 : 500}
                  size="xs"
                  c={current ? "var(--mantine-primary-color-light-color)" : undefined}
                >
                  {value} 月
                </Text>
                <Box w="100%" h={3} bg={current ? "var(--mantine-primary-color-light)" : undefined}>
                  {current && playing && !reduced && (
                    <motion.div
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: monthDuration / 1000, ease: "linear" }}
                      style={{
                        height: "100%",
                        transformOrigin: "left",
                        backgroundColor: "var(--mantine-primary-color-filled)",
                      }}
                    />
                  )}
                </Box>
              </Stack>
            </UnstyledButton>
          );
        })}
      </SimpleGrid>
    </Card>
  );
}
