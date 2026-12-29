import type { YearInReviewProps } from "@/pages/public/YearInReview";
import tags from "@/data/tags.json";
import { RadarChart } from "@mantine/charts";
import { useEffect, useMemo, useRef, useState } from "react";
import { useElementSize, useMergedRef, useReducedMotion, useInViewport } from "@mantine/hooks";
import WordCloud from "wordcloud";
import {
  Button,
  Card,
  Timeline,
  Box,
  Center,
  Divider,
  Group,
  Modal,
  Progress,
  Radio,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { formatShare, reviewTags } from "@/utils/yearInReview";
import { IconChartBar, IconMusic, IconTag } from "@tabler/icons-react";
import { ReviewSongLink } from "./ReviewSong";
import classes from "./TagRadarSection.module.css";

const explanations: Record<string, string> = {
  转圈: "沿顺时针或逆时针方向连续击打至少 8 个键。",
  一笔画: "连续衔接多条滑轨，滑动时同时击打下一个星星头。",
  错位: "击打星星头后，先处理其他音符，再回来划星星。",
  水: "体感难度低于标注等级的谱面。",
  诈称谱: "体感难度高于标注等级的谱面。",
  纵连: "同一位置连续快速击打。",
  爆发: "短时间内集中出现高密度音符。",
  跳拍: "重音或击打时机常落在非正拍上。",
  拆弹: "在复杂配置中辨认并准确击打目标音符。",
  体力谱: "长时间维持高强度击打和移动。",
  高物量: "整张谱面的音符总量较大。",
  定拍: "以固定节拍连续击打。",
  大位移: "双手需要在相距较远的位置之间快速移动。",
  绝赞段: "绝赞音符集中出现的段落。",
};

function WordCloudSection({
  tags,
  onSelect,
}: {
  tags: ReturnType<typeof reviewTags>;
  onSelect: (id: number) => void;
}) {
  const { ref, width } = useElementSize<HTMLDivElement>();
  const cloud = useRef<HTMLDivElement>(null);
  const containerRef = useMergedRef(ref, cloud);
  useEffect(() => {
    const container = cloud.current;
    if (!width || !container || !tags.length) return;
    const bindWords = () => {
      container.querySelectorAll("span").forEach((word) => {
        const tag = tags.find((item) => item.name === word.textContent);
        if (!tag) return;
        word.tabIndex = 0;
        word.setAttribute("role", "button");
        word.className = classes.word;
        const select = () => onSelect(tag.id);
        word.onmouseenter = select;
        word.onfocus = select;
        word.onclick = select;
        word.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            select();
          }
        };
      });
    };
    container.addEventListener("wordcloudstop", bindWords);
    WordCloud(container, {
      list: tags.map((tag) => [tag.name, (tag.weight / tags[0].weight) * 100]),
      gridSize: 8,
      backgroundColor: "transparent",
    });
    return () => {
      container.removeEventListener("wordcloudstop", bindWords);
      container.dispatchEvent(new Event("wordcloudstart"));
      container.replaceChildren();
    };
  }, [tags, onSelect, width]);
  return (
    <Box
      id="word-cloud-container"
      ref={containerRef}
      w="100%"
      maw={400}
      mx="auto"
      h={250}
      pos="relative"
    />
  );
}

