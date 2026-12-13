import { useEffect, useMemo, useRef, useState } from "react";
import { MaimaiSongProps } from "@/utils/api/song/maimai.ts";
import { ChunithmSongProps } from "@/utils/api/song/chunithm.ts";
import { chartLevelSortKey, compareChartLevelKeys } from "@/utils/scoreCompare.ts";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import { useScores } from "@/hooks/queries/useScores.ts";
import useSongListStore from "@/hooks/useSongListStore.ts";
import { IconDatabaseOff, IconPlus } from "@tabler/icons-react";
import { ActionIcon, Box, Button, Card, Flex, Group, Loader, Space } from "@mantine/core";
import classes from "./ScoreListSection.module.css";
import { AnimatePresence, motion } from "motion/react";
import { match } from "ts-pattern";
import { EmptyState } from "@/components/EmptyState.tsx";
import { QueryErrorState } from "@/components/QueryErrorState";
import { isMissingScore } from "@/utils/errors";
import { AdvancedFilter } from "@/components/Scores/AdvancedFilter.tsx";
import {
  ScoreFilterButton,
  ScoreFilterDrawer,
  ScoreFilterTitle,
} from "@/components/Scores/ScoreFilterDrawer.tsx";
import { ScoreSortMenu } from "@/components/Scores/ScoreSortMenu.tsx";
import { SongCombobox } from "@/components/SongCombobox.tsx";
import { ScoreList } from "@/components/Scores/ScoreList.tsx";
import { MaimaiStatisticsSection } from "@/components/Scores/maimai/StatisticsSection.tsx";
import { ChunithmStatisticsSection } from "@/components/Scores/chunithm/StatisticsSection.tsx";
import { ChunithmScoreProps, MaimaiScoreProps } from "@/types/score";
import useCreateScoreStore from "@/hooks/useCreateScoreStore.ts";
import { usePlayer } from "@/hooks/queries/usePlayer.ts";
import type { useScoreListQuery } from "@/hooks/useScoreListQuery";
import { ResponsivePagination } from "@/components/ResponsivePagination.tsx";
import { scrollToShellAnchor } from "@/components/Shell/ShellViewportContext";
import {
  countActiveFilters,
  scoreRatingRanges,
  useFilteredScores,
} from "@/hooks/useFilteredScores.ts";

const sortKeys = {
  maimai: [
    { name: "曲目 ID", key: "id" },
    { name: "曲名", key: "song_name" },
    { name: "定数", key: "level_value" },
    { name: "达成率", key: "achievements" },
    { name: "DX Rating", key: "dx_rating" },
    { name: "最后游玩时间", key: "last_played_time" },
  ],
  chunithm: [
    { name: "曲目 ID", key: "id" },
    { name: "曲名", key: "song_name" },
    { name: "定数", key: "level_value" },
    { name: "成绩", key: "score" },
    { name: "Rating", key: "rating" },
    { name: "最后游玩时间", key: "last_played_time" },
  ],
};

const PAGE_SIZE = 20;

// 桌面端筛选面板从该断点起常驻侧栏，以下则使用抽屉
const FILTER_PANEL_BREAKPOINT = "lg";

