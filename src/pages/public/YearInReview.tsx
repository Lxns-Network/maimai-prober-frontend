import React, { useEffect, useState } from "react";
import {
  Title,
  Text,
  Button,
  Container,
  rem,
  Transition,
  Image,
  Center,
  Group,
  Avatar,
  Anchor,
  useMantineTheme,
  Box,
  Loader,
  Modal,
  TextInput,
} from "@mantine/core";
import { IconArrowDown, IconArrowRight, IconPhotoOff, IconShare } from "@tabler/icons-react";
import { ReviewShareCard } from "@/components/YearInReview/ReviewShareCard";
import { Footer } from "../../components/Shell/Footer/Footer";
import { QueryErrorState } from "@/components/QueryErrorState";
import classes from "./YearInReview.module.css";
import { ASSET_URL } from "@/main";
import { YearSummarySection } from "@/components/YearInReview/YearSummarySection.tsx";
import { SongRankingSection } from "@/components/YearInReview/SongRankingSection.tsx";
import { TagRadarSection } from "@/components/YearInReview/TagRadarSection.tsx";
import { UploadRhythmSection } from "@/components/YearInReview/UploadRhythmSection.tsx";
import { SongTimelineSection } from "@/components/YearInReview/SongTimelineSection.tsx";
import { RateDistributionSection } from "@/components/YearInReview/RateDistributionSection.tsx";
import { DifficultyGenreSection } from "@/components/YearInReview/DifficultyGenreSection.tsx";
import { RatingGrowthSection } from "@/components/YearInReview/RatingGrowthSection.tsx";
import { Game } from "@/types/game";
import { useInViewport, useMediaQuery } from "@mantine/hooks";
import { openConfirmModal } from "@/utils/modal.tsx";
import { useYearInReview } from "@/hooks/queries/useYearInReview.ts";
import { useHistoryState } from "@/hooks/useHistoryState";
import useGame from "@/hooks/useGame.ts";
import { fetchAPI } from "@/utils/api/api.ts";
import { notifications } from "@mantine/notifications";
import { isSupportedYear } from "@/pages/(csr)/year-in-review/config";
import { useQueryState } from "nuqs";
import { parseAsGame } from "@/utils/gameQuery";
import { isTokenUndefined } from "@/utils/session";
import { ChunithmBestsProps, MaimaiBestsProps } from "@/types/score";
import { navigate } from "vike/client/router";
import { usePageContext } from "vike-react/usePageContext";

export type ReviewBests = MaimaiBestsProps | (ChunithmBestsProps & { uses_recent?: boolean });

export interface YearInReviewProps {
  game: Game;
  year: number;
  latest_version: number;
  player_name: string;
  player_avatar_id: number;
  player_total_uploads: Record<number, number>;
  prober_total_uploads: number;
  player_most_uploaded_song: {
    latest_version: number;
    all_version: number;
  };
  player_most_uploaded_songs: Record<number, number>;
  player_upload_days: number;
  player_daily_uploads?: Record<string, number>;
  player_tags?: Record<number, number>;
  player_song_uploads?: Record<number, Record<number, number>>;
  player_daily_ratings?: Record<string, number>;
  player_tag_songs?: Record<number, number>;
  player_tag_alternates?: Record<number, number[]>;
  first_perfect?: { date: string; song_id: number; combo: string };
  player_monthly_uploads: Record<number, number>;
  player_hourly_uploads: Record<number, number>;
  player_song_timeline: Record<number, number[]>;
  // 仅 2025 年及以后
  rate_distribute?: Record<string, number>; // maimai
  rank_distribute?: Record<string, number>; // chunithm
  full_combo_distribute?: Record<string, number>;
  rating_growth?: {
    earliest_bests: ReviewBests;
    latest_bests: ReviewBests;
  };
  difficulty_distribute?: Record<string, number>;
  most_played_genres?: Record<string, number>;
  most_played_bpm_ranges?: Record<string, number>;
}

function go(id: string) {
  const element = document.getElementById(id);
  element?.focus({ preventScroll: true });
  element?.scrollIntoView({ block: "start" });
}

