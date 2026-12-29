import { Stack, Card, Text, Title, SimpleGrid, Timeline } from "@mantine/core";
import { MusicIcon } from "@/components/MusicIcon";
import { ReviewSongLink } from "./ReviewSong";
import { ReviewBars } from "./ReviewCharts";
import classes from "./YearSummarySection.module.css";
import { YearInReviewProps } from "@/pages/public/YearInReview.tsx";

import { monthDay } from "@/utils/yearInReview";

const rateColors: Record<string, string> = {
  sssp: "violet.6",
  sss: "grape.6",
  ssp: "pink.6",
  ss: "red.6",
  sp: "orange.6",
  s: "yellow.6",
  aaa: "lime.6",
  aa: "green.6",
  a: "teal.6",
  bbb: "cyan.6",
  bb: "blue.6",
  b: "indigo.6",
  c: "gray.6",
  d: "gray.7",
};

const fcColors: Record<string, string> = {
  app: "violet.6",
  ap: "pink.6",
  fcp: "yellow.6",
  fc: "blue.6",
  alljusticecritical: "violet.6",
  alljustice: "pink.6",
  fullcombo: "blue.6",
};

const grades = [
  "d",
  "c",
  "b",
  "bb",
  "bbb",
  "a",
  "aa",
  "aaa",
  "s",
  "sp",
  "ss",
  "ssp",
  "sss",
  "sssp",
];
const comboNames: Record<string, string> = {
  fc: "FC",
  fcp: "FC+",
  ap: "AP",
  app: "AP+",
  fullcombo: "FC",
  alljustice: "AJ",
  alljusticecritical: "AJC",
};

export const RateDistributionSection = ({ data }: { data: YearInReviewProps }) => {
  const first = data.year === 2026 && data.first_perfect;
  const mai = data.game === "maimai";
  const limits = mai
    ? [0, 50, 60, 70, 75, 80, 90, 94, 97, 98, 99, 99.5, 100, 100.5]
    : [
        0, 500000, 600000, 700000, 800000, 900000, 925000, 950000, 975000, 990000, 1000000, 1005000,
        1007500, 1009000,
      ];
  const rates = mai ? data.rate_distribute : data.rank_distribute;
  const items = grades
    .map((grade, i) => {
      const left = limits[i],
        right = limits[i + 1];
      const detail = mai
        ? left + "%–" + (right ? (right - 0.0001).toFixed(4) : 101) + "%"
        : left.toLocaleString() + "–" + (right ? right - 1 : 1010000).toLocaleString() + " 分";
      return {
        name: grade.toUpperCase().replace("P", "+"),
        color: rateColors[grade],
        value: rates?.[grade] ?? 0,
        detail,
      };
    })
    .filter((item) => item.value > 0);
  const combos = Object.entries(comboNames)
    .map(([key, name]) => ({
      name,
      color: fcColors[key],
      value: data.full_combo_distribute?.[key] ?? 0,
    }))
    .filter((item) => item.value > 0);
  const total = combos.reduce((sum, item) => sum + item.value, 0);

  return (
    <Stack>
      {first && (
        <Card shadow="md" withBorder radius="md" p={{ base: "md", sm: "xl" }}>
          <Timeline bulletSize={28} lineWidth={2}>
            <Timeline.Item
              bullet={<MusicIcon game={data.game} value={first.combo} size={32} />}
              title={monthDay(first.date) + "，年内首次上传 " + comboNames[first.combo] + " 成绩"}
            >
              <ReviewSongLink game={data.game} id={first.song_id} />
            </Timeline.Item>
          </Timeline>
        </Card>
      )}
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        {items.length > 0 && (
          <Card className={classes.card} shadow="md" withBorder radius="md">
            <div>
              <Text className={classes.description}>{mai ? "达成率" : "评级"}分布</Text>
              <Title order={3} className={classes.title}>
                你的{mai ? "达成率" : "评级"}都在什么水平？
              </Title>
            </div>
            <ReviewBars items={items} />
          </Card>
        )}
        {total > 0 && (
          <Card className={classes.card} shadow="md" withBorder radius="md">
            <div>
              <Text className={classes.description}>全连分布</Text>
              <Title order={3} className={classes.title}>
                FC 及以上共 {total} 条，你的全连能力如何？
              </Title>
            </div>
            <ReviewBars items={combos} />
          </Card>
        )}
      </SimpleGrid>
    </Stack>
  );
};
