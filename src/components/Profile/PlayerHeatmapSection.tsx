import {
  Card,
  Loader,
  Overlay,
  ScrollArea,
  Stack,
  Text,
  useComputedColorScheme,
} from "@mantine/core";
import { Heatmap } from "@mantine/charts";
import { useElementSize } from "@mantine/hooks";
import classes from "@/components/Profile/Profile.module.css";
import { type ReactNode, useMemo } from "react";
import { usePlayerHeatmap } from "@/hooks/queries/usePlayerHeatmap.ts";
import { QueryErrorState } from "@/components/QueryErrorState";
import useGame from "@/hooks/useGame.ts";
import { usePlayer } from "@/hooks/queries/usePlayer.ts";

const generateRandomHeatmap = (start: Date, end: Date): Record<string, number> => {
  const data: Record<string, number> = {};
  const day = 24 * 60 * 60 * 1000;
  for (let d = start.getTime(); d <= end.getTime(); d += day) {
    const dateStr = new Date(d).toISOString().split("T")[0];
    const random = Math.floor(Math.random() * 30);
    data[dateStr] = Math.random() < 0.6 ? 0 : random; // 有 60% 的天是空的
  }
  return data;
};

/**
 * 按日期展示上传成绩数量的热力图（对数缩放），默认覆盖过去一年，指定 year 时展示该自然年。
 * 传入 `placeholder` 时以随机示例数据铺底并在其上显示该提示，用于尚无数据的状态。
 */
export const ScoreHeatmapCard = ({
  heatmap,
  isLoading,
  placeholder,
  year,
  formatDay,
  highlightedDate,
  markedDate,
  thresholds,
  children,
}: {
  heatmap?: Record<string, number>;
  isLoading: boolean;
  placeholder?: string;
  year?: number;
  formatDay?: (date: string, value: number | undefined) => string;
  highlightedDate?: string;
  markedDate?: string;
  thresholds?: number[];
  children?: ReactNode;
}) => {
  const computedColorScheme = useComputedColorScheme("light");
  const { ref, width } = useElementSize();

  const today = new Date();
  const endDate = year ? `${year}-12-31` : today.toISOString().split("T")[0];
  const startDate = year
    ? `${year}-01-01`
    : new Date(today.getFullYear() - 1, today.getMonth(), today.getDate())
        .toISOString()
        .split("T")[0];
  const availableWidth = width - 2 * 16 - 30 - 1; // 两侧留白、星期标签和网格间隙
  const quarterly = year && thresholds && availableWidth < 27 * 16;
  const ranges = quarterly
    ? [
        [startDate, `${year}-03-31`],
        [`${year}-04-01`, `${year}-06-30`],
        [`${year}-07-01`, `${year}-09-30`],
        [`${year}-10-01`, endDate],
      ]
    : year && availableWidth < 53 * 11
      ? [
          [startDate, `${year}-06-30`],
          [`${year}-07-01`, endDate],
        ]
      : [[startDate, endDate]];
  const weeks = Math.ceil(53 / ranges.length);
  const rectSize = year ? Math.max(7, Math.floor(availableWidth / weeks) - 1) : 10;

  const scaledHeatmap = useMemo(() => {
    if (placeholder) {
      const end = new Date();
      const start = new Date(end.getFullYear() - 1, end.getMonth(), end.getDate());
      return generateRandomHeatmap(start, end);
    }
    if (!heatmap) return {};
    if (thresholds) {
      return Object.fromEntries(
        Object.entries(heatmap).map(([date, value]) => [
          date,
          thresholds.filter((limit) => value >= limit).length,
        ]),
      );
    }
    return Object.fromEntries(
      Object.entries(heatmap).map(([date, value]) => [date, Math.log(value + 1)]),
    );
  }, [placeholder, heatmap, thresholds]);

  function dayLabel(date: string) {
    if (formatDay) return formatDay(date, heatmap?.[date]);
    const count = heatmap?.[date] ?? 0;
    return year ? `${date} · 上传 ${count} 条` : `${date} – ${count} 个成绩`;
  }

  return (
    <Card
      ref={year ? ref : undefined}
      className={classes.card}
      withBorder
      shadow={year ? "md" : undefined}
      radius="md"
      p={0}
    >
      {!isLoading && placeholder && (
        <Overlay
          color={computedColorScheme === "dark" ? "#000" : "#FFF"}
          blur={5}
          center
          zIndex={1}
        >
          <Text>{placeholder}</Text>
        </Overlay>
      )}
      {isLoading && (
        <Overlay
          color={computedColorScheme === "dark" ? "#000" : "#FFF"}
          blur={5}
          center
          zIndex={1}
        >
          <Loader />
        </Overlay>
      )}
      <ScrollArea>
        <Stack w="max-content" mx={year ? "auto" : 0} p="md">
          {ranges.map(([start, end]) => (
            <Heatmap
              key={start}
              data={scaledHeatmap}
              domain={thresholds ? [0, thresholds.length] : undefined}
              startDate={start}
              endDate={end}
              rectSize={rectSize}
              fontSize={rectSize < 10 ? 10 : 12}
              withOutsideDates={false}
              withMonthLabels
              withWeekdayLabels
              withTooltip
              getRectProps={
                year
                  ? ({ date }) => ({
                      "aria-label": dayLabel(date),
                      "data-date": thresholds ? date : undefined,
                      opacity: highlightedDate && date !== highlightedDate ? 0.28 : undefined,
                      stroke:
                        date === highlightedDate || date === markedDate
                          ? "var(--mantine-primary-color-filled)"
                          : undefined,
                      strokeWidth: 2.5,
                    })
                  : undefined
              }
              monthLabels={[
                "一月",
                "二月",
                "三月",
                "四月",
                "五月",
                "六月",
                "七月",
                "八月",
                "九月",
                "十月",
                "十一月",
                "十二月",
              ]}
              weekdayLabels={["周日", "周一", "", "周三", "", "周五", ""]}
              getTooltipLabel={({ date }) => dayLabel(date)}
            />
          ))}
        </Stack>
      </ScrollArea>
      {children}
    </Card>
  );
};

export const PlayerHeatmapSection = () => {
  const [game] = useGame();
  const { player, isLoading: isPlayerLoading } = usePlayer(game);
  const { heatmap, isLoading, error, refetch } = usePlayerHeatmap(game);

  if (player && error && !heatmap) {
    return <QueryErrorState title="热力图加载失败" description={error} onRetry={refetch} />;
  }

  return (
    <ScoreHeatmapCard
      heatmap={heatmap}
      isLoading={isLoading || isPlayerLoading}
      placeholder={!isPlayerLoading && !player ? "同步游戏数据后查看热力图" : undefined}
    />
  );
};
