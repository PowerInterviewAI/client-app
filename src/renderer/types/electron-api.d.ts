import type { AppState } from './app-state';
import type { Config } from './config';
import type { ExportFormat } from './export';
import type { MockInterviewSetup } from './mock-interview';
import type { SubscriptionPlanInfo } from './payment';
import type { PushNotification } from './push-notification';

export {};

declare global {
  interface ElectronAPI {
    // Host OS, exposed statically at preload time (no IPC round-trip)
    platform: 'darwin' | 'win32' | 'linux';

    // Hotkey scroll events
    onHotkeyScroll: (
      callback: (section: string, direction: 'up' | 'down' | 'end') => void
    ) => () => void;

    // Hotkey stop assistant event
    onHotkeyStopAssistant: (callback: () => void) => () => void;
    onHotkeyToggleSuggestionMode: (callback: () => void) => () => void;

    // Configuration management
    config: {
      get: () => Promise<Config>;
      update: (updates: Partial<Config>) => Promise<Config>;
    };

    // Authentication management
    auth: {
      sendVerificationCode: (email: string) => Promise<{ success: boolean; error?: string }>;
      verifyEmailCode: (
        email: string,
        code: string
      ) => Promise<{ success: boolean; error?: string }>;
      signup: (
        username: string,
        email: string,
        password: string,
        verificationCode: string
      ) => Promise<{ success: boolean; error?: string }>;
      login: (
        email: string,
        password: string
      ) => Promise<{ success: boolean; error?: string; savedPasswordCleared?: boolean }>;
      getSavedCredentials: () => Promise<{ rememberMe: boolean; email: string; password: string }>;
      logout: () => Promise<{ success: boolean; error?: string }>;
      // Succeeds whether or not the address has an account: the backend answers identically
      // either way so it cannot be used to test who is registered.
      forgotPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
      verifyPasswordResetCode: (
        email: string,
        code: string
      ) => Promise<{ success: boolean; error?: string }>;
      resetPassword: (
        email: string,
        code: string,
        newPassword: string
      ) => Promise<{ success: boolean; error?: string }>;
    };

    // Account config management (full name, profile, context) - synced with the backend
    account: {
      update: (
        fullName: string,
        profileData: string,
        context: string
      ) => Promise<{ success: boolean; error?: string }>;
      refresh: () => Promise<{ success: boolean; error?: string }>;
      get: () => Promise<{
        success: boolean;
        data: { fullName: string; profileData: string; context: string };
        error?: string;
      }>;
      setOnboardingCompleted: (completed: boolean) => Promise<{ success: boolean; error?: string }>;
      /** Opens the website's account area in the browser, signed in as this account. */
      openWeb: (
        page: 'overview' | 'billing' | 'security',
        plan?: string
      ) => Promise<{ success: boolean; error?: string }>;
    };

    // The passes on sale; buying one opens the website (account.openWeb)
    payment: {
      getPlans: () => Promise<{ success: boolean; data?: SubscriptionPlanInfo[]; error?: string }>;
    };

    // App state management
    appState: {
      get: () => Promise<AppState>;
      update: (updates: Partial<AppState>) => Promise<AppState>;
    };

    // Pushed app-state updates from main process
    onAppStateUpdated: (callback: (state: AppState) => void) => () => void;

    // Transcription management
    transcription: {
      clear: () => Promise<void>;
      start: () => Promise<void>;
      stop: () => Promise<void>;
      ingest: (payload: {
        channel: 'ch_0' | 'ch_1';
        type: 'partial' | 'final';
        text: string;
      }) => Promise<void>;
      setSessionToken: (token: string) => Promise<void>;
      channelDisconnected: (channel: 'ch_0' | 'ch_1') => Promise<void>;
      enableLoopbackAudio: () => Promise<void>;
      disableLoopbackAudio: () => Promise<void>;
    };

    // Live suggestion management
    liveSuggestion: {
      clear: () => Promise<void>;
      stop: () => Promise<void>;
    };

    // Action suggestion management
    actionSuggestion: {
      clear: () => Promise<void>;
      stop: () => Promise<void>;
      capture: () => Promise<void>;
      clearImages: () => Promise<void>;
      trigger: () => Promise<void>;
    };

    // Mock interview management. State itself travels on AppState.mockInterview, pushed the
    // same way as everything else - these calls only ever request a transition.
    mockInterview: {
      start: (setup: MockInterviewSetup) => Promise<void>;
      synthesizeChunk: (index: number) => Promise<ArrayBuffer | null>;
      speechFinished: () => Promise<void>;
      speechFailed: () => Promise<void>;
      ingestAnswer: (payload: { type: 'partial' | 'final'; text: string }) => Promise<void>;
      answerFinished: () => Promise<void>;
      answerReady: () => Promise<void>;
      requestHint: () => Promise<void>;
      setHearing: (hearing: import('./mock-interview').MockHearing) => Promise<void>;
      retryScoring: () => Promise<void>;
      endSession: () => Promise<void>;
      clear: () => Promise<void>;
    };

    // Push notification listener
    onPushNotification: (callback: (notification: PushNotification) => void) => () => void;

    // Tools management
    tools: {
      exportTranscript: (format: ExportFormat) => Promise<string | null>;
      exportMockReport: (format: ExportFormat) => Promise<string | null>;
      clearAll: () => Promise<void>;
      setPlaceholderData: () => Promise<void>;
    };

    // Auto-updater management
    autoUpdater: {
      checkForUpdates: () => Promise<{ success: boolean; error?: string }>;
      quitAndInstall: () => Promise<{ success: boolean; error?: string }>;
      getVersion: () => Promise<{ success: boolean; version?: string; error?: string }>;
      onStatusUpdate: (
        callback: (data: {
          status:
            | 'checking'
            | 'available'
            | 'not-available'
            | 'downloading'
            | 'downloaded'
            | 'error';
          info: { version: string; releaseDate: string; releaseNotes?: string } | null;
          progress?: {
            bytesPerSecond: number;
            percent: number;
            transferred: number;
            total: number;
          } | null;
          error?: string;
        }) => void
      ) => () => void;
    };

    // Window controls
    close: () => void;
    minimize: () => void;
    maximize: () => void;

    // Main vetoes a close that would drop an unsaved interview and asks here instead. Exactly
    // one of confirmClose/cancelClose has to be sent back, or the window never closes.
    onSaveHistoryPrompt: (callback: () => void) => () => void;
    confirmClose: () => void;
    cancelClose: () => void;

    // Zoom controls
    zoom: {
      increase: () => void;
      decrease: () => void;
      reset: () => void;
      getFactor: () => Promise<number>;
      /** Resolves with the factor actually applied, which may have been clamped. */
      setFactor: (factor: number) => Promise<number>;
      onChange: (callback: (percent: number) => void) => () => void;
    };

    // macOS permission checks
    permissions: {
      checkAll: () => Promise<{
        mic: 'not-determined' | 'denied' | 'granted' | 'restricted' | 'unknown';
        screen: 'not-determined' | 'denied' | 'granted' | 'restricted' | 'unknown';
        // True when Screen Recording shows 'granted' but was granted after this process
        // launched - macOS won't apply it to a live capture until the app is relaunched.
        screenNeedsRelaunch: boolean;
      }>;
      requestMicrophone: () => Promise<boolean>;
      openSettings: (pane: 'microphone' | 'screen' | 'sound') => Promise<void>;
      relaunch: () => Promise<void>;
    };

    // Open external URL in user's default browser
    openExternal: (url: string) => Promise<{ success: boolean; error?: string }>;
    openFile: (filePath: string) => Promise<{ success: boolean; error?: string }>;
    showInFolder: (filePath: string) => Promise<void>;
    /** The folder holding main.log. Resolves to an error message, empty on success. */
    openLogFolder: () => Promise<string>;

    // Stealth control helpers
    setStealth: (isStealth: boolean) => void;
    toggleStealth: () => void;
  }

  interface Window {
    electronAPI?: ElectronAPI;
  }
}
