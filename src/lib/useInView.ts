import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Tracks whether an element is anywhere near the viewport.
 *
 * The station stacks several always-running canvases down a long page. Only
 * one or two are ever on screen, so the rest should not be burning frames.
 * Callers gate their draw on this; the margin keeps a canvas warm just before
 * it scrolls into view so nothing pops in blank.
 */
export function useInView<T extends Element>(
  ref: RefObject<T | null>,
  rootMargin = "250px",
): boolean {
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries[entries.length - 1].isIntersecting),
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);

  return inView;
}

/** Same signal as a ref, for reading inside an animation loop. */
export function useInViewRef<T extends Element>(
  ref: RefObject<T | null>,
  rootMargin?: string,
): RefObject<boolean> {
  const inView = useInView(ref, rootMargin);
  const live = useRef(inView);
  live.current = inView;
  return live;
}
