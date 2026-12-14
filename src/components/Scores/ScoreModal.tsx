import { useMemo, useRef, useState } from "react";
import { useSongDetail } from "@/hooks/queries/useSongDetail.ts";
import {
  Accordion,
  ActionIcon,
  Avatar,
  Badge,
  Center,
  CheckIcon,
  Combobox,
  Container,
  Group,
  Modal,
  ScrollArea,
  SegmentedControl,
  Space,
  Stack,
  Text,
  Transition,
  useCombobox,
} from "@mantine/core";
import { MaimaiDifficultyProps, MaimaiSongList, MaimaiSongProps } from "@/utils/api/song/maimai.ts";
import {
  ChunithmDifficultyProps,
  ChunithmSongList,
  ChunithmSongProps,
} from "@/utils/api/song/chunithm.ts";
import { MaimaiScoreModalContent } from "./maimai/ScoreModal.tsx";
import { ChunithmScoreModalContent } from "./chunithm/ScoreModal.tsx";
import { MaimaiChart } from "./maimai/Chart.tsx";
import classes from "./ScoreModal.module.css";
import { ChunithmChart } from "./chunithm/Chart.tsx";
import { ScoreModalMenu } from "./ScoreModalMenu.tsx";
import { ASSET_URL } from "@/main";
import { IconDots, IconPhotoOff } from "@tabler/icons-react";
import { useIntersection, useMediaQuery } from "@mantine/hooks";
import { Marquee } from "../Marquee.tsx";
import useSongListStore from "@/hooks/useSongListStore.ts";
import { ChunithmScoreProps, MaimaiScoreProps } from "@/types/score";
import { Game } from "@/types/game";
import { ScoreRanking } from "./ScoreRanking.tsx";
import { FriendScoreRanking } from "./FriendScoreRanking.tsx";
import { getScoreCardBackgroundColor } from "@/utils/color.ts";
import { isUtage } from "@/utils/score.ts";
import { ChartComment } from "./ChartComment.tsx";
import { useScoreComments } from "@/hooks/queries/useScoreComments.ts";
import { isTokenUndefined } from "@/utils/session.ts";
import { ScoreHistory } from "./ScoreHistory.tsx";
import { rankData } from "@/data/scoreRanks.ts";
import { useResumableOverlay } from "@/hooks/useResumableOverlay";

interface ScoreModalProps {
  game: Game;
  score: MaimaiScoreProps | ChunithmScoreProps | null;
  opened: boolean;
  onClose: (score?: MaimaiScoreProps | ChunithmScoreProps) => void;
  /** 查看他人成绩时开启：隐藏针对当前账号的操作菜单与本人游玩历史，避免误改自己的数据。 */
  readOnly?: boolean;
}

const difficultyLabelData = {
  maimai: ["BASIC", "ADVANCED", "EXPERT", "MASTER", "Re:MASTER", "U·TA·GE"],
  chunithm: ["BASIC", "ADVANCED", "EXPERT", "MASTER", "ULTIMA", "WORLD'S END"],
};

function getDifficultyLabel(
  game: Game,
  difficulty: MaimaiDifficultyProps | ChunithmDifficultyProps,
) {
  if ("type" in difficulty && isUtage(difficulty.type)) {
    return `${difficultyLabelData[game][5]} ${difficulty.level}`;
  } else if (game === "chunithm" && difficulty.kanji) {
    return `${difficultyLabelData[game][5]} ${difficulty.kanji}`;
  }
  return `${difficultyLabelData[game][difficulty.difficulty]} ${difficulty.level_value.toFixed(1)}`;
}

function getDifficultyColor(
  game: Game,
  difficulty: MaimaiDifficultyProps | ChunithmDifficultyProps,
) {
  if ("type" in difficulty && isUtage(difficulty.type)) {
    return getScoreCardBackgroundColor(game, 5);
  } else if (game === "chunithm" && difficulty.kanji) {
    return getScoreCardBackgroundColor(game, 5);
  }
  return getScoreCardBackgroundColor(game, difficulty.difficulty);
}

type SongState =
  | { game: "maimai"; song: MaimaiSongProps | null }
  | { game: "chunithm"; song: ChunithmSongProps | null };

type DifficultyState =
  | { game: "maimai"; difficulty: MaimaiDifficultyProps | null }
  | { game: "chunithm"; difficulty: ChunithmDifficultyProps | null };

