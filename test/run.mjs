/**
 * Main-process checks. Run with `pnpm test:main` (builds electron-dist first).
 *
 * Deliberately dependency-free: these cover a couple of invariants that fail silently in
 * production (losing a not-yet-migrated CV, shipping one over IPC on a timer) and are not worth
 * pulling a test framework in for. Requires Node >= 22.15 for `module.registerHooks`.
 */
import fs from 'node:fs';

import { stubElectron } from './helpers.mjs';

// Must run before any module under test is imported.
const userDataDir = stubElectron();

const failures = [];
for (const module of [
  './config-store.test.mjs',
  // After config-store: that one seeds the store file and asserts on the leftover pre-sync
  // config, and this one writes to the same store.
  './language.test.mjs',
  // After language.test.mjs: both write to the same store, and this one asserts on what a
  // chrome language round-trip leaves on disk.
  './ui-language.test.mjs',
  // Source-level and independent of the store, so it sits beside the locale checks rather than
  // with the other renderer-source files further down.
  './ui-text-routing.test.mjs',
  // Transpiles the two renderer locales and runs them, which is the only check that executes
  // their parameterised strings rather than type-checking them.
  './locale-runtime.test.mjs',
  './app-state.test.mjs',
  './balance.test.mjs',
  './account.test.mjs',
  // After account.test.mjs: both swap the accountService singleton's client, and that one's
  // sequence depends on the pull it sets up for itself.
  './onboarding-write.test.mjs',
  './stealth-surface.test.mjs',
  './stealth-toggle.test.mjs',
  './stealth-dock.test.mjs',
  './content-protection.test.mjs',
  // After the stealth tests: it drives the shared appStateService singleton, and the dock test
  // reads the same running state through its own copy of window-control.
  './running-surface.test.mjs',
  './live-opacity.test.mjs',
  './tools-export.test.mjs',
  './mock-export.test.mjs',
  // After tools-export: it drives the shared appStateService singleton through the placeholder
  // and back, which the export helpers above do not read.
  './save-history.test.mjs',
  // Drives mockInterviewService through a real session via a fake global fetch - after
  // save-history, which is the last test to depend on appStateService's placeholder state.
  './mock-interview-state.test.mjs',
  // Same harness and the same shared service singleton, so it follows the state machine's own
  // file rather than running beside it.
  './mock-live-hint.test.mjs',
  // Same again, and it additionally moves the stored language for the length of its own run -
  // restored in a finally, but it stays next to the other session-driving files rather than
  // beside `language.test.mjs`, which asserts on what is on disk.
  './mock-text-only-turn.test.mjs',
  // Same harness again. It holds a /speak response open to watch what the session does while the
  // first sentence is synthesizing, so it clears the service on every branch and in a finally.
  './mock-question-prime.test.mjs',
  // Drives appStateService.runningState and mockInterview together, so it must run after
  // mock-interview-state seeds no lasting mockInterview state of its own (mock-interview-state
  // clears the service on every branch, and the service's own clear() resets appState too).
  // Same harness and the same service singleton again - it drives a session to a failed report
  // and then retries it, so it sits with the other session-driving files.
  './mock-report-retry.test.mjs',
  './mock-action-suggestion-block.test.mjs',
  './action-image-history.test.mjs',
  // Replaces the action service's API client and screen grab, and restores both in a finally.
  './action-suggestion-flow.test.mjs',
  './mock-interview-gate.test.mjs',
  // Swaps globalThis.fetch for the length of its own run and restores it in a finally, so it is
  // independent of the session-driving tests above and only needs to sit beside them.
  './mock-interview-support.test.mjs',
  // Drives the shared appStateService singleton's mock keys directly, so it sits with the other
  // mock files and after the ones that run a real session through the service.
  './mock-export-guard.test.mjs',
  './mock-transcription-isolation.test.mjs',
  './mock-transcript-turns.test.mjs',
  './mock-tts-playback.test.mjs',
  // Source-level and independent of the session-driving files above: it reads the client's
  // billing parameters off disk rather than running anything.
  './mock-billing-contract.test.mjs',
  './session-token-fresh.test.mjs',
  './credit-gate.test.mjs',
  './out-of-credits.test.mjs',
  './mock-session-scroll.test.mjs',
  './speech-chunks.test.mjs',
  './audio-device-switch.test.mjs',
  // Transpiles the check's pass rule and reads both start paths off disk; independent.
  './mic-check.test.mjs',
  // Loads two import-free helpers and reads the request and start paths off disk; independent.
  './optional-profile.test.mjs',
  './virtual-microphone.test.mjs',
  './language-switch.test.mjs',
  './capture-stall.test.mjs',
  './rtl-rendering.test.mjs',
  './interviewer-turn.test.mjs',
  './transcript-merge.test.mjs',
  './stale-partial.test.mjs',
  './live-turns.test.mjs',
  './suggestion-sentinel.test.mjs',
  './suggestion-emphasis.test.mjs',
  './suggestion-truncate.test.mjs',
  './navigation-guard.test.mjs',
  // Source-level and independent of everything above: it reads the renderer's navigation lock
  // and the mock route off disk, so it sits with the other source-level checks.
  './interview-lock.test.mjs',
  './screen-capture-notice.test.mjs',
  './dialog-titlebar.test.mjs',
  './system-audio-permission.test.mjs',
  './subscription-expiry-warning.test.mjs',
  // Source-level too, and next to the lock for the same reason: it reads which component owns
  // the signed-out redirect off disk.
  './signed-out-redirect.test.mjs',
  './mac-update-util.test.mjs',
  './password-reset.test.mjs',
  // After password-reset: both drive the remember-me store, and this one also signs in through
  // authService with a stubbed client, restoring the store and the client in a finally.
  './credential-store.test.mjs',
  './auth-rate-limit.test.mjs',
  './session-ownership.test.mjs',
  // Transpiles the renderer's address check and reads the auth pages off disk; independent.
  './malformed-email.test.mjs',
  './web-account.test.mjs',
  './log-redact.test.mjs',
  './user-agent.test.mjs',
  './zoom.test.mjs',
]) {
  const { run } = await import(module);
  failures.push(...(await run(userDataDir)));
}

fs.rmSync(userDataDir, { recursive: true, force: true });

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log('\nAll checks passed.');
