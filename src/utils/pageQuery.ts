export function updatePageEntry(update: () => void) {
  const { pathname } = window.location;
  const sync = () => {
    if (window.location.pathname !== pathname) return;
    update();
  };

  const state = window.history.state;
  if (state?.__overlayBack && !state.__overlayKey) {
    window.addEventListener("popstate", sync, { once: true });
    return () => window.removeEventListener("popstate", sync);
  }
  sync();
}

export function readPageView<T>(key: string): T | undefined {
  return typeof window === "undefined" ? undefined : window.history.state?.__pageView?.[key];
}

export function savePageView(key: string, value: unknown) {
  return updatePageEntry(() => {
    const state = window.history.state;
    window.history.replaceState(
      { ...state, __pageView: { ...state?.__pageView, [key]: value } },
      "",
    );
  });
}
