import type { Icon, TablerIconsProps } from "@tabler/icons-react";

/** `paths` 须按 24×24 视口编写。 */
export function createTablerIcon(paths: readonly string[]): Icon {
  return function TablerPathIcon({
    color = "currentColor",
    size = 24,
    stroke = 2,
    className,
    ...props
  }: TablerIconsProps) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className ? `tabler-icon ${className}` : "tabler-icon"}
        {...props}
      >
        {paths.map((pathData) => (
          <path key={pathData} d={pathData} />
        ))}
      </svg>
    );
  };
}
