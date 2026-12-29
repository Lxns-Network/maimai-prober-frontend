import { useRef } from "react";
import { useHistoryState } from "./useHistoryState";
import type { Game } from "@/types/game";
import { scrollToShellAnchor } from "@/components/Shell/ShellViewportContext";

function go(id: string) {
  const element = document.getElementById(id);
  element?.focus({ preventScroll: true });
  scrollToShellAnchor(element, "instant");
}

export function useReviewTimeline(game: Game) {
  const [selected, setSelected] = useHistoryState<number | undefined>(
    `review:${game}:selectedSong`,
    undefined,
  );
  const pendingMonth = useRef<string | null>(null);

  function selectSong(id: number, month: number) {
    setSelected(id);
    const target = "month-" + month;
    if (document.getElementById(target)) {
      go(target);
    } else {
      pendingMonth.current = target;
      go("timeline");
    }
  }

  function onEntered() {
    if (pendingMonth.current) {
      go(pendingMonth.current);
      pendingMonth.current = null;
    }
  }

  return { selected, selectSong, onEntered };
}
