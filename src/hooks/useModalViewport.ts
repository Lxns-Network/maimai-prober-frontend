import { useEffect } from "react";
import classes from "@/App.module.css";

function revealField(field: HTMLElement, modal: HTMLElement) {
  const scroller = field.closest<HTMLElement>(".mantine-ScrollArea-viewport") ?? modal;
  const bounds = scroller.getBoundingClientRect();
  const header = modal.querySelector(".mantine-Modal-header");
  const top = Math.max(bounds.top, header?.getBoundingClientRect().bottom ?? bounds.top);
  const rect = field.getBoundingClientRect();
  const gap = 12;
  if (rect.bottom > bounds.bottom - gap) {
    scroller.scrollTop += rect.bottom - bounds.bottom + gap;
  } else if (rect.top < top + gap) {
    scroller.scrollTop += rect.top - top - gap;
  }
}

export function useModalViewport() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    let inner: HTMLElement | null = null;
    let frame = 0;
    const reset = () => {
      inner?.classList.remove(classes.modalViewport);
      inner?.style.removeProperty("--viewport-top");
      inner?.style.removeProperty("--viewport-height");
      inner = null;
    };
    const update = () => {
      frame = 0;
      const field = document.activeElement;
      const modal = field?.closest<HTMLElement>("[data-modal-content]");
      const target = modal?.closest<HTMLElement>(".mantine-Modal-inner");
      if (viewport.scale !== 1 || viewport.height >= window.innerHeight) {
        reset();
        return;
      }
      if (!modal || !target || !(field instanceof HTMLElement)) return;
      if (inner !== target) {
        reset();
        inner = target;
        inner.classList.add(classes.modalViewport);
      }
      inner.style.setProperty("--viewport-top", `${viewport.offsetTop}px`);
      inner.style.setProperty("--viewport-height", `${viewport.height}px`);
      if (field.matches("input, textarea") || field.isContentEditable) revealField(field, modal);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    document.addEventListener("focusin", schedule);
    viewport.addEventListener("resize", schedule);
    viewport.addEventListener("scroll", schedule);
    return () => {
      document.removeEventListener("focusin", schedule);
      viewport.removeEventListener("resize", schedule);
      viewport.removeEventListener("scroll", schedule);
      cancelAnimationFrame(frame);
      reset();
    };
  }, []);
}
