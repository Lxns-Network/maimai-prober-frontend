import { useEffect, useState } from "react";
import { usePageContext } from "vike-react/usePageContext";
import useOverlayNavigationStore, { type OverlaySession } from "@/hooks/useOverlayNavigationStore";
import { ResumableOverlayContext } from "@/hooks/useResumableOverlay";

/**
 * Mantine Transition 只在 mounted 于挂载后变化时播放进入动画，而 Portal 首次渲染为空、
 * 在 layout effect 中才挂载内容，与同一提交内的 effect 更新会被合并，故延后一帧再打开。
 */
function OverlaySessionView({ session }: { session: OverlaySession }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return session.render(session.opened && ready);
}

export function OverlayNavigationProvider() {
  const sessions = useOverlayNavigationStore((state) => state.sessions);
  const syncHistory = useOverlayNavigationStore((state) => state.syncHistory);
  const { urlOriginal } = usePageContext();

  useEffect(() => {
    const onPopState = () => queueMicrotask(syncHistory);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [syncHistory]);

  useEffect(() => {
    syncHistory();
  }, [urlOriginal, syncHistory]);

  return sessions.map((session) => (
    <ResumableOverlayContext.Provider key={session.id} value={session.id}>
      <OverlaySessionView session={session} />
    </ResumableOverlayContext.Provider>
  ));
}
