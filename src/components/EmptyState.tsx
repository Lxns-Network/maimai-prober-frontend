import { isValidElement, type ReactElement, type ReactNode } from "react";
import { Flex, type FlexProps, Text } from "@mantine/core";
import type { Icon } from "@tabler/icons-react";

export interface EmptyStateProps extends Omit<FlexProps, "title"> {
  icon: Icon | ReactElement;
  iconSize?: number;
  title: ReactNode;
  children?: ReactNode;
}

export function EmptyState({
  icon: StateIcon,
  iconSize = 64,
  title,
  children,
  ...others
}: EmptyStateProps) {
  return (
    <Flex gap="xs" align="center" direction="column" c="dimmed" py="xl" {...others}>
      {isValidElement(StateIcon) ? (
        StateIcon
      ) : (
        <StateIcon size={iconSize} stroke={1.5} aria-hidden="true" />
      )}
      <Text fz="sm" ta="center">
        {title}
      </Text>
      {children}
    </Flex>
  );
}
