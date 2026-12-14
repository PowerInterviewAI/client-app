/**
 * Configuration Store
 * Manages persistent application configuration locally
 */

import ElectronStore from 'electron-store';

import {
  LIVE_OPACITY_DEFAULT,
  opacityLevelAtOrBelow,
  STEALTH_OPACITY_DEFAULT,
  STEALTH_OPACITY_LEVELS,
} from '../consts.js';
import { DEFAULT_LANGUAGE, Language, resolveLanguage } from '../types/language.js';
import { DEFAULT_UI_LANGUAGE, resolveUiLanguage, UiLanguage } from '../types/ui-language.js';
import { resolveLiveOpacity } from '../utils/opacity.js';

// Runtime configuration (matches Config type in frontend)
export interface RuntimeConfig {
  /** Interview language: what the ASR transcribes and what suggestions come back in. */
  language: Language;

  /**
   * The language the app's own chrome is written in.
   *
   * A separate key from `language` above, not a view of it. See `types/ui-language.ts` for why
   * the two are never derived from each other.
   */
  uiLanguage: UiLanguage;
  sessionToken: string;
  rememberMe: boolean;
  email: string;
  audioInputDeviceName: string;

  // panel auto-scroll preferences
  autoScrollLiveSuggestions: boolean;
  autoScrollActionSuggestions: boolean;
  autoScrollTranscript: boolean;

  // hint-only mode: suggestions come back as a headline plus keyword bullets rather than full
  // sentences. The default for a new install; full-sentence mode is the opt-out.
  hintOnlyMode: boolean;

  // mock interview: also generate what the live assistant would have suggested for each
  // question. On by default - see the note on the default value below.
  mockLiveHintsEnabled: boolean;

  // Hide the taskbar/Dock icon, pin on top and drop minimize while a live interview runs.
  // Off by default: the window is a normal window unless stealth mode is on.
  hideTaskbarWhileRunning: boolean;

  // Let screen capture see the main window. Off by default: content protection is on unless the
  // user opts out here. This is the only input - stealth mode does not override it.
  allowScreenCapture: boolean;

  // macOS: the app has heard what the computer plays, so its System Audio Recording permission
  // works. Remembered because macOS cannot be asked, and finding out plays a tone.
  systemAudioHeard: boolean;

  // Window opacity while a live interview runs out of stealth, 20-100% in 20% steps. Stealth has its
  // own, cycled by hotkey and kept under `window.stealthOpacity`.
  liveOpacity: number;
}

// Default runtime configuration
const DEFAULT_RUNTIME_CONFIG: RuntimeConfig = {
  language: DEFAULT_LANGUAGE,

  // English, rather than a guess at the chrome language from `app.getLocale()`. An install that
  // is being upgraded has never been asked this question, and answering it from the OS would
  // move a working English UI under a user who did not ask for that - while a new install is
  // asked outright on the first step of the first-run wizard, where the options are listed by
  // endonym and picking one translates the step itself on the spot.
  uiLanguage: DEFAULT_UI_LANGUAGE,

  sessionToken: '',
  rememberMe: true,
  email: '',
  audioInputDeviceName: '',

  // default autoscroll preferences are enabled
  autoScrollLiveSuggestions: true,
  autoScrollActionSuggestions: true,
  autoScrollTranscript: true,

  // On by default: a candidate reads a hint at a glance mid-question, where a paragraph of prose
  // has to be scanned first. An existing install keeps whatever it was already on - see the
  // migration below.
  hintOnlyMode: true,

  // On by default. It was turned off on the grounds that a panel of model-written answers beside
  // the question stops the candidate composing their own, which is true and is not the whole of
  // it: off by default with the only control on the session bar, most people never found out the
  // comparison existed, and a hint they have to discover mid-question is worse than one they
  // chose in advance. It is asked outright in the first-run wizard now and settable from
  // Configuration, so the default is what someone who has not thought about it gets rather than
  // the only answer they are ever offered - and the session bar still turns it off for the run
  // where composing unaided is the point.
  mockLiveHintsEnabled: true,
  hideTaskbarWhileRunning: false,
  allowScreenCapture: false,
  systemAudioHeard: false,
  liveOpacity: LIVE_OPACITY_DEFAULT,
};

// interviewConf (full name, profile, context) used to be cached under `runtime`, but it's now
// backend-persisted and lives only in-memory (see AccountService/AppStateService).
export interface LegacyInterviewConf {
  username?: string;
  profileData?: string;
  jobDescription?: string;
}

