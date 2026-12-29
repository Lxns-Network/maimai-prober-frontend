import { useClickOutside } from "@mantine/hooks";
import { useState, type ButtonHTMLAttributes } from "react";

/** 鼠标和键盘焦点临时预览，点击固定一个条目，再次点击或点到外面取消。 */
export function useReviewHighlight<T extends number | string>() {
  const [hover, setHover] = useState<T>();
  const [pinned, setPinned] = useState<T>();
  const ref = useClickOutside(() => setPinned(undefined));

  function buttonProps(value: T): ButtonHTMLAttributes<HTMLButtonElement> {
    return {
      "aria-pressed": pinned === value,
      onPointerEnter(event) {
        if (event.pointerType === "mouse") setHover(value);
      },
      onPointerLeave: () => setHover(undefined),
      onFocus(event) {
        if (event.currentTarget.matches(":focus-visible")) setHover(value);
      },
      onBlur: () => setHover(undefined),
      onClick() {
        setPinned(pinned === value ? undefined : value);
        setHover(undefined);
      },
      onKeyDown(event) {
        if (event.key === "Escape") {
          setPinned(undefined);
          setHover(undefined);
        }
      },
    };
  }

  return { ref, active: hover ?? pinned, pinned, buttonProps };
}
