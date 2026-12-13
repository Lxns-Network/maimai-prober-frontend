import { useEffect, useState } from "react";
import { Text, Anchor, Box, Space } from "@mantine/core";
import { EmptyState } from "@/components/EmptyState";
import { QueryErrorState } from "@/components/QueryErrorState";
import { SongCombobox } from "@/components/SongCombobox.tsx";
import { IconMusic } from "@tabler/icons-react";
import { Link } from "@/components/Link";
import { LoginAlert } from "@/components/LoginAlert";
import { SongCard } from "@/components/Songs/SongCard.tsx";
import { SongDifficultyList } from "@/components/Songs/SongDifficultyList.tsx";
import { SongCollections } from "@/components/Songs/SongCollections.tsx";
import useSongListStore from "@/hooks/useSongListStore.ts";
import { Page } from "@/components/Page/Page.tsx";
import { ChunithmScoreProps, MaimaiScoreProps } from "@/types/score";
import useGame from "@/hooks/useGame.ts";
import { songQuery } from "@/utils/gameQuery";
import { useSongCollections } from "@/hooks/queries/useCollectionList";
import { useQueryStates } from "nuqs";
import { useSongBests } from "@/hooks/queries/useSongBests.ts";
import type { Game } from "@/types/game";
import { ReleaseTimeline } from "@/components/Songs/ReleaseTimeline.tsx";
import { AnimatePresence, motion } from "motion/react";
import { match } from "ts-pattern";

const SongsContent = ({
  game,
  songId,
  onSelect,
}: {
  game: Game;
  songId: number | null;
  onSelect: (id: number) => void;
}) => {
  const songList = useSongListStore((state) => state[game]);
  const song = songId ? (songList.find(songId) ?? null) : null;
  const [scores, setScores] = useState<(MaimaiScoreProps | ChunithmScoreProps)[]>([]);
  const collections = useSongCollections(game, song?.id);
  const { scores: fetchedScores, error, refetch } = useSongBests(game, song);

  useEffect(() => {
    setScores(fetchedScores);
  }, [fetchedScores, game, songId]);

  return (
    <div>
      <SongCombobox value={songId ?? undefined} onOptionSubmit={onSelect} radius="md" mb={4} />
      <Text c="dimmed" size="xs">
        你可以使用曲目 ID、曲名、艺术家或
        <Anchor component={Link} to="/alias/vote">
          曲目别名
        </Anchor>
        来搜索曲目。
      </Text>
      <AnimatePresence mode="wait" initial={false}>
        {match(Boolean(songId && song))
          .with(true, () => (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <SongCard song={song} />
              <Space h="md" />
              <LoginAlert
                content="你需要登录查分器账号才能查看你的最佳成绩。"
                mb="md"
                radius="md"
              />
              {error && !fetchedScores.length && (
                <Box mb="md">
                  <QueryErrorState title="最佳成绩加载失败" description={error} onRetry={refetch} />
                </Box>
              )}
              <SongDifficultyList song={song} scores={scores} setScores={setScores} />
              {collections.error && !collections.data ? (
                <Box mt="md">
                  <QueryErrorState
                    title="关联收藏品加载失败"
                    description={collections.error}
                    onRetry={collections.refetch}
                  />
                </Box>
              ) : (
                collections.data &&
                collections.data.length > 0 && (
                  <SongCollections collections={collections.data} mt="md" />
                )
              )}
            </motion.div>
          ))
          .with(false, () => (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <EmptyState icon={IconMusic} title="请选择一首曲目来查看曲目详情" />
            </motion.div>
          ))
          .exhaustive()}
      </AnimatePresence>
    </div>
  );
};

export default function Songs() {
  const [game] = useGame({ getInitialValueInEffect: false });
  const [query, setQuery] = useQueryStates(songQuery);
  const changedGame = query.game !== null && query.game !== game;

  useEffect(() => {
    if (changedGame) void setQuery({ game, song_id: null });
    else if (query.song_id && !query.game) void setQuery({ game });
  }, [changedGame, game, query.game, query.song_id, setQuery]);

  return (
    <Page
      meta={{
        title: "曲目查询",
        description: "查询「舞萌 DX」与「中二节奏」的曲目详情",
      }}
      tabs={[
        {
          id: "details",
          name: "曲目详情",
          children: (
            <SongsContent
              game={game}
              songId={changedGame ? null : query.song_id}
              onSelect={(id) => void setQuery(id ? { game, song_id: id } : { song_id: null })}
            />
          ),
        },
        { id: "calendar", name: "更新日历", children: <ReleaseTimeline game={game} /> },
      ]}
    />
  );
}
