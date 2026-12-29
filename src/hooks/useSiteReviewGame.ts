import { useLayoutEffect, useRef, useState } from "react";
import { useShellViewportRef } from "@/components/Shell/ShellViewportContext";
import type { Game } from "@/types/game";

/** 两款游戏的榜单和分档高度不同，切换游戏时按正在阅读的章节恢复位置。 */
export function useSiteReviewGame(game: Game) {
  const viewportRef = useShellViewportRef();
  const [displayed, setDisplayed] = useState(game);
  const anchor = useRef<{ id: string; top: number } | undefined>(undefined);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (game !== displayed) {
      if (viewport) {
        const targets = viewport.querySelectorAll<HTMLElement>(
          "#charts, #songs, #timeline, #rating, #community, #closing",
        );
        const line = viewport.getBoundingClientRect().top + 160;
        for (const element of targets) {
          const top = element.getBoundingClientRect().top;
          if (top > line) break;
          anchor.current = { id: element.id, top };
        }
      }
      setDisplayed(game);
    } else if (viewport && anchor.current) {
      const { id, top } = anchor.current;
      anchor.current = undefined;
      const element = document.getElementById(id);
      if (element) {
        const delta = element.getBoundingClientRect().top - top;
        if (Math.abs(delta) >= 1) {
          viewport.dataset.scrollingToAnchor = "";
          viewport.scrollBy({ top: delta, behavior: "instant" });
        }
      }
    }
  }, [game, displayed, viewportRef]);
  return displayed;
}
