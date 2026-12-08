import { christmasTheme } from "./christmas/index.ts";
import type { Theme } from "./types.ts";

export const THEMES = {
  christmas: christmasTheme,
} satisfies Record<string, Theme>;

export type ThemeId = keyof typeof THEMES;
