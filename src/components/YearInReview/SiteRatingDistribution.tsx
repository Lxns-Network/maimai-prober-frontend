import { BarChart } from "@mantine/charts";
import { Badge, Card, Group, Paper, Stack, Text } from "@mantine/core";
import { useElementSize } from "@mantine/hooks";
import { IconUserFilled } from "@tabler/icons-react";
import { ReferenceDot } from "recharts";
import { ScoreRatingBadge } from "@/components/Scores/ScoreRatingBadge";
import { useSiteReview } from "@/hooks/queries/useSiteYearInReview";
import { usePlayer } from "@/hooks/queries/usePlayer";
import { getDeluxeRatingGradient, getRatingGradient } from "@/utils/color";
import { isTokenUndefined } from "@/utils/session";
import { monthDay } from "@/utils/yearInReview";
import type { Game } from "@/types/game";
import { ReviewSection } from "./ReviewSection";

function Distribution({ game, mine }: { game: Game; mine?: number }) {
  const report = useSiteReview();
  const { rating } = report[game];
  const maimai = game === "maimai";
  const total = rating.reduce((sum, row) => sum + row.count, 0);
  const percent = (value: number) => Number(((value * 100) / total).toFixed(2)) + "%";
  const limit = maimai ? 18000 : 18;
  const step = maimai ? 1 : 0.01;
  const format = (value: number) => (maimai ? String(value) : value.toFixed(2));
  function ratingRange(from: number, next?: number) {
    const lower = format(from);
    if (next === undefined) return { label: "≥" + lower, range: lower + " 及以上" };
    const upper = format(next - step);
    if (from === 0) return { label: "≤" + upper, range: upper + " 及以下" };
    return { label: lower, range: lower + " – " + upper };
  }

  let cumulative = 0;
  const data = rating.map(({ from, count }, index) => {
    const next = rating[index + 1]?.from;
    const gradient = maimai ? getDeluxeRatingGradient(from) : getRatingGradient(from);
    const below = cumulative;
    cumulative += count;
    return {
      next,
      ...ratingRange(from, next),
      count,
      below,
      gradient,
      color: gradient.from === "gray" ? "gray.5" : gradient.from,
    };
  });
  const current =
    mine !== undefined && mine > 0 && mine <= limit
      ? data.find(({ next }) => next === undefined || mine < next)
      : undefined;
  const { ref, width } = useElementSize();
  const columnWidth = (width - 48) / data.length;
  const angled = columnWidth < 44;
  if (!total) return null;

  return (
    <ReviewSection
      id="rating"
      title="大家的 Rating"
      description={`截至 ${report.snapshot.slice(0, 4)} 年 ${monthDay(report.snapshot)}，共统计了 ${total.toLocaleString()} 份${maimai ? "舞萌 DX " : "中二节奏"}游戏档案。`}
    >
      <Card withBorder shadow="md" radius="md" px={{ base: "xs", sm: "lg" }} py="lg">
        <Stack gap="xs" ref={ref}>
          <Group justify="space-between" wrap="nowrap" gap="xs">
            <Text c="dimmed" size="sm">
              档案数（份）
            </Text>
            {current && mine !== undefined && (
              <Group gap={6} wrap="nowrap">
                <IconUserFilled size={16} aria-hidden />
                <Text size="sm">你的 Rating</Text>
                <ScoreRatingBadge compact game={game} rating={mine} />
              </Group>
            )}
          </Group>
          <BarChart
            role="group"
            aria-label="各 Rating 档位的档案数"
            h={320}
            data={data}
            dataKey="label"
            series={[{ name: "count", label: "档案数" }]}
            minBarSize={2}
            barProps={{ radius: [4, 4, 0, 0], pointerEvents: "none" }}
            barChartProps={{
              margin: { top: 20, right: 4 },
              barCategoryGap: "10%",
            }}
            xAxisProps={{
              interval: columnWidth < 24 ? 1 : 0,
              angle: angled ? -50 : 0,
              textAnchor: angled ? "end" : "middle",
              height: angled ? 46 : 30,
              tick: { fontSize: width < 400 ? 11 : 12 },
            }}
            yAxisProps={{
              width: 44,
              allowDecimals: false,
              tick: { fontSize: 12 },
              tickFormatter: (value: number) => value.toLocaleString(),
            }}
            tooltipProps={{
              content: ({ payload }) => {
                const item: (typeof data)[number] | undefined = payload?.[0]?.payload;
                if (!item) return null;
                return (
                  <Paper withBorder radius="md" shadow="md" p="sm" role="tooltip">
                    <Badge
                      variant="gradient"
                      gradient={item.gradient}
                      c={
                        ["lightblue", "gold", "khaki"].includes(item.gradient.from)
                          ? "dark.9"
                          : "white"
                      }
                      size="lg"
                    >
                      {item.range}
                    </Badge>
                    <Text size="sm" fw={600} mt={6}>
                      {item.count.toLocaleString()} 份 · 占 {percent(item.count)}
                    </Text>
                    <Text size="xs" c="dimmed" mt={4}>
                      低于此档的占 {percent(item.below)}
                    </Text>
                  </Paper>
                );
              },
            }}
          >
            {current && (
              <ReferenceDot
                x={current.label}
                y={current.count}
                shape={({ cx, cy }) => (
                  <IconUserFilled
                    x={cx}
                    y={cy}
                    size={16}
                    transform="translate(-8 -20)"
                    aria-label={`你的档位 ${current.range}`}
                  />
                )}
              />
            )}
          </BarChart>
          <Text size="xs" c="dimmed" ta="center">
            按最近同步的 Rating 分档，横轴中间各档标注起始值。
          </Text>
        </Stack>
      </Card>
    </ReviewSection>
  );
}

function PlayerDistribution({ game }: { game: Game }) {
  const { player } = usePlayer(game);
  return <Distribution game={game} mine={player?.rating} />;
}

export function SiteRatingDistribution({ game }: { game: Game }) {
  return isTokenUndefined() ? <Distribution game={game} /> : <PlayerDistribution game={game} />;
}