type StoredRuntime = Partial<RuntimeConfig> & {
  interviewConf?: LegacyInterviewConf;
  /** The remembered password, safeStorage-encrypted and base64. Only credential-store touches it. */
  passwordEnc?: string;
  /** Plaintext password written by builds before encryption; migrated away after `ready`. */
  password?: string;
};

interface StoredConfig {
  window?: {
    bounds?: { x: number; y: number; width: number; height: number };
    stealth?: boolean;
    zoomFactor?: number;
    stealthOpacity?: number;
    /** `stealthOpacity` before it was named for the mode it applies to; read forward once. */
    opacityLevel?: number;
  };
  runtime?: StoredRuntime;

  /** Account id that claimed the leftover pre-sync config; see AccountService.migrateLegacyConfig. */
  legacyInterviewConfOwner?: string;
}

class ConfigStore {
  private store: ElectronStore<StoredConfig>;

  constructor() {
    this.store = new ElectronStore<StoredConfig>({
      name: 'config',
      defaults: {
        runtime: DEFAULT_RUNTIME_CONFIG,
      },
    });
  }

  /**
   * Get runtime configuration from local store.
   *
   * `interviewConf` is stripped: it is a pre-sync leftover awaiting migration, and this object
   * is handed to the renderer over `config:get`. The CV reaches the renderer only through
   * `account:get`. The password keys are stripped for the same reason; the login form gets the
   * decrypted password over `auth:get-saved-credentials`.
   */
  getConfig(): RuntimeConfig {
    const stored: StoredRuntime = { ...this.store.get('runtime', DEFAULT_RUNTIME_CONFIG) };
    delete stored.interviewConf;
    delete stored.passwordEnc;
    delete stored.password;
    const config = { ...DEFAULT_RUNTIME_CONFIG, ...stored } as RuntimeConfig;

    // Resolved on the way out, not on the way in. The disk holds whatever some build wrote -
    // a language a later release dropped, or one an older one never knew - and every consumer
    // reads through here, so this is the one place that can stop an unknown code reaching the
    // ASR URL and the request bodies.
    config.language = resolveLanguage(config.language);

    // Same treatment, one step further: an unresolved UI language reaches a lookup in the
    // locale table rather than a request body, and comes back undefined - which renders an app
    // with no text in it at all.
    config.uiLanguage = resolveUiLanguage(config.uiLanguage);

    // Goes straight to `setOpacity`, where 0 is an invisible window nobody can find to fix.
    config.liveOpacity = resolveLiveOpacity(config.liveOpacity);

    return config;
  }

  /**
   * Update runtime configuration in local store.
   *
   * Merges onto the raw stored object rather than `getConfig()`, so a leftover `interviewConf`
   * survives the write instead of being dropped before AccountService can migrate it. The same
   * goes for a legacy plaintext `password`, which is migrated after `ready`. The password keys
   * are never taken from `updates`: `config:update` is renderer-reachable, and only
   * credential-store writes them.
   */
  updateConfig(updates: Partial<RuntimeConfig>): RuntimeConfig {
    const stored = this.getStoredRuntime() ?? {};
    const safeUpdates: StoredRuntime = { ...updates };
    delete safeUpdates.password;
    delete safeUpdates.passwordEnc;
    this.store.set('runtime', { ...DEFAULT_RUNTIME_CONFIG, ...stored, ...safeUpdates });
    return this.getConfig();
  }

  /**
   * Raw stored runtime object, without default backfill.
   *
   * Needed by migrations that must distinguish "absent on disk" from "set to the default",
   * and to reach keys that are no longer part of `RuntimeConfig`.
   */
  getStoredRuntime(): StoredRuntime | undefined {
    return this.store.get('runtime');
  }

  setStoredRuntime(runtime: StoredRuntime): void {
    this.store.set('runtime', runtime);
  }

  getLegacyInterviewConfOwner(): string | undefined {
    return this.store.get('legacyInterviewConfOwner');
  }

  setLegacyInterviewConfOwner(accountId: string): void {
    this.store.set('legacyInterviewConfOwner', accountId);
  }

  clearLegacyInterviewConfOwner(): void {
    this.store.delete('legacyInterviewConfOwner');
  }

