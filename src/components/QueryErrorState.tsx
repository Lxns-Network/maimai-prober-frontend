import { Button } from "@mantine/core";
import { IconAlertCircle, IconRefresh } from "@tabler/icons-react";
import { EmptyState, EmptyStateProps } from "./EmptyState.tsx";

interface QueryErrorStateProps extends Omit<EmptyStateProps, "icon" | "children"> {
  onRetry?: () => void;
  iconSize?: number;
}

export function QueryErrorState({
  title = "加载失败",
  description,
  onRetry,
  iconSize = 64,
  ...others
}: QueryErrorStateProps) {
  return (
    <EmptyState
      icon={<IconAlertCircle size={iconSize} stroke={1.5} />}
      title={title}
      description={description}
      {...others}
    >
      {onRetry && (
        <Button
          mt="md"
          size="xs"
          variant="light"
          leftSection={<IconRefresh size={14} />}
          onClick={onRetry}
        >
          重试
        </Button>
      )}
    </EmptyState>
  );
}
