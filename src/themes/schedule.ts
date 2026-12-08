import type { ThemeId } from "./index.ts";

/** 1 起始的公历月日。 */
export type MonthDay = readonly [month: number, day: number];

export interface ThemeSchedule<T extends string = ThemeId> {
  readonly id: T;
  matches(date: Date): boolean;
}

/** 构造按本地日期判定的公历月日闭区间（含首尾）；起始晚于结束时按跨年处理。 */
export function inMonthDayRange(start: MonthDay, end: MonthDay): (date: Date) => boolean {
  const startValue = start[0] * 100 + start[1];
  const endValue = end[0] * 100 + end[1];

  return (date: Date) => {
    const current = (date.getMonth() + 1) * 100 + date.getDate();

    if (startValue <= endValue) {
      return current >= startValue && current <= endValue;
    }

    return current >= startValue || current <= endValue;
  };
}

/** 按优先级排列的主题生效计划表，区间重叠时先匹配者生效。 */
export const THEME_SCHEDULES: readonly ThemeSchedule[] = [
  {
    id: "christmas",
    matches: inMonthDayRange([12, 20], [1, 3]),
  },
];

export function resolveTheme<T extends string>(
  now: Date,
  schedules: readonly ThemeSchedule<T>[],
): T | null {
  return schedules.find((schedule) => schedule.matches(now))?.id ?? null;
}

export function getActiveTheme(now: Date = new Date()): ThemeId | null {
  return resolveTheme(now, THEME_SCHEDULES);
}
