/**
 * The app's user agent, which is how the admin tells a session's and an interview's device.
 *
 * The admin finds `PowerInterviewAI/<version> (<platform>; <arch>; <os release>)` and turns it into
 * "Windows x64 · v1.2.3", so the format is a contract with it. And the ASR sockets are opened from
 * the renderer, which cannot set a header: unless the app's token is appended to Chromium's user
 * agent, their handshake names no app version, and the backend records that as a running
 * interview's device.
 */
import { createChecker, loadMain, readSource } from './helpers.mjs';

// The admin's parser (admin/src/lib/device.ts), restated. Unanchored: the renderer's user agent is
// Chromium's with this appended.
const ADMIN_APP_UA = /PowerInterviewAI\/(\S+) \(([^;]+); ([^;]+); ([^)]+)\)/;

export async function run() {
  const { check, failures } = createChecker('user-agent');

  const { buildUserAgent } = await loadMain('api/client.js');
  const match = ADMIN_APP_UA.exec(buildUserAgent());
  check('the admin can parse it', match !== null);
  check('it names the platform', match?.[2] === process.platform);
  check('it names the architecture', match?.[3] === process.arch);
  check('it names a version', Boolean(match?.[1]));

  const index = readSource(new URL('../src/main/index.ts', import.meta.url));
  const setAt = index.indexOf(
    'app.userAgentFallback = `${app.userAgentFallback} ${buildUserAgent()}`'
  );
  check("the renderer's user agent carries it after Chromium's", setAt !== -1);
  check('set before the window exists', setAt !== -1 && setAt < index.indexOf('new BrowserWindow'));

  return failures;
}
