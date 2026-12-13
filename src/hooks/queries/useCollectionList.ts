import { useMemo } from "react";
import { skipToken, useQuery } from "@tanstack/react-query";
import { getCollectionById, getPlayerCollectionById } from "@/utils/api/player";
import { getSongCollections } from "@/utils/api/song/song";
import { parseAPIResponse, parseJSONResponse } from "@/utils/api/response";
import { APIError } from "@/utils/errors";
import { CollectionProps } from "@/types/player";
import { Game } from "@/types/game";
import { queryKeys } from "./queryKeys.ts";
import { resourceQueryFn } from "./queryFn.ts";

const emptyCollections: CollectionProps[] = [];

export const useSongCollections = (game: Game, songId: number | undefined) =>
  useQuery({
    queryKey: queryKeys.song.collections(game, songId),
    queryFn: songId === undefined ? skipToken : () => getSongCollections(game, songId),
  });

async function loadCollection(game: Game, type: string, id: number, isLoggedOut: boolean) {
  if (!isLoggedOut) {
    try {
      const progress = await parseAPIResponse<CollectionProps | null>(
        await getPlayerCollectionById(game, type, id),
      );
      if (progress) return progress;
    } catch (error) {
      if (!(error instanceof APIError && error.code === 404)) throw error;
    }
  }
  return parseJSONResponse<CollectionProps>(await getCollectionById(game, type, id));
}

export const useCollection = (game: Game, type: string, id: number | null) => {
  const isLoggedOut = !localStorage.getItem("token");
  return useQuery({
    queryKey: queryKeys.collections.detail(game, type, id, isLoggedOut),
    queryFn: id === null ? skipToken : () => loadCollection(game, type, id, isLoggedOut),
    gcTime: 0,
  });
};

export const useCollectionList = (
  game: Game,
  collectionType: string | null,
  required: boolean = false,
) => {
  const { data, error, isLoading, refetch } = useQuery<{
    [key: string]: CollectionProps[];
  }>({
    queryKey: queryKeys.collections.list(game, collectionType || "", required),
    queryFn: resourceQueryFn,
    enabled: !!collectionType,
  });

  const collections = useMemo(
    () => (data ? (data[Object.keys(data)[0]] ?? emptyCollections) : emptyCollections),
    [data],
  );

  return {
    collections,
    isLoading,
    error,
    refetch,
  };
};
