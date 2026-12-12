export const APP_NAME = 'Power Interview AI';

export const isMac = navigator.platform.toUpperCase().includes('MAC');
export const isWindows = navigator.platform.toUpperCase().startsWith('WIN');

/**
 * Fallback only, for while `AppState.creditsPerMinute` is `undefined` - before the first ping
 * answers, or against a backend old enough not to send it. The real price is a deployment
 * setting on the backend (`CREDITS_PER_MINUTE` in `app/cfg/payment.py`, env-overridable), not a
 * constant, so this mirror can silently disagree with what is actually charged and must never be
 * read as authoritative once the real value is known.
 */
export const CREDITS_PER_MINUTE = 10;

// maximum allowable RTT change (ms) before restarting audio agent
export const MAX_RTT_DIFF = 50;
export const MAX_AUDIO_DELAY_MS = 500;

// Mock interview: how long the microphone stays gated after the interviewer's audio finishes, to
// cover room reverb and Deepgram's own lookahead. Mirrors the main-process constant of the same
// name in src/main/consts.ts - kept separate because renderer and main code are compiled and
// bundled independently and cannot import across that boundary.
export const MOCK_TTS_TAIL_MS = 600;

// Backstop only, the same role ACTION_LOCK_MAX_HOLD_MS plays for the action-suggestion lock - see
// MicGate in mock-tts.service.ts for why a `finally` alone is not enough.
export const MOCK_TTS_GATE_MAX_HOLD_MS = 120_000;

// How long one sentence chunk may take to play before it is treated as never having played.
//
// The gate's watchdog covers the microphone in that case and nothing covered the *session*: an
// HTMLAudioElement that fires neither `ended` nor `error` - the documented reason that watchdog
// exists at all - parks `playQuestion` forever, so `speechFinished` is never sent, main stays in
// `Speaking`, and `ingestAnswer` drops every word the candidate says because the state is wrong.
// `Speaking` is the one state main arms no silence backstop in, so nothing else recovers it.
//
// Generous against a real chunk: they are capped at MOCK_SPEECH_CHUNK_MAX_CHARS, a few seconds of
// speech, so this only fires for an element that is not playing at all.
export const MOCK_TTS_CHUNK_TIMEOUT_MS = 60_000;
