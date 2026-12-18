import { type MockInterviewSessionState } from './mock-interview';
import { type ActionSuggestion, type LiveSuggestion } from './suggestion';

export enum RunningState {
  Idle = 'idle',
  Starting = 'starting',
  Running = 'running',
  Stopping = 'stopping',
}

export enum UserRole {
  User = 'user',
  TrialUser = 'trial_user',
  Admin = 'admin',
}

/** Full config, fetched on demand via `account.get()` - not carried in the app state. */
export interface InterviewConfig {
  fullName: string;
  profileData: string;
  context: string;
}

/**
 * What the app state carries about the interview config. The profile and context can run to
 * hundreds of KB, so main sends only what the UI renders and the dialog fetches the rest.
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
  isLoggedIn: boolean | null;
  isBackendLive: boolean | null;
  runningState: RunningState;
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
  interviewConfig: InterviewConfigSummary;
  interviewConfigLoaded: boolean;
  /**
   * Whether the signed-in account has finished or skipped the first-run wizard.
   *
   * Only meaningful once `interviewConfigLoaded` is true - before that it is the default rather
   * than an answer, which is why the gate on `/` waits for both.
   */
  onboardingCompleted: boolean;
  /**
   * The signed-in account's email. Distinct from `Config.email`, which is a credential the login
   * form persists only under "remember me" - blank for a user who declined it, and stale for the
   * previous user until the next sign-in. Read this to display who is signed in.
   */
  accountEmail: string;
  /** The account's username, which the interview goes by when no full name is set. */
  accountUsername: string;
  /**
   * Whether the arrays above hold a real interview rather than the placeholder copy the panels
   * are seeded with. Derived in main; the renderer only reads it.
   */
  hasHistory: boolean;

  /** Null until a mock interview has been started at least once this launch. */
  mockInterview: MockInterviewSessionState | null;

  /**
   * Whether the mock session holds an answer worth protecting from an unasked close or a
   * navigation away from the screen. Derived in main from answers that carry real content -
   * see the main-process `AppState`'s docstring for why this is not simply `answers.length`.
   */
  hasMockContent: boolean;

  /**
   * The same, minus a report already written to a file - see the main-process mirror for why the
   * two are separate. Guards and prompts read this one; the export surfaces read the one above.
   */
  hasUnsavedMockContent: boolean;

  /**
   * Whether the backend serves the mock-interview routes, or `null` while that is unknown.
   *
   * Only `false` is an answer to act on. See the main-process `AppState`'s docstring for why
   * `null` reads as available rather than as unavailable.
   */
  mockInterviewSupported: boolean | null;
  /**
   * The price of an interview, live or mock, in credits per minute, or `undefined` before the backend has
   * said (or before main answers it at all).
   *
   * `CREDITS_PER_MINUTE` in `lib/consts.ts` is a fallback mirror of this, used only while this
   * is `undefined` - the real value is a deployment setting, not a constant, so a "minutes
   * remaining" figure computed from the mirror can silently disagree with what the backend
   * actually charges.
   */
  creditsPerMinute?: number;
}
