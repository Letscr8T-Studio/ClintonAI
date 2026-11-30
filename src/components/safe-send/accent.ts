import type { CSSProperties } from "react";

/**
 * Props for the element that sets a Safe Send page's accent: Clinton blue by default, or the
 * sender's brand colour (see .brand-scope in styles/app.css). Children use var(--accent) & co.
 */
export function accentScope(color: string | null | undefined): { className: string; style?: CSSProperties } {
  if (!color) return { className: "brand-scope" };
  return { className: "brand-scope brand-custom", style: { "--accent": color } as CSSProperties };
}
