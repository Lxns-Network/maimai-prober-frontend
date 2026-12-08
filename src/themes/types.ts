import type { ComponentType } from "react";
import type { Icon } from "@tabler/icons-react";

export interface Theme {
  /** 需自行定位在顶栏内容之后且不拦截交互（如 `z-index: -1; pointer-events: none`）。 */
  readonly HeaderEffect?: ComponentType;
  readonly navbarIcons?: ReadonlyMap<Icon, Icon>;
}
