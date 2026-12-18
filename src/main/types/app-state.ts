/**
 * Application State Types
 */

import { UserRole } from './health-check.js';
import { Language } from './language.js';
import { SuggestionMode } from './llm.js';
import { MockInterviewSessionState } from './mock-interview.js';

export enum Speaker {
  Self = 'self',
  Other = 'other',
}

export enum SuggestionState {
  Idle = 'idle',
  Uploading = 'uploading',
  Pending = 'pending',
  Loading = 'loading',
  Success = 'success',
  Stopped = 'stopped',
  Error = 'error',
}

export enum RunningState {
  Idle = 'idle',
  Starting = 'starting',
  Running = 'running',
  Stopping = 'stopping',
}

export interface Transcript {
  timestamp: number;
  text: string;
  speaker: Speaker;
  isFinal: boolean;
  endTimestamp: number;
  /**
   * The interview language this text was transcribed in.
   *
   * Recorded per transcript rather than read from the config when it is needed, because the
   * setting moves mid-session and the text does not: whether two blocks are joined with a space
   * is a property of the words, not of what the picker says now. See `transcriptSeparator`.
   */
  language: Language;
}

export interface LiveSuggestion {
  timestamp: number;
  /**
   * The interviewer turn this answers. Cards sharing one are successive answers to a question that
   * grew, and the newest with something to read replaces the others. Every card is kept, so a
   * replacement that fails leaves the earlier answer standing. Absent on mock hints.
   */
  turn?: number;
  last_question: string;
  answer: string;
  state: SuggestionState;
  error: string;
  /**
   * The mode this answer was generated under, not the mode currently configured.
   *
   * The panel picks its renderer from this. Reading the live setting instead would re-render
   * every card on screen the moment the user toggles mid-interview, so a prose answer would
   * suddenly be parsed as Markdown.
   */
  mode: SuggestionMode;
}

export interface ActionSuggestion {
  timestamp: number;
  last_question: string;
  answer: string;
  image_urls: (string | null)[];
  state: SuggestionState;
  error: string;
}

export interface InterviewConfig {
  fullName: string;
  profileData: string;
  context: string;
}

/**
 * What the renderer is told about the interview config.
 *
 * The profile and context hold a full CV and job description (up to 128k chars each) and the
 * whole app state is broadcast on every change, so the bulk stays in the main process. The
 * configuration dialog fetches the full values on demand over `account:get`.
 */
export interface InterviewConfigSummary {
  fullName: string;
  hasProfileData: boolean;
  hasContextData: boolean;
}

/** An interviewer turn with words no card shows. */
export interface InterviewerTurn {
  /** Matches `LiveSuggestion.turn` when the turn already has a card. */
  turn: number;
  /** The whole turn, including words a card already shows. */
  text: string;
  /** When its latest words arrived, so the panel can tell speaking from finished. */
  endTimestamp: number;
  /** Still being spoken or waiting for its answer, as opposed to over with none. */
  open: boolean;
}

export interface AppState {
  isBackendLive: boolean | null;
  isLoggedIn: boolean | null;
  runningState: RunningState;
  transcripts: Transcript[];
  liveSuggestions: LiveSuggestion[];
  /**
   * Every interviewer turn with words no card on screen shows, oldest first. Kept by the
   * transcript service from positions in the raw finals - see `utils/question-span.ts`.
   */
  interviewerTurns: InterviewerTurn[];
  /** The candidate has been heard this session and, well into it, the interviewer never has. */
  onlyCandidateHeard: boolean;
  actionSuggestions: ActionSuggestion[];
  /** The free-tier balance: the free trial, in credits. Only spent while not subscribed. */
  credits?: number;
  /**
   * Whether the account has an active subscription: unlimited interviews on the paid model. False
   * (never undefined once a ping has answered) against a backend that predates subscriptions.
   * While true, `credits` (the free balance) is not spent and does not gate a start.
   */
  subscribed?: boolean;
  /** When the subscription ends, in unix ms; null for an account that never had one. */
  subscriptionExpiresAt?: number | null;
  /** The last pass applied (`monthly` / `quarterly` / `yearly`), for display; null when unknown. */
  subscriptionPlan?: string | null;
  userRole?: UserRole;
  providedLLMModel?: string;
  interviewConfig: InterviewConfig;
  /** False until the account's config has been read this session; editing is unsafe before then. */
  interviewConfigLoaded: boolean;
  /**
   * Whether the signed-in account has finished or skipped the first-run wizard.
   *
   * Read off the account rather than local config, so it follows the user to a new machine and a
   * second account on a shared one gets its own run of it. Only meaningful once
   * `interviewConfigLoaded` is true - before that it is the default, not an answer, and the
   * renderer's gate waits for both.
   */
  onboardingCompleted: boolean;
  /**
   * The signed-in account's email, as the backend reports it.
   *
   * Not the same thing as `ConfigStore.email`, which is a *credential* the login form persists
   * only when "remember me" is ticked - so it is deliberately blank for a user who declined
   * that, and stale for the previous user until the next sign-in overwrites it. Anything that
   * displays who is signed in reads this instead.
   */
  accountEmail: string;
  /**
   * The username the account was created with. The interview goes by it when no full name is set
   * (`candidateName`), so a new account can start without filling in a form first.
   */
  accountUsername: string;
  /**
   * Whether there is an interview that saving would actually capture.
   *
   * Derived, never set by a caller - `updateState` strips it off incoming updates. The panels
   * are seeded with two suggestions so an empty app has something to show,
   * so a length check cannot tell an interview worth saving from the sample text, and
   * everything that destroys history asks before it does - a question nobody should be asked
   * about placeholder copy.
   *
   * Read from the transcripts and live suggestions only, because those are what the export
   * writes. Action suggestions are not in the report, so a session holding nothing else has
   * nothing to save.
   */
  hasHistory: boolean;

