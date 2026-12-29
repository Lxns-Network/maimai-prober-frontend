import { Card, Text, Title, SimpleGrid, Stack } from "@mantine/core";
import { ReviewBars, ReviewRing } from "./ReviewCharts";
import { rankedCounts, reviewGenres } from "@/utils/yearInReview";
import classes from "./YearSummarySection.module.css";
import { YearInReviewProps } from "@/pages/public/YearInReview.tsx";

const difficultyColors: Record<string, string> = {
  "15": "violet.7",
  "14+": "violet.6",
  "14": "pink.6",
  "13+": "red.6",
  "13": "orange.6",
  "12+": "yellow.6",
  "12": "lime.6",
  "11+": "green.6",
  "11": "teal.6",
  "10+": "cyan.6",
  "10": "blue.6",
};

const bpmColors = ["red.6", "orange.6", "yellow.6", "lime.6", "green.6", "cyan.6", "blue.6"];

export const DifficultyGenreSection = ({ data }: { data: YearInReviewProps }) => {
  const levels = rankedCounts(data.difficulty_distribute).filter(([name]) => !name.endsWith("?"));
  const bpm = rankedCounts(data.most_played_bpm_ranges);
  const genres = reviewGenres(data.most_played_genres).map((item, i) => ({
    ...item,
    color:
      ["blue.6", "pink.6", "grape.6", "violet.6", "indigo.6", "cyan.6", "orange.6"][i] ?? "gray.6",
  }));
  const difficultyItems = levels
    .map(([name, value]) => ({ name, value, color: difficultyColors[name] ?? "gray.6" }))
    .sort((a, b) => parseFloat(b.name.replace("+", ".5")) - parseFloat(a.name.replace("+", ".5")));
  const bpmItems = bpm
    .slice()
    .sort(([a], [b]) => parseInt(a) - parseInt(b))
    .map(([name, value], i) => ({
      name: name.replace("-", "–") + " BPM",
      label: name.replace("-", "–\n"),
      value,
      color: bpmColors[i],
    }));
  return (
    <Stack gap="lg">
      {levels.length > 0 && (
        <Card className={classes.card} shadow="md" withBorder radius="md">
          <div>
            <Text className={classes.description}>难度分布</Text>
            <Title order={3} className={classes.title}>
              你最常上传 {levels[0][0]} 级谱面，共 {levels[0][1]} 条
            </Title>
          </div>
          <ReviewBars items={difficultyItems} />
        </Card>
      )}
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        {genres.length > 0 && (
          <Card className={classes.card} shadow="md" withBorder radius="md">
            <div>
              <Text className={classes.description}>曲目类型偏好</Text>
              <Title order={3} className={classes.title}>
                {genres[0].name} 是你的最爱！
              </Title>
            </div>
            <ReviewRing items={genres} />
          </Card>
        )}
        {bpm.length > 0 && (
          <Card className={classes.card} shadow="md" withBorder radius="md">
            <div>
              <Text className={classes.description}>BPM 偏好</Text>
              <Title order={3} className={classes.title}>
                {bpm[0][0].replace("-", "–")} BPM 最多，共 {bpm[0][1]} 条
              </Title>
            </div>
            <ReviewBars items={bpmItems} />
          </Card>
        )}
      </SimpleGrid>
    </Stack>
  );
};
