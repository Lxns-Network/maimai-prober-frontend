import { Badge } from "@mantine/core";
import type { Game } from "@/types/game";
import { getDeluxeRatingGradient, getRatingGradient } from "@/utils/color";

export function ScoreRatingBadge({
  game,
  rating,
  compact = false,
}: {
  game: Game;
  rating: number;
  compact?: boolean;
}) {
  const maimai = game === "maimai";
  return (
    <Badge
      variant="gradient"
      gradient={maimai ? getDeluxeRatingGradient(rating) : getRatingGradient(rating)}
      size="xl"
      fz={compact ? "md" : "var(--mantine-h2-font-size)"}
      px={compact ? "xs" : undefined}
      fw={700}
      lh="var(--mantine-h2-line-height)"
    >
      {maimai ? rating : rating.toFixed(2)}
    </Badge>
  );
}