  /** Null until a mock interview session has been started at least once this launch. */
  mockInterview: MockInterviewSessionState | null;

  /**
   * Whether the mock session holds an answer worth protecting from an unasked close.
   *
   * Derived, never set by a caller - `updateState` strips it off incoming updates, the same way
   * `hasHistory` is. Based on answers that carry real content, not on `answers.length`: a
   * question the candidate skipped is not content, and a session where every question was
   * skipped has nothing a close prompt should protect. Independent of `hasHistory` - the two
   * guard different sessions and must not be combined into one signal-of-truth, only combined
   * at the one call site (the close guard) that has to ask "is there anything to lose at all".
   */
  hasMockContent: boolean;

  /**
   * The same content, minus any that has already been written to a file.
   *
   * Two flags rather than one, because two different questions are asked of this and folding
   * them together breaks whichever one loses. The prompt-and-guard callers - the close guard, the
   * update notice, `useSaveHistoryGuard` - mean "is there something a save would capture that is
   * not captured yet", and for them an exported report is nothing to lose. The export callers -
   * the control bar's Export menu, and the save dialog choosing which of the two exports to
   * offer - mean "does a mock report exist at all", and for them it very much still does:
   * narrowing `hasMockContent` to the unsaved sense made saving a report as Word and then again
   * as Markdown answer "there is nothing to export yet" on the second.
   */
  hasUnsavedMockContent: boolean;

  /**
   * Whether the backend serves the mock-interview routes, or `null` before that is known.
   *
   * Re-probed every time the backend comes back up rather than once at launch, so a client that
   * was open across the deployment that adds the feature picks it up instead of staying wrong
   * until it is restarted.
   *
   * `null` is treated as supported by the UI, not as unsupported. The flag exists to retire an
   * entry point that provably cannot work, and it is only ever certain in one direction: a `404`
   * is proof of absence, while "not asked yet" and "could not ask" are not proof of anything.
   * Blocking on those would hide a working feature every time the probe was merely slow.
   */
  mockInterviewSupported: boolean | null;
  /**
   * The price of an interview, live or mock, in credits per minute, or `undefined` before the backend has
   * said.
   *
   * `undefined` does not mean free and does not mean the shipped default - it means this ping
   * has not answered yet, or came from a backend old enough not to send it, and the renderer
   * falls back to its own compiled-in mirror for exactly that case. The real value is a
   * deployment setting (`CREDITS_PER_MINUTE` in the backend's config, env-overridable) rather
   * than a constant, so a "minutes remaining" figure computed from a compiled-in number can
   * silently disagree with what the backend actually charges.
   */
  creditsPerMinute?: number;
}

/** The app state as sent to the renderer, with the interview config reduced to a summary. */
// `transcripts` stays in main: no screen shows it, it grows for the whole interview, and this is
// cloned on every broadcast. `providedLLMModel` stays too: the app shows a generic "Lite model" / "Max model" label, and
// the exact backend model name is not something to put on screen.
export type RendererAppState = Omit<
  AppState,
  'interviewConfig' | 'providedLLMModel' | 'transcripts'
> & {
  interviewConfig: InterviewConfigSummary;
};
