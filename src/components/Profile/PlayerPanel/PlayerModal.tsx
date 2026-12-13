import { useCallback, useState, useMemo } from "react";
import { MaimaiRatingTrend, MaimaiRatingTrendProps } from "./maimai/RatingTrend.tsx";
import { ChunithmRatingTrend, ChunithmRatingTrendProps } from "./chunithm/RatingTrend.tsx";
import {
  Accordion,
  ActionIcon,
  Box,
  Center,
  CheckIcon,
  Combobox,
  Container,
  Group,
  Loader,
  Modal,
  Paper,
  ScrollArea,
  useCombobox,
  Text,
} from "@mantine/core";
import { openRetryModal } from "@/utils/modal.tsx";
import { useUpdatePlayerData } from "@/hooks/mutations/usePlayerMutations.ts";
import { usePlayerRatingTrend } from "@/hooks/queries/usePlayerRatingTrend.ts";
import { QueryErrorState } from "@/components/QueryErrorState";
import { isMissingScore } from "@/utils/errors";
import { useActiveResourceVersion, useSiteConfig } from "@/hooks/queries/useSiteConfig.ts";
import { MaimaiPlayerContent } from "./maimai/PlayerContent.tsx";
import classes from "./PlayerModal.module.css";
import { IconDots, IconEdit } from "@tabler/icons-react";
import { ChunithmPlayerProps, MaimaiPlayerProps } from "@/types/player";
import { MaimaiPlayerModalContent } from "./maimai/PlayerModal.tsx";
import { Game } from "@/types/game";
import { ChunithmPlayerModalContent } from "./chunithm/PlayerModal.tsx";
import { ChunithmPlayerContent } from "./chunithm/PlayerContent.tsx";
import { isChunithmPlayerProps, isMaimaiPlayerProps } from "@/utils/api/player.ts";
import { Collection, EditCollectionModal } from "./EditCollectionModal.tsx";
import { Marquee } from "@/components/Marquee.tsx";
import { useMediaQuery } from "@mantine/hooks";
import { usePlayer } from "@/hooks/queries/usePlayer.ts";
import { useBackDismiss } from "@/hooks/useBackDismiss.ts";
import { ChunithmSummary, MaimaiSummary } from "@/components/Profile/PlayerSummary";

interface EditButtonProps {
  title: string;
  description: string;
  onClick: () => void;
}

export const EditButton = ({ title, description, onClick }: EditButtonProps) => {
  return (
    <Paper
      className={[classes.subParameters, classes.subParametersButton].join(" ")}
      onClick={onClick}
    >
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <div>
          <Text fz="xs" c="dimmed">
            {title}
          </Text>
          <Text fz="sm" component="div">
            <Marquee>{description}</Marquee>
          </Text>
        </div>

        <IconEdit size={20} color="gray" />
      </Group>
    </Paper>
  );
};

interface PlayerContentProps {
  player: MaimaiPlayerProps | ChunithmPlayerProps;
  onCollectionEdit?: (collectionType: Collection, defaultValue: number) => void;
  editable: boolean;
}

/**
 * 窄屏下完整的玩家信息排不下，改用好友卡片的紧凑摘要。
 * 紧凑摘要再窄就会挤压称号和名字，因此给它保底宽度，更窄时交给外层横向滚动。
 */
const COMPACT_BELOW = "sm";
const COMPACT_MIN_WIDTH = 300;

export const PlayerContent = ({ player, onCollectionEdit, editable }: PlayerContentProps) => {
  const onAvatarClick =
    editable && onCollectionEdit
      ? () =>
          isMaimaiPlayerProps(player)
            ? onCollectionEdit("icons", player.icon?.id || 0)
            : onCollectionEdit("characters", player.character?.id || 0)
      : undefined;
  return (
    <>
      <Box hiddenFrom={COMPACT_BELOW} px="md" miw={COMPACT_MIN_WIDTH}>
        {isMaimaiPlayerProps(player) && (
          <MaimaiSummary profile={player} onAvatarClick={onAvatarClick} />
        )}
        {isChunithmPlayerProps(player) && (
          <ChunithmSummary profile={player} onAvatarClick={onAvatarClick} />
        )}
      </Box>
      <Container visibleFrom={COMPACT_BELOW}>
        {isMaimaiPlayerProps(player) && (
          <MaimaiPlayerContent player={player} onAvatarClick={onAvatarClick} />
        )}
        {isChunithmPlayerProps(player) && (
          <ChunithmPlayerContent player={player} onAvatarClick={onAvatarClick} />
        )}
      </Container>
    </>
  );
};

