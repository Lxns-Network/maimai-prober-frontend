import { useEffect, useRef, useState } from "react";
import { readPageView, savePageView } from "@/utils/pageQuery";

export function useSavePageView(key: string, value: unknown) {
  const previous = useRef(value);
  useEffect(() => {
    if (Object.is(previous.current, value)) return;
    previous.current = value;
    return savePageView(key, value);
  }, [key, value]);
}

export function useHistoryState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => readPageView<T>(key) ?? initial);
  useSavePageView(key, value);
  return [value, setValue] as const;
}
