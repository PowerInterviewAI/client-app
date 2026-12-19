/**
 * How long the candidate's microphone may go without a recognised word, once it has been heard
 * this session, before it is questioned. Long enough for a hard question thought through in
 * silence, which a candidate who has already been heard is likely to be doing.
 */
export const MIC_UNHEARD_WARN_MS = 90_000;
/**
 * The same, before the candidate has been heard at all this session, counted from the
 * interviewer's first words. Nearly everyone answers a greeting or "can you hear me?" within
 * seconds, so a microphone that has produced nothing half a minute into the conversation is far
 * more likely dead than quiet - and waiting the full window loses the first answer.
 */
export const MIC_UNHEARD_FIRST_MS = 30_000;
/**
 * How long the interviewer must have been quiet as well. Pauses inside speech are under two
 * seconds; without this a long introduction read as a dead microphone while the candidate listened.
 */
export const MIC_UNHEARD_INTERVIEWER_QUIET_MS = 6_000;
/**
 * Thinking time owed after the interviewer stops, once the candidate has been heard. The window
 * above runs from the candidate's last word, so a question that took most of it to ask left only
 * the quiet gap to think in before the warning. Not the whole window again: an interviewer who
 * keeps asking "can you hear me?" over a dead microphone would restart it each time.
 */
export const MIC_UNHEARD_THINK_MS = 30_000;

export interface MicHearing {
  /** When the current microphone started being judged: session start or the last device change. */
  judgedFrom: number;
  /** Last recognised word from the candidate's microphone, partials included. */
  lastSelfAt: number | null;
  /** First and last recognised words from the call audio. */
  firstOtherAt: number | null;
  lastOtherAt: number | null;
}

/** Since when the microphone has had nothing: its last word, or when it started being judged. */
export function heardFrom(hearing: MicHearing): number {
  return Math.max(hearing.judgedFrom, hearing.lastSelfAt ?? 0);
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
  const { lastSelfAt, firstOtherAt, lastOtherAt } = hearing;
  const from = heardFrom(hearing);
  if (lastOtherAt === null || lastOtherAt <= from) return false;
  if (now - lastOtherAt < MIC_UNHEARD_INTERVIEWER_QUIET_MS) return false;
  if (lastSelfAt === null) {
    return now - Math.max(from, firstOtherAt ?? lastOtherAt) >= MIC_UNHEARD_FIRST_MS;
  }
  return now - from >= MIC_UNHEARD_WARN_MS && now - lastOtherAt >= MIC_UNHEARD_THINK_MS;
}
