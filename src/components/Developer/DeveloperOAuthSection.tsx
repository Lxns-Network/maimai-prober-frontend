import { QueryErrorState } from "@/components/QueryErrorState";
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Collapse,
  CopyButton,
  Divider,
  Flex,
  Grid,
  Group,
  Loader,
  Select,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import {
  IconAppsOff,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconChevronUp,
  IconCopy,
  IconEdit,
  IconLink,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useState } from "react";
import { OAuthAppProps } from "@/types/developer";
import { useOAuthApps } from "@/hooks/queries/useOAuthApps.ts";
import { useDeleteOAuthApp } from "@/hooks/mutations/useDeveloperMutations.ts";
import { useDisclosure } from "@mantine/hooks";
import { openConfirmModal, openRetryModal } from "@/utils/modal.tsx";
import { CreateOAuthClientModal } from "@/components/Developer/CreateOAuthClientModal.tsx";
import { EmptyState } from "@/components/EmptyState";
import { OAuthAppName } from "@/components/OAuthAppName.tsx";
import pageClasses from "@/pages/Page.module.css";
import classes from "./DeveloperOAuthSection.module.css";

const MAX_APPS = 5;

const getRedirectUris = (app: OAuthAppProps): string[] =>
  app.redirect_uris?.length ? app.redirect_uris : app.redirect_uri ? [app.redirect_uri] : [];

const TextInputWithCopyButton = ({ label, value }: { label: string; value: string }) => (
  <TextInput
    label={label}
    value={value}
    variant="filled"
    readOnly
    rightSection={
      <CopyButton value={value} timeout={2000}>
        {({ copied, copy }) => (
          <Tooltip label={copied ? "已复制" : "复制"} withArrow position="left">
            <ActionIcon variant="subtle" color={copied ? "teal" : "gray"} onClick={copy}>
              {copied ? <IconCheck size={18} /> : <IconCopy size={18} />}
            </ActionIcon>
          </Tooltip>
        )}
      </CopyButton>
    }
  />
);

const OAuthAppCard = ({
  app,
  authLinks,
  onEdit,
  onDelete,
}: {
  app: OAuthAppProps;
  authLinks: { redirectUri: string; value: string }[];
  onEdit: () => void;
  onDelete: () => void;
}) => {
  const [expanded, setExpanded] = useState(false);
  const redirectUris = getRedirectUris(app);
  const [selectedRedirectUri, setSelectedRedirectUri] = useState(redirectUris[0] ?? "");
  const activeRedirectUri = redirectUris.includes(selectedRedirectUri)
    ? selectedRedirectUri
    : (redirectUris[0] ?? "");
  const activeAuthLink =
    authLinks.find((authLink) => authLink.redirectUri === activeRedirectUri)?.value ?? "";

  return (
    <Card className={classes.appCard} withBorder radius="md" p={0}>
      <Group align="center" gap="md" wrap="nowrap" m="xs">
        <Avatar src={app.logo_url} radius="sm">
          {app.name.charAt(0).toUpperCase()}
        </Avatar>

        <Box flex={1} miw={0}>
          <OAuthAppName name={app.name} verified={app.is_verified} />
          <Flex wrap="wrap" columnGap="md" rowGap={2} mt={2}>
            <Group gap={4} wrap="nowrap" miw={0}>
              <IconLink size={12} style={{ color: "var(--mantine-color-dimmed)", flexShrink: 0 }} />
              <Text size="xs" c="dimmed" truncate>
                {redirectUris[0] || "未配置回调地址"}
                {redirectUris.length > 1 && `（另有 ${redirectUris.length - 1} 个）`}
              </Text>
            </Group>
            {app.create_time && (
              <Group gap={4} wrap="nowrap">
                <IconCalendar size={12} style={{ color: "var(--mantine-color-dimmed)" }} />
                <Text size="xs" c="dimmed">
                  创建于 {new Date(app.create_time).toLocaleDateString()}
                </Text>
              </Group>
            )}
          </Flex>
        </Box>

        <Group gap={2} wrap="nowrap">
          <Tooltip label="编辑" position="top" withArrow>
            <ActionIcon variant="subtle" color="gray" size="lg" onClick={onEdit}>
              <IconEdit size={18} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label="删除" position="top" withArrow>
            <ActionIcon variant="subtle" color="red" size="lg" onClick={onDelete}>
              <IconTrash size={18} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>

      <Divider />

      <Box m="xs">
        <Group justify="space-between" align="center">
          <Text size="sm" fw={500}>
            应用凭据
          </Text>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="sm"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />}
          </ActionIcon>
        </Group>
        <Collapse expanded={expanded}>
          <Grid mt="xs">
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInputWithCopyButton label="应用 ID" value={app.client_id || ""} />
            </Grid.Col>
            <Grid.Col span={{ base: 12, sm: 6 }}>
              <TextInputWithCopyButton label="应用密钥" value={app.client_secret || ""} />
            </Grid.Col>
            {redirectUris.length > 1 && (
              <Grid.Col span={12}>
                <Select
                  label="回调地址"
                  variant="filled"
                  data={redirectUris}
                  value={activeRedirectUri}
                  onChange={(value) => setSelectedRedirectUri(value ?? activeRedirectUri)}
                  allowDeselect={false}
                  searchable
                  comboboxProps={{
                    transitionProps: { transition: "fade", duration: 100, timingFunction: "ease" },
                  }}
                />
              </Grid.Col>
            )}
            <Grid.Col span={12}>
              <TextInputWithCopyButton label="OAuth 授权链接" value={activeAuthLink} />
            </Grid.Col>
          </Grid>
        </Collapse>
      </Box>
    </Card>
  );
};

