/**
 * Mirrors `LIVE_OPACITY_*` in src/main/consts.ts. Main resolves whatever it is sent onto the same
 * grid; these exist so the controls disable at the ends rather than looking broken there.
 */
export const LIVE_OPACITY_MIN = 0.1;
export const LIVE_OPACITY_MAX = 1;
export const LIVE_OPACITY_STEP = 0.1;
export const LIVE_OPACITY_DEFAULT = 0.9;

/** One step up or down, on the 0.1 grid and within range, free of floating-point drift. */
export function stepLiveOpacity(current: number, direction: 1 | -1): number {
  const next = Math.round((current + direction * LIVE_OPACITY_STEP) * 10) / 10;
  return Math.min(LIVE_OPACITY_MAX, Math.max(LIVE_OPACITY_MIN, next));
}

/** As the controls show it: `70%`. */
export function formatOpacity(value: number): string {
  return `${Math.round(value * 100)}%`;
}
