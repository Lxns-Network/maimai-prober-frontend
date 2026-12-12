import type { PageContext } from "vike/types";

export function onBeforeRoute({ isClientSideNavigation, isHistoryNavigation }: PageContext) {
  if (!isClientSideNavigation || isHistoryNavigation !== false) return;
  const viewport = document.getElementById("shell-viewport");
  if (viewport) {
    window.history.replaceState(
      { ...window.history.state, __pageScrollTop: viewport.scrollTop },
      "",
    );
  }
}
