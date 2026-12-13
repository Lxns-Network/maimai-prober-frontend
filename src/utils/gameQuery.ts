import { createSerializer, parseAsInteger, parseAsString, parseAsStringLiteral } from "nuqs";
import type { Game } from "@/types/game";

export const parseAsGame = parseAsStringLiteral(["maimai", "chunithm"] as const);
export const songQuery = { game: parseAsGame, song_id: parseAsInteger };
export const collectionQuery = {
  game: parseAsGame,
  collection_type: parseAsString,
  collection_id: parseAsInteger,
};
export const chartQuery = { game: parseAsGame, chart_id: parseAsString };

const serializeSong = createSerializer(songQuery);
const serializeCollection = createSerializer(collectionQuery);
const serializeChart = createSerializer({ ...chartQuery, difficulty: parseAsString });

export function songUrl(game: Game, songId: number) {
  return serializeSong("/songs", { game, song_id: songId });
}

export function collectionUrl(game: Game, type: string, id: number) {
  return serializeCollection("/collections", { game, collection_type: type, collection_id: id });
}

export function chartUrl(game: Game, chartId: number, difficulty: number) {
  return serializeChart("/chart", {
    game,
    chart_id: String(chartId),
    difficulty: String(difficulty),
  });
}
