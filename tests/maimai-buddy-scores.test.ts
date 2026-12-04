import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MantineProvider } from "@mantine/core";
import { expect, it } from "vitest";
import { MaimaiChart } from "@/components/Scores/maimai/Chart";
import { MaimaiScoreHistory } from "@/components/Scores/maimai/ScoreHistory";
import type { MaimaiDifficultyProps } from "@/utils/api/song/maimai";
import type { MaimaiScoreProps } from "@/types/score";

const buddy = {
  type: "utage",
  difficulty: 0,
  level: "12?",
  level_value: 12,
  note_designer: "",
  version: 0,
  kanji: "協",
  description: "",
  is_buddy: true,
} satisfies MaimaiDifficultyProps;

function renderChart(difficulty: MaimaiDifficultyProps) {
  return renderToStaticMarkup(
    createElement(MantineProvider, null, createElement(MaimaiChart, { difficulty })),
  );
}

it("renders the BUDDY list entry while the full note counts are loading", () => {
  expect(renderChart(buddy)).toContain("正在加载谱面物量");
});

it("uses both weighted note counts and both BREAK counts for each team's judgment", () => {
  const left = { total: 5, tap: 4, hold: 0, slide: 0, touch: 0, break: 1 };
  const right = { total: 4, tap: 0, hold: 3, slide: 0, touch: 0, break: 1 };
  const markup = renderChart({ ...buddy, notes: { left, right } });
  expect(markup).toContain("202-");
  expect(markup).toContain("-10.0000%");
  expect(markup).toContain("-51.0000%");
  const single = renderChart({ ...buddy, is_buddy: false, notes: left });
  expect(single).toContain("101-");
  expect(single).toContain("-11.1111%");
});

it("filters BUDDY records using the doubled threshold, including an exact match", () => {
  const scores = [198, 201, 202].map((achievements) => ({ achievements }) as MaimaiScoreProps);
  const render = (isBuddy: boolean) =>
    renderToStaticMarkup(
      createElement(
        MantineProvider,
        null,
        createElement(MaimaiScoreHistory, { scores, minAchievements: 100.5, isBuddy }),
      ),
    );
  expect(render(true)).toContain("过滤了 1 条达成率低于 201% 的成绩");
  expect(render(false)).not.toContain("过滤了");
});
