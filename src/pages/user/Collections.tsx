import { useEffect, useMemo } from "react";
import { Space, Checkbox, Group, Select, Center, Loader, Box } from "@mantine/core";
import { usePrevious } from "@mantine/hooks";
import { useHistoryState } from "@/hooks/useHistoryState";
import { RequiredSong } from "@/components/Collections/RequiredSong";
import { EmptyState } from "@/components/EmptyState";
import { CollectionCombobox } from "@/components/Collections/CollectionCombobox.tsx";
import { IconPlaylist, IconPlaylistOff } from "@tabler/icons-react";
import { QueryErrorState } from "@/components/QueryErrorState";
import { LoginAlert } from "@/components/LoginAlert";
import { Page } from "@/components/Page/Page.tsx";
import { useCollection, useCollectionList } from "@/hooks/queries/useCollectionList.ts";
import { CollectionRequiredSongProps } from "@/types/player";
import useGame from "@/hooks/useGame.ts";
import { collectionQuery } from "@/utils/gameQuery";
import { Game } from "@/types/game";
import { CollectionCard } from "@/components/Collections/CollectionCard.tsx";
import { useQueryStates } from "nuqs";
import { AnimatePresence, motion } from "motion/react";

const collectionTypeData: Record<Game, { label: string; value: string }[]> = {
  maimai: [
    { label: "姓名框", value: "plate" },
    { label: "称号", value: "trophy" },
    { label: "头像", value: "icon" },
    { label: "背景", value: "frame" },
  ],
  chunithm: [
    { label: "称号", value: "trophy" },
    { label: "角色", value: "character" },
    { label: "名牌版", value: "plate" },
    { label: "地图头像", value: "icon" },
  ],
};

const CollectionsContent = () => {
  const [game] = useGame({ getInitialValueInEffect: false });
  const prevGame = usePrevious(game);
  const [query, setQuery] = useQueryStates(collectionQuery);
  const changedGame = prevGame !== undefined && prevGame !== game;
  const types = collectionTypeData[game];
  const defaultType = types[0].value;
  const collectionType = changedGame
    ? defaultType
    : (types.find((item) => item.value === query.collection_type)?.value ?? defaultType);
  const collectionId = changedGame ? null : query.collection_id;
  const list = useCollectionList(game, collectionType);
  const { collections } = list;
  const detail = useCollection(game, collectionType, collectionId);
  const collection = detail.data ?? collections.find((item) => item.id === collectionId) ?? null;
  const collectionKey = `${game}:${collectionType}:${collectionId}`;
  const [onlyRequired, setOnlyRequired] = useHistoryState("onlyRequired", false);

  const filteredCollections = useMemo(
    () => collections.filter((item) => !onlyRequired || Boolean(item.required?.length)),
    [collections, onlyRequired],
  );

  useEffect(() => {
    if (changedGame) {
      void setQuery({ game: query.game ? game : null, collection_type: null, collection_id: null });
    } else if (
      collectionId !== null &&
      (query.game !== game || query.collection_type !== collectionType)
    ) {
      void setQuery({ game, collection_type: collectionType });
    }
  }, [
    changedGame,
    collectionId,
    collectionType,
    game,
    query.game,
    query.collection_type,
    setQuery,
  ]);

  const records = useMemo(() => {
    if (!collection?.required) return [];
    const mergedRequiredSongs = collection.required.flatMap((required) => required.songs || []);

    // 去重并合并 completed_difficulties
    const songMap = new Map<string, CollectionRequiredSongProps>();
    mergedRequiredSongs.forEach((song) => {
      const key = `${song.id}-${song.type}`;
      if (songMap.has(key)) {
        const existing = songMap.get(key)!;
        existing.completed_difficulties = [
          ...new Set([
            ...(existing.completed_difficulties || []),
            ...(song.completed_difficulties || []),
          ]),
        ];
      } else {
        songMap.set(key, { ...song });
      }
    });

    return Array.from(songMap.values());
  }, [collection]);

  const renderCollection = () => {
    if (detail.error && !detail.data) {
      return (
        <Box key="error" mt="md">
          <QueryErrorState
            title="收藏品加载失败"
            description={detail.error}
            onRetry={detail.refetch}
          />
        </Box>
      );
    }
    if (detail.isLoading && !collection)
      return (
        <Center key="loading" py="xl">
          <Loader />
        </Center>
      );
    if (!collection) {
      if (list.error && collections.length === 0) return null;
      return (
        <motion.div
          key="empty"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <EmptyState icon={IconPlaylist} title="请选择一个收藏品来查看要求曲目" />
        </motion.div>
      );
    }
    return (
      <motion.div
        key="content"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
      >
        <CollectionCard collection={collection} collectionType={collectionType} />
        <Space h="md" />
        <LoginAlert
          content="你需要登录查分器账号才能查看你的收藏品获取进度。"
          mb="md"
          radius="md"
        />
        {collection.required ? (
          <RequiredSong
            key={collectionKey}
            viewKey={collectionKey}
            collection={collection}
            records={records}
            loading={detail.isLoading}
          />
        ) : detail.isLoading ? (
          <Center py="xl">
            <Loader />
          </Center>
        ) : (
          <EmptyState icon={IconPlaylistOff} title="该收藏品没有要求曲目" />
        )}
      </motion.div>
    );
  };

  return (
    <div>
      <Group gap="xs" mb="xs">
        <Select
          data={types}
          value={collectionType}
          onChange={(value) => {
            void setQuery({
              collection_type: value === defaultType ? null : value,
              collection_id: null,
            });
          }}
          allowDeselect={false}
          w="30%"
          maw={150}
          radius="md"
          comboboxProps={{
            transitionProps: { transition: "fade", duration: 100, timingFunction: "ease" },
          }}
        />
        <CollectionCombobox
          collections={filteredCollections}
          loading={list.isLoading}
          value={collectionId ?? undefined}
          onOptionSubmit={(value) => {
            if (value === null) void setQuery({ collection_id: null });
            else void setQuery({ game, collection_type: collectionType, collection_id: value });
          }}
          radius="md"
          flex={1}
        />
      </Group>
      <Checkbox
        label="仅显示要求曲目的收藏品"
        checked={onlyRequired}
        onChange={(event) => setOnlyRequired(event.currentTarget.checked)}
      />
      {list.error && collections.length === 0 && (
        <Box mt="md">
          <QueryErrorState
            title="收藏品列表加载失败"
            description={list.error}
            onRetry={list.refetch}
          />
        </Box>
      )}
      <AnimatePresence mode="wait" initial={false}>
        {renderCollection()}
      </AnimatePresence>
    </div>
  );
};

export default function Collections() {
  return (
    <Page
      meta={{
        title: "收藏品查询",
        description: "查询「舞萌 DX」与「中二节奏」的收藏品详情",
      }}
      children={<CollectionsContent />}
    />
  );
}