  /**
   * Reset runtime configuration to defaults
   */
  resetRuntimeConfig(): RuntimeConfig {
    this.store.set('runtime', DEFAULT_RUNTIME_CONFIG);
    return DEFAULT_RUNTIME_CONFIG;
  }

  /**
   * Get window bounds
   */
  getWindowBounds(): { x?: number; y?: number; width: number; height: number } | undefined {
    return this.store.get('window.bounds');
  }

  /**
   * Save window bounds
   */
  saveWindowBounds(bounds: { x?: number; y?: number; width: number; height: number }): void {
    // sanitize before persisting: avoid saving nonsensical dimensions
    type MaybeBounds = Partial<{ x: number; y: number; width: number; height: number }>;
    const sanitized: MaybeBounds = { ...bounds };
    if (!sanitized.width || sanitized.width <= 0) {
      delete sanitized.width;
    }
    if (!sanitized.height || sanitized.height <= 0) {
      delete sanitized.height;
    }
    this.store.set('window.bounds', sanitized);
  }

  /**
   * Get stealth mode state
   */
  getStealth(): boolean {
    return this.store.get('window.stealth', false);
  }

  /**
   * Set stealth mode state
   */
  setStealth(enabled: boolean): void {
    this.store.set('window.stealth', enabled);
  }

  /**
   * Window opacity in stealth mode, as last cycled to; the pre-rename key is read forward. Only the
   * hotkey writes it, so an install that never pressed it has nothing stored and gets the default.
   * A stored value is snapped onto the current levels, which an older build's 0.73 or 0.9 is not.
   */
  getStealthOpacity(): number {
    const stored = this.store.get('window.stealthOpacity') ?? this.store.get('window.opacityLevel');
    return typeof stored === 'number' && stored > 0 && stored <= 1
      ? opacityLevelAtOrBelow(STEALTH_OPACITY_LEVELS, stored)
      : STEALTH_OPACITY_DEFAULT;
  }

  setStealthOpacity(level: number): void {
    this.store.set('window.stealthOpacity', level);
    this.store.delete('window.opacityLevel');
  }

  /**
   * Get stored zoom factor (1 if not set)
   */
  getZoomFactor(): number {
    return this.store.get('window.zoomFactor', 1) as number;
  }

  /**
   * Persist zoom factor
   */
  saveZoomFactor(factor: number): void {
    this.store.set('window.zoomFactor', factor);
  }
}

export const configStore = new ConfigStore();

// ensure that newly added runtime keys have sane defaults when migrating
// only add the scroll flags if they aren't already present in the store;
// calling updateConfig unconditionally would reset the user's choice each
// restart, which is why autoScroll was bouncing back to true.
(() => {
  // read the raw stored object so we can test for undefined values
  const raw = configStore.getStoredRuntime();
  const migration: Partial<RuntimeConfig> = {};
  if (raw?.autoScrollLiveSuggestions === undefined) {
    migration.autoScrollLiveSuggestions = true;
  }
  if (raw?.autoScrollActionSuggestions === undefined) {
    migration.autoScrollActionSuggestions = true;
  }
  if (raw?.autoScrollTranscript === undefined) {
    migration.autoScrollTranscript = true;
  }
  if (raw?.hintOnlyMode === undefined) {
    // `professionalMode` is what this setting was called before it was renamed for the two modes
    // it actually switches between. An install that carries it keeps the mode it was left on;
    // one that does not is either new or predates the setting, and takes the new default.
    const legacy = (raw as (StoredRuntime & Record<string, unknown>) | undefined)?.professionalMode;
    migration.hintOnlyMode = typeof legacy === 'boolean' ? legacy : true;
  }
  if (raw?.uiLanguage === undefined) {
    // Written explicitly rather than left to the default backfill in `getConfig`, so that an
    // install which has been running in English keeps English on disk even if a later release
    // changes what a fresh install defaults to.
    migration.uiLanguage = DEFAULT_UI_LANGUAGE;
  }
  if (raw?.mockLiveHintsEnabled === undefined) {
    // `mockLiveSuggestionsEnabled` is the pre-rename name, and it is read forward for the same
    // reason `professionalMode` is: the setting means what it meant and now defaults the way it
    // defaulted, so a stored value is either the same default or a choice worth keeping.
    const legacy = (raw as (StoredRuntime & Record<string, unknown>) | undefined)
      ?.mockLiveSuggestionsEnabled;
    migration.mockLiveHintsEnabled = typeof legacy === 'boolean' ? legacy : true;
  }
  if (raw?.hideTaskbarWhileRunning === undefined) migration.hideTaskbarWhileRunning = false;
  if (raw?.allowScreenCapture === undefined) migration.allowScreenCapture = false;
  if (raw?.systemAudioHeard === undefined) migration.systemAudioHeard = false;
  if (raw?.liveOpacity === undefined) migration.liveOpacity = LIVE_OPACITY_DEFAULT;
  // perform migration only if there are values to set
  if (Object.keys(migration).length > 0) {
    configStore.updateConfig(migration);
  }
})(); // migration block

