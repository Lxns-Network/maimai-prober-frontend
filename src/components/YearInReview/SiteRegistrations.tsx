import { useEffect } from "react";
import { Group, Stack, Text, Timeline, UnstyledButton } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { IconFlame, IconMusic, IconUserPlus } from "@tabler/icons-react";
import { ScoreHeatmapCard } from "@/components/Profile/PlayerHeatmapSection";
import { useShellViewportRef } from "@/components/Shell/ShellViewportContext";
import { useUser } from "@/hooks/queries/useUser";
import { useReviewHighlight } from "@/hooks/useReviewHighlight";
import { isTokenUndefined } from "@/utils/session";
import { heatmapQuartiles, monthDay, rankedCounts } from "@/utils/yearInReview";
import { useSiteReview } from "@/hooks/queries/useSiteYearInReview";
import { ReviewRing } from "./ReviewCharts";
import { ReviewSection } from "./ReviewSection";

function PlayerCalendar({ registered }: { registered?: string }) {
  const report = useSiteReview();
  const bindings = [
    { name: "仅舞萌 DX", value: report.bindings.maimai, color: "blue.6" },
    { name: "两款游戏", value: report.bindings.both, color: "teal.6" },
    { name: "仅中二节奏", value: report.bindings.chunithm, color: "yellow.6" },
  ];
  const bound = bindings.reduce((sum, item) => sum + item.value, 0);
  const daily = Object.values(report.registration);
  const quartiles = heatmapQuartiles(daily);
  const peak = report.dailyScores.reduce((best, day) =>
    day.maimai + day.chunithm > best.maimai + best.chunithm ? day : best,
  );
  const mostJoined = rankedCounts(report.registration)[0];
  const milestones = [
    {
      date: report.maimai.charts.biggest.date,
      icon: IconMusic,
      title: "舞萌 DX 最大规模配信",
      detail: `一天新增 ${report.maimai.charts.biggest.count} 张谱面`,
    },
    {
      date: peak.date,
      icon: IconFlame,
      title: "单日收录量最高",
      detail: `收录 ${(peak.maimai + peak.chunithm).toLocaleString()} 条成绩`,
    },
  ].filter((item) => item.date);
  if (mostJoined) {
    milestones.push({
      date: mostJoined[0],
      icon: IconUserPlus,
      title: "单日注册人数最多",
      detail: `${mostJoined[1]} 位新玩家加入`,
    });
  }

  const { ref, active, pinned, buttonProps } = useReviewHighlight<string>();
  const reducedMotion = useReducedMotion();
  const viewportRef = useShellViewportRef();
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!pinned || !viewport) return;
    const cell = ref.current
      ?.closest(".mantine-Card-root")
      ?.querySelector(`rect[data-date="${pinned}"]`);
    if (!cell) return;
    const top = cell.getBoundingClientRect().top;
    if (top < 96) {
      viewport.scrollBy({ top: top - 160, behavior: reducedMotion ? "instant" : "smooth" });
    }
  }, [pinned, reducedMotion, viewportRef, ref]);
  const anniversary = registered && Number(registered.slice(0, 4)) < 2026;
  return (
    <ScoreHeatmapCard
      year={2026}
      heatmap={report.registration}
      isLoading={false}
      thresholds={quartiles}
      highlightedDate={active}
      markedDate={registered}
      formatDay={(date, count) =>
        date +
        (count === undefined ? " · 尚未统计" : " · 新注册 " + count + " 人") +
        (date === registered ? " · 你在这天加入" : "")
      }
    >
      {registered && registered <= report.through && (
        <Text
          ta="center"
          size="sm"
          fw={600}
          c="var(--mantine-primary-color-light-color)"
          px="md"
          mb="sm"
        >
          {anniversary
            ? `这是你与查分器相伴的第 ${2027 - Number(registered.slice(0, 4))} 年`
            : `${monthDay(registered)}，你也在这一天加入了查分器`}
        </Text>
      )}
      <Group ref={ref} px={{ base: "md", sm: "xl" }} pb="xl" pt="sm" align="center" gap="xl">
        <Timeline bulletSize={30} lineWidth={2} active={milestones.length - 1} flex="1 1 235px">
          {milestones.map(({ date, icon: Icon, title, detail }) => (
            <Timeline.Item key={title} bullet={<Icon size={17} />}>
              <UnstyledButton w="100%" {...buttonProps(date)}>
                <Text
                  fw={600}
                  size="sm"
                  c={active === date ? "var(--mantine-primary-color-light-color)" : undefined}
                >
                  {monthDay(date)} · {title}
                </Text>
                <Text c="dimmed" size="sm" mt={2}>
                  {detail}
                </Text>
              </UnstyledButton>
            </Timeline.Item>
          ))}
        </Timeline>
        <Stack flex="1 1 320px" gap={0}>
          <Text fw={700} ta="center">
            已有 {bound.toLocaleString()} 个账号绑定了游戏
          </Text>
          <ReviewRing items={bindings} label="账号绑定情况" unit="人" minHeight={200} />
          <Text size="xs" c="dimmed" ta="center">
            按 {report.snapshot.slice(0, 4)} 年 {monthDay(report.snapshot)}{" "}
            已绑定至少一款游戏的账号统计
          </Text>
        </Stack>
      </Group>
    </ScoreHeatmapCard>
  );
}

function MemberCalendar() {
  const { user } = useUser();
  const registered =
    user?.register_time &&
    new Date(user.register_time).toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
  return <PlayerCalendar registered={registered} />;
}

export function SiteRegistrations() {
  const report = useSiteReview();
  const joined = Object.values(report.registration).reduce((sum, n) => sum + n, 0);
  return (
    <ReviewSection
      id="registrations"
      title={`新来了 ${joined.toLocaleString()} 位玩家`}
      description={`年初有 ${report.previousAccounts.toLocaleString()} 位玩家。到 ${monthDay(report.through)}，这里已有 ${(report.previousAccounts + joined).toLocaleString()} 位玩家。`}
    >
      {isTokenUndefined() ? <PlayerCalendar /> : <MemberCalendar />}
    </ReviewSection>
  );
}
