/** How long the candidate's microphone may go without a recognised word before it is questioned. */
export const MIC_UNHEARD_WARN_MS = 90_000;
/**
 * How long the interviewer must have been quiet as well. Without it a long introduction or a
 * question spoken over a minute and a half read as a dead microphone while the candidate listened.
 */
export const MIC_UNHEARD_INTERVIEWER_QUIET_MS = 6_000;

export interface MicHearing {
  /** When the current microphone started being judged: session start or the last device change. */
  judgedFrom: number;
  /** Last recognised word from the candidate's microphone, partials included. */
  lastSelfAt: number | null;
  /** Last recognised word from the call audio. */
  lastOtherAt: number | null;
}

/**
 * Whether the candidate's microphone should be questioned.
 *
 * Decided on recognised words rather than on the level: a wrong device in the same room (a webcam,
 * a laptop's built-in microphone) moves a meter but turns little of the candidate into text. The
 * interviewer must have spoken since the candidate last did, and stopped, because a candidate
 * waiting for the call to begin, or listening, is silent for good reason.
 */
export function micUnheard(hearing: MicHearing, now: number): boolean {
  const { judgedFrom, lastSelfAt, lastOtherAt } = hearing;
  const heardFrom = Math.max(judgedFrom, lastSelfAt ?? 0);
  if (lastOtherAt === null || lastOtherAt <= heardFrom) return false;
  if (now - lastOtherAt < MIC_UNHEARD_INTERVIEWER_QUIET_MS) return false;
  return now - heardFrom >= MIC_UNHEARD_WARN_MS;
}
