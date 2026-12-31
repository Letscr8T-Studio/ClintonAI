import { useLayoutEffect, useState, type RefObject } from "react";

// Where Clinton AI's panel fits. Gmail's compose window clips anything that sticks out (the top
// was cut off, and a sideways scrollbar appeared), so the panel is sized to the room above the
// pill and kept inside the window's left and right edges.

const WIDTH = 360;
const GAP = 8;
/** Below this the panel scrolls as a whole; above it, the send options stay pinned at the bottom. */
export const ROOMY = 440;
const MIN_HEIGHT = 220;
const MAX_HEIGHT = 640;
/** The panel's bottom sits this far above the bottom of the bar it opens from (Tailwind bottom-10). */
const LIFT = 40;

export type PanelBox = { maxHeight: number; width: number; left: number };

export function measurePanel(anchor: DOMRect, bounds: DOMRect, viewportWidth: number): PanelBox {
  const top = Math.max(bounds.top, 0) + GAP;
  const maxHeight = Math.round(Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, anchor.bottom - LIFT - top)));
  const leftEdge = Math.max(bounds.left, 0) + GAP;
  const rightEdge = Math.min(bounds.right || viewportWidth, viewportWidth) - GAP;
  const width = Math.round(Math.max(260, Math.min(WIDTH, rightEdge - leftEdge)));
  // Start at the pill; slide left when it would run past the window's right edge, never past its left.
  const left = Math.round(Math.max(leftEdge - anchor.left, Math.min(0, rightEdge - (anchor.left + width))));
  return { maxHeight, width, left };
}

/** Re-measured when the panel opens, the window resizes, or the compose window changes size. */
export function usePanelBox(panel: RefObject<HTMLElement | null>, bounds: Element): PanelBox {
  const [box, setBox] = useState<PanelBox>({ maxHeight: 520, width: WIDTH, left: 0 });
  useLayoutEffect(() => {
    const measure = () => {
      const anchor = panel.current?.parentElement;
      if (!anchor) return;
      setBox(measurePanel(anchor.getBoundingClientRect(), bounds.getBoundingClientRect(), window.innerWidth));
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(bounds);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [panel, bounds]);
  return box;
}
