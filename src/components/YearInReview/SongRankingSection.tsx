import {
  Box,
  Anchor,
  Card,
  Text,
  Avatar,
  Stack,
  Indicator,
  Group,
  Badge,
  rem,
  NumberFormatter,
  Divider,
  Grid,
  Paper,
  SimpleGrid,
  ThemeIcon,
  useMantineTheme,
} from "@mantine/core";
import { getRankMedalColor } from "@/utils/color";
import { songUrl } from "@/utils/gameQuery";
import { getRankingHighlights, rankedCounts, reviewMonths } from "@/utils/yearInReview";
import { ReviewSongLink } from "./ReviewSong";
import classes from "./SongRankingSection.module.css";
import { ASSET_URL } from "@/main";
import {
  IconArrowUpRight,
  IconCrown,
  IconHistory,
  IconPhotoOff,
  IconTrophy,
  IconVinyl,
} from "@tabler/icons-react";
import useSongListStore from "@/hooks/useSongListStore.ts";
import { Fragment, useState } from "react";
import { ColorExtractor } from "react-color-extractor";
import { Game } from "@/types/game";
import { useMediaQuery } from "@mantine/hooks";

export const RankingJacket = ({
  game,
  id,
  size = 94,
}: {
  game: Game;
  id: number;
  size?: number;
}) => {
  const [colors, setColors] = useState<string[]>([]);

  return (
    <>
      <ColorExtractor
        src={`${ASSET_URL}/${game}/jacket/${id}.png!webp`}
        getColors={(colors: string[]) => setColors(colors)}
      />
      <Box
        className={classes.jacket}
        style={{
          "--primary-color": colors && colors[0],
          "--secondary-color": colors && colors[1],
        }}
      >
        <Avatar
          src={`${ASSET_URL}/${game}/jacket/${id}.png!webp`}
          size={size}
          maw="100%"
          radius="md"
          mx="auto"
        >
          <IconPhotoOff />
        </Avatar>
      </Box>
    </>
  );
};

const highlightIcons = {
  wins: IconCrown,
  streak: IconVinyl,
  annual: IconTrophy,
  rise: IconArrowUpRight,
  return: IconHistory,
};

