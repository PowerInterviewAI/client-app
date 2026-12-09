import { ACTION_SUGGESTION_MAX_CAPTURES, ACTION_SUGGESTION_MAX_IMAGES } from '../consts.js';

export interface ActionImageSelection {
  /** This trigger's own captures, oldest first. Never more than `ACTION_SUGGESTION_MAX_CAPTURES`. */
  image_names: string[];
  /** Captures sent with earlier triggers in this session, oldest first, filling the remaining room. */
  previous_image_names: string[];
}

/**
 * Which images one triggered suggestion sends.
 *
 * A problem rarely fits one trigger: the candidate captures the statement, asks, then captures the
 * failing test output and asks again. The second answer is far better with the first screenshots
 * still in view, so a trigger carries the session's earlier captures along with its own, newest
 * first to be kept, up to `ACTION_SUGGESTION_MAX_IMAGES` in all. This trigger's captures always win
 * the room: they are what was just asked about, and they are capped on their own at
 * `ACTION_SUGGESTION_MAX_CAPTURES`, so they can never crowd the history out entirely.
 */
export function selectActionImages(
  current: readonly string[],
  history: readonly string[]
): ActionImageSelection {
  const image_names = current.slice(-ACTION_SUGGESTION_MAX_CAPTURES);
  const room = Math.max(0, ACTION_SUGGESTION_MAX_IMAGES - image_names.length);
  const previous_image_names =
    room > 0 ? history.filter((n) => !image_names.includes(n)).slice(-room) : [];
  return { image_names, previous_image_names };
}

/** The session's capture history after a trigger has sent `sent`: the most recent images, capped. */
export function appendActionHistory(history: readonly string[], sent: readonly string[]): string[] {
  const merged = [...history.filter((n) => !sent.includes(n)), ...sent];
  return merged.slice(-ACTION_SUGGESTION_MAX_IMAGES);
}
