import { Anchor, AspectRatio, Avatar, Badge, Box, Group, Text } from "@mantine/core";
import { IconPhotoOff } from "@tabler/icons-react";
import type { ReactNode } from "react";
import type { Game } from "@/types/game";
import useSongListStore from "@/hooks/useSongListStore";
import { songUrl } from "@/utils/gameQuery";
import { ASSET_URL } from "@/main";

interface SongProps {
  game: Game;
  id: number;
}

export function ReviewSongLink({ game, id }: SongProps) {
  const songs = useSongListStore((s) => s[game]);
  const song = songs.find(id);
  return (
    <Group wrap="nowrap" gap="sm" mt="sm">
      <Avatar
        key={id}
        src={`${ASSET_URL}/${game}/jacket/${songs.getSongResourceId(id)}.png!webp`}
        alt=""
        size={68}
        radius="sm"
      >
        <IconPhotoOff />
      </Avatar>
      <Box miw={0} style={{ overflowWrap: "anywhere" }}>
        <Anchor
          href={songUrl(game, id)}
          c="inherit"
          underline="hover"
          fw={700}
          fz={{ base: "md", sm: "xl" }}
          lineClamp={2}
          lh={1.2}
          title={song?.title}
        >
          {song?.title ?? "曲目 #" + id}
        </Anchor>
        <Text size="sm" c="dimmed" truncate title={song?.artist}>
          {song?.artist}
        </Text>
      </Box>
    </Group>
  );
}

interface JacketProps extends SongProps {
  label: string;
  highlighted?: boolean;
  fresh?: boolean;
  children?: ReactNode;
}

export function ReviewJacket({ game, id, label, highlighted, fresh, children }: JacketProps) {
  const songs = useSongListStore((state) => state[game]);
  const title = songs.find(id)?.title ?? "曲目 #" + id;
  return (
    <Anchor
      display="block"
      pos="relative"
      href={songUrl(game, id)}
      aria-label={label + " · " + title}
      style={
        highlighted
          ? {
              outline: "3px solid var(--mantine-primary-color-filled)",
              outlineOffset: 2,
              borderRadius: "var(--mantine-radius-md)",
            }
          : undefined
      }
    >
      {children ?? (
        <AspectRatio ratio={1}>
          <Avatar
            size="100%"
            miw={0}
            mih={0}
            src={`${ASSET_URL}/${game}/jacket/${songs.getSongResourceId(id)}.png!webp`}
            imageProps={{ loading: "lazy" }}
            radius="sm"
            alt={title}
          >
            <IconPhotoOff />
          </Avatar>
        </AspectRatio>
      )}
      {fresh && (
        <Badge pos="absolute" top={4} left={4} size="sm" color="dark">
          新上榜
        </Badge>
      )}
    </Anchor>
  );
}
