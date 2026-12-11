import {
  LIVE_OPACITY_DEFAULT,
  LIVE_OPACITY_MAX,
  LIVE_OPACITY_MIN,
  LIVE_OPACITY_STEP,
} from '../consts.js';

/**
 * The live opacity a stored value stands for: on the 0.05 grid, within 0.1-1, and the default for
 * anything that is not a number. Read on the way out of the config store, since the value goes
 * straight to `setOpacity` and a 0 there is a window that cannot be seen to be put back.
 */
export function resolveLiveOpacity(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return LIVE_OPACITY_DEFAULT;
  const stepped = Math.round(value / LIVE_OPACITY_STEP) * LIVE_OPACITY_STEP;
  const clamped = Math.min(LIVE_OPACITY_MAX, Math.max(LIVE_OPACITY_MIN, stepped));
  // Rounded again so 0.05 * 13 is stored and compared as 0.65, not 0.6500000000000001.
  return Math.round(clamped * 100) / 100;
}