export const ScoreModal = ({ game, score, opened, onClose, readOnly = false }: ScoreModalProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { linkProps, restoreView, releaseView } = useResumableOverlay({
    opened,
    onClose: () => onClose(),
    getScrollViewport: () =>
      containerRef.current?.querySelector<HTMLElement>(".mantine-ScrollArea-viewport"),
  });
  const combobox = useCombobox({
    onDropdownClose: () => combobox.resetSelectedOption(),
  });

  const songList = useSongListStore((state) => state[game]);
  const small = useMediaQuery("(max-width: 30rem)");

  const { ref, entry } = useIntersection({
    root: containerRef.current,
    threshold: 0.95,
  });

  const [minRank, setMinRank] = useState<string>("A");
  const [rankingScope, setRankingScope] = useState<"all" | "friends">("all");
  const [chunithmCalculatorOpened, setChunithmCalculatorOpened] = useState(false);

  const isLoggedOut = isTokenUndefined();
  const { comments } = useScoreComments({
    game,
    params:
      !isLoggedOut && score
        ? {
            song_id: `${score.id}`,
            level_index: `${score.level_index}`,
            ...("type" in score ? { song_type: score.type } : {}),
          }
        : undefined,
  });
  const commentCount = comments.length;

  const songId = score?.id ?? null;
  const { songDetail } = useSongDetail(game, songId);
  const song = songId === null ? null : (songDetail ?? songList.find(songId));

  const songState = useMemo<SongState | null>(() => {
    if (!song) return null;
    if (game === "maimai") {
      return { game: "maimai", song: song as MaimaiSongProps };
    }
    return { game: "chunithm", song: song as ChunithmSongProps };
  }, [song, game]);

  const difficultyState = useMemo<DifficultyState | null>(() => {
    if (!songState?.song || !songList || !score) return null;

    if (songState.game === "maimai" && songList instanceof MaimaiSongList) {
      const s = score as MaimaiScoreProps;
      const difficulty = songList.getDifficulty(songState.song, s.type, s.level_index);
      return { game: "maimai", difficulty };
    }

    if (songState.game === "chunithm" && songList instanceof ChunithmSongList) {
      const s = score as ChunithmScoreProps;
      const difficulty = songList.getDifficulty(songState.song, s.level_index);
      return { game: "chunithm", difficulty };
    }

    return null;
  }, [songState, score, songList]);

  function isMaimaiScoreProps(obj: unknown): obj is MaimaiScoreProps {
    if (!obj) return false;
    return typeof obj === "object" && "achievements" in obj;
  }

  function isChunithmScoreProps(obj: unknown): obj is ChunithmScoreProps {
    if (!obj) return false;
    return typeof obj === "object" && "score" in obj;
  }

  return (
    <Modal.Root
      size="lg"
      opened={opened}
      keepMounted
      onEnterTransitionEnd={restoreView}
      onExitTransitionEnd={releaseView}
      onClose={onClose}
      closeOnEscape={!chunithmCalculatorOpened}
      trapFocus={!chunithmCalculatorOpened}
      fullScreen={small}
      transitionProps={{
        transition: small ? "pop" : "fade-down",
      }}
      scrollAreaComponent={ScrollArea.Autosize}
      centered
    >
      <Modal.Overlay />
      <Modal.Content ref={containerRef}>
        <Modal.Header mah={60}>
          <Modal.Title>
            <Transition
              mounted={entry?.isIntersecting ?? true}
              transition="slide-right"
              enterDelay={300}
              duration={250}
            >
              {(styles) => <Text style={styles}>成绩详情</Text>}
            </Transition>
            <Transition
              mounted={entry ? !entry.isIntersecting : false}
              transition="slide-right"
              enterDelay={300}
              duration={250}
              keepMounted
            >
              {(styles) => (
                <Group wrap="nowrap" gap="xs" style={styles}>
                  <Avatar
                    src={
                      songState
                        ? `${ASSET_URL}/${game}/jacket/${songList?.getSongResourceId(songState.song!.id)}.png!webp`
                        : null
                    }
                    size={28}
                    radius="md"
                  >
                    <IconPhotoOff />
                  </Avatar>
                  <Stack gap={0}>
                    <Marquee>
                      <Text>{songState?.song?.title}</Text>
                    </Marquee>
                    {difficultyState && difficultyState.difficulty && (
                      <Text
                        size="sm"
                        fw="700"
                        c={getDifficultyColor(game, difficultyState.difficulty)}
                      >
                        {getDifficultyLabel(game, difficultyState.difficulty)}
                      </Text>
                    )}
                  </Stack>
                </Group>
              )}
            </Transition>
          </Modal.Title>
          <Space w="xs" />
          <Group wrap="nowrap" gap="xs">
            {score && !readOnly && (
              <ScoreModalMenu
                game={game}
                score={score}
                difficulty={difficultyState?.difficulty ?? undefined}
                onClose={onClose}
                linkProps={linkProps}
              />
            )}
            <Modal.CloseButton />
          </Group>
        </Modal.Header>
        <Modal.Body p={0}>
          {songState && songState.song && (
            <Container ref={ref}>
              {songState.game === "maimai" && isMaimaiScoreProps(score) && (
                <MaimaiScoreModalContent score={score} song={songState.song} />
              )}
              {songState.game === "chunithm" && isChunithmScoreProps(score) && (
                <ChunithmScoreModalContent
                  score={score}
                  song={songState.song}
                  onCalculatorOpenedChange={setChunithmCalculatorOpened}
                />
              )}
            </Container>
          )}
          <Space h="md" />
          <Accordion
            className={classes.accordion}
            chevronPosition="left"
            variant="filled"
            radius={0}
            defaultValue={readOnly ? "comment" : "history"}
          >
            {!readOnly && (
              <Accordion.Item value="history">
                <Center>
                  <Accordion.Control>游玩历史记录</Accordion.Control>
                  <Combobox
                    shadow="md"
                    position="bottom-end"
                    width={200}
                    store={combobox}
                    onOptionSubmit={(val) => {
                      setMinRank(val);
                      combobox.closeDropdown();
                    }}
                    transitionProps={{ transition: "fade", duration: 100, timingFunction: "ease" }}
                  >
                    <Combobox.Target>
                      <ActionIcon
                        className={classes.actionIcon}
                        variant="subtle"
                        mr="xs"
                        onClick={() => combobox.toggleDropdown()}
                      >
                        <IconDots size={18} stroke={1.5} />
                      </ActionIcon>
                    </Combobox.Target>
                    <Combobox.Dropdown>
                      <Combobox.Group label="最低评级">
                        <Combobox.Options>
                          {rankData[game] &&
                            Object.keys(rankData[game]).map((rank) => (
                              <Combobox.Option
                                value={rank}
                                key={`${game}:${rank}`}
                                active={minRank === rank}
                              >
                                <Group gap="sm">
                                  {minRank === rank && <CheckIcon color="gray" size={12} />}
                                  <span>{rank}</span>
                                </Group>
                              </Combobox.Option>
                            ))}
                        </Combobox.Options>
                      </Combobox.Group>
                    </Combobox.Dropdown>
                  </Combobox>
                </Center>
                <Accordion.Panel>
                  <ScoreHistory
                    game={game}
                    score={score}
                    minRank={minRank}
                    isBuddy={
                      difficultyState?.game === "maimai" && !!difficultyState.difficulty?.is_buddy
                    }
                  />
                </Accordion.Panel>
              </Accordion.Item>
            )}
            {difficultyState && difficultyState.difficulty && (
              <Accordion.Item value="chart">
                <Accordion.Control>谱面详情</Accordion.Control>
                <Accordion.Panel>
                  {difficultyState.game === "maimai" && isMaimaiScoreProps(score) && (
                    <MaimaiChart difficulty={difficultyState.difficulty} />
                  )}
                  {difficultyState.game === "chunithm" && isChunithmScoreProps(score) && (
                    <ChunithmChart difficulty={difficultyState.difficulty} />
                  )}
                </Accordion.Panel>
              </Accordion.Item>
            )}
            <Accordion.Item value="comment">
              <Accordion.Control>
                <Group>
                  <span>评分与评论</span>
                  <Badge color="gray" variant="light">
                    {commentCount}
                  </Badge>
                </Group>
              </Accordion.Control>
              <Accordion.Panel>
                <ChartComment game={game} score={score} profileLinkProps={linkProps} />
              </Accordion.Panel>
            </Accordion.Item>
            <Accordion.Item value="ranking">
              <Accordion.Control>排行榜</Accordion.Control>
              <Accordion.Panel>
                <Stack>
                  <SegmentedControl<"all" | "friends">
                    fullWidth
                    value={rankingScope}
                    onChange={setRankingScope}
                    data={[
                      { value: "all", label: "全站排行" },
                      { value: "friends", label: "好友排行" },
                    ]}
                  />
                  {rankingScope === "friends" ? (
                    <FriendScoreRanking
                      game={game}
                      score={score}
                      readOnly={readOnly}
                      profileLinkProps={linkProps}
                    />
                  ) : (
                    <ScoreRanking game={game} score={score} />
                  )}
                </Stack>
              </Accordion.Panel>
            </Accordion.Item>
          </Accordion>
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
};
