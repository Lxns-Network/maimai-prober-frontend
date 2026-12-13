import { createSerializer, parseAsString } from "nuqs";

export const chartPositionQuery = {
  difficulty: parseAsString,
  beat: parseAsString,
  t: parseAsString,
};

export const serializeChartPosition = createSerializer(chartPositionQuery);

export function startAtDifficulty(index: number) {
  return { difficulty: String(index), beat: null, t: null };
}