function Section({
  id,
  title,
  description,
  children,
  onEntered,
}: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
  onEntered?: () => void;
}) {
  const { ref, inViewport } = useInViewport();
  const [visible, setVisible] = useHistoryState(`review:${id}:visible`, false);

  useEffect(() => {
    if (inViewport) setVisible(true);
  }, [inViewport, setVisible]);

  const overview = id === "summary";
  return (
    <Container
      className={classes.section}
      mt={rem(overview ? 30 : 100)}
      size={overview ? "lg" : undefined}
    >
      <Center ta="center" mb={id === "tags" ? 16 : 50}>
        <div>
          <Title
            order={1}
            mb="xs"
            fw={900}
            id={id}
            tabIndex={0}
            onFocus={() => setVisible(true)}
            style={{ scrollMarginTop: 48 }}
          >
            {title}
          </Title>
          <Text size="lg" c="dimmed">
            {description}
          </Text>
        </div>
      </Center>
      <Box mih={300} ref={ref}>
        <Transition
          mounted={visible}
          transition="pop"
          duration={400}
          timingFunction="ease"
          onEntered={onEntered}
        >
          {(styles) => <div style={styles}>{children}</div>}
        </Transition>
      </Box>
    </Container>
  );
}

function YearInReviewContent({
  data,
  onShare,
  shareLabel,
  busy,
}: {
  data: YearInReviewProps;
  onShare: () => void;
  shareLabel: string;
  busy: boolean;
}) {
  const theme = useMantineTheme();
  const small = useMediaQuery(`(max-width: ${theme.breakpoints.xs})`);
  const [selected, setSelected] = useState<number>();
  const [targetMonth, setTargetMonth] = useState<number>();
  const selectSong = (id: number, month: number) => {
    setSelected(id);
    if (document.getElementById("month-" + month)) go("month-" + month);
    else {
      setTargetMonth(month);
      go("timeline");
    }
  };
  const detailed = data.year === 2026;
  const hasData = (stats?: Record<string, number>) => Object.values(stats ?? {}).some((n) => n > 0);
  const sections = [
    {
      id: "summary",
      title: "全年上传概览",
      description: "看看这一年，你在哪些版本的曲目上留下了成绩。",
      body: <YearSummarySection data={data} />,
    },
    {
      id: "songs",
      title: "最爱曲目排行榜",
      description: "这一年，你最常上传的曲目有哪些？来看看你的 Top 10 吧！",
      body: <SongRankingSection data={data} onSelect={selectSong} />,
    },
    {
      id: "tags",
      title: "谱面标签雷达",
      description: "你的标签偏好是什么？来看看你的标签雷达吧！",
      body: data.game === "maimai" && hasData(data.player_tags) && <TagRadarSection data={data} />,
    },
    {
      id: "rhythm",
      title: "这一年的上传节奏",
      description: "你在哪个月、哪个时段最常上传成绩？",
      body: <UploadRhythmSection data={data} />,
    },
    {
      id: "timeline",
      title: "每月最常上传的曲目",
      description: "按月回顾上传次数最多的三首曲目。",
      body: <SongTimelineSection data={data} selected={selected} />,
    },
    {
      id: "scores",
      title: "成绩分布解析",
      description: `你的${data.game === "maimai" ? "达成率" : "分数"}与全连水平如何？`,
      body: data.year >= 2025 &&
        (hasData(data.rate_distribute) ||
          hasData(data.rank_distribute) ||
          hasData(data.full_combo_distribute) ||
          (detailed && data.first_perfect)) && <RateDistributionSection data={data} />,
    },
    {
      id: "rating",
      title: "Rating 成长之路",
      description: "从第一次上传到最后一次，你的 Rating 有什么变化？",
      body: data.rating_growth?.earliest_bests && data.rating_growth.latest_bests && (
        <>
          <RatingGrowthSection data={data} />
          <Text fz="xs" mt="lg" c="dimmed" ta="center">
            年初和年末分别取当年首次、最后一次上传成绩时的 Rating。
            {detailed &&
              data.player_daily_ratings &&
              "里程碑取各上传日最后一次的 Rating，与上个上传日比较，首日从首次上传算起。"}
          </Text>
        </>
      ),
    },
    {
      id: "style",
      title: "游玩风格画像",
      description: "难度、曲风、节奏——看看你的独特偏好！",
      body: data.year >= 2025 &&
        (hasData(data.difficulty_distribute) ||
          hasData(data.most_played_genres) ||
          hasData(data.most_played_bpm_ranges)) && <DifficultyGenreSection data={data} />,
    },
  ].filter((item) => item.body);
  return (
    <>
      <Center mt={rem(30)}>
        <IconArrowDown className={classes.arrow} color="gray" size={small ? 48 : 64} />
      </Center>
      {sections.map((section) => (
        <Section
          key={section.id}
          id={section.id}
          title={section.title}
          description={section.description}
          onEntered={
            section.id === "timeline" && targetMonth ? () => go("month-" + targetMonth) : undefined
          }
        >
          {section.body}
        </Section>
      ))}
      <Container className={classes.section} mt={rem(100)}>
        <Center ta="center" mb={50}>
          <div>
            <Title
              order={1}
              mb="lg"
              fw={900}
              id="share"
              tabIndex={0}
              style={{ scrollMarginTop: 48 }}
            >
              每一步，都是进步的足迹
            </Title>

            <Text size="lg" c="dimmed" mb="xs">
              回望这一年，你上传了诸多曲目成绩，创造了属于自己的记录。每一次上传，都是你与音乐之间深刻的对话，每一次数据的刷新，都是你成长的见证。
            </Text>
            <Text size="lg" c="dimmed">
              感谢你这一年来的陪伴和坚持，未来的每一天，都将是新的挑战和新的高峰，继续前行，我们一起迎接更多音乐的精彩！
            </Text>

            <Button size="lg" loading={busy} mt="lg" rightSection={<IconShare />} onClick={onShare}>
              {shareLabel}
            </Button>
          </div>
        </Center>
      </Container>

      <Center>
        <Image src="/year_in_review_footer.webp" maw={150} mb={50} />
      </Center>
    </>
  );
}