function RepresentativeSong({ ids, paused }: { ids: number[]; paused: boolean }) {
  const { ref, inViewport } = useInViewport<HTMLDivElement>();
  const reducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState([ids[0]]);
  const current = shown[shown.length - 1];

  useEffect(() => {
    if (paused || !inViewport || reducedMotion || ids.length < 2 || hovered || focused) return;
    const timer = window.setTimeout(() => {
      const round = shown.length === ids.length ? [] : shown;
      const remaining = ids.filter((id) => id !== current && !round.includes(id));
      const next = remaining[Math.floor(Math.random() * remaining.length)];
      setShown([...round, next]);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [ids, shown, current, inViewport, reducedMotion, hovered, focused, paused]);

  return (
    <Box
      ref={ref}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
    >
      <Text fw={500}>代表曲</Text>
      <Box display="grid">
        {ids.map((id) => (
          <div key={id} className={classes.song} inert={id !== current}>
            <ReviewSongLink game="maimai" id={id} />
          </div>
        ))}
      </Box>
    </Box>
  );
}

export const TagRadarSection = ({ data }: { data: YearInReviewProps }) => {
  const all = useMemo(() => reviewTags(data.player_tags), [data.player_tags]);
  const groups = tags.tagGroups.filter((group) => all.some((t) => t.group === group.id));
  const [selected, setSelected] = useState<number>();
  const [showWeights, setShowWeights] = useState(false);
  const active =
    all.find((tag) => tag.id === selected) ?? all.find((tag) => tag.group === groups[0]?.id);
  const songIds = useMemo(() => {
    if (data.year !== 2026 || !active) return [];
    const primary = data.player_tag_songs?.[active.id];
    return primary ? [primary, ...(data.player_tag_alternates?.[active.id] ?? [])] : [];
  }, [active, data]);
  if (!active) return null;
  const group = active.group;
  const members = all.filter((t) => t.group === group);
  const radar = members
    .slice()
    .sort((a, b) => a.id - b.id)
    .slice(0, 6);
  const groupName = (id: number) => groups.find((g) => g.id === id)?.localized_name["zh-Hans"];
  const total = (id: number) =>
    all.filter((t) => t.group === id).reduce((sum, t) => sum + t.weight, 0);
  const relative = (t: typeof active) => formatShare(t.weight, total(t.group));
  const details = (paused: boolean) => (
    <Timeline bulletSize={28} lineWidth={2}>
      <Timeline.Item
        bullet={<IconTag size={16} />}
        title={
          <Group gap="xs" wrap="nowrap">
            <Text fw={700}>{active.name}</Text>
            <Text size="sm" c="dimmed">
              {groupName(active.group)}组权重 {relative(active)}
            </Text>
          </Group>
        }
      >
        <Text size="sm" c="dimmed" mih={{ base: "2lh", sm: "1lh" }}>
          {explanations[active.name] ?? active.description.split("\n")[0]}
        </Text>
      </Timeline.Item>
      {songIds.length > 0 && (
        <Timeline.Item bullet={<IconMusic size={16} />}>
          <RepresentativeSong
            key={[active.id, ...songIds].join("-")}
            ids={songIds}
            paused={paused}
          />
        </Timeline.Item>
      )}
    </Timeline>
  );
  const inspect = (id: number) => ({
    onMouseEnter: () => setSelected(id),
    onFocus: () => setSelected(id),
    onClick: () => setSelected(id),
  });
  return (
    <Stack gap="md">
      <Group justify="center" gap="xs">
        <SegmentedControl
          data={groups.map((g) => ({ value: String(g.id), label: g.localized_name["zh-Hans"] }))}
          value={String(group)}
          onChange={(value) => setSelected(all.find((tag) => tag.group === Number(value))?.id)}
        />
        <Button
          variant="default"
          px="xs"
          leftSection={<IconChartBar size={16} />}
          onClick={() => setShowWeights(true)}
          aria-label="全部标签权重"
          aria-haspopup="dialog"
        >
          标签权重
        </Button>
      </Group>
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <Stack justify="center" gap="sm" mih={300}>
          {members.length < 3 ? (
            <>
              {members.map((tag) => (
                <UnstyledButton key={tag.id} {...inspect(tag.id)} py="xs">
                  <Group justify="space-between" mb={6}>
                    <Text fw={600}>{tag.name}</Text>
                    <Text>{relative(tag)}</Text>
                  </Group>
                  <Progress
                    size="lg"
                    value={(tag.weight / total(group)) * 100}
                    color={active.id === tag.id ? "blue" : "cyan"}
                  />
                </UnstyledButton>
              ))}
              <Group justify="space-between">
                {[0, 25, 50, 75, 100].map((n) => (
                  <Text size="xs" c="dimmed" key={n}>
                    {n}%
                  </Text>
                ))}
              </Group>
            </>
          ) : (
            <RadarChart
              h={300}
              data={radar}
              dataKey="name"
              accessibilityLayer={false}
              series={[{ name: "weight", color: "var(--mantine-primary-color-light-color)" }]}
              polarAngleAxisProps={{
                tick: ({ x, y, payload, textAnchor }) => {
                  const tag = radar.find((t) => t.name === payload.value)!;
                  return (
                    <text
                      x={x}
                      y={y}
                      textAnchor={textAnchor}
                      dominantBaseline="central"
                      fill="currentColor"
                      fontSize={13}
                      fontWeight={tag.id === active.id ? 800 : 500}
                      cursor="pointer"
                      {...inspect(tag.id)}
                    >
                      {tag.name}
                    </text>
                  );
                },
              }}
              radarProps={{
                isAnimationActive: false,
                dot: ({ cx, cy, payload }) => (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={payload.id === active.id ? 4 : 2}
                    fill="var(--mantine-primary-color-filled)"
                    stroke="transparent"
                    strokeWidth={14}
                    role="button"
                    tabIndex={0}
                    cursor="pointer"
                    aria-label={payload.name + " · " + relative(payload)}
                    {...inspect(payload.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelected(payload.id);
                      }
                    }}
                  />
                ),
              }}
            />
          )}
        </Stack>
        <Center>
          <WordCloudSection tags={all} onSelect={setSelected} />
        </Center>
      </SimpleGrid>
      <Card withBorder radius="md" shadow="md" p={{ base: "md", sm: "xl" }}>
        {details(showWeights)}
      </Card>
      <Modal
        title={`全部标签权重（${all.length}）`}
        opened={showWeights}
        onClose={() => setShowWeights(false)}
        closeButtonProps={{ "aria-label": "关闭" }}
        centered
        size="xl"
        xOffset={10}
        yOffset={12}
        classNames={{ content: classes.panel, body: classes.panelBody }}
      >
        <Box className={classes.weights}>
          <Text size="xs" c="dimmed" mb="sm">
            组内占比按谱面定数、单曲 Rating 和全连状态加权计算。
          </Text>
          <Radio.Group value={String(active.id)} onChange={(value) => setSelected(Number(value))}>
            <Stack gap="md">
              {groups.map((g) => (
                <Box key={g.id}>
                  <Text size="sm" fw={700} mb={6}>
                    {groupName(g.id)}
                  </Text>
                  <SimpleGrid minColWidth={116} spacing="xs">
                    {all
                      .filter((tag) => tag.group === g.id)
                      .map((tag) => (
                        <Radio.Card
                          key={tag.id}
                          value={String(tag.id)}
                          className={classes.weight}
                          radius="sm"
                          p="xs"
                          data-autofocus={tag.id === active.id || undefined}
                          tabIndex={tag.id === active.id ? 0 : -1}
                          onFocus={(event) =>
                            event.currentTarget.scrollIntoView({ block: "nearest" })
                          }
                        >
                          <Group justify="space-between" gap={4} wrap="nowrap">
                            <Text size="sm" fw={600}>
                              {tag.name}
                            </Text>
                            <Text size="sm">{relative(tag)}</Text>
                          </Group>
                          <Progress mt={6} size="sm" value={(100 * tag.weight) / total(g.id)} />
                        </Radio.Card>
                      ))}
                  </SimpleGrid>
                </Box>
              ))}
            </Stack>
          </Radio.Group>
        </Box>
        <Divider my="md" className={classes.divider} />
        <Box miw={0}>{details(false)}</Box>
      </Modal>
    </Stack>
  );
};
