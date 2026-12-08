import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IconBell, IconHome, IconSettings2 } from "@tabler/icons-react";
import { HeaderEffect } from "@/components/Shell/Header/HeaderEffect.tsx";
import { NavbarIcon } from "@/components/Shell/Navbar/NavbarIcon.tsx";
import { THEMES, type ThemeId } from "@/themes/index.ts";
import {
  getActiveTheme,
  inMonthDayRange,
  resolveTheme,
  THEME_SCHEDULES,
  type ThemeSchedule,
} from "@/themes/schedule.ts";

const activeThemeOverride = vi.hoisted(() => ({
  value: undefined as ThemeId | null | undefined,
}));

vi.mock("@/hooks/useActiveTheme.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/hooks/useActiveTheme.ts")>();
  return {
    default: () =>
      activeThemeOverride.value === undefined ? original.default() : activeThemeOverride.value,
  };
});

const at = (month: number, day: number) => new Date(2026, month - 1, day, 12);

describe("active theme schedule", () => {
  it("is active from December 20 through January 3", () => {
    expect(getActiveTheme(at(12, 20))).toBe("christmas");
    expect(getActiveTheme(at(12, 25))).toBe("christmas");
    expect(getActiveTheme(at(12, 31))).toBe("christmas");
    expect(getActiveTheme(at(1, 1))).toBe("christmas");
    expect(getActiveTheme(at(1, 3))).toBe("christmas");
  });

  it("is inactive outside the window", () => {
    expect(getActiveTheme(at(12, 19))).toBeNull();
    expect(getActiveTheme(at(12, 6))).toBeNull();
    expect(getActiveTheme(at(1, 4))).toBeNull();
    expect(getActiveTheme(at(2, 14))).toBeNull();
  });

  it("registers a theme for every scheduled entry", () => {
    for (const schedule of THEME_SCHEDULES) {
      expect(THEMES[schedule.id]).toBeDefined();
    }
  });
});

describe("multi-theme resolution", () => {
  it("matches single-day, same-year, and cross-year Gregorian ranges", () => {
    const aprilFools = inMonthDayRange([4, 1], [4, 1]);
    expect(aprilFools(at(3, 31))).toBe(false);
    expect(aprilFools(at(4, 1))).toBe(true);
    expect(aprilFools(at(4, 2))).toBe(false);

    const halloween = inMonthDayRange([10, 28], [11, 2]);
    expect(halloween(at(10, 27))).toBe(false);
    expect(halloween(at(10, 28))).toBe(true);
    expect(halloween(at(10, 31))).toBe(true);
    expect(halloween(at(11, 2))).toBe(true);
    expect(halloween(at(11, 3))).toBe(false);
  });

  it("resolves distinct themes and prefers earlier entries on overlap", () => {
    const schedules: readonly ThemeSchedule<"new-year" | "christmas" | "spring-festival">[] = [
      { id: "new-year", matches: inMonthDayRange([1, 1], [1, 1]) },
      { id: "christmas", matches: inMonthDayRange([12, 20], [1, 3]) },
      {
        id: "spring-festival",
        matches: (date) =>
          date.getFullYear() === 2026 && date.getMonth() === 1 && date.getDate() === 17,
      },
    ];

    expect(resolveTheme(at(12, 25), schedules)).toBe("christmas");
    expect(resolveTheme(at(1, 1), schedules)).toBe("new-year");
    expect(resolveTheme(at(1, 2), schedules)).toBe("christmas");
    expect(resolveTheme(at(2, 17), schedules)).toBe("spring-festival");
    expect(resolveTheme(at(6, 1), schedules)).toBeNull();
  });
});

describe("theme UI slots", () => {
  afterEach(() => {
    activeThemeOverride.value = undefined;
  });

  it("renders header effect only when the active theme provides one", () => {
    expect(renderToStaticMarkup(createElement(HeaderEffect))).toBe("");

    activeThemeOverride.value = "christmas";
    expect(renderToStaticMarkup(createElement(HeaderEffect))).toContain("<canvas");
  });

  it("switches navbar icons between default Tabler icons and theme overrides", () => {
    const baseHome = renderToStaticMarkup(createElement(NavbarIcon, { icon: IconHome }));
    const baseBell = renderToStaticMarkup(createElement(NavbarIcon, { icon: IconBell }));

    activeThemeOverride.value = "christmas";
    const christmasHome = renderToStaticMarkup(createElement(NavbarIcon, { icon: IconHome }));
    const christmasSettings = renderToStaticMarkup(
      createElement(NavbarIcon, { icon: IconSettings2 }),
    );
    const unoverriddenBell = renderToStaticMarkup(createElement(NavbarIcon, { icon: IconBell }));

    expect(christmasHome).not.toBe(baseHome);
    expect(christmasHome).toContain("tabler-icon");
    expect(christmasSettings).toContain("tabler-icon-snowflake");
    expect(unoverriddenBell).toBe(baseBell);
  });
});
