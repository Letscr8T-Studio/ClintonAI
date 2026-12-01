import { describe, expect, it } from "vitest";
import { nextTheme, parseTheme } from "./theme";

describe("theme", () => {
  it("is light until someone picks another", () => {
    expect(parseTheme(undefined)).toBe("light");
    expect(parseTheme("purple")).toBe("light");
  });

  it("keeps a saved choice", () => {
    expect(parseTheme("dark")).toBe("dark");
    expect(parseTheme("system")).toBe("system");
  });

  it("cycles device → light → dark → device", () => {
    expect(nextTheme("system")).toBe("light");
    expect(nextTheme("dark")).toBe("system");
  });
});
