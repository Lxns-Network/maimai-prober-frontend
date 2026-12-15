import type { ReactNode } from "react";
import {
  Avatar,
  Box,
  Collapse,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { IconChevronDown, IconLock, IconPhotoOff } from "@tabler/icons-react";
import { Link } from "@/components/Link";
import { SongDisabledIndicator } from "@/components/SongDisabledIndicator";
import { useHistoryState } from "@/hooks/useHistoryState";
import useSongListStore from "@/hooks/useSongListStore";
import { ASSET_URL } from "@/main";
import type { Game } from "@/types/game";
import { songUrl } from "@/utils/gameQuery";
import classes from "./ReleaseTimeline.module.css";

export function SongTimelineSection({
  historyKey,
  defaultOpened,
  header,
  children,
}: {
  historyKey: string;
  defaultOpened: boolean;
  header: ReactNode;
  children: ReactNode;
}) {
  const [opened, setOpened] = useHistoryState(historyKey, defaultOpened);
  return (
    <>
      <UnstyledButton
        className={classes.header}
        mod={{ expanded: opened }}
        aria-expanded={opened}
        onClick={() => setOpened((value) => !value)}
      >
        <Box flex={1} miw={0}>
          {header}
        </Box>
        <IconChevronDown size={18} className={classes.chevron} />
      </UnstyledButton>
      <Collapse expanded={opened} keepMounted={false}>
        <Stack gap="sm" pt="sm">
          {children}
        </Stack>
      </Collapse>
    </>
  );
}

export function SongTimelineGrid({ children }: { children: ReactNode }) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs" verticalSpacing={0} mx={-6}>
      {children}
    </SimpleGrid>
  );
}

export function SongTimelineInfo({
  title,
  subtitle,
  locked,
  children,
}: {
  title: string;
  subtitle?: string;
  locked?: boolean;
  children?: ReactNode;
}) {
  return (
    <Box miw={0} flex={1}>
      <Group gap={4} wrap="nowrap" miw={0}>
        <Text span truncate size="sm" fw={600} lh="20px" title={title}>
          {title}
        </Text>
        {locked && (
          <Tooltip label="需要解锁">
            <IconLock size={14} aria-label="需要解锁" style={{ flexShrink: 0 }} />
          </Tooltip>
        )}
      </Group>
      <Text truncate size="xs" c="dimmed" lh="16px">
        {subtitle}
      </Text>
      {children && <Box mt={4}>{children}</Box>}
    </Box>
  );
}

export function SongTimelineRow({
  game,
  song,
  locked,
  children,
}: {
  game: Game;
  song: { id: number; title: string; artist?: string; disabled?: boolean };
  locked?: boolean;
  children: ReactNode;
}) {
  const jacketId = useSongListStore((state) => state[game].getSongResourceId(song.id));
  return (
    <Link to={songUrl(game, song.id)} className={classes.row}>
      <SongDisabledIndicator disabled={song.disabled} size="sm">
        <Avatar
          src={jacketId ? `${ASSET_URL}/${game}/jacket/${jacketId}.png!webp` : null}
          size={56}
          radius="md"
          imageProps={{ loading: "lazy" }}
        >
          <IconPhotoOff size={18} />
        </Avatar>
      </SongDisabledIndicator>
      <SongTimelineInfo title={song.title} subtitle={song.artist} locked={locked}>
        {children}
      </SongTimelineInfo>
    </Link>
  );
}
