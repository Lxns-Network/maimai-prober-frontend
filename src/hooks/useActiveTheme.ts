import { useSyncExternalStore } from "react";
import type { ThemeId } from "@/themes/index.ts";
import { getActiveTheme } from "@/themes/schedule.ts";

const subscribe = () => () => {};
const getSnapshot = () => getActiveTheme();
const getServerSnapshot = (): ThemeId | null => null;

/** SSR 与水合首帧固定返回 `null`，避免预渲染 HTML 与客户端本地日期不一致。 */
export default function useActiveTheme(): ThemeId | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
