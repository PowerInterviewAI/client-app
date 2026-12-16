/** A line repeated within this long of the last is counted, not written. */
export const REPEAT_WINDOW_MS = 2_000;

/**
 * Collapses a burst of one line into the line and a count. A renderer that logs per audio frame
 * ("ws buffer full", every few ms) otherwise fills the file in minutes and costs main a write per
 * frame, mid-interview. Returns whether `line` should be written; `flush` is the count line, owed
 * once a burst ends.
 */
export function repeatFilter(now: () => number = Date.now) {
  let last = '';
  let lastAt = 0;
  let repeats = 0;
  return {
    admit(line: string): { write: boolean; flush: string | null } {
      const at = now();
      if (line === last && at - lastAt < REPEAT_WINDOW_MS) {
        repeats++;
        lastAt = at;
        return { write: false, flush: null };
      }
      const flush = repeats > 0 ? `(previous line repeated ${repeats} more times)` : null;
      last = line;
      lastAt = at;
      repeats = 0;
      return { write: true, flush };
    },
  };
}
