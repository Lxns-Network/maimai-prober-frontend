import { useCallback, useEffect, useMemo } from "react";
import {
  renderQueryString,
  unstable_createAdapterProvider,
  type unstable_UpdateUrlFunction,
} from "nuqs/adapters/custom";
import { usePageContext } from "vike-react/usePageContext";
import { navigate } from "vike/client/router";
import { updatePageEntry } from "@/utils/pageQuery";

// 抽屉打开期间地址栏仍是旧值，后续筛选要在待写入的参数上继续合并。
let deferred: { pathname: string; search: URLSearchParams; cancel: () => void } | undefined;

function cancelDeferredQuery() {
  deferred?.cancel();
  deferred = undefined;
}

function getSearchParamsSnapshot() {
  return new URLSearchParams(
    deferred?.pathname === window.location.pathname ? deferred.search : window.location.search,
  );
}

function useVikeQueryAdapter() {
  const { pathnameOriginal: pathname, searchOriginal } = usePageContext().urlParsed;
  const searchParams = useMemo(() => new URLSearchParams(searchOriginal ?? ""), [searchOriginal]);
  useEffect(
    () => () => {
      if (deferred?.pathname === pathname && window.location.pathname !== pathname) {
        cancelDeferredQuery();
      }
    },
    [pathname],
  );
  const updateUrl = useCallback<unstable_UpdateUrlFunction>(
    (search, options) => {
      if (window.location.pathname !== pathname) return;
      cancelDeferredQuery();
      const query = renderQueryString(search);
      if (window.location.search === query) return;
      const cancel = updatePageEntry(() => {
        deferred = undefined;
        const url = pathname + query + window.location.hash;
        void navigate(url, {
          overwriteLastHistoryEntry: options.history === "replace",
          keepScrollPosition: !options.scroll,
        });
      });
      if (cancel) deferred = { pathname, search, cancel };
    },
    [pathname],
  );
  return { pathname, searchParams, updateUrl, getSearchParamsSnapshot };
}

export const VikeQueryAdapter = unstable_createAdapterProvider(useVikeQueryAdapter);
