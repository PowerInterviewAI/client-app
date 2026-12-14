import { LIVE_OPACITY_DEFAULT, LIVE_OPACITY_LEVELS, opacityLevelAtOrBelow } from '../consts.js';

/**
 * The live opacity a stored value stands for: the level at or below it, and the default for anything
 * that is not a number. Read on the way out of the config store, since the value goes straight to
 * `setOpacity` and a 0 there is a window that cannot be seen to be put back. Snapping is also what
 * carries a value from an older build's finer grid onto the current levels.
 */
export function resolveLiveOpacity(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return LIVE_OPACITY_DEFAULT;
  return opacityLevelAtOrBelow(LIVE_OPACITY_LEVELS, value);
}
