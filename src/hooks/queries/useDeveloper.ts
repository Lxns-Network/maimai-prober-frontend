import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DeveloperProps } from "@/types/developer";
import { queryKeys } from "./queryKeys.ts";
import { defaultQueryFn } from "./queryFn.ts";

type DeveloperApplication = DeveloperProps | null;

export const useDeveloper = () => {
  const queryClient = useQueryClient();
  const { data, error, isLoading, refetch } = useQuery<DeveloperApplication>({
    queryKey: queryKeys.developer.apply(),
    queryFn: async (context) => (await defaultQueryFn<DeveloperProps | undefined>(context)) ?? null,
  });

  return {
    developer: data,
    isLoading,
    error,
    refetch,
    setData: (
      updater:
        | DeveloperApplication
        | ((prev: DeveloperApplication | undefined) => DeveloperApplication | undefined),
    ) => queryClient.setQueryData<DeveloperApplication>(queryKeys.developer.apply(), updater),
    invalidate: () => queryClient.invalidateQueries({ queryKey: queryKeys.developer.apply() }),
  };
};
