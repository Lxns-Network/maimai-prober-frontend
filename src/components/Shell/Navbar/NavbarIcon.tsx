import type { Icon, TablerIconsProps } from "@tabler/icons-react";
import { THEMES } from "@/themes/index.ts";
import useActiveTheme from "@/hooks/useActiveTheme.ts";

interface NavbarIconProps extends TablerIconsProps {
  icon: Icon;
}

export function NavbarIcon({ icon: BaseIcon, stroke = 1.5, ...props }: NavbarIconProps) {
  const theme = useActiveTheme();
  const IconComponent = (theme && THEMES[theme].navbarIcons?.get(BaseIcon)) || BaseIcon;
  return <IconComponent stroke={stroke} {...props} />;
}
