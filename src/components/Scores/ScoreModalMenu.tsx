import { openConfirmModal, openRetryModal } from "@/utils/modal.tsx";
import {
  useDeletePlayerScore,
  useDeletePlayerScoreHistory,
} from "@/hooks/mutations/usePlayerMutations.ts";
import { ActionIcon, Menu } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import classes from "./ScoreModalMenu.module.css";
import {
  IconClearAll,
  IconDots,
  IconMusic,
  IconPlayerPlay,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import type { Game } from "@/types/game";
import { ChunithmScoreProps, MaimaiScoreProps } from "@/types/score";
import useCreateScoreStore from "@/hooks/useCreateScoreStore.ts";
import { usePlayer } from "@/hooks/queries/usePlayer.ts";
import { useNextResourceVersion } from "@/hooks/queries/useSiteConfig.ts";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/hooks/queries/queryKeys.ts";
import { MaimaiDifficultyProps } from "@/utils/api/song/maimai";
import { ChunithmDifficultyProps } from "@/utils/api/song/chunithm";

interface ScoreModalActionMenuProps {
  game: Game;
  score: MaimaiScoreProps | ChunithmScoreProps;
  difficulty?: MaimaiDifficultyProps | ChunithmDifficultyProps;
  onClose?: (score?: MaimaiScoreProps | ChunithmScoreProps) => void;
  navigateFromOverlay: (url: string) => void;
}

export const ScoreModalMenu = ({
  game,
  score,
  difficulty,
  onClose,
  navigateFromOverlay,
}: ScoreModalActionMenuProps) => {
  const { openModal: openCreateScoreModal } = useCreateScoreStore();
  const [params, setParams] = useState(new URLSearchParams());
  const queryClient = useQueryClient();

  const { player } = usePlayer(game);
  const nextVersion = useNextResourceVersion(game);
  const isUnreleased =
    nextVersion !== null && difficulty != null && difficulty.version >= nextVersion;

  const deleteScoreMutation = useDeletePlayerScore();
  const deleteScoreHistoryMutation = useDeletePlayerScoreHistory();

  const deletePlayerScoreHandler = () => {
    deleteScoreMutation.mutate(
      { game, params },
      {
        onSuccess: () => {
          notifications.show({
            title: "成绩删除成功",
            message: "你的成绩已经成功删除。",
            color: "green",
          });
          onClose && onClose(score);
        },
        onError: (err) => {
          openRetryModal("成绩删除失败", `${err}`, deletePlayerScoreHandler);
        },
      },
    );
  };

  const deletePlayerScoresHandler = () => {
    deleteScoreHistoryMutation.mutate(
      { game, params },
      {
        onSuccess: () => {
          notifications.show({
            title: "成绩删除成功",
            message: "你的所有历史成绩已经成功删除。",
            color: "green",
          });
          onClose && onClose(score);
        },
        onError: (err) => {
          openRetryModal("成绩删除失败", `${err}`, deletePlayerScoresHandler);
        },
      },
    );
  };

  const handleChartPreview = (chartId: number, difficulty: number) => {
    const params = new URLSearchParams({
      game,
      chart_id: String(chartId),
      difficulty: String(difficulty),
    });
    navigateFromOverlay(`/chart?${params.toString()}`);
  };

  useEffect(() => {
    if (!score) return;

    const params = new URLSearchParams({
      song_id: score.id.toString(),
      level_index: score.level_index.toString(),
    });
    if ("type" in score) params.append("song_type", score.type);

    setParams(params);
  }, [score]);

  return (
    <Menu shadow="md" width={200} position="bottom-end">
      <Menu.Target>
        <ActionIcon className={classes.actionIcon} variant="subtle">
          <IconDots size={18} stroke={1.5} />
        </ActionIcon>
      </Menu.Target>

      <Menu.Dropdown>
        <Menu.Label>更多操作</Menu.Label>
        {"type" in score ? (
          <>
            {difficulty && "is_buddy" in difficulty && difficulty.is_buddy ? (
              <Menu.Sub>
                <Menu.Sub.Target>
                  <Menu.Sub.Item leftSection={<IconPlayerPlay size={20} stroke={1.5} />}>
                    谱面预览
                  </Menu.Sub.Item>
                </Menu.Sub.Target>

                <Menu.Sub.Dropdown>
                  <Menu.Item
                    onClick={() => {
                      handleChartPreview(score.id, 0);
                    }}
                  >
                    1P 谱面
                  </Menu.Item>
                  <Menu.Item
                    onClick={() => {
                      handleChartPreview(score.id, 1);
                    }}
                  >
                    2P 谱面
                  </Menu.Item>
                </Menu.Sub.Dropdown>
              </Menu.Sub>
            ) : (
              <Menu.Item
                leftSection={<IconPlayerPlay size={20} stroke={1.5} />}
                onClick={() => {
                  const typeOffset = score.type === "dx" ? 1 : 0;
                  handleChartPreview(typeOffset * 10000 + score.id, score.level_index);
                }}
              >
                谱面预览
              </Menu.Item>
            )}
          </>
        ) : (
          <Menu.Item
            leftSection={<IconPlayerPlay size={20} stroke={1.5} />}
            onClick={() => handleChartPreview(score.id, score.level_index)}
          >
            谱面预览
          </Menu.Item>
        )}
        <Menu.Item
          disabled={!player || isUnreleased}
          leftSection={<IconPlus size={20} stroke={1.5} />}
          onClick={() => {
            onClose && onClose();
            openCreateScoreModal({
              game,
              score,
              onClose: (values) => {
                if (values) {
                  queryClient.invalidateQueries({ queryKey: queryKeys.player.scores(game) });
                  queryClient.invalidateQueries({ queryKey: queryKeys.player.bests(game) });
                }
              },
            });
          }}
        >
          创建新成绩
        </Menu.Item>
        {location.pathname !== "/songs" && (
          <Menu.Item
            leftSection={<IconMusic size={20} stroke={1.5} />}
            onClick={() => {
              navigateFromOverlay(`/songs?game=${game}&song_id=${score.id}`);
            }}
          >
            查看曲目详情
          </Menu.Item>
        )}

        {score.upload_time && (
          <>
            <Menu.Divider />
            <Menu.Label>敏感操作</Menu.Label>
            <Menu.Item
              color="red"
              leftSection={<IconTrash size={20} stroke={1.5} />}
              onClick={() => {
                openConfirmModal("删除成绩", "你确定要删除该成绩吗？", deletePlayerScoreHandler, {
                  confirmProps: { color: "red" },
                });
              }}
            >
              删除该成绩
            </Menu.Item>
            <Menu.Item
              color="red"
              leftSection={<IconClearAll size={20} stroke={1.5} />}
              onClick={() => {
                openConfirmModal(
                  "删除成绩",
                  "你确定要删除所有历史成绩吗？",
                  deletePlayerScoresHandler,
                  {
                    confirmProps: { color: "red" },
                  },
                );
              }}
            >
              删除所有历史成绩
            </Menu.Item>
          </>
        )}
      </Menu.Dropdown>
    </Menu>
  );
};
