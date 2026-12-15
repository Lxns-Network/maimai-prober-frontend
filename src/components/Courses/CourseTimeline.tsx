import { Badge, Box, Flex, Group, Image, Text, ThemeIcon, Timeline } from "@mantine/core";
import { IconArrowsShuffle, IconMusicQuestion } from "@tabler/icons-react";
import { ChartLevelBadge, ChartTypeBadge } from "@/components/ChartBadge";
import { Link } from "@/components/Link";
import {
  SongTimelineGrid,
  SongTimelineInfo,
  SongTimelineRow,
  SongTimelineSection,
} from "@/components/Songs/SongTimeline";
import timelineClasses from "@/components/Songs/ReleaseTimeline.module.css";
import {
  type Course,
  type CourseLevelRange,
  type CourseSong,
  getExcludedMaimaiCharts,
} from "@/hooks/queries/useCourses";
import { useNextResourceVersion } from "@/hooks/queries/useSiteConfig";
import { scoreListUrl } from "@/hooks/useScoreListQuery";
import useSongListStore from "@/hooks/useSongListStore";
import type { Game } from "@/types/game";
import { getScoreCardBackgroundColor } from "@/utils/color";
import { difficultyLabelData, judgments } from "@/utils/score";

function CourseSongs({ game, songs }: { game: Game; songs: CourseSong[] }) {
  const songList = useSongListStore((state) => state[game]);
  return (
    <SongTimelineGrid>
      {songs.map((song, index) => {
        const metadata = songList.find(song.id);
        const difficulties = metadata?.difficulties;
        const charts = Array.isArray(difficulties)
          ? difficulties
          : song.type && difficulties?.[song.type];
        const chart = charts?.find((item) => item.difficulty === song.difficulty);
        const level =
          chart && "star" in chart && chart.kanji
            ? `${chart.kanji}★${chart.star}`
            : chart?.level_value.toFixed(1);
        return (
          <SongTimelineRow
            key={index}
            game={game}
            song={metadata ?? song}
            locked={chart && "locked" in chart && chart.locked}
          >
            <Group gap={2}>
              {song.type && <ChartTypeBadge type={song.type} />}
              <ChartLevelBadge color={getScoreCardBackgroundColor(game, song.difficulty)}>
                {difficultyLabelData[game][song.difficulty]} {level}
              </ChartLevelBadge>
            </Group>
          </SongTimelineRow>
        );
      })}
    </SongTimelineGrid>
  );
}

function CourseHeader({ game, course }: { game: Game; course: Course }) {
  return (
    <Flex align="center" wrap="wrap" columnGap="xs" rowGap={5}>
      {course.course_rank ? (
        <Image
          src={`/assets/maimai/course_rank/${course.course_rank}.webp`}
          alt={course.name}
          w={62}
          h={26}
          fit="contain"
        />
      ) : (
        <Text fw={600} lh="24px">
          {course.name}
        </Text>
      )}
      <Group gap={5} wrap="nowrap">
        <Image
          src={`/assets/${game}/course/life.webp`}
          alt="初始血量"
          w={game === "maimai" ? 20 : 18}
          h={18}
          fit="contain"
          bdrs="xl"
        />
        <Text size="sm" fw={700}>
          {course.life}
        </Text>
        {course.recover > 0 && (
          <Text size="xs" c="teal" fw={600}>
            每曲 +{course.recover}
          </Text>
        )}
      </Group>
      <Group gap={4}>
        {judgments[game].map(({ key, label, color }) => {
          const damage = course.damage[key];
          if (!damage) return null;
          return (
            <Badge
              key={key}
              variant="light"
              radius="sm"
              color={color}
              px={6}
              rightSection={damage > 0 ? -damage : `+${-damage}`}
            >
              {label}
            </Badge>
          );
        })}
      </Group>
    </Flex>
  );
}

function ExcludedCharts({ range }: { range: CourseLevelRange }) {
  const songs = useSongListStore((state) => state.maimai.songs);
  const nextVersion = useNextResourceVersion("maimai");
  const excluded = getExcludedMaimaiCharts(songs, range, nextVersion);
  if (!excluded.length) return null;
  return (
    <Box>
      <Text size="xs" fw={500} c="dimmed" mb={4}>
        排除曲目（{excluded.length} 张谱面）
      </Text>
      <CourseSongs game="maimai" songs={excluded} />
    </Box>
  );
}

function RandomTracks({ game, ranges }: { game: Game; ranges: CourseLevelRange[] }) {
  return (
    <SongTimelineGrid>
      {ranges.map(({ min_level, max_level, difficulties }, index) => (
        <Link
          key={index}
          to={scoreListUrl(game, {
            difficulty: difficulties?.map(String),
            endRating: [min_level, max_level],
            showUnplayed: true,
          })}
          className={timelineClasses.row}
        >
          <ThemeIcon
            size={56}
            radius="md"
            variant="light"
            color={difficulties && getScoreCardBackgroundColor(game, difficulties[0])}
          >
            <IconMusicQuestion size={28} stroke={1.6} />
          </ThemeIcon>
          <SongTimelineInfo
            title={game === "maimai" ? "随机 4 首" : `第 ${index + 1} 首`}
            subtitle={`定数 ${min_level.toFixed(1)}–${max_level.toFixed(1)}`}
          >
            {difficulties && (
              <Group gap={2}>
                {difficulties.map((difficulty) => (
                  <ChartLevelBadge
                    key={difficulty}
                    color={getScoreCardBackgroundColor(game, difficulty)}
                  >
                    {difficultyLabelData[game][difficulty]}
                  </ChartLevelBadge>
                ))}
              </Group>
            )}
          </SongTimelineInfo>
        </Link>
      ))}
    </SongTimelineGrid>
  );
}

function CourseTracks({ game, course }: { game: Game; course: Course }) {
  if (course.songs) return <CourseSongs game={game} songs={course.songs} />;
  if (course.level_ranges) {
    return (
      <>
        <RandomTracks game={game} ranges={course.level_ranges} />
        {game === "maimai" && <ExcludedCharts range={course.level_ranges[0]} />}
      </>
    );
  }
  return course.pools?.map((pool, index) => (
    <Box key={index}>
      <Text size="xs" fw={500} c="dimmed" mb={4}>
        第 {index + 1} 首候选曲目
      </Text>
      <CourseSongs game={game} songs={pool} />
    </Box>
  ));
}

export function CourseTimeline({ game, courses }: { game: Game; courses: Course[] }) {
  return (
    <Timeline
      active={courses.length - 1}
      bulletSize={24}
      lineWidth={2}
      classNames={{ item: timelineClasses.item }}
    >
      {courses.map((course) => (
        <Timeline.Item
          key={course.id}
          bullet={course.songs ? undefined : <IconArrowsShuffle size={14} />}
        >
          <SongTimelineSection
            historyKey={`${game}:course:${course.id}:opened`}
            defaultOpened
            header={<CourseHeader game={game} course={course} />}
          >
            <CourseTracks game={game} course={course} />
          </SongTimelineSection>
        </Timeline.Item>
      ))}
    </Timeline>
  );
}
