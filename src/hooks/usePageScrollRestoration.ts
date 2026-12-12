import { useEffect, useRef } from "react";
import { usePageContext } from "vike-react/usePageContext";
import type { ShellViewportRef } from "@/components/Shell/ShellViewportContext";

export function usePageScrollRestoration(viewportRef: ShellViewportRef) {
  const { urlOriginal, urlPathname, urlParsed, isHistoryNavigation } = usePageContext();
  const tab = urlParsed.search.tab;
  const previous = useRef({ urlPathname, tab });

  useEffect(() => {
    const viewport = viewportRef.current;
    const changedPage = previous.current.urlPathname !== urlPathname;
    const changedTab = previous.current.tab !== tab;
    previous.current = { urlPathname, tab };
    if (!viewport || window.location.hash) return;

    const top = isHistoryNavigation ? window.history.state?.__pageScrollTop : undefined;
    if (top === undefined) {
      if (changedPage) viewport.scrollTo({ top: 0, behavior: "smooth" });
      else if (changedTab) viewport.scrollTo({ top: 0, behavior: "instant" });
      return;
    }

    let restoredTop: number | undefined;
    const restore = () => {
      if (restoredTop !== undefined && viewport.scrollTop !== restoredTop) {
        observer.disconnect();
        return;
      }
      viewport.scrollTo({ top, behavior: "instant" });
      restoredTop = viewport.scrollTop;
      if (viewport.scrollHeight - viewport.clientHeight >= top) observer.disconnect();
    };
    const observer = new ResizeObserver(restore);
    if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);
    const frame = requestAnimationFrame(restore);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [urlOriginal, urlPathname, tab, isHistoryNavigation, viewportRef]);
}
