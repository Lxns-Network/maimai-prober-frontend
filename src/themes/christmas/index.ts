import type { Theme } from "../types.ts";
import { ChristmasSnow } from "./ChristmasSnow.tsx";
import { CHRISTMAS_NAVBAR_ICONS } from "./navbarIcons.ts";

export const christmasTheme: Theme = {
  HeaderEffect: ChristmasSnow,
  navbarIcons: CHRISTMAS_NAVBAR_ICONS,
};
