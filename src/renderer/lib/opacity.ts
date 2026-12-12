/**
 * Mirrors `LIVE_OPACITY_*` in src/main/consts.ts. Main resolves whatever it is sent onto the same
 * grid; these exist so the controls disable at the ends rather than looking broken there.
 */
export const LIVE_OPACITY_LEVELS = [
  0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95, 1,
] as const;
export const LIVE_OPACITY_MIN = LIVE_OPACITY_LEVELS[0];
export const LIVE_OPACITY_MAX = 1;
export const LIVE_OPACITY_DEFAULT = 0.95;

/** The next level up or down from the nearest one to `current`, stopping at either end. */
export function stepLiveOpacity(current: number, direction: 1 | -1): number {
  let index = 0;
  LIVE_OPACITY_LEVELS.forEach((level, i) => {
    if (Math.abs(level - current) < Math.abs(LIVE_OPACITY_LEVELS[index] - current)) index = i;
  });
  const next = Math.min(LIVE_OPACITY_LEVELS.length - 1, Math.max(0, index + direction));
  return LIVE_OPACITY_LEVELS[next];
}

/** As the controls show it: `70%`. */
export function formatOpacity(value: number): string {
  return `${Math.round(value * 100)}%`;
}
