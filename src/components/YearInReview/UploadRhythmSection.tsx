import { YearInReviewProps } from "@/pages/public/YearInReview.tsx";
import { BarChart, BubbleChart } from "@mantine/charts";
import { useClickOutside, useMediaQuery } from "@mantine/hooks";
import { useState } from "react";
import {
  Box,
  Card,
  SimpleGrid,
  Stack,
  Timeline,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { IconCalendarStats, IconFlame } from "@tabler/icons-react";
import { ScoreHeatmapCard } from "@/components/Profile/PlayerHeatmapSection";
import { getUploadHighlights, timeSlot, monthDay } from "@/utils/yearInReview";

export const UploadRhythmSection = ({ data }: { data: YearInReviewProps }) => {
  const narrow = useMediaQuery("(max-width: 600px)");
  const highlights =
    data.year === 2026 &&
    data.player_daily_uploads &&
    getUploadHighlights(data.player_daily_uploads);
  return (
    <Stack gap="xl">
      {highlights && (
        <ScoreHeatmapCard heatmap={data.player_daily_uploads} year={data.year} isLoading={false}>
          <Box px={{ base: "md", sm: "xl" }} pb="lg" pt="xs">
            <Timeline bulletSize={28} lineWidth={2}>
              <Timeline.Item
                bullet={<IconCalendarStats size={16} />}
                title={monthDay(highlights.peak) + "，上传最多的一天"}
              >
                <Text c="dimmed" size="sm">
                  当天上传了 {highlights.peakUploads} 条谱面成绩
                </Text>
              </Timeline.Item>
              {highlights.longest > 1 && (
                <Timeline.Item
                  bullet={<IconFlame size={16} />}
                  title={"最长连续上传 " + highlights.longest + " 天"}
                >
                  <Text c="dimmed" size="sm">
                    {monthDay(highlights.streakStart)} 至 {monthDay(highlights.streakEnd)}
                  </Text>
                </Timeline.Item>
              )}
            </Timeline>
          </Box>
        </ScoreHeatmapCard>
      )}
      <Card withBorder shadow="md" radius="md" px={{ base: "xs", sm: "md" }} py="lg">
        <Stack gap="lg">
          <BarChart
            h={300}
            data={Object.entries(data.player_monthly_uploads).map(([key, value]) => ({
              key: `${key} 月`,
              value,
            }))}
            dataKey="key"
            series={[{ name: "value", label: "上传" }]}
            unit=" 条"
            yAxisProps={{
              width: narrow ? 40 : 60,
              unit: narrow ? "" : " 条",
              allowDecimals: false,
            }}
            xAxisProps={{
              interval: 0,
              tick: { fontSize: narrow ? 11 : 12 },
              tickFormatter: narrow ? (value: string) => value.replace(" 月", "") : undefined,
            }}
            barProps={{ maxBarSize: 50 }}
          />
          <HourlyUploads uploads={data.player_hourly_uploads} />
        </Stack>
      </Card>
    </Stack>
  );
};

function HourlyUploads({ uploads }: { uploads: Record<number, number> }) {
  const [hover, setHover] = useState<string>();
  const [pinned, setPinned] = useState<string>();
  const reset = () => {
    setPinned(undefined);
    setHover(undefined);
  };
  const ref = useClickOutside(reset);
  const active = pinned ?? hover;
  const hours = Object.entries(uploads).map(([hour, value]) => ({ hour, value, index: 1 }));
  if (!hours.length) return null;
  return (
    <Box
      pos="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape") reset();
      }}
    >
      <BubbleChart
        h={60}
        data={hours}
        range={[16, 225]}
        label="时段"
        color="lime.6"
        withTooltip={false}
        accessibilityLayer={false}
        xAxisProps={{ scale: "band" }}
        yAxisProps={{ width: 40, domain: [0, 2] }}
        scatterProps={{
          shape: ({ cx, cy, size, payload }) => (
            <circle
              cx={cx}
              cy={cy}
              r={Math.sqrt(size / Math.PI)}
              fill={payload.value ? "var(--mantine-color-lime-6)" : "var(--mantine-color-gray-4)"}
            />
          ),
        }}
        dataKey={{ x: "hour", y: "index", z: "value" }}
      />
      <SimpleGrid
        ref={ref}
        cols={hours.length}
        spacing={0}
        pos="absolute"
        top={0}
        left={45}
        right={5}
        h={60}
      >
        {hours.map(({ hour, value }) => {
          const label = timeSlot(Number(hour)) + "，上传 " + value + " 条";
          return (
            <Tooltip
              key={hour}
              label={label}
              opened={active === hour}
              transitionProps={{ duration: 0 }}
              withArrow
            >
              <UnstyledButton
                aria-label={label}
                aria-pressed={pinned === hour}
                bg={active === hour ? "var(--mantine-primary-color-light)" : undefined}
                onFocus={() => setHover(hour)}
                onBlur={() => setHover(undefined)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setHover(hour);
                }}
                onPointerLeave={() => setHover(undefined)}
                onClick={() => {
                  setPinned(pinned === hour ? undefined : hour);
                  setHover(undefined);
                }}
              />
            </Tooltip>
          );
        })}
      </SimpleGrid>
    </Box>
  );
}