export const SongRankingSection = ({
  game,
  counts,
  timeline,
  metric = "上传",
  caption,
  onSelect,
}: {
  game: Game;
  counts: Record<number, number>;
  timeline?: Record<number, number[]>;
  metric?: "上传" | "游玩";
  caption?: string;
  onSelect: (id: number, month: number) => void;
}) => {
  const songList = useSongListStore((state) => state[game]);
  const theme = useMantineTheme();
  const small = useMediaQuery(`(max-width: ${theme.breakpoints.sm})`, undefined, {
    getInitialValueInEffect: false,
  });

  const sortedEntries = rankedCounts(counts);
  const highlights = timeline
    ? getRankingHighlights(
        timeline,
        sortedEntries.map(([id]) => Number(id)),
        metric,
      )
    : [];
  const fullPodium = sortedEntries.length >= 3;
  const desktopSpan = fullPodium ? 4 : 6;

  function monthBadges(id: number, centered = false) {
    if (!timeline) return null;
    const months = reviewMonths(timeline, id);
    if (!months.length) return null;
    return (
      <Group gap={6} mt={centered ? "auto" : "xs"} justify={centered ? "center" : "flex-start"}>
        {months.map(({ month, rank }) => (
          <Badge
            key={month}
            component="button"
            type="button"
            variant="light"
            color={getRankMedalColor(rank)}
            leftSection={<IconTrophy size={14} aria-hidden />}
            size="lg"
            px={6}
            style={{ cursor: "pointer" }}
            onClick={() => onSelect(id, month)}
          >
            {month} 月 · 第 {rank} 名
          </Badge>
        ))}
      </Group>
    );
  }

  const songCards = sortedEntries.slice(0, 3).map(([key, value], index) => {
    const song = songList.find(parseInt(key));

    return (
      <Grid.Col
        key={index}
        span={small ? 12 : desktopSpan}
        order={!small && fullPodium ? [1, 0, 2][index] : index}
        mt={small ? 0 : index * 36}
      >
        <Indicator
          position="top-center"
          h="100%"
          label={
            <Text fz="lg" fw={700}>
              {index + 1}
            </Text>
          }
          size={32}
          color={getRankMedalColor(index + 1)}
          zIndex={1}
        >
          <Card
            h="100%"
            withBorder
            shadow="md"
            radius="md"
            padding="md"
            ta="center"
            style={{ overflowWrap: "anywhere" }}
          >
            <RankingJacket
              game={game}
              id={songList.getSongResourceId(parseInt(key))}
              size={small ? undefined : [140, 116, 94][index]}
            />
            <Anchor
              href={songUrl(game, Number(key))}
              c="inherit"
              underline="hover"
              fz="xl"
              fw={500}
              lh="xs"
              mt="md"
              textWrap="balance"
            >
              {song ? song.title : "未知曲目"}
            </Anchor>
            <Text c="dimmed" mt={4}>
              {song ? song.artist : "未知艺术家"}
            </Text>
            <Text c="dimmed" mt="sm" mb="sm">
              <NumberFormatter value={value} thousandSeparator /> 次{metric}
            </Text>
            {monthBadges(Number(key), true)}
          </Card>
        </Indicator>
      </Grid.Col>
    );
  });

  return (
    <div>
      <Grid gap="xl" mt={50} justify="center">
        {songCards}
      </Grid>
      {sortedEntries.length > 3 && (
        <Paper radius="md" mt={32} p={0}>
          <Stack gap={0}>
            {sortedEntries.slice(3).map(([key, value], index) => {
              const song = songList.find(parseInt(key));

              return (
                <Fragment key={index}>
                  <Box
                    w="100%"
                    style={{
                      marginTop: index === 0 ? 0 : rem(8),
                      marginBottom: index === sortedEntries.length - 4 ? 0 : rem(8),
                    }}
                  >
                    <Group wrap="nowrap">
                      <Badge variant="light" size="xl" circle>
                        {index + 4}
                      </Badge>
                      <Box flex={1} miw={0} style={{ overflowWrap: "anywhere" }}>
                        <Anchor
                          href={songUrl(game, Number(key))}
                          c="inherit"
                          underline="hover"
                          fz="xl"
                          textWrap="balance"
                        >
                          {song ? song.title : "未知曲目"}
                        </Anchor>
                        <Text c="dimmed">{song ? song.artist : "未知艺术家"}</Text>
                        {monthBadges(Number(key))}
                      </Box>
                      <Text fz={rem(18)} lh={rem(18)}>
                        <NumberFormatter value={value} thousandSeparator />
                      </Text>
                    </Group>
                  </Box>
                  {index !== sortedEntries.length - 4 && <Divider variant="dashed" />}
                </Fragment>
              );
            })}
          </Stack>
        </Paper>
      )}
      {caption && (
        <Text ta="center" size="xs" c="dimmed" mt="lg">
          {caption}
        </Text>
      )}
      {highlights.length > 0 && (
        <SimpleGrid cols={{ base: 1, sm: highlights.length }} spacing="lg" mt="xl">
          {highlights.map(({ id, kind, title, text }) => {
            const Icon = highlightIcons[kind];
            return (
              <Card key={id} shadow="md" radius="md" withBorder p="lg">
                <Group gap="xs">
                  <ThemeIcon variant="light" radius="xl">
                    <Icon size={18} />
                  </ThemeIcon>
                  <Text fw={700}>{title}</Text>
                </Group>
                <Text c="dimmed" size="sm" mt="xs">
                  {text}
                </Text>
                <ReviewSongLink game={game} id={id} />
              </Card>
            );
          })}
        </SimpleGrid>
      )}
    </div>
  );
};
