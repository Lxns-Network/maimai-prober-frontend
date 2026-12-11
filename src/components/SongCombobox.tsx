import { useCallback, useEffect, useMemo, useState } from "react";
import { Box, Highlight, InputBaseProps, ElementProps, Group, Badge } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { MaimaiSongList, MaimaiSongProps } from "../utils/api/song/maimai.ts";
import { ChunithmSongList, ChunithmSongProps } from "../utils/api/song/chunithm.ts";
import { toHiragana, toKatakana } from "wanakana";
import useSongListStore from "../hooks/useSongListStore.ts";
import useAliasListStore from "../hooks/useAliasListStore.ts";
import useGame from "@/hooks/useGame.ts";
import { useNextResourceVersion } from "@/hooks/queries/useSiteConfig.ts";
import { VirtualizedCombobox } from "./VirtualizedCombobox.tsx";
import { isMaimaiUtageSongId, isWorldsEndSongId } from "@/utils/score.ts";

interface SongComboboxProps extends InputBaseProps, ElementProps<"input", keyof InputBaseProps> {
  value?: number;
  searchValue?: string;
  excludeUnreleased?: boolean;
  onSearchChange?: (search: string) => void;
  onSongsChange?: (songs: (MaimaiSongProps | ChunithmSongProps)[]) => void;
  onOptionSubmit?: (value: number) => void;
}

interface SongSearchIndex {
  song: MaimaiSongProps | ChunithmSongProps;
  titleLower: string;
  artistLower: string;
  titleHiragana: string;
  artistHiragana: string;
  aliasesLower: string[];
}

function buildSearchIndex(
  songs: (MaimaiSongProps | ChunithmSongProps)[],
  aliases?: { song_id: number; aliases: string[] }[],
): SongSearchIndex[] {
  const aliasMap = new Map<number, string[]>();
  if (aliases) {
    for (const alias of aliases) {
      aliasMap.set(
        alias.song_id,
        alias.aliases.map((a) => a.toLowerCase()),
      );
    }
  }

  return songs.map((song) => ({
    song,
    titleLower: song.title.toLowerCase(),
    artistLower: song.artist.toLowerCase(),
    titleHiragana: toHiragana(song.title).toLowerCase(),
    artistHiragana: toHiragana(song.artist).toLowerCase(),
    aliasesLower: aliasMap.get(song.id) || [],
  }));
}

function searchSongs(
  index: SongSearchIndex[],
  search: string,
): (MaimaiSongProps | ChunithmSongProps)[] {
  if (!search) return index.map((entry) => entry.song);

  const searchLower = search.toLowerCase();
  const searchHiragana = toHiragana(search).toLowerCase();
  const searchNumber = !isNaN(Number(search)) ? Number(search) : null;

  const result: (MaimaiSongProps | ChunithmSongProps)[] = [];

  for (const entry of index) {
    if (searchNumber !== null && entry.song.id === searchNumber) {
      result.push(entry.song);
      continue;
    }

    if (
      entry.titleLower.includes(searchLower) ||
      entry.titleHiragana.includes(searchHiragana) ||
      entry.artistLower.includes(searchLower) ||
      entry.artistHiragana.includes(searchHiragana) ||
      entry.aliasesLower.some((alias) => alias.includes(searchLower))
    ) {
      result.push(entry.song);
    }
  }

  return result;
}

type SongProps = MaimaiSongProps | ChunithmSongProps;

const ITEM_HEIGHT = 52;

export const SongCombobox = ({
  value,
  searchValue,
  excludeUnreleased = false,
  onSearchChange,
  onSongsChange,
  onOptionSubmit,
  ...others
}: SongComboboxProps) => {
  const [game] = useGame();
  const nextResourceVersion = useNextResourceVersion(game);
  const [internalSearch, setInternalSearch] = useState("");
  const search = searchValue ?? internalSearch;
  const [debouncedSearch] = useDebouncedValue(search, 200);

  const getAliasList = useAliasListStore((state) => state.getAliasList);

  const songList = useSongListStore((state) => state[game]);
  const aliases = getAliasList(game).aliases;
  const nextVersion = excludeUnreleased ? nextResourceVersion : null;
  const songs = useMemo(() => {
    if (!songList?.songs) return undefined;
    if (nextVersion === null) return songList.songs;
    return songList.songs.filter((song) => song.version < nextVersion);
  }, [songList?.songs, nextVersion]);
  const searchIndex = useMemo(
    () => (songs ? buildSearchIndex(songs, aliases) : []),
    [aliases, songs],
  );
  const filteredSongs = useMemo(
    () => searchSongs(searchIndex, debouncedSearch),
    [searchIndex, debouncedSearch],
  );

  const setSearch = useCallback(
    (value: string) => {
      if (searchValue === undefined) {
        setInternalSearch(value);
      }
      onSearchChange && onSearchChange(value);
    },
    [onSearchChange, searchValue],
  );

  useEffect(() => {
    if (!songs) return;
    onSongsChange && onSongsChange(search.length === 0 ? songs : filteredSongs);
  }, [filteredSongs, onSongsChange, search.length, songs]);

  useEffect(() => {
    if (searchValue !== undefined) return;
    if (!songList) return;
    const song = songList.songs.find((song) => song.id === value);
    setInternalSearch(song?.title || "");
  }, [searchValue, songList, value]);

  // 搜索支持罗马音（转假名匹配），Highlight 只能字面匹配，故同时按 原文/平假名/片假名 高亮，
  // 让罗马音匹配到的假名标题也能高亮（汉字标题与罗马音无子串对应，无法高亮，属固有限制）。
  const highlightTerms = useMemo(
    () =>
      debouncedSearch
        ? [debouncedSearch, toHiragana(debouncedSearch), toKatakana(debouncedSearch)]
        : [],
    [debouncedSearch],
  );

  const renderOption = useCallback(
    (song: SongProps) => (
      <Group justify="space-between" wrap="nowrap">
        <Box miw={0} flex={1}>
          <Highlight fz="sm" fw={500} truncate highlight={highlightTerms}>
            {song.title}
          </Highlight>
          <Highlight fz="xs" c="dimmed" truncate highlight={highlightTerms}>
            {song.artist}
          </Highlight>
        </Box>
        {songList instanceof MaimaiSongList && isMaimaiUtageSongId(song.id) && (
          <Badge variant="filled" color="rgb(234, 61, 232)" size="xs">
            宴
          </Badge>
        )}
        {songList instanceof ChunithmSongList && isWorldsEndSongId(song.id) && (
          <Badge variant="filled" color="rgb(14, 45, 56)" size="xs">
            {(song as ChunithmSongProps).difficulties[0].kanji}
          </Badge>
        )}
      </Group>
    ),
    [songList, highlightTerms],
  );

  return (
    <VirtualizedCombobox<SongProps>
      options={filteredSongs}
      search={search}
      onSearchChange={setSearch}
      getOptionId={(song) => `song-${song.id}`}
      getOptionValue={(song) => song.id.toString()}
      renderOption={renderOption}
      onOptionSubmit={(submitted) => {
        const id = parseInt(submitted);
        onOptionSubmit && onOptionSubmit(id);
        setSearch(songList?.songs.find((song) => song.id === id)?.title || "");
      }}
      onClear={() => {
        setSearch("");
        onOptionSubmit && onOptionSubmit(0);
      }}
      placeholder="请选择曲目"
      emptyText="没有找到符合条件的曲目"
      itemHeight={ITEM_HEIGHT}
      disabled={songList?.songs.length === 0}
      loading={!songList || songList.songs.length === 0}
      {...others}
    />
  );
};
