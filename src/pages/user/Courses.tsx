import { Card, Center, Group, Loader, Stack, Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconTrophy } from "@tabler/icons-react";
import { parseAsString, useQueryStates } from "nuqs";
import { useEffect } from "react";
import { ChunithmClassEmblem } from "@/components/ChunithmClassEmblem";
import { CourseTimeline } from "@/components/Courses/CourseTimeline";
import { EmptyState } from "@/components/EmptyState";
import { Page } from "@/components/Page/Page";
import { QueryErrorState } from "@/components/QueryErrorState";
import { type Course, useCourses } from "@/hooks/queries/useCourses";
import useGame from "@/hooks/useGame";
import { parseAsGame } from "@/utils/gameQuery";

const courseQuery = { game: parseAsGame, tab: parseAsString };
const categoryIds: Record<string, string> = {
  段位认定: "normal",
  真段位认定: "shin",
  随机段位认定: "random",
  "CLASS ∞": "class-infinity",
};

const classEmblemIds: Record<string, number> = {
  "CLASS Ⅰ": 1,
  "CLASS Ⅱ": 2,
  "CLASS Ⅲ": 3,
  "CLASS Ⅳ": 4,
  "CLASS Ⅴ": 5,
  "CLASS ∞": 6,
};

function ClassRewards({ category, count }: { category: string; count: number }) {
  const compact = useMediaQuery("(max-width: 24rem)", undefined, {
    getInitialValueInEffect: false,
  });
  const medal = classEmblemIds[category];
  if (!medal) return null;

  return (
    <Card withBorder radius="md" p="sm">
      <Group justify="space-around" wrap="nowrap" gap="xs">
        {[
          { base: 0, name: "勋章", condition: "通关任意 1 组" },
          { base: medal, name: "缎带", condition: `通关全部 ${count} 组` },
        ].map(({ base, name, condition }) => (
          <Group key={name} gap={compact ? 6 : "xs"} wrap="nowrap">
            <ChunithmClassEmblem base={base} medal={medal} compact={compact} />
            <Stack gap={0}>
              <Text size="sm" fw={600}>
                {name}
              </Text>
              <Text size="xs" c="dimmed">
                {condition}
              </Text>
            </Stack>
          </Group>
        ))}
      </Group>
    </Card>
  );
}

export default function Courses() {
  const [game] = useGame({ getInitialValueInEffect: false });
  const [query, setQuery] = useQueryStates(courseQuery);
  const { data, error, refetch, isPending } = useCourses(game);

  useEffect(() => {
    if (query.game && query.game !== game) void setQuery({ game, tab: null });
    else if (query.tab && !query.game) void setQuery({ game });
  }, [game, query.game, query.tab, setQuery]);

  const groups = new Map<string, Course[]>();
  for (const course of data?.courses ?? []) {
    const group = groups.get(course.category);
    if (group) group.push(course);
    else groups.set(course.category, [course]);
  }

  return (
    <Page
      meta={{
        title: "段位查询",
        description: "查询「舞萌 DX」与「中二节奏」的段位曲目",
      }}
      tabs={
        groups.size
          ? Array.from(groups, ([name, courses]) => ({
              id: categoryIds[name] ?? name.normalize("NFKC").toLowerCase().replace(" ", "-"),
              name,
              children: (
                <Stack gap="md">
                  {game === "chunithm" && <ClassRewards category={name} count={courses.length} />}
                  <CourseTimeline game={game} courses={courses} />
                </Stack>
              ),
            }))
          : undefined
      }
    >
      {isPending ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : !data ? (
        <QueryErrorState title="段位加载失败" description={error} onRetry={refetch} />
      ) : !groups.size ? (
        <EmptyState icon={IconTrophy} title="暂无段位曲目" />
      ) : null}
    </Page>
  );
}