export default function YearInReview() {
  const [selectedGame] = useGame({ getInitialValueInEffect: false });
  const [urlGame, setUrlGame] = useQueryState("game", parseAsGame);
  const pageContext = usePageContext();
  const year = pageContext.routeParams?.year
    ? parseInt(pageContext.routeParams.year)
    : new Date().getFullYear() - 1;

  const shareToken =
    pageContext.routeParams?.["*"] ||
    pageContext.urlPathname.match(/^\/year-in-review\/\d{4}\/([^/]+)\/?$/)?.[1];
  const game = shareToken ? (urlGame ?? "maimai") : selectedGame;

  useEffect(() => {
    if (!shareToken && urlGame && urlGame !== selectedGame) void setUrlGame(selectedGame);
  }, [shareToken, urlGame, selectedGame, setUrlGame]);

  return (
    <ReviewPage
      key={`${game}-${year}-${shareToken}`}
      game={game}
      year={year}
      shareToken={shareToken}
    />
  );
}

function ReviewPage({ game, year, shareToken }: { game: Game; year: number; shareToken?: string }) {
  const [agree, setAgree] = useState(false);

  const {
    data,
    isLoading,
    error,
    refetch,
    upcoming,
    expired: windowExpired,
  } = useYearInReview(game, year, shareToken, agree);
  const generationExpired = error?.message === "year in review expired";
  const expired = windowExpired || generationExpired;
  const missingDataMessage =
    error?.message === "player not found"
      ? "未找到对应的玩家数据，请先同步游戏数据。"
      : error?.message === "score not found"
        ? `您在 ${year} 年内没有上传过谱面成绩。`
        : null;
  const [generatedToken, setGeneratedToken] = useState("");
  const [busy, setBusy] = useState(false);
  const token = shareToken || generatedToken;
  const shareUrl = (token: string) =>
    `${window.location.origin}/year-in-review/${year}/${token}?game=${data?.game ?? game}`;
  const shareLink = token ? shareUrl(token) : "";
  const [sharing, setSharing] = useState(false);
  const linkLabel = shareLink ? "复制分享链接" : "创建分享链接";
  const shareLabel = year === 2026 ? "分享年度总结" : linkLabel;
  const theme = useMantineTheme();
  const small = useMediaQuery(`(max-width: ${theme.breakpoints.xs})`);
  const isLoggedOut = isTokenUndefined();

  useEffect(() => {
    if (isLoggedOut && !shareToken) {
      navigate("/login");
      return;
    }

    if (!isSupportedYear(year)) {
      navigate("/404");
    }
  }, [year, isLoggedOut, shareToken]);

  useEffect(() => {
    if (data) {
      document.title = `${data.player_name} 的 ${year} 年度总结 | maimai DX 查分器`;
    }
  }, [data, year]);

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      notifications.show({ message: "链接已复制", autoClose: 2000 });
    } catch {
      notifications.show({ color: "orange", message: "复制失败，请手动复制页面顶部的分享链接" });
    }
  };
  const createShareLink = () => {
    if (shareLink) {
      void copy(shareLink);
      return;
    }
    openConfirmModal(
      "创建分享链接",
      "持有此链接的人可以查看这份年度总结，包括昵称、头像和成绩。",
      async () => {
        setBusy(true);
        try {
          const res = await fetchAPI(`user/${game}/player/year-in-review/${year}/share`, {
            method: "POST",
            body: { public: true },
          });
          const result = await res.json();
          if (!result.success || !result.data?.share_token)
            throw new Error(result.message || "未获取到分享链接");
          setGeneratedToken(result.data.share_token);
          await copy(shareUrl(result.data.share_token));
        } catch (error) {
          notifications.show({
            title: "分享链接生成失败",
            color: "red",
            message: error instanceof Error ? error.message : String(error),
          });
        } finally {
          setBusy(false);
        }
      },
    );
  };

  const onShare = year === 2026 ? () => setSharing(true) : createShareLink;

  const faqData = [
    {
      title: "年度总结的数据来源是什么？",
      content: `年度总结根据你在 ${year} 年上传到查分器的谱面成绩生成。首次生成后，统计结果会保存下来，方便日后回顾。`,
    },
    {
      title: "本页面统计的次数是什么？",
      content:
        year >= 2026
          ? `上传量按谱面成绩统计。同一谱面多次上传相同${(data?.game ?? game) === "maimai" ? "达成率" : "分数"}时，按首次上传的日期计一次。`
          : `上传量按你在 ${year} 年内上传的谱面成绩条数统计。`,
    },
    {
      title: "谁能看到这份年度总结？",
      content: shareLink
        ? "持有此链接的人可以查看这份年度总结，包括玩家昵称、头像和成绩。"
        : "只有你可以查看个人页面。创建分享链接后，持有链接的人就能查看这份年度总结。",
    },
    {
      title: "统计范围是什么时候到什么时候？",
      content: `按北京时间统计 ${year} 年 1 月 1 日至 12 月 31 日上传的成绩，以查分器记录的上传时间为准。`,
    },
  ];

  if (isLoggedOut && !shareToken) {
    return null;
  }

  return (
    <>
      <Container className={classes.root}>
        <Container className={classes.section} size="lg">
          {data && (
            <Group className={classes.playerTitle} mb="xs">
              <Text className={classes.highlight} fw={700} component="span" inherit>
                <Group>
                  <Avatar
                    className={classes.playerAvatar}
                    src={`${ASSET_URL}/${data.game}/${data.game === "maimai" ? "icon" : "character"}/${data.player_avatar_id}.png!webp`}
                    size={small ? 32 : 48}
                    radius={0}
                  >
                    <IconPhotoOff />
                  </Avatar>
                  {data.player_name}
                </Group>
              </Text>
              <Title>的</Title>
            </Group>
          )}

          <Title className={classes.title}>
            {(data ? data.game : game) === "maimai" ? "舞萌 DX" : "中二节奏"}{" "}
            <Text c="var(--mantine-primary-color-light-color)" component="span" inherit>
              {year}
            </Text>{" "}
            年度总结
          </Title>

          <Container p={0}>
            <Text size="lg" c="dimmed" className={classes.description}>
              回顾 {year} 年最常上传的曲目{year >= 2025 ? "、上传节奏和 Rating 变化" : "和上传节奏"}
              。
            </Text>
          </Container>

          {data && (
            <Group mt="lg">
              {shareLink && (
                <TextInput
                  size={small ? "md" : "lg"}
                  aria-label="分享链接"
                  value={shareLink}
                  miw={0}
                  onFocus={(e) => e.target.select()}
                  flex={small ? 1 : undefined}
                  readOnly
                />
              )}
              <Button
                size={small ? "md" : "lg"}
                rightSection={<IconShare />}
                loading={busy}
                onClick={onShare}
              >
                {shareLabel}
              </Button>
            </Group>
          )}
        </Container>

        {isLoading && (
          <Container ta="center" my={100}>
            <Center>
              <Loader type="bars" size={48} />
            </Center>
            <Text mt="md">正在生成数据...</Text>
          </Container>
        )}

        {upcoming || generationExpired || error?.message === "agree is required" ? (
          <Container className={classes.section}>
            <Group mt="lg">
              <Button
                size={small ? "md" : "lg"}
                onClick={() => setAgree(true)}
                rightSection={<IconArrowRight />}
                disabled={upcoming || expired}
              >
                生成数据
              </Button>
              {expired && <Text c="dimmed">您已超过该年度总结的数据生成期限</Text>}
              {upcoming && <Text c="dimmed">北京时间 {year + 1} 年 1 月 1 日 00:00 开放生成</Text>}
            </Group>
          </Container>
        ) : (
          error && (
            <Container className={classes.section} mt={50}>
              <QueryErrorState
                title="数据加载失败"
                description={missingDataMessage ?? error}
                onRetry={missingDataMessage ? undefined : refetch}
              />
            </Container>
          )
        )}

        {data && (
          <YearInReviewContent data={data} onShare={onShare} shareLabel={shareLabel} busy={busy} />
        )}

        {data && year === 2026 && (
          <Modal
            opened={sharing}
            onClose={() => setSharing(false)}
            title="分享年度总结"
            centered
            size={476}
            xOffset={8}
            yOffset={12}
          >
            <ReviewShareCard
              data={data}
              onShare={createShareLink}
              linkLabel={linkLabel}
              shareLink={shareLink}
              busy={busy}
            />
          </Modal>
        )}

        {(data?.game ?? game) === "maimai" && (
          <Container className={classes.section} mt={rem(50)}>
            <div>
              <Title order={2} mb="xs">
                特别鸣谢
              </Title>
              <Text c="dimmed">
                <Anchor href="https://dxrating.net/search">DXRating.net</Anchor> 提供的舞萌 DX
                曲目标签数据支持
              </Text>
            </div>
          </Container>
        )}

        <Container className={classes.section} mt={rem(50)}>
          <div>
            <Title order={2} mb="xs">
              常见问题
            </Title>
            {faqData.map((item, index) => (
              <div key={index}>
                <Title order={4} mt="xl" mb="xs">
                  {item.title}
                </Title>
                <Text c="dimmed">{item.content}</Text>
              </div>
            ))}
          </div>
        </Container>

        {!shareToken && year > 2024 && (
          <Container className={classes.section} mt={rem(80)}>
            <Center>
              <div>
                <Title order={3} mb="md" ta="center">
                  往年记录
                </Title>
                <Center>
                  <Group gap="md">
                    {Array.from({ length: year - 2024 }, (_, i) => 2024 + i).map((pastYear) => (
                      <Button
                        key={pastYear}
                        component="a"
                        href={`/year-in-review/${pastYear}?game=${game}`}
                        variant="default"
                        size="md"
                      >
                        {pastYear} 年度总结
                      </Button>
                    ))}
                  </Group>
                </Center>
              </div>
            </Center>
          </Container>
        )}
      </Container>
      <Footer />
    </>
  );
}
