import { Center, Image } from "@mantine/core";
import type { ClassEmblemCard } from "@/types/friend";

export const ChunithmClassEmblem = ({
  base,
  medal,
  compact = false,
}: ClassEmblemCard & { compact?: boolean }) => {
  if (!base && !medal) return null;
  return (
    <Center pos="relative">
      {base !== 0 && (
        <Image
          src={`/assets/chunithm/class_emblem/base/${base}.webp`}
          alt="段位底板"
          w={compact ? 52 : 83}
          h={compact ? 15 : 24}
          fit="contain"
        />
      )}
      {medal !== 0 && (
        <Image
          src={`/assets/chunithm/class_emblem/medal/${medal}.webp`}
          alt="段位徽章"
          w={compact ? 33 : 53}
          h={compact ? 25 : 40}
          fit="contain"
          pos={base ? "absolute" : "static"}
        />
      )}
    </Center>
  );
};