/**
 * Drop a key `RuntimeConfig` no longer declares, so a value from before it was retired does not
 * survive forever on an upgraded install - every read and write in this file spreads the raw
 * stored object through, and nothing else strips a key TypeScript no longer knows about.
 */
function scrubRetiredKey(key: string): void {
  const raw = configStore.getStoredRuntime() as
    | (StoredRuntime & Record<string, unknown>)
    | undefined;
  if (raw && key in raw) {
    delete raw[key];
    configStore.setStoredRuntime(raw);
  }
}

// `llmConf` backed the removed bring-your-own-API-key feature and could hold a real provider key
// in plaintext - this one matters for more than tidiness.
scrubRetiredKey('llmConf');

// `onboardingCompleted` recorded whether the first-run wizard had run on this machine. It lives
// on the account now, which is the only place that can tell a user who has set up before from a
// second account on a shared machine - so the local copy is not merely unread, it is a second
// answer to a question that has one.
scrubRetiredKey('onboardingCompleted');

// `lastSessionMode` recorded which session the control bar's split Start button should launch
// by default. That button is gone - starting is a home-screen decision now, where both kinds are
// named outright - so nothing reads it and nothing should keep writing it.
scrubRetiredKey('lastSessionMode');

// `professionalMode` was renamed to `hintOnlyMode`, whose migration above reads it one last time
// to carry the user's choice across. Scrubbed after that, so the two can never disagree.
scrubRetiredKey('professionalMode');

// `mockLiveSuggestionsEnabled` is `mockLiveHintsEnabled` under its old name, whose migration
// above reads it one last time. Scrubbed after that, so the two can never disagree.
scrubRetiredKey('mockLiveSuggestionsEnabled');

// `headphoneNoticeAcknowledged` belonged to a notice asking for headphones, which is gone. Not
// sensitive, but left here for the same reason `llmConf` is: nothing else will ever remove it.
scrubRetiredKey('headphoneNoticeAcknowledged');

// The live transcript dock is gone; the live panel shows what the interviewer says.
// `autoScrollTranscript` stays: the mock interview's transcript panel reads it.
scrubRetiredKey('showTranscriptPanel');
scrubRetiredKey('transcriptDockHeight');

// Read (but do not yet delete) any leftover local copy, so AccountService can migrate it
// onto the account. Deleting here unconditionally would destroy the only copy whenever the
// first launch after upgrade happens to be offline.
let legacyInterviewConf: LegacyInterviewConf | null =
  configStore.getStoredRuntime()?.interviewConf ?? null;

export function getLegacyInterviewConf(): LegacyInterviewConf | null {
  return legacyInterviewConf;
}

/**
 * Account id that claimed the leftover pre-sync config.
 *
 * Persisted rather than held in memory: a failed migration deliberately keeps the local copy
 * for retry, and an in-process-only claim is lost on restart. Without this, a second user
 * signing in first after that restart would inherit the first user's CV.
 */
export function getLegacyInterviewConfOwner(): string | null {
  return configStore.getLegacyInterviewConfOwner() ?? null;
}

export function claimLegacyInterviewConf(accountId: string): void {
  configStore.setLegacyInterviewConfOwner(accountId);
}

// Called once the account is known to hold the config, so it stops lingering on disk.
// The in-memory copy goes too: it outlives sign-out, so leaving it would let a later
// sign-in on the same process migrate one user's CV onto a different account.
export function clearLegacyInterviewConf(): void {
  legacyInterviewConf = null;
  configStore.clearLegacyInterviewConfOwner();

  const raw = configStore.getStoredRuntime();
  if (raw && 'interviewConf' in raw) {
    delete raw.interviewConf;
    configStore.setStoredRuntime(raw);
  }
}
