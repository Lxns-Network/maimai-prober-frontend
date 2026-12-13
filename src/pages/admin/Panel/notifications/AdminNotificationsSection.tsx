import { QueryErrorState } from "@/components/QueryErrorState";
import { useState } from "react";
import {
  Accordion,
  ActionIcon,
  Badge,
  Button,
  Flex,
  Group,
  Loader,
  Stack,
  Text,
  Tooltip,
  Typography,
  VisuallyHidden,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconBellOff,
  IconCalendarDue,
  IconCalendarUp,
  IconEdit,
  IconEyeCheck,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import dayjs from "dayjs";
import { useAdminNotifications } from "@/hooks/queries/useAdminNotifications.ts";
import { useDeleteNotification } from "@/hooks/mutations/useAdminNotificationMutations.ts";
import { EmptyState } from "@/components/EmptyState.tsx";
import { PublishNotificationModal } from "@/components/Notifications/PublishNotificationModal.tsx";
import { NotificationTypeIcon } from "@/components/Notifications/NotificationTypeIcon.tsx";
import { ResponsivePagination } from "@/components/ResponsivePagination.tsx";
import { openConfirmModal, openRetryModal } from "@/utils/modal.tsx";
import { AdminBroadcast } from "@/types/notification";

const PAGE_SIZE = 10;

const audienceLabel: Record<string, string> = {
  all: "全体",
  permission: "指定角色",
  users: "指定用户",
};

const isExpired = (b: AdminBroadcast) => !!b.expire_time && new Date(b.expire_time) < new Date();

export function AdminNotificationsSection() {
  const { broadcasts, isLoading, error, refetch } = useAdminNotifications();
  const { mutate: remove } = useDeleteNotification();
  const [opened, { open, close }] = useDisclosure(false);
  const [editing, setEditing] = useState<AdminBroadcast | undefined>(undefined);
  const [page, setPage] = useState(1);

  const totalPages = Math.ceil(broadcasts.length / PAGE_SIZE);
  const pageItems = broadcasts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleDelete = (b: AdminBroadcast) =>
    openConfirmModal(
      "删除通知",
      "确定要删除这条通知吗？将永久删除，不可恢复。",
      () =>
        remove(b.id, {
          onError: (err) => openRetryModal("删除失败", `${err}`, () => handleDelete(b)),
        }),
      { confirmProps: { color: "red" } },
    );

  return (
    <Stack>
      <PublishNotificationModal
        opened={opened}
        onClose={() => {
          close();
          setEditing(undefined);
        }}
        editing={editing}
      />

      <Group justify="flex-end">
        <Button
          leftSection={<IconPlus size={16} />}
          onClick={() => {
            setEditing(undefined);
            open();
          }}
        >
          发送通知
        </Button>
      </Group>

      {isLoading && (
        <Group justify="center">
          <Loader />
        </Group>
      )}

      {!isLoading &&
        broadcasts.length === 0 &&
        (error ? (
          <QueryErrorState title="通知加载失败" description={error} onRetry={refetch} />
        ) : (
          <EmptyState icon={IconBellOff} title="暂无通知" />
        ))}

      <Accordion variant="contained">
        {pageItems.map((b) => (
          <Accordion.Item key={b.id} value={String(b.id)}>
            <Accordion.Control icon={<NotificationTypeIcon type={b.type} level={b.level} />}>
              <Flex rowGap={4} columnGap="xs" align="center" wrap="wrap">
                <Text
                  fw={600}
                  c={isExpired(b) ? "dimmed" : undefined}
                  td={isExpired(b) ? "line-through" : undefined}
                >
                  {b.title}
                </Text>
                <Group gap="xs">
                  <Badge variant="light" color="gray">
                    {audienceLabel[b.audience_type]}
                  </Badge>
                  {b.persistent && (
                    <Badge variant="light" color="blue">
                      常驻
                    </Badge>
                  )}
                </Group>
              </Flex>
              <Group gap="xs" mt={4}>
                <Tooltip label="已阅读人数" position="top" withArrow>
                  <Group gap={4} wrap="nowrap">
                    <IconEyeCheck
                      aria-hidden="true"
                      size={14}
                      style={{ color: "var(--mantine-color-dimmed)" }}
                    />
                    <Text c="dimmed" size="xs">
                      <VisuallyHidden>已阅读人数：</VisuallyHidden>
                      {b.read_count ?? 0}
                    </Text>
                  </Group>
                </Tooltip>
                <Tooltip label="发布时间" position="top" withArrow>
                  <Group gap={4} wrap="nowrap">
                    <IconCalendarUp
                      aria-hidden="true"
                      size={14}
                      style={{ color: "var(--mantine-color-dimmed)" }}
                    />
                    <Text c="dimmed" size="xs">
                      <VisuallyHidden>发布时间：</VisuallyHidden>
                      {dayjs(b.create_time).format("YYYY-MM-DD HH:mm")}
                    </Text>
                  </Group>
                </Tooltip>
                {b.expire_time && (
                  <Tooltip label="过期时间" position="top" withArrow>
                    <Group gap={4} wrap="nowrap">
                      <IconCalendarDue
                        aria-hidden="true"
                        size={14}
                        style={{ color: "var(--mantine-color-dimmed)" }}
                      />
                      <Text c="dimmed" size="xs">
                        <VisuallyHidden>过期时间：</VisuallyHidden>
                        {dayjs(b.expire_time).format("YYYY-MM-DD HH:mm")}
                      </Text>
                    </Group>
                  </Tooltip>
                )}
              </Group>
            </Accordion.Control>
            <Accordion.Panel>
              <Typography>
                <Markdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
                  {b.content}
                </Markdown>
              </Typography>
              <Group justify="flex-end" mt="sm" gap="xs">
                <Tooltip label="编辑" position="top" withArrow>
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    onClick={() => {
                      setEditing(b);
                      open();
                    }}
                  >
                    <IconEdit size={18} />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label="删除" position="top" withArrow>
                  <ActionIcon variant="subtle" color="red" onClick={() => handleDelete(b)}>
                    <IconTrash size={18} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion>

      {totalPages > 1 && (
        <Group justify="center">
          <ResponsivePagination total={totalPages} value={page} onChange={setPage} />
        </Group>
      )}
    </Stack>
  );
}
