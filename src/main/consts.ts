import { BACKEND_URL, WEBSITE_URL } from './domain.js';
import { EnvUtil } from './utils/env.js';

export const BACKEND_BASE_URL = EnvUtil.isDev() ? 'http://localhost:8080' : BACKEND_URL;

// The website, whose account area is where billing, payment history and the password are managed.
// The app links there rather than keeping its own copy (see web-account.service.ts).
export const WEBSITE_BASE_URL = EnvUtil.isDev() ? 'http://localhost:3000' : WEBSITE_URL;

/**
 * How long to wait for a sign-in code before opening the page without one. The button that asked
 * is disabled meanwhile, and with no limit a stalled connection held it for the network stack's
 * own timeout - minutes - when the page opens fine without a code and asks the user to sign in.
 */
export const HANDOFF_TIMEOUT_MS = 8000;

/**
 * The sign-in, sign-up and recovery forms. A server that accepts the connection and never answers
 * held the form's spinner for the network stack's own timeout, minutes. Generous, because giving up
 * on a sign-up or a reset that did go through makes the retry read as a failure.
 */
export const AUTH_TIMEOUT_MS = 45_000;

/**
 * Sign-out clears the app only once this request settles, so the account and its interview stay on
 * screen for as long as it takes.
 */
export const LOGOUT_TIMEOUT_MS = 8000;

// GitHub repo the release/publish workflow ships to. macOS reads releases from here directly
// (see mac-update.util.ts) since Squirrel.Mac's silent update needs real Developer ID signing,
// which installs from before v1.9.5 do not have.
export const GITHUB_RELEASES_OWNER = 'PowerInterviewAI';
export const GITHUB_RELEASES_REPO = 'client-app';

// Minimum allowed dimensions for window bounds. The renderer degrades gracefully below its
// preferred layout - the suggestion panels flex and scroll - so this only has to leave room for the
// window chrome and a readable panel, not the full preferred layout.
export const MIN_WIDTH = 840;
export const MIN_HEIGHT = 600;

// Bounds a first launch starts with, before the user resizes and we persist their choice.
export const DEFAULT_WIDTH = 1024;
export const DEFAULT_HEIGHT = 768;

// Transcript constants
export const TRANSCRIPT_INTER_TRANSCRIPT_GAP_MS = 5000;

// How long a partial stands with nothing more arriving. The ASR sends one about every second while
// someone speaks and a final soon after they stop, but not always: a dropped socket never sends it,
// and neither does a cough heard as a word and then withdrawn. The candidate's would otherwise hold
// back the next answer (it did, for 15 seconds), and lend its start time to whatever is said next.
export const PARTIAL_STALE_MS = 4000;

// Most recent transcript entries sent with a suggestion request. The backend already slices to
// its own MAX_TRANSCRIPTS_NUM before building the prompt, so everything beyond this was upload
// cost for no effect - and it grew for the whole interview.
//
// Deliberately larger than the backend's window, so a change there does not silently starve the
// prompt. This does NOT bound retained history: the end-of-interview summary and the .docx/.md
// export read the full transcript from app state.
export const TRANSCRIPT_UPLOAD_LIMIT = 60;

// How long an interviewer turn that is neither a clear question nor clear filler is allowed to
// settle before it is answered. An ASR final is an acoustic endpoint, not the end of a thought, so
// a question broken by a thinking pause ("So tell me about" ... "your Kafka work") arrives as two
// finals: without this the first fires a request that the second immediately aborts, and the card
// rewrites itself under the candidate mid-read.
//
// Paid for only by turns that reach TurnVerdict.Uncertain. A turn ending in a question mark, or a
// punctuated directive, is answered with no added latency at all - see interviewer-turn.ts.
//
// LIVE_SUGGESTION_RENDER_DELAY_MS does NOT make this redundant, which is the obvious reason to
// delete it. That delay only bounds how long an *empty* card waits; the first streamed chunk calls
// publish() and renders immediately, bypassing it. So a fragment whose request beats its own
// continuation to a first token puts a partial answer to half a question on screen no matter what
// the render delay is set to. Not issuing the request until the turn has settled is the only point
// where that is actually preventable.
export const INTERVIEWER_TURN_SETTLE_MS = 700;

// The ASR finalises on a pause as short as 300 ms, so a speaker can be well into the rest of the
// sentence when that window closes. While their words are this recent it stays open. Bounded, so a
// partial whose final never arrives cannot hold the question.
export const INTERVIEWER_PARTIAL_FRESH_MS = 1500;

// Suggestion constants
export const LIVE_SUGGESTION_GAP_MS = 2000;

