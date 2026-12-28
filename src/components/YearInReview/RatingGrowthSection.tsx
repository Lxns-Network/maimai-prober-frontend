import {
  Card,
  Text,
  Title,
  Progress,
  Stack,
  Group,
  Badge,
  SimpleGrid,
  Timeline,
  Box,
  Center,
} from "@mantine/core";
import {
  IconTrendingUp,
  IconTrendingDown,
  IconArrowRight,
  IconArrowDown,
  IconFlag,
  IconTrophy,
} from "@tabler/icons-react";
import { YearInReviewProps } from "@/pages/public/YearInReview.tsx";
import { useMediaQuery } from "@mantine/hooks";
import type {
  MaimaiBestsProps,
  ChunithmBestsProps,
  MaimaiScoreProps,
  ChunithmScoreProps,
} from "@/types/score";
import { ScoreRatingBadge } from "@/components/Scores/ScoreRatingBadge";
import { monthDay, reviewRating, reviewMilestones } from "@/utils/yearInReview";
import { ReviewJacket } from "./ReviewSong";

function topSix(bests: MaimaiBestsProps | ChunithmBestsProps) {
  if ("bests" in bests)
    return [...(bests.bests ?? []), ...(bests.new_bests ?? [])]
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 6);
  return [...(bests.standard ?? []), ...(bests.dx ?? [])]
    .sort((a, b) => b.dx_rating - a.dx_rating)
    .slice(0, 6);
}

const chartKey = (s: MaimaiScoreProps | ChunithmScoreProps) =>
  [s.id, s.level_index, "type" in s ? s.type : ""].join("-");

export function RatingGrowthSection({ data }: { data: YearInReviewProps }) {
  const isMobile = useMediaQuery("(max-width: 768px)");
  const rating = reviewRating(data);
  if (!rating || !data.rating_growth) return null;
  const { format, start, end } = rating;
  const first = topSix(data.rating_growth.earliest_bests);
  const last = topSix(data.rating_growth.latest_bests);
  const newCharts = last.filter((item) => !first.some((old) => chartKey(old) === chartKey(item)));
  const { milestone, bestDay, next } = reviewMilestones(
    data.game,
    start,
    end,
    data.player_daily_ratings,
  );
  const digits = data.game === "maimai" ? 0 : 2;
  const diff = end - start;
  const change = Math.abs(diff).toFixed(digits);
  const percentage = start > 0 ? Math.abs(diff / start) * 100 : 0;

  function jackets(list: (MaimaiScoreProps | ChunithmScoreProps)[], period: "年初" | "年末") {
    return (
      <Box flex={isMobile ? "1 1 100%" : 1}>
        <Text size="xs" c="dimmed" ta="center" mb="xs">
          {period} Top 6
        </Text>
        <SimpleGrid cols={3} spacing="xs">
          {list.map((score, index) => {
            const fresh =
              data.year === 2026 &&
              period === "年末" &&
              first.length > 0 &&
              newCharts.includes(score);
            return (
              <ReviewJacket
                key={chartKey(score)}
                id={score.id}
                game={data.game}
                fresh={fresh}
                label={period + "第 " + (index + 1) + " 名"}
              />
            );
          })}
        </SimpleGrid>
      </Box>
    );
  }

  const highlights = [
    ...(milestone
      ? [
          {
            date: milestone.date,
            icon: <IconTrophy size={16} />,
            title:
              "年内首次达到 " +
              format(milestone.threshold) +
              (milestone.threshold === (data.game === "maimai" ? 15000 : 16) ? " 彩框" : ""),
            description: "当天 Rating 为 " + format(milestone.rating),
          },
        ]
      : []),
    ...(bestDay
      ? [
          {
            date: bestDay.date,
            icon: <IconTrendingUp size={16} />,
            title: "单日增幅最大",
            description: "Rating +" + format(bestDay.gain),
          },
        ]
      : []),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <Card
      style={{ overflow: "visible" }}
      shadow="md"
      withBorder
      radius="md"
      p={{ base: "md", sm: "xl" }}
    >
      <Stack gap="lg">
        <div>
          <Text opacity={0.7} fw={700} tt="uppercase">
            能力成长轨迹
          </Text>
          <Title order={3} fw={900} fz={{ base: 24, sm: 32 }} mt="xs">
            {diff === 0
              ? `年初和年末的 Rating 都是 ${end.toFixed(digits)}`
              : `${data.year} 年，你的 Rating ${diff >= 0 ? "提升" : "下降"}了 ${change}！`}
          </Title>
          {rating.usesRecent && (
            <Text mt="xs" size="xs" c="dimmed">
              ※ 旧版 Rating 按 Best #1 填充 Recent 10，显示理论不推分最高 Rating。
            </Text>
          )}
        </div>
        <Group
          justify="center"
          align="center"
          gap={isMobile ? "md" : "xl"}
          wrap={isMobile ? "wrap" : "nowrap"}
          style={{ order: isMobile ? 2 : 0 }}
        >
          {jackets(first, "年初")}
          <Center flex={isMobile ? "1 1 100%" : "none"}>
            {isMobile ? (
              <IconArrowDown size={32} color="gray" />
            ) : (
              <IconArrowRight size={32} color="gray" />
            )}
          </Center>
          {jackets(last, "年末")}
        </Group>
        <Group justify="space-between" wrap="nowrap" gap={4}>
          <div>
            <Text size="sm" c="dimmed">
              年初 Rating
            </Text>
            <ScoreRatingBadge compact={isMobile} game={data.game} rating={start} />
          </div>

          <Badge
            size={isMobile ? "lg" : "xl"}
            px={isMobile ? "xs" : undefined}
            leftSection={diff >= 0 ? <IconTrendingUp size={18} /> : <IconTrendingDown size={18} />}
            color={diff >= 0 ? "teal" : "red"}
            variant="light"
          >
            {diff >= 0 ? "+" : ""}
            {diff.toFixed(digits)}
          </Badge>

          <Box ta="right">
            <Text size="sm" c="dimmed">
              年末 Rating
            </Text>
            <ScoreRatingBadge compact={isMobile} game={data.game} rating={end} />
          </Box>
        </Group>

        <Box style={{ order: 3 }}>
          <Group justify="space-between" mb="xs">
            <Text size="sm" c="dimmed">
              成长幅度
            </Text>
            <Text size="sm" c="dimmed">
              {percentage.toFixed(1)}%
            </Text>
          </Group>
          <Progress
            value={Math.min(percentage, 100)}
            size="lg"
            radius="xl"
            color={diff >= 0 ? "teal" : "red"}
          />
        </Box>
        {data.year === 2026 && (
          <Timeline mt="sm" bulletSize={28} lineWidth={2} style={{ order: 4 }}>
            {highlights.map(({ date, title, description, icon }) => (
              <Timeline.Item key={title} bullet={icon} title={monthDay(date) + "，" + title}>
                <Text c="dimmed" size="sm">
                  {description}
                </Text>
              </Timeline.Item>
            ))}
            <Timeline.Item
              bullet={<IconFlag size={16} />}
              title={"距离 " + format(next) + " 还差 " + format(next - end)}
            >
              {first.length > 0 && last.length > 0 && (
                <Text c="dimmed" size="sm">
                  年末 Top 6 中有 {newCharts.length} 张新上榜的谱面
                </Text>
              )}
            </Timeline.Item>
          </Timeline>
        )}
      </Stack>
    </Card>
  );
}
