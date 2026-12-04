import { MaimaiDifficultyProps, MaimaiNoteCounts } from "@/utils/api/song/maimai.ts";
import {
  Box,
  Center,
  Group,
  keys,
  Loader,
  SegmentedControl,
  Select,
  Space,
  Table,
  Text,
} from "@mantine/core";
import { useState } from "react";
import useSongListStore from "@/hooks/useSongListStore.ts";
import { useShallow } from "zustand/react/shallow";
import { useWindowSize } from "react-use";

type NotesType = "tap" | "hold" | "slide" | "touch" | "break";

// 基础权重
const basic = {
  perfect: {
    tap: 1,
    hold: 2,
    slide: 3,
    touch: 1,
    break: 5,
  },
  great: {
    tap: 0.8,
    hold: 1.6,
    slide: 2.4,
    touch: 0.8,
    break: [4, 3, 2.5],
  },
  good: {
    tap: 0.5,
    hold: 1,
    slide: 1.5,
    touch: 0.5,
    break: 2,
  },
  miss: {
    tap: 0,
    hold: 0,
    slide: 0,
    touch: 0,
    break: 0,
  },
};

// 绝赞权重
const break_bonus = {
  critical_perfect: 1,
  perfect: [0.75, 0.5],
  great: 0.4,
  good: 0.3,
  miss: 0,
};

function weightedTotal(notes: MaimaiNoteCounts) {
  return notes.tap + notes.touch + 2 * notes.hold + 3 * notes.slide + 5 * notes.break;
}

const ChartNotes = ({
  difficulty,
  side,
}: {
  difficulty: MaimaiDifficultyProps;
  side: "left" | "right";
}) => {
  const { width } = useWindowSize();
  const [mode, setMode] = useState("maximum");
  const { is_buddy: isBuddy, notes } = difficulty;
  const counts = isBuddy ? notes?.[side] : notes;
  const partner = isBuddy ? notes?.[side === "left" ? "right" : "left"] : undefined;

  if (!counts || (isBuddy && !partner))
    return (
      <Center mt="xs" mb="md">
        <Loader role="status" aria-label="正在加载谱面物量" />
      </Center>
    );

  const scale = isBuddy ? 2 : 1;
  const baseUnit = (100 * scale) / (weightedTotal(counts) + (partner ? weightedTotal(partner) : 0));
  const breakCount = counts.break + (partner?.break ?? 0);
  const bonusUnit = breakCount ? scale / breakCount : 0;

  function formatJudgment(note: NotesType, weight: number, bonus = 0) {
    const base = mode === "earned" ? weight : weight - basic.perfect[note];
    const extra =
      note === "break" && mode === "maximum" ? bonus - break_bonus.critical_perfect : bonus;
    return `${(base * baseUnit + extra * bonusUnit).toFixed(4)}%`;
  }

  const rows = keys(counts).map((note) => (
    <Table.Tr key={note}>
      <Table.Td>{note.toUpperCase()}</Table.Td>
      <Table.Td>{note === "touch" && !counts.touch ? "-" : counts[note]}</Table.Td>
      {keys(basic).map((judgment) => {
        if (
          note === "total" ||
          (note === "touch" && !counts.touch) ||
          (note === "break" && !breakCount)
        )
          return <Table.Td key={judgment}>-</Table.Td>;
        if (note === "break" && judgment === "perfect") {
          return (
            <Table.Td key={judgment}>
              <Text size="sm" c="yellow">
                {formatJudgment(note, basic.perfect.break, break_bonus.critical_perfect)}
              </Text>
              {break_bonus.perfect.map((bonus) => (
                <div key={bonus}>{formatJudgment(note, basic.perfect.break, bonus)}</div>
              ))}
            </Table.Td>
          );
        }
        if (note === "break" && judgment === "great") {
          return (
            <Table.Td key={judgment}>
              {basic.great.break.map((weight) => (
                <div key={weight}>{formatJudgment(note, weight, break_bonus.great)}</div>
              ))}
            </Table.Td>
          );
        }
        const weight = basic[judgment][note] as number;
        const bonus = note === "break" && judgment === "good" ? break_bonus.good : 0;
        return <Table.Td key={judgment}>{formatJudgment(note, weight, bonus)}</Table.Td>;
      })}
    </Table.Tr>
  ));

  return (
    <Table.ScrollContainer minWidth={400} maw={width - 32}>
      <Table mb={-12} horizontalSpacing={0} layout="fixed">
        <Table.Thead>
          <Table.Tr>
            <Table.Th w={8} p={0}>
              <Select
                variant="unstyled"
                size="xs"
                w={56}
                data={[
                  { value: "earned", label: "0+" },
                  { value: "base", label: `${100 * scale}-` },
                  { value: "maximum", label: `${101 * scale}-` },
                ]}
                value={mode}
                onChange={(value) => value && setMode(value)}
                withCheckIcon={false}
                comboboxProps={{
                  shadow: "md",
                  transitionProps: { transition: "fade", duration: 100, timingFunction: "ease" },
                }}
              />
            </Table.Th>
            <Table.Th w={6}>物量</Table.Th>
            <Table.Th w={10} c="orange">
              PERFECT
            </Table.Th>
            <Table.Th w={10} c="pink">
              GREAT
            </Table.Th>
            <Table.Th w={10} c="green">
              GOOD
            </Table.Th>
            <Table.Th w={10} c="gray">
              MISS
            </Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>{rows}</Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
};

export const MaimaiChart = ({ difficulty }: { difficulty: MaimaiDifficultyProps }) => {
  const { versions } = useSongListStore(
    useShallow((state) => ({ versions: state.maimai.versions })),
  );
  const [side, setSide] = useState<"left" | "right">("left");

  if (!difficulty) return;

  return (
    <>
      <Group>
        {difficulty.note_designer && (
          <Box mr={12}>
            <Text fz="xs" c="gray">
              谱师
            </Text>
            <Text fz="sm">{difficulty.note_designer}</Text>
          </Box>
        )}
        <Box mr={12}>
          <Text fz="xs" c="gray">
            版本
          </Text>
          <Text fz="sm">
            {versions
              .slice()
              .reverse()
              .find((version) => difficulty.version >= version.version)?.title || "未知"}
          </Text>
        </Box>
      </Group>
      <Space h="xs" />
      {difficulty.is_buddy && (
        <>
          <Center>
            <SegmentedControl
              size="xs"
              data={[
                {
                  value: "left",
                  label: "1P 谱面",
                },
                {
                  value: "right",
                  label: "2P 谱面",
                },
              ]}
              value={side}
              onChange={(value) => setSide(value as "left" | "right")}
            />
          </Center>
          <Space h={4} />
        </>
      )}
      <ChartNotes difficulty={difficulty} side={side} />
      <Space h={4} />
      <Text fz="xs" c="dimmed">
        ※ 该表格代表每个 Note 不同判定在达成率中所占的比例，结果仅供参考。
      </Text>
    </>
  );
};
