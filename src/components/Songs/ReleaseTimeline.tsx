import { useMemo } from "react";
import { Badge, Button, Center, Group, Loader, Text, Timeline } from "@mantine/core";
import { IconCalendarOff, IconClock } from "@tabler/icons-react";
import { EmptyState } from "@/components/EmptyState";
import { ChartLevelBadge, ChartTypeBadge } from "@/components/ChartBadge";
import { useHistoryState } from "@/hooks/useHistoryState";
import useSongListStore from "@/hooks/useSongListStore.ts";
import type { Game } from "@/types/game";
import { getScoreCardBackgroundColor } from "@/utils/color.ts";
import { isUtage } from "@/utils/score.ts";
import {
  buildReleaseTimeline,
  formatReleaseDate,
  formatReleaseOffset,
  type ReleaseChart,
  type ReleaseChartType,
  type ReleaseDay,
  type ReleaseEntry,
} from "@/utils/releaseTimeline.ts";
import { SongTimelineGrid, SongTimelineRow, SongTimelineSection } from "./SongTimeline";
import classes from "./ReleaseTimeline.module.css";

const ROWS_PER_PAGE = 50;

const chartColor = (chart: ReleaseChart) => {
  if (isUtage(chart.type)) return getScoreCardBackgroundColor("maimai", 5);
  const game = chart.type === "chunithm" || chart.type === "worldsend" ? "chunithm" : "maimai";
  return getScoreCardBackgroundColor(game, chart.difficulty.difficulty);
};

const chartLabel = (chart: ReleaseChart) =>
  chart.type === "worldsend"
    ? `${chart.difficulty.kanji}★${chart.difficulty.star}`
    : chart.difficulty.level;

const ChartBadges = ({ charts }: { charts: ReleaseChart[] }) => {
  const groups: { type: ReleaseChartType; charts: ReleaseChart[] }[] = [];
  for (const chart of charts) {
    const last = groups[groups.length - 1];
    if (last?.type === chart.type) last.charts.push(chart);
    else groups.push({ type: chart.type, charts: [chart] });
  }

  return (
    <Group gap={6} wrap="wrap">
      {groups.map((group) => {
        return (
          <Group key={group.type} gap={2} wrap="nowrap">
            <ChartTypeBadge type={group.type} />
            {group.charts.map((chart) => (
              <ChartLevelBadge key={chart.difficulty.difficulty} color={chartColor(chart)}>
                {chartLabel(chart)}
              </ChartLevelBadge>
            ))}
          </Group>
        );
      })}
    </Group>
  );
};

const EntryRow = ({ entry, game }: { entry: ReleaseEntry; game: Game }) => {
  const { song, charts } = entry;
  const locked =
    charts.length > 0 &&
    charts.every(({ difficulty }) => "locked" in difficulty && difficulty.locked === true);

  return (
    <SongTimelineRow game={game} song={song} locked={locked}>
      <ChartBadges charts={charts} />
    </SongTimelineRow>
  );
};

const EntryGrid = ({
  groupId,
  label,
  entries,
  game,
}: {
  groupId: string;
  label?: string;
  entries: ReleaseEntry[];
  game: Game;
}) => {
  const [limit, setLimit] = useHistoryState(`${game}:${groupId}:limit`, ROWS_PER_PAGE);
  const remaining = entries.length - limit;

  return (
    <div>
      {label && (
        <Text size="xs" fw={500} c="dimmed" mb={4}>
          {label}
        </Text>
      )}
      <SongTimelineGrid>
        {entries.slice(0, limit).map((entry) => (
          <EntryRow key={entry.song.id} entry={entry} game={game} />
        ))}
      </SongTimelineGrid>
      {remaining > 0 && (
        <Button
          variant="default"
          size="xs"
          fullWidth
          mt="xs"
          onClick={() => setLimit((value) => value + ROWS_PER_PAGE)}
        >
          显示更多（还有 {remaining} 首）
        </Button>
      )}
    </div>
  );
};

const DayItem = ({
  day,
  now,
  defaultOpened,
  game,
}: {
  day: ReleaseDay;
  now: Date;
  defaultOpened: boolean;
  game: Game;
}) => {
  const newCharts = day.charts.reduce((count, entry) => count + entry.charts.length, 0);
  const summary = [
    day.songs.length > 0 && `新曲 ${day.songs.length}`,
    newCharts > 0 && `新谱面 ${newCharts}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const labelled = day.songs.length > 0 && day.charts.length > 0;

  return (
    <SongTimelineSection
      historyKey={`${game}:${day.date}:opened`}
      defaultOpened={defaultOpened}
      header={
        <>
          <Group gap="xs" wrap="wrap" mih={24}>
            <Text fw={600} lh="24px">
              {formatReleaseDate(day.date, now)}
            </Text>
            {day.upcoming && (
              <Badge variant="light" size="sm">
                即将配信
              </Badge>
            )}
            <Text size="sm" c="dimmed" lh="24px">
              {formatReleaseOffset(day.date, now)}
            </Text>
          </Group>
          <Text size="sm" c="dimmed" lh="20px">
            {summary}
          </Text>
        </>
      }
    >
      {day.songs.length > 0 && (
        <EntryGrid
          groupId={`${day.date}:songs`}
          label={labelled ? "新曲" : undefined}
          entries={day.songs}
          game={game}
        />
      )}
      {day.charts.length > 0 && (
        <EntryGrid
          groupId={`${day.date}:charts`}
          label={labelled ? "新谱面" : undefined}
          entries={day.charts}
          game={game}
        />
      )}
    </SongTimelineSection>
  );
};

export const ReleaseTimeline = ({ game }: { game: Game }) => {
  const songList = useSongListStore((state) => state[game]);
  const now = useMemo(() => new Date(), []);
  const days = useMemo(() => buildReleaseTimeline(songList.songs, now), [songList, now]);

  if (songList.songs.length === 0) {
    return (
      <Center my="xl">
        <Loader />
      </Center>
    );
  }
  if (days.length === 0) return <EmptyState icon={IconCalendarOff} title="暂无配信日期数据" />;

  const released = days.filter((day) => !day.upcoming);
  const latestReleased = released[0]?.date;

  return (
    <Timeline
      key={game}
      active={released.length - 1}
      reverseActive
      bulletSize={24}
      lineWidth={2}
      classNames={{ item: classes.item }}
    >
      {days.map((day) => (
        <Timeline.Item
          key={day.date}
          bullet={day.upcoming ? <IconClock size={14} /> : undefined}
          lineVariant={day.upcoming ? "dashed" : "solid"}
        >
          <DayItem
            day={day}
            now={now}
            defaultOpened={day.upcoming || day.date === latestReleased}
            game={game}
          />
        </Timeline.Item>
      ))}
    </Timeline>
  );
};
