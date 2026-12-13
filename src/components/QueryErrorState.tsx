import { Alert, Button, Stack, Text } from "@mantine/core";
import { IconAlertCircle, IconRefresh } from "@tabler/icons-react";
import { getQueryErrorMessage } from "@/utils/errors";

interface QueryErrorStateProps {
  title: string;
  description: string | Error;
  onRetry?: () => void;
}

export function QueryErrorState({ title, description, onRetry }: QueryErrorStateProps) {
  return (
    <Alert
      variant="light"
      color="red"
      radius="md"
      w="100%"
      icon={<IconAlertCircle />}
      title={title}
    >
      <Stack gap="sm" align="flex-start">
        <Text size="sm">
          {typeof description === "string" ? description : getQueryErrorMessage(description)}
        </Text>
        {onRetry && (
          <Button
            size="xs"
            variant="outline"
            color="red"
            leftSection={<IconRefresh size={14} />}
            onClick={() => onRetry()}
          >
            重试
          </Button>
        )}
      </Stack>
    </Alert>
  );
}
