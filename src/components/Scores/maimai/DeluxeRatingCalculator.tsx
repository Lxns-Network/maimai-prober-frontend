import {
  Chip,
  Group,
  Modal,
  NumberInput,
  ScrollArea,
  Stack,
  Switch,
  Table,
  Text,
} from "@mantine/core";
import { useEffect, useState } from "react";
import classes from "./DeluxeRatingCalculator.module.css";
import { useBackDismiss } from "@/hooks/useBackDismiss.ts";
import { useActiveResourceVersion } from "@/hooks/queries/useSiteConfig.ts";
import {
  calculateMaimaiRating,
  getMaimaiAllPerfectBonus,
  MAIMAI_ALL_PERFECT_MIN_ACHIEVEMENT,
  maimaiCoefficientDict,
  requiredMaimaiAchievement,
} from "@/utils/maimai/rating.ts";

interface DeluxeRatingCalculatorProps {
  defaultAchievements?: number;
  defaultDeluxeRating?: number;
  defaultLevelValue?: number;
  defaultAllPerfect?: boolean;
  opened: boolean;
  onClose: () => void;
}

interface RowProps {
  levelValue: number;
  achievements: number;
  deluxeRating: number;
}

export const DeluxeRatingCalculator = ({
  defaultAchievements,
  defaultLevelValue,
  defaultDeluxeRating,
  defaultAllPerfect = false,
  opened,
  onClose,
}: DeluxeRatingCalculatorProps) => {
  useBackDismiss(opened, onClose);

  const activeVersion = useActiveResourceVersion("maimai");
  const supportsAllPerfectBonus = activeVersion >= 26000;

  const [achievements, setAchievements] = useState(defaultAchievements);
  const [deluxeRating, setDeluxeRating] = useState(defaultDeluxeRating);
  const [levelValue, setLevelValue] = useState(defaultLevelValue);
  const [allPerfect, setAllPerfect] = useState(defaultAllPerfect);
  const [rows, setRows] = useState<RowProps[]>([]);
  const [method, setMethod] = useState("level_value");
  const effectiveAllPerfect = supportsAllPerfectBonus && allPerfect;
  const isAchievementsBelowAp =
    method === "achievements" && (achievements || 0) < MAIMAI_ALL_PERFECT_MIN_ACHIEVEMENT;

  useEffect(() => {
    const newRows: RowProps[] = [];
    if (method === "level_value") {
      for (const achievementRate of Object.keys(maimaiCoefficientDict).map(Number)) {
        const bonus = getMaimaiAllPerfectBonus(effectiveAllPerfect, achievementRate);
        newRows.push({
          levelValue: levelValue || 0,
          achievements: achievementRate,
          deluxeRating: calculateMaimaiRating(levelValue || 0, achievementRate, bonus),
        });
      }
      newRows.sort((left, right) => right.deluxeRating - left.deluxeRating);
    } else if (method === "achievements") {
      const achievementRate = achievements || 0;
      const bonus = getMaimaiAllPerfectBonus(effectiveAllPerfect, achievementRate);
      for (let levelInt = 10; levelInt <= 150; levelInt++) {
        newRows.push({
          levelValue: levelInt / 10,
          achievements: achievementRate,
          deluxeRating: calculateMaimaiRating(levelInt / 10, achievementRate, bonus),
        });
      }
      newRows.sort((left, right) => right.deluxeRating - left.deluxeRating);
    } else if (method === "dx_rating") {
      const targetRating = deluxeRating || 0;
      for (let levelInt = 10; levelInt <= 150; levelInt++) {
        const currentLevel = levelInt / 10;
        const requiredRate = requiredMaimaiAchievement(
          currentLevel,
          targetRating,
          effectiveAllPerfect,
        );
        if (requiredRate === null) continue;
        const requiredScaled = Math.round(requiredRate * 10000);
        if (
          !newRows.length ||
          Math.round(newRows[newRows.length - 1].achievements * 10000) !== requiredScaled
        ) {
          const bonus = getMaimaiAllPerfectBonus(effectiveAllPerfect, requiredRate);
          newRows.push({
            levelValue: currentLevel,
            achievements: requiredRate,
            deluxeRating: calculateMaimaiRating(currentLevel, requiredRate, bonus),
          });
        }
      }
      newRows.sort((left, right) => right.achievements - left.achievements);
    }
    setRows(newRows);
  }, [method, achievements, deluxeRating, levelValue, effectiveAllPerfect]);

  useEffect(() => {
    if (!opened) return;
    setAchievements(defaultAchievements);
    setDeluxeRating(
      defaultDeluxeRating === undefined ? undefined : Math.floor(defaultDeluxeRating),
    );
    setLevelValue(defaultLevelValue);
    setAllPerfect(defaultAllPerfect);
  }, [opened, defaultAchievements, defaultDeluxeRating, defaultLevelValue, defaultAllPerfect]);

  return (
    <Modal.Root opened={opened} onClose={onClose} centered>
      <Modal.Overlay />
      <Modal.Content>
        <Modal.Header>
          <Modal.Title>DX Rating 计算器</Modal.Title>
          <Modal.CloseButton />
        </Modal.Header>
        <Modal.Body>
          <Stack gap="xs">
            <div>
              <Text size="sm" fw={500} mb={4}>
                计算方式
              </Text>
              <Chip.Group value={method} onChange={(value) => setMethod(value as string)}>
                <Group>
                  <Chip value="level_value">定数</Chip>
                  <Chip value="achievements">达成率</Chip>
                  <Chip value="dx_rating">DX Rating</Chip>
                </Group>
              </Chip.Group>
            </div>
            {method === "level_value" && (
              <NumberInput
                variant="filled"
                label="定数"
                step={0.1}
                min={0}
                max={15}
                decimalScale={1}
                value={levelValue}
                onChange={(value) => {
                  if (typeof value === "number") setLevelValue(value);
                }}
              />
            )}
            {method === "achievements" && (
              <NumberInput
                variant="filled"
                label="达成率"
                min={0}
                max={101}
                decimalScale={4}
                suffix="%"
                value={achievements}
                onChange={(value) => {
                  if (typeof value === "number") setAchievements(value);
                }}
              />
            )}
            {method === "dx_rating" && (
              <NumberInput
                variant="filled"
                label="DX Rating"
                min={0}
                allowDecimal={false}
                value={deluxeRating}
                onChange={(value) => {
                  if (typeof value === "number") setDeluxeRating(value);
                }}
              />
            )}
            {supportsAllPerfectBonus && (
              <Switch
                label="ALL PERFECT (+1)"
                description="仅 100.5000% 及以上达成率生效"
                disabled={isAchievementsBelowAp}
                checked={allPerfect && !isAchievementsBelowAp}
                onChange={(event) => setAllPerfect(event.currentTarget.checked)}
              />
            )}
            <ScrollArea h={300}>
              <Table stickyHeader horizontalSpacing={0} layout="fixed">
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th w={10}>达成率</Table.Th>
                    <Table.Th w={5}>定数</Table.Th>
                    <Table.Th w={10}>DX Rating</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {rows.map((row, index) => {
                    if (row.achievements === 0) return null;
                    return (
                      <Table.Tr key={index}>
                        <Table.Td>{row.achievements.toFixed(4)}%</Table.Td>
                        <Table.Td>{row.levelValue.toFixed(1)}</Table.Td>
                        {method !== "dx_rating" && rows[index + 1] ? (
                          <Table.Td
                            className={classes.changeLabel}
                            fw={500}
                            data-label={`+ ${parseInt(row.deluxeRating.toString()) - parseInt(rows[index + 1].deluxeRating.toString())}`}
                          >
                            {parseInt(row.deluxeRating.toString())}
                            <Text span c="gray" size="sm">
                              .{row.deluxeRating.toFixed(2).split(".")[1]}
                            </Text>
                          </Table.Td>
                        ) : (
                          <Table.Td fw={500}>
                            {parseInt(row.deluxeRating.toString())}
                            <Text span c="gray" size="sm">
                              .{row.deluxeRating.toFixed(2).split(".")[1]}
                            </Text>
                          </Table.Td>
                        )}
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </ScrollArea>
          </Stack>
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
};
