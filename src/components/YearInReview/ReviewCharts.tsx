import { BarChart, DonutChart } from "@mantine/charts";
import { Box, Center, Group, Paper, Stack, Text, UnstyledButton } from "@mantine/core";
import {
  useElementSize,
  useClickOutside,
  useInViewport,
  useMergedRef,
  useReducedMotion,
} from "@mantine/hooks";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatShare } from "@/utils/yearInReview";
import classes from "./ReviewCharts.module.css";

interface ChartItem {
  name: string;
  value: number;
  color: string;
  detail?: string;
  label?: string;
}

export function ReviewRing({
  items,
  versions = false,
  label = versions ? "上传谱面版本" : "曲目类型偏好",
  unit = "条",
  minHeight = 260,
}: {
  items: ChartItem[];
  versions?: boolean;
  label?: string;
  unit?: string;
  minHeight?: number;
}) {
  const { ref: viewportRef, inViewport } = useInViewport<HTMLDivElement>();
  const { ref: sizeRef, width } = useElementSize<HTMLDivElement>();
  const compact = width > 0 && width < 325;
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState<number>();
  const outsideRef = useClickOutside(() => setPinned(undefined));
  const ref = useMergedRef(viewportRef, sizeRef, outsideRef);
  const paused = !inViewport || reducedMotion || hovered || focused || pinned !== undefined;
  const current = pinned ?? index;
  const active = items[current];
  const total = items.reduce((sum, item) => sum + item.value, 0);

  useEffect(() => {
    if (paused || items.length < 2) return;
    const timer = window.setTimeout(() => setIndex((index + 1) % items.length), 2000);
    return () => window.clearTimeout(timer);
  }, [paused, items.length, index]);

  const select = useCallback((i: number) => {
    setIndex(i);
    setPinned((previous) => (previous === i ? undefined : i));
  }, []);

  // Recharts 在数据变化时重建扇区，切换高亮时只更新外层的透明度变量。
  const chart = useMemo(
    () => (
      <DonutChart
        data={items.map((item, i) => ({
          ...item,
          opacity: `var(--ring-segment-${i}, 0.55)`,
        }))}
        withLabels={versions}
        startAngle={90}
        endAngle={-270}
        valueFormatter={(value) =>
          value * 100 < total ? "<1%" : Math.round((value * 100) / total) + "%"
        }
        withTooltip={false}
        accessibilityLayer={false}
        pieProps={{
          isAnimationActive: false,
          rootTabIndex: -1,
          onMouseEnter: (_, i) => setIndex(i),
          onClick: (_, i) => select(i),
        }}
        cellProps={{ className: classes.fade, cursor: "pointer" }}
      />
    ),
    [items, versions, total, select],
  );

  return (
    <Group
      ref={ref}
      className={classes.ring}
      mod={{ paused }}
      w="100%"
      wrap={compact ? "wrap" : "nowrap"}
      justify="center"
      mih={versions ? undefined : minHeight}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      onKeyDown={(event) => {
        if (event.key === "Escape") setPinned(undefined);
      }}
    >
      <Center
        pos="relative"
        role="slider"
        style={{ [`--ring-segment-${current}`]: 1 }}
        tabIndex={0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={items.length}
        aria-valuenow={current + 1}
        aria-valuetext={active.name + "，" + active.value + " " + unit}
        onKeyDown={(event) => {
          const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
          if (step) {
            event.preventDefault();
            setFocused(true);
            setPinned(undefined);
            setIndex((current + step + items.length) % items.length);
          }
        }}
      >
        {chart}
        {items.map((item, i) => (
          <Stack
            key={item.name}
            className={classes.fade}
            inert={i !== current}
            pos="absolute"
            gap={2}
            align="center"
            ta="center"
            w={102}
            style={{ pointerEvents: "none" }}
          >
            <Text size="xs" fw={600} lh={1.2}>
              {item.name.replace(" 谱面", "")}
            </Text>
            <Text fz={17} fw={800}>
              {item.value.toLocaleString()} {unit}
            </Text>
            <Text size="sm" c="dimmed">
              {formatShare(item.value, total)}
            </Text>
          </Stack>
        ))}
      </Center>
      {!versions && (
        <Stack gap={4} mt="xs" flex={compact ? "1 1 100%" : 1} miw={0}>
          {items.map((item, i) => (
            <UnstyledButton
              key={item.name}
              aria-pressed={i === pinned}
              onClick={() => select(i)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setIndex(i);
              }}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) {
                  setPinned(undefined);
                  setIndex(i);
                }
              }}
            >
              <Group
                className={classes.fade}
                gap="xs"
                wrap="nowrap"
                mih={32}
                opacity={current !== i ? 0.6 : 1}
              >
                <Box w={16} h={16} bg={item.color} style={{ borderRadius: 4, flexShrink: 0 }} />
                <Text size="sm" flex={1} fw={current === i ? 700 : 400}>
                  {item.name}
                </Text>
                <Text size="sm" ta="right" c="dimmed">
                  {item.value.toLocaleString()}
                </Text>
                {compact && (
                  <Text size="xs" ta="right" w={44} c="dimmed">
                    {formatShare(item.value, total)}
                  </Text>
                )}
              </Group>
            </UnstyledButton>
          ))}
        </Stack>
      )}
    </Group>
  );
}

export function ReviewBars({ items }: { items: ChartItem[] }) {
  const { ref, width } = useElementSize();
  const split = !!items[0]?.label;
  const narrow = width > 0 && (width - 34) / items.length < 20 && !split;
  return (
    <Box w="100%" ref={ref} mt="md">
      <BarChart
        h={narrow ? items.length * 27 + 30 : 240}
        data={items}
        dataKey="name"
        series={[{ name: "value", label: "上传量" }]}
        orientation={narrow ? "vertical" : "horizontal"}
        yAxisProps={{
          width: width < 360 ? 36 : 50,
          interval: narrow ? 0 : undefined,
          tick: { fontSize: 11 },
          allowDecimals: false,
        }}
        xAxisProps={
          narrow
            ? { allowDecimals: false }
            : {
                interval: 0,
                height: split ? 42 : 30,
                tick: ({ x, y, index }) => (
                  <text
                    x={x}
                    y={y}
                    fill="currentColor"
                    fontSize={width < 360 ? 11 : 12}
                    textAnchor="middle"
                  >
                    {(items[index].label ?? items[index].name).split("\n").map((line, i) => (
                      <tspan key={i} x={x} dy={i ? 14 : 16}>
                        {line}
                      </tspan>
                    ))}
                  </text>
                ),
              }
        }
        tooltipProps={{
          content: ({ payload }) => {
            const item: ChartItem | undefined = payload?.[0]?.payload;
            if (!item) return null;
            return (
              <Paper withBorder radius="sm" shadow="md" px="sm" py="xs">
                <Group gap="xs">
                  <Box w={10} h={10} bg={item.color} style={{ borderRadius: "50%" }} />
                  <Text size="sm">
                    {item.name} · {item.value.toLocaleString()} 条
                  </Text>
                </Group>
                {item.detail && (
                  <Text size="xs" c="dimmed">
                    {item.detail}
                  </Text>
                )}
              </Paper>
            );
          },
        }}
      />
    </Box>
  );
}
