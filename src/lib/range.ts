// The founders console's date ranges (7, 30 or 90 days), from `?range=`.

export type Range = 7 | 30 | 90;
export const RANGES: readonly Range[] = [7, 30, 90];

export function parseRange(value: string | string[] | undefined): Range {
  const v = Number(Array.isArray(value) ? value[0] : value);
  return v === 7 || v === 90 ? v : 30;
}
