import { Card, Text } from "@mantine/core";
import { EmptyState } from "@/components/EmptyState.tsx";
import { IconDatabaseOff } from "@tabler/icons-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { rankData } from "@/data/scoreRanks";
import { useMemo } from "react";
import { MaimaiScoreProps } from "@/types/score";

const ScoreHistoryChart = ({ scores, scale }: { scores: MaimaiScoreProps[]; scale: number }) => {
  const ticks = useMemo(() => {
    const ticks = [...Object.values(rankData.maimai).reverse(), 101].map((tick) => tick * scale);
    let min = 101 * scale;
    scores.forEach((score) => {
      if (score.achievements < min) {
        min = score.achievements;
      }
    });
    return ticks.filter((tick) => tick >= Math.floor(min));
  }, [scores, scale]);

  return (
    <ResponsiveContainer width="100%" height={250}>
      <AreaChart data={scores} margin={{ top: 5, right: 5, bottom: 5, left: 15 }}>
        <defs>
          <linearGradient id="achievements" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8} />
            <stop offset="95%" stopColor="#8884d8" stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis
          dataKey="upload_time"
          tickFormatter={(value) =>
            new Date(value).toLocaleDateString("zh-CN", {
              month: "numeric",
              day: "numeric",
            })
          }
          fontSize={14}
        />
        <YAxis
          width="auto"
          domain={([dataMin, dataMax]) => {
            return [
              Math.max(Math.floor(dataMin) - 1, 80 * scale),
              scale === 2 ? 202 : Math.min(Math.floor(dataMax) + 1, 101),
            ];
          }}
          ticks={ticks}
          unit="%"
          fontSize={14}
        />
        <CartesianGrid strokeDasharray="3 3" />
        <Tooltip
          content={(props) => {
            if (!props.active || !props.payload || props.payload.length < 1) return null;
            const payload = props.payload[0].payload;
            return (
              <Card p="xs" withBorder fz="sm">
                <Text>{new Date(payload.upload_time).toLocaleString()}</Text>
                <Text c="#8884d8">{payload.achievements}%</Text>
                <Text>DX Rating: {parseInt(payload.dx_rating)}</Text>
              </Card>
            );
          }}
        />
        <Area
          type="monotone"
          dataKey="achievements"
          stroke="#8884d8"
          fillOpacity={1}
          fill="url(#achievements)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
};

export const MaimaiScoreHistory = ({
  scores,
  minAchievements,
  isBuddy = false,
}: {
  scores: MaimaiScoreProps[];
  minAchievements: number;
  isBuddy?: boolean;
}) => {
  const scale = isBuddy ? 2 : 1;
  const threshold = minAchievements * scale;
  const filtered = scores.filter((score) => score.achievements >= threshold);

  if (filtered.length < 2) {
    return (
      <EmptyState
        icon={<IconDatabaseOff size={64} stroke={1.5} />}
        title="游玩记录不足，无法生成图表"
        py={0}
      />
    );
  }

  return (
    <>
      <ScoreHistoryChart scores={filtered} scale={scale} />
      {filtered.length < scores.length && (
        <Text fz="xs" c="dimmed">
          ※ 为了方便观察达成率变化，图表过滤了 {scores.length - filtered.length} 条达成率低于{" "}
          {threshold}% 的成绩。
        </Text>
      )}
    </>
  );
};
