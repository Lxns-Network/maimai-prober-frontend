import { Card, Grid, Text, Title } from "@mantine/core";
import classes from "./YearSummarySection.module.css";
import { ReviewRing } from "./ReviewCharts";
import { ASSET_URL } from "@/main";
import useSongListStore from "@/hooks/useSongListStore";
import { Game } from "@/types/game";
import { YearInReviewProps } from "@/pages/public/YearInReview.tsx";
import {
  getGameChartData,
  getLatestVersionTitle,
  getLatestVersionUploads,
} from "@/utils/yearInReview.ts";

interface CardImageProps {
  game: Game;
  image: number;
  title: string;
  description: string;
  caption: string;
  active?: boolean;
}

export const ReviewImageCard = ({
  game,
  image,
  title,
  description,
  caption,
  active,
}: CardImageProps) => {
  const compact = active !== undefined;
  return (
    <Card
      shadow="md"
      radius="md"
      mod={{ compact, active }}
      style={{
        backgroundImage: `url(${ASSET_URL}/${game}/jacket/${image}.png!webp)`,
        boxShadow: compact ? undefined : "inset 0 0 0 2000px rgba(0, 0, 0, 0.5)",
      }}
      className={[classes.card, classes.cardImage].join(" ")}
    >
      <div>
        <Text className={classes.description}>{description}</Text>
        <Title order={3} className={classes.title}>
          {title}
        </Title>
      </div>
      <Text className={classes.description}>{caption}</Text>
    </Card>
  );
};

export const YearSummarySection = ({ data }: { data: YearInReviewProps }) => {
  const playerTotal = Object.values(data.player_total_uploads).reduce(
    (sum, value) => sum + value,
    0,
  );
  const songList = useSongListStore((state) => state[data.game]);
  const dayInYearPercentage = (() => {
    const isLeapYear = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const daysInYear = isLeapYear(data.year) ? 366 : 365;
    return Math.floor((data.player_upload_days / daysInYear) * 100);
  })();

  const calcPercentage = (numerator: number) => {
    if (!data.prober_total_uploads) {
      return 0;
    }
    return Math.floor((numerator / data.prober_total_uploads) * 1000000) / 10000;
  };

  const latestUploads = getLatestVersionUploads(
    data.game,
    data.year,
    data.latest_version,
    data.player_total_uploads,
  );
  const latestVersionTitle = getLatestVersionTitle(data.game, data.year, data.latest_version);

  const cardData = [
    {
      image:
        data.player_most_uploaded_song.all_version || data.player_most_uploaded_song.latest_version,
      title: `全年共上传 ${playerTotal} 条谱面成绩`,
      description: "总谱面上传量",
      caption: `占查分器全年上传谱面的 ${calcPercentage(playerTotal)}%`,
    },
    {
      image:
        data.player_most_uploaded_song.latest_version || data.player_most_uploaded_song.all_version,
      title: !latestUploads
        ? `今年你还没有上传过「${latestVersionTitle}」的新曲成绩`
        : `你为「${latestVersionTitle}」的新曲上传了 ${latestUploads} 条成绩`,
      description: "新曲谱面上传量",
      caption: `占查分器全年上传谱面的 ${calcPercentage(latestUploads)}%`,
    },
  ];

  const chartData = getGameChartData(data.game, data.year).map((item) => ({
    ...item,
    value: data.player_total_uploads[item.id] || 0,
  }));
  const filteredChartData = chartData.filter((item) => item.value > 0);
  const missing = playerTotal - filteredChartData.reduce((sum, item) => sum + item.value, 0);
  if (missing > 0)
    filteredChartData.push({ id: 0, name: "未归类", value: missing, color: "gray.5" });

  return (
    <Grid>
      <Grid.Col span={{ base: 12, sm: 6 }}>
        <Card className={classes.card} shadow="md" withBorder radius="md">
          <div>
            <Text className={classes.description}>上传谱面统计</Text>
            <Title order={3} className={classes.title}>
              看看你今年上传了多少次谱面吧！
            </Title>
          </div>
          {filteredChartData.length > 0 ? (
            <ReviewRing versions items={filteredChartData} />
          ) : (
            <Text c="dimmed">暂无上传数据，调整好状态再来试试吧！</Text>
          )}
        </Card>
      </Grid.Col>
      {cardData.map((item) => (
        <Grid.Col span={{ base: 12, sm: 6 }} key={item.title}>
          <ReviewImageCard
            game={data.game}
            {...item}
            image={songList.getSongResourceId(item.image)}
          />
        </Grid.Col>
      ))}
      <Grid.Col span={{ base: 12, sm: 6 }}>
        <Card className={classes.card} shadow="md" withBorder radius="md">
          <div>
            <Text className={classes.description}>全年上传天数统计</Text>
            <Title order={3} className={classes.title}>
              今年你有记录的上传天数达到了 {data.player_upload_days} 天，占全年{" "}
              {dayInYearPercentage === 0 && data.player_upload_days > 0
                ? "<1"
                : dayInYearPercentage}
              %！
              {(() => {
                if (dayInYearPercentage < 1) {
                  return `虽然上传频率略低，但每一次上传都充满了你的音乐热情！`;
                } else if (dayInYearPercentage < 10) {
                  return `你的热情有没有突破极限？`;
                } else if (dayInYearPercentage < 50) {
                  return `你的热情简直爆棚！`;
                } else {
                  return `你的热情简直无法用言语形容！`;
                }
              })()}
            </Title>
          </div>
          <Text className={classes.description}>这一年，你打卡了多少天？</Text>
        </Card>
      </Grid.Col>
    </Grid>
  );
};
