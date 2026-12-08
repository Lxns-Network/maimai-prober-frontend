import { THEMES } from "@/themes/index.ts";
import useActiveTheme from "@/hooks/useActiveTheme.ts";

export function HeaderEffect() {
  const theme = useActiveTheme();
  if (!theme) return null;
  const Effect = THEMES[theme].HeaderEffect;
  return Effect ? <Effect /> : null;
}
