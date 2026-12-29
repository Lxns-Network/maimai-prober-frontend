import {
  ActionIcon,
  Alert,
  AspectRatio,
  Button,
  Center,
  Checkbox,
  Flex,
  Group,
  Image,
  Loader,
  Paper,
  Stack,
  Tooltip,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconDownload, IconLink, IconShare } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useEffect, useState } from "react";
import useSongListStore from "@/hooks/useSongListStore";
import { ASSET_URL } from "@/main";
import type { YearInReviewProps } from "@/pages/public/YearInReview";
import { rankedCounts, reviewCardSize } from "@/utils/yearInReview";

const ratio = reviewCardSize.width / reviewCardSize.height;

export function ReviewShareCard({
  data,
  onShare,
  linkLabel,
  shareLink,
  busy,
}: {
  data: YearInReviewProps;
  onShare: () => void;
  linkLabel: string;
  shareLink: string;
  busy: boolean;
}) {
  const songs = useSongListStore((state) => state[data.game]);
  const landscape = useMediaQuery("(min-width: 33em) and (max-height: 30em)");
  const [anonymous, setAnonymous] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [image, setImage] = useState<{ url: string; file: File }>();
  const [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    let url: string | undefined;
    const top = rankedCounts(data.player_most_uploaded_songs)[0];
    const id = top && Number(top[0]);
    const song = top && songs.find(id);
    const favorite = top
      ? {
          jacket: `${ASSET_URL}/${data.game}/jacket/${songs.getSongResourceId(id)}.png!webp`,
          title: song?.title ?? "曲目 #" + id,
          artist: song?.artist,
          count: top[1],
        }
      : null;
    setImage(undefined);
    setError("");
    import("./drawReviewCard")
      .then(({ drawReviewCard }) => drawReviewCard(data, anonymous, favorite, shareLink))
      .then(
        (result) => {
          if (current) {
            const file = new File([result.blob], data.game + "-" + data.year + ".png", {
              type: "image/png",
            });
            url = URL.createObjectURL(file);
            setImage({ url, file });
            if (result.missingArtwork) setError("部分图片加载失败");
          }
        },
        () => {
          if (current) setError("分享图片生成失败");
        },
      );
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [anonymous, data, songs, attempt, shareLink]);
  const canShare = image ? navigator.canShare?.({ files: [image.file] }) : !!navigator.canShare;
  const controlsHeight = landscape ? 104 : error ? 264 : 184;
  const shareImage = async () => {
    if (!image) return;
    try {
      await navigator.share({ files: [image.file] });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      notifications.show({ color: "red", message: "分享失败，请保存图片后分享" });
    }
  };
  return (
    <Flex
      gap="sm"
      direction={landscape ? "row" : "column"}
      align={landscape ? "center" : "stretch"}
    >
      {(image || !error) && (
        <Paper
          radius="md"
          mx="auto"
          w="100%"
          miw={0}
          maw={`max(110px, (100dvh - ${controlsHeight}px) * ${ratio})`}
          style={{ overflow: "hidden" }}
        >
          <AspectRatio ratio={ratio}>
            {image ? (
              <Image src={image.url} alt="年度分享卡预览" />
            ) : (
              <Center>
                <Loader />
              </Center>
            )}
          </AspectRatio>
        </Paper>
      )}
      <Stack gap="sm" miw={landscape ? 268 : undefined}>
        {error && (
          <Alert color={image ? "orange" : "red"}>
            {error}
            <Button ml="sm" size="xs" variant="light" onClick={() => setAttempt((n) => n + 1)}>
              重试
            </Button>
          </Alert>
        )}
        <Checkbox
          label={shareLink ? "在图片中隐藏昵称、头像和二维码" : "在图片中隐藏昵称和头像"}
          checked={anonymous}
          onChange={(e) => {
            setImage(undefined);
            setAnonymous(e.currentTarget.checked);
          }}
        />
        <Group justify="flex-end" gap={8}>
          <Button
            variant="default"
            px="xs"
            leftSection={canShare ? undefined : <IconLink size={18} />}
            onClick={onShare}
            loading={busy}
          >
            {linkLabel}
          </Button>
          {canShare ? (
            <>
              <Tooltip label="保存图片">
                <ActionIcon
                  component="a"
                  variant="default"
                  size="input-sm"
                  href={image?.url}
                  disabled={!image}
                  download={image?.file.name}
                  aria-label="保存图片"
                >
                  <IconDownload size={18} />
                </ActionIcon>
              </Tooltip>
              <Button
                px="xs"
                disabled={!image}
                leftSection={<IconShare size={18} />}
                onClick={shareImage}
              >
                分享图片
              </Button>
            </>
          ) : (
            <Button
              component="a"
              href={image?.url}
              disabled={!image}
              download={image?.file.name}
              px="xs"
              leftSection={<IconDownload size={18} />}
            >
              保存图片
            </Button>
          )}
        </Group>
      </Stack>
    </Flex>
  );
}
