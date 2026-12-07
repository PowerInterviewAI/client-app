import type { Language } from './language';
import type { UiLanguage } from './ui-language';

export type { Language };

export interface Config {
  // Interview language: what the ASR transcribes and what suggestions come back in.
  language: Language;

  // The language the app's own chrome is written in. A separate setting from `language` above -
  // see `types/ui-language.ts`.
  uiLanguage: UiLanguage;

  // Authentication
  sessionToken: string;
  email: string;
  password: string;
  rememberMe: boolean;

  // Transcription options
  audioInputDeviceName: string;

  // Panel auto-scroll preferences (persisted between sessions)
  autoScrollLiveSuggestions: boolean;
  autoScrollActionSuggestions: boolean;
  autoScrollTranscript: boolean;

  // Transcription bottom dock visibility (persisted between sessions)
  showTranscriptPanel: boolean;

  // Height the user dragged the transcription dock to, in px. null means automatic sizing.
  transcriptDockHeight: number | null;

  // Hint-only mode: suggestions come back as a headline plus keyword bullets rather than full
  // sentences. The default; full-sentence mode is the opt-out.
  hintOnlyMode: boolean;

  // Mock interview: also show what the live assistant would have suggested. The default; the
  // session bar turns it off for the run where composing unaided is the point.
  mockLiveHintsEnabled: boolean;

  // Hide the taskbar/Dock icon, pin on top and drop minimize while a live interview runs.
  hideTaskbarWhileRunning: boolean;

  // Let screen capture see the main window. The only input; stealth mode does not override it.
  allowScreenCapture: boolean;

  // Window opacity while a live interview runs out of stealth, 0.1-1 in 0.1 steps.
  liveOpacity: number;
}