// A question waits for the candidate to go quiet before it is sent. More speech than this since it
// was asked means they are answering it themselves, and it is dropped. Measured in time rather than
// words so it holds in languages written without spaces. Long enough for "That's a great question,
// let me think about that for a second".
export const SELF_STALL_MAX_MS = 4000;

// How far into a session with the candidate heard and the interviewer not, the waiting screen says
// so: the call is probably playing through another device.
export const INTERVIEWER_UNHEARD_MS = 30_000;
export const LIVE_SUGGESTION_NO_SUGGESTION = 'NO_SUGGESTION_NEEDED';

// How long a live-suggestion card waits before it is allowed to render at all. The backend's
// speculative gate (LLMService.turn_needs_answer) runs beside the answer generation and can
// suppress the whole response after it has already started - within roughly this long. Rendering
// a Pending card immediately would make every suppressed turn flash a spinner and then vanish,
// which is worse than the delay: a card that disappears reads as broken, one that never appears
// reads as nothing having happened, which is correct for a "yeah, got it".
//
// Not a cap on generation - a genuinely slow real answer still renders once this fires, it just
// starts one step behind instead of at the first byte.
export const LIVE_SUGGESTION_RENDER_DELAY_MS = 900;
// New captures one trigger may carry, and the most images it sends once earlier captures from the
// same session ride along (see utils/action-images.ts). The backend enforces both
// (MAX_ACTION_IMAGES, MAX_ACTION_TOTAL_IMAGES), so a change here ships after the backend's.
export const ACTION_SUGGESTION_MAX_CAPTURES = 6;
export const ACTION_SUGGESTION_MAX_IMAGES = 12;
export const ACTION_TIMEOUT_MS = 30_000; // 30 seconds
// A deadline on the whole upload, so generous: an uplink shared with the video call can need most of a
// minute for one screenshot, and giving up on it fails the same way every time it is tried again.
export const CAPTURE_UPLOAD_TIMEOUT_MS = 120_000;

// Longest edge a screenshot is captured at. Capturing at full physical resolution meant
// NativeImage.toPNG() - which is synchronous, on the main process - ran on a 4K bitmap and
// stalled the event loop for hundreds of milliseconds per capture, blocking IPC, transcript
// ingest and any in-flight suggestion stream. It also drove the request payload, which the
// backend then base64-inflates by a third.
//
// Not lower than this: the model has to read code and stack traces off these screenshots, and
// the failure mode of over-shrinking is silent - a confident answer about a blurry image.
export const CAPTURE_MAX_EDGE_PX = 1920;

// How long to wait after re-protecting a capturable window before the app takes its own
// screenshot. setContentProtection lands on the next desktop composition, not when it returns,
// so a capture started at once can still contain the window it was meant to exclude.
export const CAPTURE_PROTECTION_SETTLE_MS = 100;

// How long a suggestion request may spend *reaching* the backend - DNS, TLS, the upload, and the
// response headers coming back. Shared by all three suggestion paths, because none of it depends
// on what was asked for.
//
// This used to be part of the time-to-first-byte budgets below rather than a budget of its own,
// and the two measure different things. The request body carries the whole profile and the whole
// context, each of which can run to 128,000 characters, so on a domestic uplink the upload alone
// is seconds - and every one of those seconds came out of the allowance for the model's first
// token. The symptom is a timeout error on a request that was working, more often the slower the
// connection and the longer the CV, which is the opposite of what a timeout should key on.
//
// A `StreamingResponse` sends its headers before its generator produces anything, so the moment
// this deadline covers ends when the backend has accepted the request - not when it has decided
// anything about it.
export const SUGGESTION_CONNECT_MS = 15_000;

// Time to the first byte of the answer, measured from the response headers rather than from the
// request. Separate budgets: an action request carries up to twelve screenshots (six new, the rest from earlier triggers) and the backend
// base64-encodes them before the provider emits a token, so it starts far slower than a live
// suggestion. These bound a generation that never starts, not one that is merely long.
export const LIVE_SUGGESTION_TTFB_MS = 20_000;
export const ACTION_SUGGESTION_TTFB_MS = 45_000;

// Gap between chunks once a stream is flowing. Reset on every chunk, so this never caps a
// long-but-healthy generation.
export const SUGGESTION_STALL_MS = 15_000;

// How often a hidden-surface window is moved back to the top of the z-order.
export const RAISE_INTERVAL_MS = 2000;