interface ModalProps {
  game: Game;
  player: MaimaiPlayerProps | ChunithmPlayerProps;
  opened: boolean;
  onClose: () => void;
}

const versionData = {
  maimai: [
    {
      title: "舞萌DX 2027",
      version: 26000,
    },
    {
      title: "舞萌DX 2026",
      version: 25500,
    },
    {
      title: "舞萌DX 2025",
      version: 25000,
    },
    {
      title: "舞萌DX 2024",
      version: 24000,
    },
    {
      title: "舞萌DX 2023",
      version: 23000,
    },
  ],
  chunithm: [
    {
      title: "中二节奏 2027",
      version: 24000,
    },
    {
      title: "中二节奏 2026",
      version: 23000,
    },
    {
      title: "中二节奏 2025",
      version: 22000,
    },
    {
      title: "中二节奏 2024",
      version: 20500,
    },
  ],
};

export const PlayerModal = ({ game, player, opened, onClose }: ModalProps) => {
  useBackDismiss(opened, () => onClose());
  const { invalidate, setData: setPlayerData } = usePlayer(game);
  const { mutate: updatePlayer } = useUpdatePlayerData();
  const [selectedVersion, setSelectedVersion] = useState<{ game: Game; value: number }>({
    game,
    value: 0,
  });
  const { isLoading: isSiteConfigLoading } = useSiteConfig();
  const activeVersion = useActiveResourceVersion(game);
  const availableVersions = useMemo(() => {
    const filtered = versionData[game].filter((item) => item.version <= activeVersion);
    return filtered.length > 0 ? filtered : versionData[game];
  }, [game, activeVersion]);
  const version =
    selectedVersion.game === game &&
    availableVersions.some((item) => item.version === selectedVersion.value)
      ? selectedVersion.value
      : opened && !isSiteConfigLoading
        ? availableVersions[0].version
        : 0;
  const {
    trend,
    isLoading: fetching,
    error,
    refetch,
  } = usePlayerRatingTrend(game, opened ? version : 0);
  const combobox = useCombobox({
    onDropdownClose: () => combobox.resetSelectedOption(),
  });
  const small = useMediaQuery("(max-width: 30rem)");

  const [editCollectionOpened, setEditCollectionOpened] = useState(false);
  const [editCollectionType, setEditCollectionType] = useState<Collection>("icons");
  const [editCollectionValue, setEditCollectionValue] = useState<number>(0);

  const updatePlayerDataHandler = useCallback(
    (playerData: Partial<MaimaiPlayerProps> | Partial<ChunithmPlayerProps>) => {
      const previousPlayer = player;

      if (player) {
        const merged = { ...player } as Record<string, unknown>;
        for (const [key, value] of Object.entries(playerData)) {
          if (
            typeof value === "object" &&
            value !== null &&
            typeof merged[key] === "object" &&
            merged[key] !== null
          ) {
            merged[key] = { ...(merged[key] as Record<string, unknown>), ...value };
          } else {
            merged[key] = value;
          }
        }
        setPlayerData(merged as unknown as MaimaiPlayerProps | ChunithmPlayerProps);
      }

      updatePlayer(
        { game, player: playerData },
        {
          onSuccess: () => {
            invalidate();
          },
          onError: (error) => {
            if (previousPlayer) setPlayerData(previousPlayer);
            openRetryModal("更新失败", `${error}`, () => updatePlayerDataHandler(playerData));
          },
        },
      );
    },
    [game, player, updatePlayer, setPlayerData, invalidate],
  );

  return (
    <Modal.Root
      size="lg"
      opened={opened}
      onClose={() => onClose()}
      fullScreen={small}
      transitionProps={{
        transition: small ? "pop" : "fade-down",
      }}
      centered
    >
      <Modal.Overlay />
      <Modal.Content>
        <Modal.Header>
          <Modal.Title>玩家详情</Modal.Title>
          <Modal.CloseButton />
        </Modal.Header>
        <Modal.Body p={0}>
          <EditCollectionModal
            game={game}
            type={editCollectionType}
            defaultValue={editCollectionValue}
            opened={editCollectionOpened}
            onCancel={() => setEditCollectionOpened(false)}
            onSubmit={(key, id) => {
              updatePlayerDataHandler({
                [key]: { id },
              });
              setEditCollectionOpened(false);
            }}
          />
          <ScrollArea pb="md">
            <PlayerContent
              player={player}
              onCollectionEdit={(collectionType, defaultValue) => {
                setEditCollectionType(collectionType);
                setEditCollectionValue(defaultValue);
                setEditCollectionOpened(true);
              }}
              editable={true}
            />
          </ScrollArea>
          {isMaimaiPlayerProps(player) && (
            <MaimaiPlayerModalContent
              player={player}
              onCollectionEdit={(collectionType, defaultValue) => {
                setEditCollectionType(collectionType);
                setEditCollectionValue(defaultValue);
                setEditCollectionOpened(true);
              }}
            />
          )}
          {isChunithmPlayerProps(player) && (
            <ChunithmPlayerModalContent
              player={player}
              onCollectionEdit={(collectionType, defaultValue) => {
                setEditCollectionType(collectionType);
                setEditCollectionValue(defaultValue);
                setEditCollectionOpened(true);
              }}
            />
          )}
          <Accordion chevronPosition="left" variant="filled" radius={0} defaultValue="history">
            <Accordion.Item value="history">
              <Center>
                <Accordion.Control>
                  {game === "maimai" ? "DX Rating 趋势图" : "Rating 趋势图"}
                </Accordion.Control>
                <Combobox
                  shadow="md"
                  position="bottom-end"
                  width={200}
                  store={combobox}
                  onOptionSubmit={(val) => {
                    setSelectedVersion({ game, value: parseInt(val, 10) });
                    combobox.closeDropdown();
                  }}
                  transitionProps={{ transition: "fade", duration: 100, timingFunction: "ease" }}
                >
                  <Combobox.Target>
                    <ActionIcon
                      className={classes.actionIcon}
                      variant="subtle"
                      mr="xs"
                      onClick={() => combobox.toggleDropdown()}
                    >
                      <IconDots size={18} stroke={1.5} />
                    </ActionIcon>
                  </Combobox.Target>
                  <Combobox.Dropdown>
                    <Combobox.Group label="游戏版本">
                      <Combobox.Options>
                        {availableVersions.map((item) => {
                          return (
                            <Combobox.Option
                              value={item.version.toString()}
                              key={item.version}
                              active={item.version === version}
                            >
                              <Group gap="sm">
                                {item.version === version && <CheckIcon color="gray" size={12} />}
                                <span>{item.title}</span>
                              </Group>
                            </Combobox.Option>
                          );
                        })}
                      </Combobox.Options>
                    </Combobox.Group>
                  </Combobox.Dropdown>
                </Combobox>
              </Center>
              <Accordion.Panel>
                {fetching ? (
                  <Center>
                    <Loader />
                  </Center>
                ) : error && !trend.length && !isMissingScore(error) ? (
                  <QueryErrorState title="历史记录加载失败" description={error} onRetry={refetch} />
                ) : (
                  <>
                    {game === "maimai" && (
                      <MaimaiRatingTrend key={version} trend={trend as MaimaiRatingTrendProps[]} />
                    )}
                    {game === "chunithm" && (
                      <ChunithmRatingTrend
                        key={version}
                        trend={trend as ChunithmRatingTrendProps[]}
                      />
                    )}
                  </>
                )}
              </Accordion.Panel>
            </Accordion.Item>
          </Accordion>
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
};