export const DeveloperOAuthSection = () => {
  const { apps, isLoading, error, invalidate } = useOAuthApps();
  const deleteOAuthAppMutation = useDeleteOAuthApp();

  const [opened, modal] = useDisclosure(false);
  const [selectedApp, setSelectedApp] = useState<OAuthAppProps | null>(null);

  const generateOAuthAppLinks = (app: OAuthAppProps) => {
    return getRedirectUris(app).map((redirectUri) => {
      const params = new URLSearchParams({
        response_type: "code",
        client_id: app.client_id || "",
        redirect_uri: redirectUri,
        scope: Array.isArray(app.scope) ? app.scope.join(" ") : app.scope,
      });
      return {
        redirectUri,
        value: `${window.location.origin}/oauth/authorize?${params.toString()}`,
      };
    });
  };

  const openCreate = () => {
    setSelectedApp(null);
    modal.open();
  };

  const deleteAppHandler = async (clientId: string) => {
    try {
      await deleteOAuthAppMutation.mutateAsync(clientId);
      await invalidate();
    } catch (error) {
      openRetryModal("删除失败", `${error}`, () => deleteAppHandler(clientId));
    }
  };

  const atLimit = apps.length >= MAX_APPS;

  return (
    <Card withBorder radius="md" className={pageClasses.card}>
      <CreateOAuthClientModal
        app={selectedApp}
        opened={opened}
        onClose={() => {
          modal.close();
          invalidate();
        }}
      />
      <Stack gap="md">
        <Group justify="space-between" wrap="nowrap" align="center" gap="md">
          <Box>
            <Group gap="sm">
              <Text fz="lg" fw={700}>
                OAuth 应用
              </Text>
              <Badge variant="light">测试版</Badge>
            </Group>
            <Text fz="xs" c="dimmed" mt={3}>
              使用 OAuth 应用获取用户授权访问其 maimai DX 查分器数据
            </Text>
          </Box>
          <Button
            leftSection={<IconPlus size={18} />}
            onClick={openCreate}
            disabled={atLimit}
            style={{ flexShrink: 0 }}
          >
            创建应用
          </Button>
        </Group>

        {isLoading ? (
          <Group justify="center" m="md">
            <Loader />
          </Group>
        ) : error && apps.length === 0 ? (
          <QueryErrorState title="OAuth 应用加载失败" description={error} onRetry={invalidate} />
        ) : apps.length > 0 ? (
          <Stack gap="md">
            {apps.map((app) => (
              <OAuthAppCard
                key={app.client_id || app.name}
                app={app}
                authLinks={generateOAuthAppLinks(app)}
                onEdit={() => {
                  setSelectedApp(app);
                  modal.open();
                }}
                onDelete={() =>
                  openConfirmModal("删除应用", "你确定要删除此应用吗？", () =>
                    deleteAppHandler(app.client_id || ""),
                  )
                }
              />
            ))}
          </Stack>
        ) : (
          <EmptyState icon={IconAppsOff} title="你还没有创建任何 OAuth 应用" />
        )}
      </Stack>
    </Card>
  );
};
