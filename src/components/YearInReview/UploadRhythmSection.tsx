import { YearInReviewProps } from "@/pages/public/YearInReview.tsx";
import { BarChart, BubbleChart } from "@mantine/charts";
import { SimpleGrid, Space, Stack, Text } from "@mantine/core";
import { ScoreHeatmapCard } from "@/components/Profile/PlayerHeatmapSection";
import { getUploadHighlights } from "@/utils/yearInReview";

const monthDay = (date: string) => `${Number(date.slice(5, 7))} 月 ${Number(date.slice(8))} 日`;

export const UploadRhythmSection = ({ data }: { data: YearInReviewProps }) => {
  const highlights = data.player_daily_uploads && getUploadHighlights(data.player_daily_uploads);
  return (
    <>
      {highlights && (
        <Stack mb="xl">
          <SimpleGrid cols={2} ta="center">
            <div>
              <Text size="sm" c="dimmed">
                上传最多的一天
              </Text>
              <Text fz={28} fw={700}>
                {highlights.peakUploads} 条
              </Text>
              <Text size="sm">{monthDay(highlights.peak)}</Text>
            </div>
            <div>
              <Text size="sm" c="dimmed">
                最长连续上传
              </Text>
              <Text fz={28} fw={700}>
                {highlights.longest} 天
              </Text>
              <Text size="sm">
                {monthDay(highlights.streakStart)}
                {highlights.longest > 1 && "起"}
              </Text>
            </div>
          </SimpleGrid>
          <ScoreHeatmapCard
            heatmap={data.player_daily_uploads}
            year={data.year}
            isLoading={false}
          />
        </Stack>
      )}
      <BarChart
        h={300}
        data={Object.entries(data.player_monthly_uploads).map(([key, value]) => ({
          key: `${key} 月`,
          value,
        }))}
        dataKey="key"
        series={[{ name: "value", label: "次数" }]}
        unit=" 次"
        barProps={{ barSize: 50 }}
      />
      <Space h={32} />
      <BubbleChart
        h={60}
        data={Object.entries(data.player_hourly_uploads).map(([key, value]) => ({
          hour: key,
          index: 1,
          value,
        }))}
        range={[16, 225]}
        label="时段"
        color="lime.6"
        dataKey={{ x: "hour", y: "index", z: "value" }}
      />
    </>
  );
};
