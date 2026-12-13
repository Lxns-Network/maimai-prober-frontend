import { useScoreListQuery } from "@/hooks/useScoreListQuery";
import { Page } from "@/components/Page/Page.tsx";
import { ScoreBestsSection } from "./bests/ScoreBestsSection.tsx";
import { ScoreBackupSection } from "./backup/ScoreBackupSection.tsx";
import { ScoreListSection } from "./list/ScoreListSection.tsx";

export function Scores() {
  const list = useScoreListQuery();
  return (
    <Page
      meta={{
        title: "成绩管理",
        description: "管理你的 maimai DX 查分器账号的成绩",
      }}
      maxWidth={1100}
      tabs={[
        {
          id: "list",
          name: "成绩列表",
          children: <ScoreListSection key={list.game} list={list} />,
        },
        { id: "bests", name: "分数构成", children: <ScoreBestsSection /> },
        { id: "backup", name: "备份成绩", children: <ScoreBackupSection /> },
      ]}
    />
  );
}
