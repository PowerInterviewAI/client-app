/**
 * Sent as the profile when the candidate has not given one.
 *
 * A profile used to be required before any interview could start. Without it the prompts still
 * receive a `[CANDIDATE PROFILE]` block, and an empty one invites the model to fill the gap with a
 * background the candidate would then read aloud as their own. So the gap is named instead, and
 * the answer kept to what anyone could say. English, like the prompts it is read inside.
 */
export const NO_PROFILE_NOTE =
  'No CV or profile was provided. Answer from general best practice for the role. Do not state ' +
  'specific employers, projects, schools, years, team sizes or numbers as the candidate’s own; ' +
  'where a specific would help, use a placeholder such as [your company] or [a recent project].';

/** The profile as a request should carry it. Never stored: the account still reads as having none. */
export function profileForRequest(profileData: string): string {
  return profileData.trim() ? profileData : NO_PROFILE_NOTE;
}
