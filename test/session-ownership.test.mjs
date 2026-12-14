/**
 * What the app does with an answer, or a credential, that belongs to a session it has left.
 *
 * - A client ping can be in flight while the user signs out and in again. Its 401 is about the old
 *   token, and acting on it signed the new session out with "session expired".
 * - Each API client kept the last bearer it was given, so calls made after a sign-out still carried
 *   the signed-out account's token, which is live when the sign-out never reached the backend.
 * - Sign-out waits for the backend before it clears anything, so it has to be bounded: a stalled
 *   connection left the account and its interview on screen for minutes.
 */
import { createChecker, loadMain } from './helpers.mjs';

const tick = () => new Promise((resolve) => setImmediate(resolve));

export async function run() {
  const { check, failures } = createChecker('session-ownership');

  const { configStore } = await loadMain('store/config.store.js');
  const { appStateService } = await loadMain('services/app-state.service.js');
  const { AuthService, authService } = await loadMain('services/auth.service.js');
  const { healthCheckService } = await loadMain('services/health-check.service.js');
  const { AuthApi } = await loadMain('api/auth.js');

  const previousToken = configStore.getConfig().sessionToken;
  const previousLoggedIn = appStateService.getState().isLoggedIn;
  const realPingClient = healthCheckService.client;
  const realLogout = authService.logout;
  const realFetch = globalThis.fetch;

  /** One turn of the client loop, answering `response` after `meanwhile` has run. */
  const pingOnce = async (response, meanwhile) => {
    let logouts = 0;
    authService.logout = async () => {
      logouts++;
      appStateService.updateState({ isLoggedIn: false });
      return { success: true };
    };
    configStore.updateConfig({ sessionToken: 'old-token' });
    appStateService.updateState({ isLoggedIn: true, credits: 1 });
    let answer;
    const held = new Promise((resolve) => (answer = resolve));
    healthCheckService.client = { pingClient: () => held };
    healthCheckService.running = true;
    healthCheckService.startClientLoop();
    meanwhile();
    // One answer only: the loop ends instead of pinging again.
    healthCheckService.running = false;
    answer(response);
    await tick();
    await tick();
    return logouts;
  };

  try {
    const dead = { status: 401, error: { code: 'INVALID_TOKEN', message: 'Invalid session token' } };
    check(
      'a 401 for the current token signs out',
      (await pingOnce(dead, () => {})) === 1
    );
    check(
      'a 401 for a token a new sign-in replaced leaves the new session alone',
      (await pingOnce(dead, () => configStore.updateConfig({ sessionToken: 'new-token' }))) === 0
    );
    check(
      'a 401 that lands after a sign-out does not sign out again',
      (await pingOnce(dead, () => configStore.updateConfig({ sessionToken: '' }))) === 0
    );
    await pingOnce({ status: 200, data: { credits: 777 } }, () =>
      configStore.updateConfig({ sessionToken: 'new-token' })
    );
    check(
      "another session's balance is not shown on the new one",
      appStateService.getState().credits !== 777
    );

    const sent = [];
    globalThis.fetch = async (url, init) => {
      sent.push({ url: String(url), headers: { ...init.headers }, signal: init.signal });
      return new Response('{}', { status: 200 });
    };
    const api = new AuthApi();
    configStore.updateConfig({ sessionToken: 'account-a' });
    await api.logout();
    configStore.updateConfig({ sessionToken: '' });
    await api.login({ email: 'b@example.com', password: 'pw' });
    check('a signed-in call carries the token', sent[0].headers.Authorization === 'Bearer account-a');
    check('a call after sign-out carries no token', sent[1].headers.Authorization === undefined);
    check('sign-out is bounded by a timeout', sent[0].signal instanceof AbortSignal);
    check('sign-in is bounded by a timeout', sent[1].signal instanceof AbortSignal);

    // An instance of its own: earlier tests leave their stubbed client on the shared one.
    const auth = new AuthService();

    // Headers in time, then the body stalls until the timeout cuts it off.
    globalThis.fetch = async () =>
      new Response(
        new ReadableStream({
          start: (c) => c.error(new DOMException('The operation timed out', 'TimeoutError')),
        }),
        { status: 200 }
      );
    appStateService.updateState({ isLoggedIn: false });
    const cutOff = await auth.login('b@example.com', 'pw');
    check(
      'a sign-in cut off before its token does not sign in',
      !cutOff.success && appStateService.getState().isLoggedIn === false
    );
    // The reset is done and its code spent once the 200 is in, whatever becomes of the body.
    const reset = await auth.resetPassword('b@example.com', 'code', 'new-password');
    check('a reset cut off after its 200 is still a success', reset.success);

    globalThis.fetch = async () => new Response('<html>portal</html>', { status: 200 });
    appStateService.updateState({ isLoggedIn: false });
    const portal = await auth.login('b@example.com', 'pw');
    check(
      'a 200 with no token does not sign in',
      !portal.success && appStateService.getState().isLoggedIn === false
    );

    const { AccountService } = await loadMain('services/account.service.js');
    const accountService = new AccountService();
    const asAccount = (sessionToken) => configStore.updateConfig({ sessionToken });
    const answersAfterSwitch = async (call) => {
      asAccount('token-a');
      accountService.clearState();
      globalThis.fetch = async () => {
        accountService.clearState();
        asAccount('token-b');
        return new Response(JSON.stringify({ interview_config: { full_name: 'Ann' } }));
      };
      await call();
      return appStateService.getState();
    };
    const afterSave = await answersAfterSwitch(() => accountService.updateConfig('Ann', 'CV', ''));
    check(
      "a profile saved by the last account is not shown on this one's",
      afterSave.interviewConfig.fullName === '' && afterSave.interviewConfigLoaded === false
    );
    const afterSetup = await answersAfterSwitch(() => accountService.setOnboardingCompleted(true));
    check("nor is the last account's finished setup", afterSetup.onboardingCompleted === false);

    const { ipcMain, session } = (await import('electron')).default;
    const { registerTranscriptHandlers } = await loadMain('ipc/transcript.js');
    const handlers = new Map();
    const realHandle = ipcMain.handle;
    ipcMain.handle = (channel, fn) => handlers.set(channel, fn);
    registerTranscriptHandlers();
    ipcMain.handle = realHandle;
    const setCookie = handlers.get('transcription:set-session-token');
    asAccount('token-b');
    await setCookie({}, 'token-a');
    check('a start overtaken by a sign-out sets no speech cookie', session.setCookies.length === 0);
    await setCookie({}, 'token-b');
    check('the current token is set for the speech sockets', session.setCookies.length === 1);

    session.removedCookies.length = 0;
    globalThis.fetch = async () => {
      throw new TypeError('fetch failed');
    };
    await auth.logout();
    check(
      'a sign-out the backend never heard about still drops the speech cookie',
      session.removedCookies.some((c) => c.name === 'session_token')
    );
  } finally {
    globalThis.fetch = realFetch;
    authService.logout = realLogout;
    healthCheckService.client = realPingClient;
    healthCheckService.running = false;
    configStore.updateConfig({ sessionToken: previousToken });
    appStateService.updateState({ isLoggedIn: previousLoggedIn, credits: 0 });
  }

  return failures;
}
