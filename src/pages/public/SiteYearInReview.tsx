import { useEffect } from "react";
import { BarChart } from "@mantine/charts";
import {
  Anchor,
  Button,
  Card,
  Center,
  Container,
  Divider,
  Flex,
  Group,
  Image,
  Loader,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Timeline,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { useMediaQuery, useReducedMotion } from "@mantine/hooks";
import {
  IconArrowDown,
  IconArrowRight,
  IconCalendarMonth,
  IconCode,
  IconPlayerPlay,
  IconRosette,
  IconUserPlus,
  IconUsers,
} from "@tabler/icons-react";
import { useQueryState } from "nuqs";
import { Footer } from "@/components/Shell/Footer/Footer";
import { scrollToShellAnchor } from "@/components/Shell/ShellViewportContext";
import { ReviewImageCard } from "@/components/YearInReview/YearSummarySection";
import { ReviewSection } from "@/components/YearInReview/ReviewSection";
import { SiteGameReview } from "@/components/YearInReview/SiteGameReview";
import { SiteRegistrations } from "@/components/YearInReview/SiteRegistrations";
import { SiteUploadRhythm } from "@/components/YearInReview/SiteUploadRhythm";
import { QueryErrorState } from "@/components/QueryErrorState";
import {
  SiteReviewContext,
  useSiteReview,
  useSiteYearInReview,
  type SiteReview,
} from "@/hooks/queries/useSiteYearInReview";
import useGame from "@/hooks/useGame";
import { isReviewPending, useReviewWindow } from "@/hooks/queries/useYearInReview";
import { useSiteReviewGame } from "@/hooks/useSiteReviewGame";
import { chartUrl, parseAsGame } from "@/utils/gameQuery";
import { formatShare, monthDay, rankedCounts } from "@/utils/yearInReview";
import type { Game } from "@/types/game";
import classes from "./YearInReview.module.css";

const games = [
  { name: "maimai", label: "舞萌 DX", color: "blue.6" },
  { name: "chunithm", label: "中二节奏", color: "yellow.6" },
] as const;
function summarize(report: SiteReview) {
  const monthlyScores = Array.from({ length: 12 }, (_, i) => ({
    month: `${i + 1} 月`,
    maimai: 0,
    chunithm: 0,
  }));
  for (const day of report.dailyScores) {
    const month = monthlyScores[Number(day.date.slice(5, 7)) - 1];
    month.maimai += day.maimai;
    month.chunithm += day.chunithm;
  }
  const totals = games.map(({ name, label }) => ({
    game: name,
    label,
    count: monthlyScores.reduce((sum, month) => sum + month[name], 0),
    cover: Number(rankedCounts(report[name].ranking.top)[0]?.[0] ?? report[name].charts.master.id),
  }));
  const scores = totals.reduce((sum, game) => sum + game.count, 0);
  const dailyAverage = Math.round(scores / report.dailyScores.length);

  return { monthlyScores, totals, scores, dailyAverage };
}

function Summary({ game, summary }: { game: Game; summary: ReturnType<typeof summarize> }) {
  const report = useSiteReview();
  const { monthlyScores, totals, scores, dailyAverage } = summary;
  const narrow = useMediaQuery("(max-width: 600px)");
  return (
    <ReviewSection
      id="summary"
      title="全站成绩收录概览"
      description={`从 1 月 1 日到 ${monthDay(report.through)}，平均每天收录 ${dailyAverage.toLocaleString()} 条成绩。`}
    >
      <Stack gap="xl">
        <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="lg">
          {totals.map((item) => (
            <ReviewImageCard
              key={item.game}
              game={item.game}
              image={item.cover}
              active={game === item.game}
              description={item.label}
              title={`${item.count.toLocaleString()} 条成绩`}
              caption={`占全站收录量的 ${formatShare(item.count, scores)}`}
            />
          ))}
        </SimpleGrid>
        <Card withBorder radius="md" shadow="md" px={{ base: "xs", sm: "lg" }} py="lg">
          <BarChart
            h={290}
            data={monthlyScores}
            dataKey="month"
            type="stacked"
            series={games.map((item) => ({ ...item }))}
            withLegend
            tooltipProps={{
              content: ({ payload }) => {
                const item = payload?.[0]?.payload;
                if (!item) return null;
                return (
                  <Paper shadow="md" withBorder radius="md" p="sm">
                    <Text size="sm" fw={700}>
                      {item.month}共 {(item.maimai + item.chunithm).toLocaleString()} 条
                    </Text>
                    {games.map(({ name, label, color }) => (
                      <Group key={name} justify="space-between" wrap="nowrap" gap="sm" mt={4}>
                        <Text size="sm" c={color} fw={600}>
                          {label}
                        </Text>
                        <Text size="sm">{item[name].toLocaleString()} 条</Text>
                      </Group>
                    ))}
                  </Paper>
                );
              },
            }}
            yAxisProps={{
              tickFormatter: (value: number) => value / 10000 + " 万",
              width: narrow ? 48 : 62,
              tick: { fontSize: 12 },
            }}
            xAxisProps={{
              interval: 0,
              tick: { fontSize: narrow ? 11 : 12 },
              tickFormatter: narrow ? (label: string) => label.replace(" 月", "") : undefined,
            }}
            barProps={{ maxBarSize: 45 }}
          />
          <Text ta="center" c="dimmed" fz="xs" mt="sm">
            按北京时间的上传日期统计，包含补传和导入的成绩。
          </Text>
        </Card>
      </Stack>
    </ReviewSection>
  );
}

function SiteHighlights({ game }: { game: Game }) {
  const report = useSiteReview();
  const events = [
    {
      date: "6 月 30 日",
      title: "舞萌 DX 谱面预览测试版上线",
      icon: IconPlayerPlay,
      href: chartUrl("maimai", 10000 + report.maimai.charts.master.id, 3),
    },
    {
      date: "10 月 25 日",
      title: "曲目更新日历上线",
      icon: IconCalendarMonth,
      href: `/songs?game=${game}&tab=calendar`,
    },
    {
      date: "11 月 4 日",
      title: "好友系统与好友成绩排行上线",
      icon: IconUserPlus,
      href: "/friends",
    },
    {
      date: "12 月 12 日",
      title: "中二节奏谱面预览测试版上线",
      icon: IconPlayerPlay,
      href: chartUrl("chunithm", report.chunithm.charts.master.id, 3),
    },
    {
      date: "12 月 15 日",
      title: "段位查询上线",
      icon: IconRosette,
      href: `/courses?game=${game}`,
    },
  ];
  return (
    <ReviewSection
      id="updates"
      title="查分器的这一年"
      description="谱面预览、好友排行、更新日历……今年你最常用哪个新功能？"
    >
      <Card withBorder shadow="md" radius="md" p={{ base: "md", sm: "xl" }} maw={650} mx="auto">
        <Timeline bulletSize={30} lineWidth={2} active={events.length - 1}>
          {events.map(({ date, title, href, icon: Icon }) => (
            <Timeline.Item key={date} bullet={<Icon size={17} />}>
              <Flex
                justify="space-between"
                direction={{ base: "column", xs: "row" }}
                align={{ base: "flex-start", xs: "center" }}
              >
                <Anchor
                  c="inherit"
                  fw={600}
                  fz={{ base: "sm", xs: "md" }}
                  lh="var(--tl-bullet-size)"
                  href={href}
                  underline="hover"
                >
                  {title}
                </Anchor>
                <Text size="sm" c="dimmed">
                  {date}
                </Text>
              </Flex>
            </Timeline.Item>
          ))}
        </Timeline>
        <Divider my="xl" />
        <SimpleGrid cols={2} spacing="xs">
          {[
            { icon: IconUsers, count: report.developers, label: "开发者总数" },
            { icon: IconCode, count: report.newApps, label: "新增 OAuth 应用" },
          ].map(({ icon: Icon, count, label }) => (
            <Stack key={label} gap={4} align="center">
              <Group gap={6} wrap="nowrap" c="dimmed">
                <Icon size={17} aria-hidden />
                <Text fz={{ base: "xs", xs: "sm" }}>{label}</Text>
              </Group>
              <Text fz={28} fw={900} lh={1.2}>
                {count.toLocaleString()}
              </Text>
            </Stack>
          ))}
        </SimpleGrid>
      </Card>
    </ReviewSection>
  );
}

function Closing({ game }: { game: Game }) {
  const report = useSiteReview();
  const { upcoming } = useReviewWindow(2026);
  return (
    <Stack align="center" ta="center" mt={100} mb={50}>
      <Title order={1} id="closing" fw={900}>
        你的这一年呢？
      </Title>
      <Text size="lg" c="dimmed" textWrap="balance">
        {report.previousReview.accounts.toLocaleString()} 位玩家生成了{" "}
        {report.previousReview.reports.toLocaleString()} 份 2025 年度总结。
      </Text>
      {upcoming ? (
        <Button size="md" disabled>
          个人年报 2027 年 1 月 1 日开放
        </Button>
      ) : (
        <Button
          component="a"
          href={`/year-in-review/2026?game=${game}`}
          size="md"
          rightSection={<IconArrowRight />}
        >
          我的 2026 年度总结
        </Button>
      )}
      <Image src="/year_in_review_footer.webp" alt="" maw={150} mt="xl" />
    </Stack>
  );
}

export default function SiteYearInReview() {
  const { data: report, error, refetch } = useSiteYearInReview();
  const [game] = useGame({ getInitialValueInEffect: false });
  const displayed = useSiteReviewGame(game);
  const [urlGame, setUrlGame] = useQueryState("game", parseAsGame);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (urlGame !== game) void setUrlGame(game);
  }, [urlGame, game, setUrlGame]);

  if (!report) {
    return (
      <Container className={classes.root}>
        {error && !isReviewPending(error) ? (
          <QueryErrorState title="年度总结加载失败" description={error} onRetry={refetch} />
        ) : (
          <Stack align="center" my={100} role="status">
            <Loader type="bars" size={48} />
            {isReviewPending(error) && <Text>全站年度数据正在汇总，完成后将自动显示。</Text>}
          </Stack>
        )}
      </Container>
    );
  }
  const summary = summarize(report);
  return (
    <SiteReviewContext.Provider value={report}>
      <Container className={classes.root}>
        <Container className={classes.section} size="lg">
          <Text fz={{ base: 20, xs: 32 }} fw={700} lh={1.2} mb="xs">
            maimai DX 查分器
          </Text>
          <Title className={classes.title}>
            <Text c="var(--mantine-primary-color-light-color)" component="span" inherit>
              2026
            </Text>{" "}
            年度总结
          </Title>
          <Text size="lg" c="dimmed" className={classes.description} textWrap="balance">
            <Text span inherit display="inline-block">
              这一年，我们一起记录了
            </Text>{" "}
            <Text span inherit display="inline-block">
              {summary.scores.toLocaleString()} 条谱面成绩。
            </Text>
          </Text>
        </Container>
        <Center mt={30}>
          <UnstyledButton
            aria-label="查看全站成绩收录概览"
            onClick={() =>
              scrollToShellAnchor(
                document.getElementById("summary"),
                reducedMotion ? "instant" : "smooth",
              )
            }
          >
            <IconArrowDown
              className={reducedMotion ? undefined : classes.arrow}
              color="gray"
              size={48}
            />
          </UnstyledButton>
        </Center>
        <Summary game={game} summary={summary} />
        <SiteRegistrations />
        <SiteHighlights game={game} />
        <SiteUploadRhythm game={displayed} />
        <SiteGameReview game={displayed} key={displayed} />
        <Closing game={game} />
      </Container>
      <Footer />
    </SiteReviewContext.Provider>
  );
}
