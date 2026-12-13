import { createContext, useContext, type RefObject } from "react";

export type ShellViewportRef = RefObject<HTMLDivElement | null>;

const ShellViewportContext = createContext<ShellViewportRef | null>(null);

export const ShellViewportProvider = ShellViewportContext.Provider;

export function getShellAnchorLine(viewport: HTMLElement, target: Element) {
  return (
    viewport.getBoundingClientRect().top +
    parseFloat(getComputedStyle(viewport).scrollPaddingTop) +
    parseFloat(getComputedStyle(target).scrollMarginTop)
  );
}

export function scrollToShellAnchor(
  target: HTMLElement | null,
  behavior: ScrollBehavior = "smooth",
) {
  if (!target) return;
  const viewport = target.closest<HTMLElement>("#shell-viewport");
  if (viewport) {
    const delta = target.getBoundingClientRect().top - getShellAnchorLine(viewport, target);
    const canScroll =
      delta < 0
        ? viewport.scrollTop > 0
        : viewport.scrollTop + viewport.clientHeight < viewport.scrollHeight;
    if (canScroll && Math.abs(delta) >= 1) viewport.dataset.scrollingToAnchor = "";
    else delete viewport.dataset.scrollingToAnchor;
  }
  target.scrollIntoView({ behavior, block: "start" });
}

export function useShellViewportRef(): ShellViewportRef {
  const viewportRef = useContext(ShellViewportContext);

  if (!viewportRef) {
    throw new Error("useShellViewportRef must be used inside ShellViewportProvider");
  }

  return viewportRef;
}