// Window opacity in stealth mode, highest first: each press of the hotkey steps down 20% and wraps
// back to the top, and the choice is remembered. Starts at the top, since the window is still read.
// The top is 80%, never opaque: stealth is laid over the call, which has to show through.
export const STEALTH_OPACITY_LEVELS = [0.8, 0.6, 0.4, 0.2] as const;
export const STEALTH_OPACITY_DEFAULT = STEALTH_OPACITY_LEVELS[0];

/**
 * The highest of `levels` at or below `value`, or the lowest when `value` is under all of them.
 * A saved opacity that is not a current level (an older build's) rounds down, never up: the window
 * is laid over a call, and coming back more see-through than it was is the safer surprise.
 */
export function opacityLevelAtOrBelow(levels: readonly number[], value: number): number {
  const fits = levels.filter((level) => level <= value + 1e-9);
  return fits.length > 0 ? Math.max(...fits) : Math.min(...levels);
}

// Window opacity while a live interview runs out of stealth, in 20% steps up to fully opaque.
// Mirrored in src/renderer/lib/opacity.ts for the controls.
export const LIVE_OPACITY_LEVELS = [0.2, 0.4, 0.6, 0.8, 1] as const;
export const LIVE_OPACITY_MIN = LIVE_OPACITY_LEVELS[0];
export const LIVE_OPACITY_MAX = 1;
export const LIVE_OPACITY_DEFAULT = 0.8;

// Zoom feature constants
export const ZOOM_STEP = 0.1; // factor increment/decrement
export const ZOOM_MIN_FACTOR = 0.5;
export const ZOOM_MAX_FACTOR = 3.0;

// Mock interview constants
//
// How long the microphone stays gated after the interviewer's audio finishes playing, to cover
// room reverb and Deepgram's own lookahead. The gate itself is released the moment playback ends
// (or fails) - this is the tail added on top, not the gate's own duration.
export const MOCK_TTS_TAIL_MS = 600;

// Backstop only. The gate is released explicitly on every path (ended, error, skip,
// end-interview); this exists so an `HTMLAudioElement` that never fires either event cannot leave
// the mic muted for the rest of the session. Well above the longest real question audio.
export const MOCK_TTS_GATE_MAX_HOLD_MS = 120_000;

// How long `installQuestion` waits for the question's first sentence to come back from /speak
// before putting the question on screen without it.
//
// The wait is the whole point: the text and the voice have to start together, and synthesis is a
// network round trip that used to happen *after* the question was broadcast - so the words went
// up and the voice followed a second or two later. Paid during `Generating`, where a spinner is
// already on screen for the question's own LLM call, so it reads as that call taking slightly
// longer rather than as a new pause of its own.
//
// The cap exists because exceeding it is not a failure: the question goes up, the renderer asks
// for chunk 0, and that request joins the synthesis already in flight rather than starting a
// second one - which is exactly the behaviour this replaced, reached only when synthesis is slow
// enough that holding the question back would be worse.
export const MOCK_TTS_PRIME_MS = 5_000;

// Sentence-chunk bounds for the question text sent to /speak, one chunk at a time so the first
// chunk starts playing before the whole question has synthesized. Minimum guards against a chunk
// like "Mr." registering as a full sentence; maximum guards a run-on sentence with no punctuation.
export const MOCK_SPEECH_CHUNK_MIN_CHARS = 40;
export const MOCK_SPEECH_CHUNK_MAX_CHARS = 240;

// A candidate who has already been probed on the same question twice should move to the next one
// regardless of how the answer reads - a third follow-up is a stalled interview, not a thorough
// one. Enforced client-side as a hard cap on top of the backend's own "next" bias.
export const MOCK_MAX_FOLLOW_UPS_PER_QUESTION = 2;

// Silence backstop for "Done answering" - a candidate who stops talking for this long without
// pressing the button is treated as finished. The button is the real mechanism; this only covers
// someone who forgets it exists. Deliberately generous: a pause to think must not auto-submit.
export const MOCK_ANSWER_SILENCE_MS = 8_000;

// Backstop for a Listening state that never receives a single word - a dead microphone (unplugged,
// permission revoked mid-session, a device error), not a candidate who is merely thinking. Far more
// generous than MOCK_ANSWER_SILENCE_MS because normal think-time before answering starts must never
// trigger it: this only fires when nothing at all - not one partial transcript - arrives while
// Listening. Without it, a mic that dies before the candidate says anything left the session
// waiting forever with no automatic recovery, recoverable only by the candidate noticing and
// ending the interview by hand.
export const MOCK_LISTENING_SILENCE_MS = 60_000;

// How long after a mock question has been asked in full its hint is requested. In a real interview
// the answer cannot come before the question is over, and a candidate who is shown one at once reads
// it instead of thinking.
export const MOCK_HINT_DELAY_MS = 2_000;
