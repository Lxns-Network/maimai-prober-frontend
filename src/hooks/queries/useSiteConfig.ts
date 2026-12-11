import { useQuery } from "@tanstack/react-query";
import type { Game } from "@/types/game";
import { queryKeys } from "./queryKeys.ts";

const DEFAULT_RESOURCE_VERSION: Record<Game, number> = {
  maimai: 25500,
  chunithm: 24000,
};

interface ConfigProps {
  resource_version: {
    [key: string]: number;
  };
  next_resource_version?: Partial<Record<Game, number>>;
  resource_hashes: {
    [key: string]: {
      [key: string]: string;
    };
  };
}

export const useSiteConfig = () => {
  const { data, error, isLoading } = useQuery<ConfigProps>({
    queryKey: queryKeys.config.site(),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return {
    config: data,
    isLoading,
    error,
  };
};

export const useActiveResourceVersion = (game: Game): number => {
  const { config } = useSiteConfig();
  return config?.resource_version?.[game] || DEFAULT_RESOURCE_VERSION[game];
};

/**
 * 返回后端声明的下一个未上线资源版本号；不存在时返回 null。
 * 同一大版本内已上线的小版本曲目或子版本（如 maimai 25501–25506、CHUNITHM 24500）不受影响。
 */
export const getNextResourceVersion = (
  nextResourceVersion: Partial<Record<Game, number>> | undefined,
  game: Game,
): number | null => {
  const nextVersion = nextResourceVersion?.[game];
  return nextVersion && nextVersion > 0 ? nextVersion : null;
};

export const useNextResourceVersion = (game: Game): number | null => {
  const { config } = useSiteConfig();
  return getNextResourceVersion(config?.next_resource_version, game);
};
