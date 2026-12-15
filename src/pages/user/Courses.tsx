import { Center, Loader } from "@mantine/core";
import { IconTrophy } from "@tabler/icons-react";
import { parseAsString, useQueryStates } from "nuqs";
import { useEffect } from "react";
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
              children: <CourseTimeline game={game} courses={courses} />,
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
