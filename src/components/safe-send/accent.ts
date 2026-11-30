import type { CSSProperties } from "react";

type Colors = { primaryColor?: string | null; secondaryColor?: string | null } | null | undefined;

/**
 * Props for the element that sets a Safe Send page's colours: ours by default, or the sender's
 * primary and secondary (see .brand-scope in styles/app.css). Children use var(--accent) & co.
 */
export function accentScope(brand: Colors): { className: string; style?: CSSProperties } {
  const style: Record<string, string> = {};
  if (brand?.primaryColor) style["--accent"] = brand.primaryColor;
  if (brand?.secondaryColor) style["--accent-2"] = brand.secondaryColor;
  return {
    className: brand?.primaryColor ? "brand-scope brand-custom" : "brand-scope",
    style: Object.keys(style).length ? (style as CSSProperties) : undefined,
  };
}
