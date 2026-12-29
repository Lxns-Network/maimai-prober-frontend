import { Fragment } from "react";
import {
  Box,
  Card,
  Flex,
  Group,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  UnstyledButton,
} from "@mantine/core";
import { IconCalendarStats, IconClock, IconSun, IconCalendarWeek } from "@tabler/icons-react";
import { ScoreHeatmapCard } from "@/components/Profile/PlayerHeatmapSection";
import { useSiteReview } from "@/hooks/queries/useSiteYearInReview";
import { useReviewHighlight } from "@/hooks/useReviewHighlight";
import type { Game } from "@/types/game";
import { heatmapQuartiles, monthDay, timeSlot } from "@/utils/yearInReview";
import { ReviewSection } from "./ReviewSection";

const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const hours = Array.from({ length: 12 }, (_, i) => i * 2);
const heatColors = Array.from(
  { length: 9 },
  (_, level) =>
    `light-dark(var(--mantine-color-green-${level + 1}), var(--mantine-color-green-${9 - level}))`,
);
function useUploadStats(game: Game) {
  const report = useSiteReview();
  const daysPerWeekday = weekdays.map(() => 0);
  for (const { date } of report.dailyScores) {
    daysPerWeekday[(new Date(date).getUTCDay() + 6) % 7]++;
  }

  const daily = Object.fromEntries(report.dailyScores.map((day) => [day.date, day[game]]));
  const [peakDate, peakCount] = Object.entries(daily).reduce((best, day) =>
    day[1] > best[1] ? day : best,
  );
  // 周一到周日各占一行。用各自的实际天数计算时段均值。
  const weekly = report.weeklyScores.map((row) => row[game]);
  const averages = weekly.flatMap((row, day) =>
    row.map((n) => Math.round(n / daysPerWeekday[day])),
  );
  const dailyAverage = (from: number, to: number) => {
    const total = weekly
      .slice(from, to)
      .flat()
      .reduce((sum, n) => sum + n, 0);
    const days = daysPerWeekday.slice(from, to).reduce((sum, n) => sum + n, 0);
    return Math.round(total / days);
  };
  return {
    through: report.through,
    daily,
    peakDate,
    thresholds: heatmapQuartiles(Object.values(daily)),
    averages,
    stats: [
      { icon: IconCalendarStats, label: monthDay(peakDate) + " · 单日最高", value: peakCount },
      { icon: IconCalendarWeek, label: "周一至周五日均", value: dailyAverage(0, 5) },
      { icon: IconSun, label: "周末日均", value: dailyAverage(5, 7) },
    ],
  };
}

function WeeklyUploads({ averages }: { averages: number[] }) {
  const { ref, active, buttonProps } = useReviewHighlight<number>();
  const peak = Math.max(...averages);
  const selected = active ?? averages.indexOf(peak);
  const label = (index: number) =>
    weekdays[Math.floor(index / hours.length)] + " " + timeSlot(hours[index % hours.length]);
  return (
    <Card withBorder shadow="md" radius="md" px={{ base: "xs", sm: "lg" }} py="lg">
      <Group gap="xs" wrap="nowrap" mb="md">
        <ThemeIcon variant="light" radius="xl" size="lg">
          <IconClock size={19} />
        </ThemeIcon>
        <Box>
          <Text size="sm" c="dimmed">
            {active === undefined ? "平均上传量最高的时段" : "该时段平均上传量"}
          </Text>
          <Text fw={700}>{label(selected)}</Text>
        </Box>
        <Text ml="auto" ta="right" fw={700} fz={{ base: "md", sm: "xl" }}>
          {averages[selected].toLocaleString()} 条
        </Text>
      </Group>
      <SimpleGrid
        ref={ref}
        spacing={{ base: 2, sm: 4 }}
        verticalSpacing={4}
        style={{ gridTemplateColumns: "30px repeat(12, minmax(0, 1fr))" }}
        role="group"
        aria-label="一周各时段平均上传量"
        onKeyDown={(event) => {
          const step = {
            ArrowLeft: -1,
            ArrowRight: 1,
            ArrowUp: -hours.length,
            ArrowDown: hours.length,
          }[event.key];
          if (!step) return;
          event.preventDefault();
          const cells = event.currentTarget.querySelectorAll("button");
          const index = Array.from(cells).findIndex((cell) => cell === event.target);
          cells[index + step]?.focus();
        }}
      >
        <Box />
        {hours.map((hour) => (
          <Text key={hour} c="dimmed" ta="center" fz={{ base: 11, sm: 12 }}>
            {hour}
          </Text>
        ))}
        {weekdays.map((weekday, day) => (
          <Fragment key={weekday}>
            <Text c="dimmed" size="xs" my="auto">
              {weekday}
            </Text>
            {hours.map((hour, slot) => {
              const index = day * hours.length + slot;
              const value = averages[index];
              return (
                <UnstyledButton
                  key={hour}
                  {...buttonProps(index)}
                  tabIndex={index === selected ? 0 : -1}
                  aria-label={label(index) + "，平均上传 " + value.toLocaleString() + " 条"}
                  h={{ base: 28, sm: 34 }}
                  style={{
                    borderRadius: 4,
                    backgroundColor:
                      heatColors[Math.round(((heatColors.length - 1) * value) / peak)],
                    outline: selected === index ? "2px solid var(--mantine-color-text)" : undefined,
                    outlineOffset: -2,
                  }}
                />
              );
            })}
          </Fragment>
        ))}
      </SimpleGrid>
      <Group justify="center" gap={4} mt="md" c="dimmed">
        <Text size="xs" mr={2}>
          少
        </Text>
        {heatColors.map((color) => (
          <Box key={color} w={14} h={14} style={{ backgroundColor: color, borderRadius: 3 }} />
        ))}
        <Text size="xs" ml={2}>
          多
        </Text>
      </Group>
    </Card>
  );
}

export function SiteUploadRhythm({ game }: { game: Game }) {
  const { through, daily, peakDate, thresholds, averages, stats } = useUploadStats(game);
  return (
    <ReviewSection
      id="uploads"
      title="大家的上传节奏"
      description={`从 1 月 1 日到 ${monthDay(through)}，按北京时间统计${game === "maimai" ? "舞萌 DX " : "中二节奏"}的成绩上传量。`}
    >
      <Stack gap="xl">
        <ScoreHeatmapCard
          year={2026}
          isLoading={false}
          heatmap={daily}
          thresholds={thresholds}
          markedDate={peakDate}
          formatDay={(date, count) =>
            date + (count === undefined ? " · 尚未统计" : ` · 上传 ${count.toLocaleString()} 条`)
          }
        >
          <SimpleGrid
            cols={{ base: 1, sm: 3 }}
            px={{ base: "md", sm: "xl" }}
            pt="xs"
            pb="lg"
            spacing="sm"
          >
            {stats.map(({ icon: Icon, label, value }) => (
              <Flex
                key={label}
                gap="xs"
                direction={{ base: "row", sm: "column" }}
                justify={{ base: "space-between", sm: "center" }}
                align="center"
              >
                <Group gap={6} wrap="nowrap">
                  <ThemeIcon variant="light" radius="xl" size="md">
                    <Icon size={17} />
                  </ThemeIcon>
                  <Text size="sm" c="dimmed">
                    {label}
                  </Text>
                </Group>
                <Text fw={700} fz={{ base: "md", sm: "xl" }}>
                  {value.toLocaleString()} 条
                </Text>
              </Flex>
            ))}
          </SimpleGrid>
        </ScoreHeatmapCard>
        <WeeklyUploads averages={averages} key={game} />
      </Stack>
    </ReviewSection>
  );
}