export const ScoreListSection = ({ list }: { list: ReturnType<typeof useScoreListQuery> }) => {
  const { game, query, setQuery, filters, committedFilters, setFilter, resetFilters } = list;
  const ratingRange = scoreRatingRanges[game];
  const { search, page: requestedPage } = query;
  const sortBy = sortKeys[game].some((item) => item.key === query.sort) ? query.sort : null;
  const reverseSortDirection = sortBy !== null && query.order === "asc";

  const {
    player,
    error: playerError,
    isLoading: playerLoading,
    invalidate: reloadPlayer,
  } = usePlayer(game);
  const { scores, isLoading: scoresLoading, error, invalidate } = useScores(game);
  const isLoading = playerLoading || scoresLoading;
  const [filteredSongs, setFilteredSongs] = useState<
    (MaimaiSongProps | ChunithmSongProps)[] | null
  >(null);
  const [filterOpened, { open: openFilter, close: closeFilter }] = useDisclosure(false);
  const activeFilterCount = countActiveFilters(committedFilters, ratingRange);
  const filteredScores = useFilteredScores(scores, committedFilters, activeFilterCount === 0);

  const { openModal: openCreateScoreModal } = useCreateScoreStore();
  const songList = useSongListStore((state) => state[game]);
  const small = useMediaQuery("(max-width: 30rem)");

  const topRef = useRef<HTMLDivElement>(null);

  const searchedScores = useMemo(() => {
    if (!filteredScores || isLoading) return [];
    if (!filteredSongs) return filteredScores;
    const songIds = new Set(filteredSongs.map((song) => song.id));
    return filteredScores.filter((score) => songIds.has(score.id));
  }, [filteredScores, filteredSongs, isLoading]);

  const sortedScores = useMemo(() => {
    if (!searchedScores.length || !sortBy || !songList) return searchedScores;

    const dxRating = (score: MaimaiScoreProps | ChunithmScoreProps) =>
      "dx_rating" in score ? (score.dx_rating ?? 0) : 0;

    if (sortBy === "level_value") {
      const levelKeys = new Map(
        searchedScores.map((score) => [score, chartLevelSortKey(songList, score)]),
      );
      return [...searchedScores].sort(
        (a, b) =>
          compareChartLevelKeys(levelKeys.get(a), levelKeys.get(b), !reverseSortDirection) ||
          dxRating(a) - dxRating(b),
      );
    }

    const getCompareValue = (
      score: MaimaiScoreProps | ChunithmScoreProps,
      key: string,
    ): string | number | null => {
      if (key in score) {
        return (score as unknown as Record<string, string | number>)[key];
      }
      return null;
    };

    return [...searchedScores].sort((a, b) => {
      const valueA = getCompareValue(a, sortBy);
      const valueB = getCompareValue(b, sortBy);

      if (valueA === null || valueB === null) {
        if (valueA === null && valueB === null) return 0;
        return valueA === null ? 1 : -1;
      }

      if (typeof valueA === "string" && typeof valueB === "string") {
        return reverseSortDirection ? valueA.localeCompare(valueB) : valueB.localeCompare(valueA);
      }

      if (typeof valueA === "number" && typeof valueB === "number") {
        return reverseSortDirection
          ? valueA - valueB || dxRating(a) - dxRating(b)
          : valueB - valueA || dxRating(a) - dxRating(b);
      }

      return 0;
    });
  }, [searchedScores, reverseSortDirection, sortBy, songList]);

  const totalPages = Math.ceil(sortedScores.length / PAGE_SIZE);
  const page = totalPages ? Math.min(requestedPage, totalPages) : requestedPage;
  useEffect(() => {
    if (page !== requestedPage) void setQuery({ page });
  }, [page, requestedPage, setQuery]);
  const displayScores = sortedScores.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSearchChange = (value: string) => {
    void setQuery({ search: value, page: null });
  };

  const handleSortChange = (key: string | null, reverse: boolean) => {
    void setQuery({ sort: key, order: key ? (reverse ? "asc" : "desc") : null, page: null });
  };

  const handlePageChange = (newPage: number) => {
    void setQuery({ page: newPage });
    scrollToShellAnchor(topRef.current);
  };

  const handleCreateScore = () => {
    openCreateScoreModal({
      game,
      onClose: (values) => {
        values && invalidate();
      },
    });
  };

  const loadError =
    playerError && !player ? (
      <QueryErrorState
        key="player-error"
        title="玩家信息加载失败"
        description={playerError}
        onRetry={reloadPlayer}
      />
    ) : error && !scores.length && !isMissingScore(error) ? (
      <QueryErrorState
        key="scores-error"
        title="成绩加载失败"
        description={error}
        onRetry={invalidate}
      />
    ) : null;

  const createButton = small ? (
    <ActionIcon
      size="input-sm"
      variant="filled"
      disabled={!player}
      aria-label="创建成绩"
      onClick={handleCreateScore}
    >
      <IconPlus size={20} />
    </ActionIcon>
  ) : (
    <Button leftSection={<IconPlus size={20} />} disabled={!player} onClick={handleCreateScore}>
      创建成绩
    </Button>
  );

  return (
    <div ref={topRef} className={classes.scrollAnchor}>
      <Flex gap="xs" align="center" wrap="nowrap" mb="sm">
        <SongCombobox
          searchValue={search}
          onSearchChange={handleSearchChange}
          onSongsChange={setFilteredSongs}
          placeholder="搜索曲名、别名或曲目 ID"
          flex={1}
          miw={0}
        />
        <ScoreSortMenu
          options={sortKeys[game]}
          sortBy={sortBy}
          reverseSortDirection={reverseSortDirection}
          onChange={handleSortChange}
        />
        <ScoreFilterButton
          count={activeFilterCount}
          onClick={openFilter}
          hiddenFrom={FILTER_PANEL_BREAKPOINT}
        />
        {createButton}
      </Flex>
      <Flex gap="md" align="flex-start">
        <Box flex={1} miw={0}>
          <AnimatePresence mode="wait" initial={false}>
            {loadError ??
              match({ hasResults: totalPages > 0, isLoading })
                .with({ hasResults: true }, () => (
                  <motion.div
                    key="list"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {totalPages > 1 && (
                      <Group justify="center" mb="md">
                        <ResponsivePagination
                          total={totalPages}
                          value={page}
                          onChange={handlePageChange}
                          disabled={isLoading}
                        />
                      </Group>
                    )}
                    <ScoreList
                      scores={displayScores}
                      cols={{ base: 1, "400px": 2 }}
                      onScoreChange={(score) => {
                        score && invalidate();
                      }}
                    />
                    {totalPages > 1 && (
                      <Group justify="center" mt="md">
                        <ResponsivePagination
                          total={totalPages}
                          value={page}
                          onChange={handlePageChange}
                          disabled={isLoading}
                        />
                      </Group>
                    )}
                  </motion.div>
                ))
                .with({ hasResults: false, isLoading: true }, () => (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Group justify="center" mt="md" mb="md">
                      <Loader />
                    </Group>
                  </motion.div>
                ))
                .with({ hasResults: false, isLoading: false }, () => (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <EmptyState icon={IconDatabaseOff} title="没有获取或筛选到任何成绩">
                      {activeFilterCount > 0 && (
                        <Button mt="xs" variant="light" size="xs" onClick={resetFilters}>
                          重置筛选条件
                        </Button>
                      )}
                    </EmptyState>
                  </motion.div>
                ))
                .exhaustive()}
          </AnimatePresence>
        </Box>
        <Card
          withBorder
          radius="md"
          w={360}
          visibleFrom={FILTER_PANEL_BREAKPOINT}
          style={{ flexShrink: 0 }}
        >
          <Group justify="space-between" mb="md">
            <ScoreFilterTitle count={activeFilterCount} />
          </Group>
          <AdvancedFilter filters={filters} setFilter={setFilter} resetFilters={resetFilters} />
        </Card>
      </Flex>
      <Space h="md" />
      {!loadError && game === "maimai" && (
        <MaimaiStatisticsSection scores={searchedScores as MaimaiScoreProps[]} />
      )}
      {!loadError && game === "chunithm" && (
        <ChunithmStatisticsSection scores={searchedScores as ChunithmScoreProps[]} />
      )}
      <ScoreFilterDrawer opened={filterOpened} onClose={closeFilter} count={activeFilterCount}>
        <AdvancedFilter filters={filters} setFilter={setFilter} resetFilters={resetFilters} />
      </ScoreFilterDrawer>
    </div>
  );
};
