import {
  AspectRatio,
  Divider,
  Flex,
  Group,
  Image,
  Modal,
  ScrollArea,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MaimaiDifficultyProps, MaimaiSongProps } from "@/utils/api/song/maimai.ts";
import {
  IconArrowBigDownFilled,
  IconArrowBigRightFilled,
  IconArrowBigUpFilled,
} from "@tabler/icons-react";
import { ChunithmDifficultyProps, ChunithmSongProps } from "@/utils/api/song/chunithm.ts";
import { getSong } from "@/utils/api/song/song.tsx";
import useGame from "@/hooks/useGame.ts";
import { useActiveResourceVersion, useNextResourceVersion } from "@/hooks/queries/useSiteConfig.ts";
import { useBackDismiss } from "@/hooks/useBackDismiss.ts";

interface RatingHistoryModalProps {
  song?: MaimaiSongProps | ChunithmSongProps | null;
  difficulty?: MaimaiDifficultyProps | ChunithmDifficultyProps | null;
  opened: boolean;
  onClose: () => void;
}

const HISTORY_VERSION_LIST = {
  maimai: [20000, 21000, 22000, 23000, 24000, 25000, 25500, 26000],
  chunithm: [20000, 20500, 22000, 23000, 24000],
};

export const RatingHistoryModal = ({
  song,
  difficulty,
  opened,
  onClose,
}: RatingHistoryModalProps) => {
  useBackDismiss(opened, onClose);

  const [game] = useGame();
  const [ratings, setRatings] = useState<(number | null)[]>([]);
  const activeVersion = useActiveResourceVersion(game);
  const nextVersion = useNextResourceVersion(game);

  const versions = useMemo(() => {
    const filtered = HISTORY_VERSION_LIST[game].filter((v) => v <= activeVersion);
    return filtered.length > 0 ? filtered : HISTORY_VERSION_LIST[game];
  }, [game, activeVersion]);
  const ratio = {
    maimai: 332 / 160,
    chunithm: 760 / 336,
  }[game];

  const fetchRatings = useCallback(async () => {
    if (!song || !difficulty) return;

    if (
      nextVersion !== null &&
      (song.version >= nextVersion || difficulty.version >= nextVersion)
    ) {
      setRatings(versions.map(() => null));
      return;
    }

    const data = await Promise.all(
      versions.map((version) => {
        if (version < Math.max(...versions.filter((n) => n <= song.version))) {
          return Promise.resolve(null);
        }
        return getSong(game, song.id, version);
      }),
    );

    setRatings(
      data.map((item: MaimaiSongProps | ChunithmSongProps | null) => {
        if (!item) return null;
        const currentDifficulties =
          game === "maimai"
            ? (item as MaimaiSongProps).difficulties[
                (difficulty as MaimaiDifficultyProps).type as keyof MaimaiSongProps["difficulties"]
              ]
            : (item as ChunithmSongProps).difficulties;
        if (!currentDifficulties || difficulty.difficulty >= currentDifficulties.length) {
          return null;
        }
        const levelValue = currentDifficulties[difficulty.difficulty].level_value;
        return levelValue > 0 ? levelValue : null;
      }),
    );
  }, [song, difficulty, versions, game, nextVersion]);

  useEffect(() => {
    if (!opened) return;

    fetchRatings();
  }, [opened, fetchRatings]);

  return (
    <Modal.Root opened={opened} onClose={onClose} centered>
      <Modal.Overlay />
      <Modal.Content>
        <Modal.Header>
          <Modal.Title>谱面历史定数</Modal.Title>
          <Modal.CloseButton />
        </Modal.Header>
        <Modal.Body>
          <ScrollArea startScrollPosition={{ x: versions.length * 100 }}>
            <Flex mb="xs" justify="center" w={versions.length * 100}>
              {versions.map((version, index) => {
                const rating = ratings[index];
                let prevRating: number | null = null;
                if (rating != null) {
                  for (let j = index - 1; j >= 0; j--) {
                    if (ratings[j] != null) {
                      prevRating = ratings[j];
                      break;
                    }
                  }
                }

                return (
                  <Stack key={version} gap="xs">
                    {rating != null ? (
                      <>
                        <AspectRatio ratio={ratio}>
                          <Image w={100} src={`/assets/${game}/version/${version}.webp`} />
                        </AspectRatio>
                        <Divider />
                        <Group justify="center" gap={4}>
                          <Text fw={index === ratings.length - 1 ? "bold" : "normal"}>
                            {rating.toFixed(1)}
                          </Text>
                          {prevRating != null && (
                            <>
                              {rating > prevRating && (
                                <ThemeIcon variant="subtle" size="xs" c="green">
                                  <IconArrowBigUpFilled />
                                </ThemeIcon>
                              )}
                              {rating < prevRating && (
                                <ThemeIcon variant="subtle" size="xs" c="red">
                                  <IconArrowBigDownFilled />
                                </ThemeIcon>
                              )}
                              {rating === prevRating && (
                                <ThemeIcon variant="subtle" size="xs" c="gray">
                                  <IconArrowBigRightFilled />
                                </ThemeIcon>
                              )}
                            </>
                          )}
                        </Group>
                      </>
                    ) : (
                      <>
                        <AspectRatio ratio={ratio}>
                          <Image
                            w={100}
                            opacity={0.3}
                            src={`/assets/${game}/version/${version}.webp`}
                          />
                        </AspectRatio>
                        <Divider />
                        <Text opacity={0.3} ta="center">
                          /
                        </Text>
                      </>
                    )}
                  </Stack>
                );
              })}
            </Flex>
          </ScrollArea>
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
};
