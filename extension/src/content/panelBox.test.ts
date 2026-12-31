import { describe, expect, it } from "vitest";
import { measurePanel } from "./panelBox";

const rect = (left: number, top: number, right: number, bottom: number) =>
  ({ left, top, right, bottom, width: right - left, height: bottom - top }) as DOMRect;

describe("measurePanel", () => {
  // Gmail's compose window: 560 wide, from y=300 to y=900. The pill sits at the bottom, left side.
  const compose = rect(1000, 300, 1560, 900);

  it("fits the room above the pill, never taller than the compose window", () => {
    const box = measurePanel(rect(1100, 860, 1250, 896), compose, 1920);
    expect(box.maxHeight).toBe(896 - 40 - 308);
    expect(box).toMatchObject({ width: 360, left: 0 });
  });

  it("slides left instead of sticking out of the window's right edge", () => {
    const box = measurePanel(rect(1400, 860, 1550, 896), compose, 1920);
    expect(1400 + box.left + box.width).toBeLessThanOrEqual(1560 - 8);
    expect(1400 + box.left).toBeGreaterThanOrEqual(1000 + 8);
  });

  it("narrows in a narrow window, and keeps a usable minimum height", () => {
    const box = measurePanel(rect(1010, 420, 1100, 456), rect(1000, 300, 1300, 460), 1920);
    expect(box.width).toBe(300 - 16);
    expect(box.maxHeight).toBe(220);
  });
});
