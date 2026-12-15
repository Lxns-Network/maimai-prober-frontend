import { fetchSongListData } from "./fetchSongListData.ts";
import { isUtage } from "@/utils/score.ts";

export type MaimaiDifficultyProps = {
  type: string;
  difficulty: number;
  level: string;
  level_value: number;
  note_designer: string;
  version: number;
  release_date?: string;
  locked?: boolean;
  lock_type?: number;
  kanji: string;
  description: string;
} & ({ is_buddy?: false; notes?: MaimaiNoteCounts } | { is_buddy: true; notes?: MaimaiBuddyNotes });

export interface MaimaiNoteCounts {
  total: number;
  tap: number;
  hold: number;
  slide: number;
  touch: number;
  break: number;
}

interface MaimaiBuddyNotes {
  total?: number;
  left: MaimaiNoteCounts;
  right: MaimaiNoteCounts;
}

export type MaimaiNotesProps = MaimaiNoteCounts | MaimaiBuddyNotes;

export interface MaimaiDifficultiesProps {
  dx: MaimaiDifficultyProps[];
  standard: MaimaiDifficultyProps[];
  utage?: MaimaiDifficultyProps[];
}

export interface MaimaiSongProps {
  id: number;
  title: string;
  artist: string;
  genre: string;
  bpm: number;
  map?: string;
  version: number;
  release_date?: string;
  locked?: boolean;
  disabled?: boolean;
  difficulties: MaimaiDifficultiesProps;
}

export interface MaimaiGenreProps {
  id: number;
  title: string;
  genre: string;
}

export interface MaimaiVersionProps {
  id: number;
  title: string;
  version: number;
}

export class MaimaiSongList {
  songs: MaimaiSongProps[] = [];
  genres: MaimaiGenreProps[] = [];
  versions: MaimaiVersionProps[] = [];

  async fetch(hash?: string): Promise<MaimaiSongList["songs"]> {
    const data = await fetchSongListData<Pick<MaimaiSongList, "songs" | "genres" | "versions">>(
      "maimai",
      hash,
    );
    this.songs = data.songs;
    this.genres = data.genres;
    this.versions = data.versions;
    return this.songs;
  }

  find(id: number) {
    return this.songs.find((song) => song.id === id);
  }

  getDifficulty(song: MaimaiSongProps, type: string, level_index: number) {
    try {
      if (isUtage(type)) {
        return song.difficulties.utage?.[level_index] ?? null;
      } else if (type === "standard") {
        return song.difficulties.standard[level_index];
      } else {
        return song.difficulties.dx[level_index];
      }
    } catch {
      return null;
    }
  }

  getSongResourceId(id: number) {
    return id % 10000;
  }
}

export function getDifficulty(song: MaimaiSongProps, type: string, level_index: number) {
  try {
    if (isUtage(type) && song.difficulties.utage) {
      return song.difficulties.utage[level_index] ?? null;
    } else if (type === "standard" && song.difficulties.standard) {
      return song.difficulties.standard[level_index] ?? null;
    } else if (type === "dx" && song.difficulties.dx) {
      return song.difficulties.dx[level_index] ?? null;
    }
  } catch {
    return null;
  }
  return null;
}
