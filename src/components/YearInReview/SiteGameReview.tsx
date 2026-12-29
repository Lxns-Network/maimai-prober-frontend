import { Card, Group, SimpleGrid, Text, Timeline, Title } from "@mantine/core";
import {
  IconCalendarMonth,
  IconHistory,
  IconMessageCircle,
  IconMusic,
  IconThumbUp,
} from "@tabler/icons-react";
import { useSiteReview } from "@/hooks/queries/useSiteYearInReview";
import { scrollToShellAnchor } from "@/components/Shell/ShellViewportContext";
import { useHistoryState } from "@/hooks/useHistoryState";
import { monthDay, rankedCounts } from "@/utils/yearInReview";
import type { Game } from "@/types/game";
import { ReviewSection } from "./ReviewSection";
import { ReviewSongLink } from "./ReviewSong";
import { SongRankingSection } from "./SongRankingSection";
import { SiteMonthlyRanking, type MonthlyPlayback } from "./SiteMonthlyRanking";
import { SiteRatingDistribution } from "./SiteRatingDistribution";

function ChartReleases({ game }: { game: Game }) {
  const { charts } = useSiteReview()[game];
  if (!charts.days) return null;
  const maimai = game === "maimai";
  const { biggest, genre, hardest, master, revival } = charts;
  return (
    <ReviewSection
      id="charts"
      title={`${maimai ? "舞萌 DX " : "中二节奏"}的 ${charts.songs} 首新曲`}
      description={`今年有 ${charts.days} 个配信日，新增 ${charts.regular} 张常规谱面和 ${charts.special} 张${maimai ? "宴谱" : " WORLD’S END 谱面"}。另有 ${charts.updated} 首老歌迎来了新谱面。`}
    >
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
        <Card withBorder shadow="md" radius="md" p={{ base: "md", sm: "xl" }}>
          <Text fw={700} c="dimmed">
            新曲最多的分类
          </Text>
          <Title order={3} mt="xs" fz={{ base: 22, sm: 26 }} fw={900}>
            {genre.name} · {genre.count} 首
          </Title>
          <Timeline bulletSize={30} active={1} lineWidth={2} mt="xl">
            <Timeline.Item bullet={<IconCalendarMonth size={17} />} title="规模最大的配信">
              <Text c="dimmed" size="sm">
                {monthDay(biggest.date)} 一天新增了 {biggest.count} 张谱面
              </Text>
            </Timeline.Item>
            <Timeline.Item bullet={<IconHistory size={17} />} title="等待新谱面最久的老歌">
              <Text c="dimmed" size="sm">
                距首次配信 {revival.days.toLocaleString()} 天，{monthDay(revival.date)} 追加
                {maimai ? " DX" : " ULTIMA"} 谱面
                {revival.ties > 1 && `，共 ${revival.ties} 首并列`}
              </Text>
              <ReviewSongLink game={game} id={revival.id} />
            </Timeline.Item>
          </Timeline>
        </Card>
        <Card withBorder shadow="md" radius="md" p={{ base: "md", sm: "xl" }}>
          <Text fw={700} c="dimmed">
            新配信常规谱面最高定数
          </Text>
          <Title order={3} mt="xs" fz={{ base: 22, sm: 26 }} fw={900}>
            {maimai ? "Re:MASTER" : "MASTER"} · {hardest.value.toFixed(1)}
          </Title>
          {hardest.ids.map((id) => (
            <ReviewSongLink key={id} game={game} id={id} />
          ))}
          <Group gap="xs" mt="xl" wrap="nowrap">
            <IconMusic size={18} />
            <Text fw={600}>{maimai ? "SLIDE" : "AIR"} 最多的新 MASTER</Text>
          </Group>
          <Text c="dimmed" size="sm">
            {master.notes.toLocaleString()} 个 {maimai ? "SLIDE" : "AIR"}
          </Text>
          <ReviewSongLink game={game} id={master.id} />
        </Card>
      </SimpleGrid>
    </ReviewSection>
  );
}

function SongCommunity({ game }: { game: Game }) {
  const { aliases, comments } = useSiteReview()[game];
  return (
    <ReviewSection
      id="community"
      title="玩家社区"
      description={`今年，${aliases.authors} 位玩家为${game === "maimai" ? "舞萌 DX " : "中二节奏"}的曲目投稿了别名。`}
    >
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
        <Card shadow="md" radius="md" withBorder p={{ base: "md", sm: "xl" }}>
          <Text c="dimmed" fw={700}>
            全年收到 {aliases.submitted.toLocaleString()} 个别名
          </Text>
          <Title order={3} fz={26} fw={900} mt={6}>
            {aliases.approved} 个已通过
          </Title>
          <Group gap="xs" mt="xl" wrap="nowrap">
            <IconThumbUp size={18} />
            <Text fw={600}>获赞最多的已通过别名</Text>
          </Group>
          <Text size="sm" c="dimmed">
            「{aliases.alias}」获得了 {aliases.votes} 票赞同
          </Text>
          <ReviewSongLink game={game} id={aliases.id} />
        </Card>
        <Card shadow="md" radius="md" withBorder p={{ base: "md", sm: "xl" }}>
          <Text c="dimmed" fw={700}>
            全年发布或更新
          </Text>
          <Title order={3} fz={26} fw={900} mt={6}>
            {comments.texts.toLocaleString()} 条文字评论
          </Title>
          <Group gap="xs" mt="xl" wrap="nowrap">
            <IconMessageCircle size={18} />
            <Text fw={600}>参与评论或评分人数最多的曲目</Text>
          </Group>
          <Text c="dimmed" size="sm">
            共有 {comments.participants} 位玩家参与
          </Text>
          <ReviewSongLink game={game} id={comments.id} />
        </Card>
      </SimpleGrid>
    </ReviewSection>
  );
}

function SiteRankings({ game }: { game: Game }) {
  const [playback, setPlayback] = useHistoryState<MonthlyPlayback>("review:monthly", { month: 1 });
  const { ranking } = useSiteReview()[game];
  if (Object.keys(ranking.months).length === 0) return null;
  const timeline = Object.fromEntries(
    Object.entries(ranking.months).map(([month, counts]) => [
      month,
      rankedCounts(counts).map(([id]) => Number(id)),
    ]),
  );
  function selectSong(id: number, month: number) {
    setPlayback({ month, paused: true, selected: { game, id } });
    const target = document.getElementById("timeline");
    target?.focus({ preventScroll: true });
    scrollToShellAnchor(target, "instant");
  }

  return (
    <>
      <ReviewSection
        id="songs"
        title="年度人气榜"
        description={`${game === "maimai" ? "舞萌 DX " : "中二节奏"}今年游玩次数最多的十首曲目。`}
      >
        <SongRankingSection
          game={game}
          counts={ranking.top}
          timeline={timeline}
          metric="游玩"
          caption="仅统计带游玩时间且在当前曲库可查的曲目。同一游戏档案在同一时刻游玩同一谱面计一次。"
          onSelect={selectSong}
        />
      </ReviewSection>
      <ReviewSection id="timeline" title="每月人气曲目" description="按游玩日期统计每月的前三名。">
        <SiteMonthlyRanking
          game={game}
          timeline={timeline}
          counts={ranking.months}
          playback={playback}
          onChange={setPlayback}
        />
      </ReviewSection>
    </>
  );
}

export function SiteGameReview({ game }: { game: Game }) {
  return (
    <>
      <ChartReleases game={game} />
      <SiteRankings game={game} />
      <SiteRatingDistribution game={game} />
      <SongCommunity game={game} />
    </>
  );
}
