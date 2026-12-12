import React from "react";
import { Box, Flex, Indicator } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";

const PRESETS = {
  md: {
    iconSize: 14,
    gap: 2,
    indicatorSize: 18,
    offset: 12,
    boxShadow: "inset 0 -80px 30px -50px var(--mantine-color-red-7)",
  },
  sm: {
    iconSize: 10,
    gap: 1,
    indicatorSize: 14,
    offset: 9,
    boxShadow: "inset 0 -48px 18px -30px var(--mantine-color-red-7)",
  },
} as const;

export const SongDisabledIndicator = ({
  disabled,
  size = "md",
  children,
}: {
  disabled?: boolean;
  size?: keyof typeof PRESETS;
  children: React.ReactElement;
}) => {
  if (!disabled) {
    return children;
  }
  const preset = PRESETS[size];
  return (
    <Indicator
      color="none"
      position="bottom-center"
      label={
        <Flex align="center" gap={preset.gap} style={{ whiteSpace: "nowrap" }}>
          <IconTrash size={preset.iconSize} />
          被移除
        </Flex>
      }
      size={preset.indicatorSize}
      offset={preset.offset}
      zIndex={2}
      style={{ flexShrink: 0 }}
      styles={
        size === "sm" ? { indicator: { paddingInline: 0, fontSize: 10, lineHeight: 1 } } : undefined
      }
      disabled={!disabled}
    >
      <Box
        w="100%"
        h="100%"
        style={{
          position: "absolute",
          zIndex: 1,
          borderRadius: "var(--mantine-radius-md)",
          boxShadow: preset.boxShadow,
          pointerEvents: "none",
        }}
      />
      {children}
    </Indicator>
  );
};
