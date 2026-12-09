/**
 * The two ways the reset wrappers can be wrong without anything looking wrong.
 *
 * The login form pre-fills email and password from the config store when rememberMe is on, so a
 * reset that does not update the store leaves the user staring at a filled-in password that has
 * just stopped working, with no indication why. The opposite mistake is quieter still: writing
 * the password when the user did *not* opt in puts credentials on disk behind their back, and
 * login/logout deliberately leave that store empty.
 *
 * `forgotPassword` gets one check of its own, because the whole point of the endpoint is that it
 * answers the same for a registered and an unregistered address. A wrapper that inferred
 * anything more than "the request went through" would hand the enumeration back over the UI.
 */
import { createChecker, loadMain } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('password-reset');

  const { configStore } = await loadMain('store/config.store.js');
  const { authService } = await loadMain('services/auth.service.js');
  const credentials = await loadMain('services/credential-store.js');

  // Sets the remember-me store the way a sign-in would have left it.
  const remember = (rememberMe, email, password) => {
    configStore.updateConfig({ rememberMe, email });
    if (password) credentials.savePassword(password);
    else credentials.clearPassword();
  };

  // Stand in for AuthApi. `private` is erased at runtime, so the singleton's client is swappable.
  let response = {};
  authService.client = {
    forgotPassword: async () => response,
    verifyPasswordResetCode: async () => response,
    resetPassword: async () => response,
  };

  // --- forgotPassword ---------------------------------------------------------------

  response = {};
  check(
    'forgotPassword succeeds for any address',
    (await authService.forgotPassword('a@b.c')).success === true
  );

  response = { error: { code: 'NETWORK_ERROR', message: 'offline' } };
  const offline = await authService.forgotPassword('a@b.c');
  check('forgotPassword surfaces a transport failure', offline.success === false);
  check(
    'forgotPassword carries an error message',
    typeof offline.error === 'string' && offline.error !== ''
  );

  // --- resetPassword and the remember-me store --------------------------------------

  response = {};

  remember(false, '', '');
  check(
    'resetPassword succeeds without rememberMe',
    (await authService.resetPassword('a@b.c', 'code', 'brand-new')).success === true
  );
  check(
    'no password is written when the user did not opt in',
    credentials.getSavedPassword() === ''
  );
  check('no email is written when the user did not opt in', configStore.getConfig().email === '');

  remember(true, 'a@b.c', 'stale');
  await authService.resetPassword('a@b.c', 'code', 'brand-new');
  check(
    'the stored password is replaced when rememberMe is on',
    credentials.getSavedPassword() === 'brand-new'
  );
  check('the stored email is left as it was', configStore.getConfig().email === 'a@b.c');

  // Case differences between what was typed at login and what was typed here are not a
  // different account.
  remember(true, 'a@b.c', 'stale');
  await authService.resetPassword('A@B.C', 'code', 'brand-new');
  check(
    'the remembered account is matched case-insensitively',
    credentials.getSavedPassword() === 'brand-new'
  );

  // Reset is the only password flow that runs signed out, so it can be run for an account
  // other than the remembered one. That must not clobber the remembered one.
  remember(true, 'mine@b.c', 'mine');
  await authService.resetPassword('someone-else@b.c', 'code', 'their-new-password');
  check(
    'resetting another account leaves the remembered password alone',
    credentials.getSavedPassword() === 'mine'
  );
  check(
    'resetting another account leaves the remembered email alone',
    configStore.getConfig().email === 'mine@b.c'
  );

  // A failed reset must not touch the store: the old password is still the live one.
  remember(true, 'a@b.c', 'still-valid');
  response = { error: { code: 'UNAUTHORIZED', message: 'Invalid or expired verification code' } };
  const rejected = await authService.resetPassword('a@b.c', 'wrong-code', 'never-set');
  check('a rejected reset reports failure', rejected.success === false);
  check(
    'a rejected reset leaves the stored password alone',
    credentials.getSavedPassword() === 'still-valid'
  );

  // A store that cannot be written must not turn a completed reset into a reported failure.
  // By the time the write runs the password has changed and the code is spent, so "failed"
  // sends the user to retry with a code that can no longer work.
  remember(true, 'a@b.c', 'stale');
  response = {};
  const realSet = configStore.setStoredRuntime.bind(configStore);
  configStore.setStoredRuntime = () => {
    throw new Error('disk full');
  };
  let survived;
  try {
    survived = await authService.resetPassword('a@b.c', 'code', 'brand-new');
  } finally {
    configStore.setStoredRuntime = realSet;
  }
  check('a reset still succeeds when the store write throws', survived.success === true);
  check('and reports no error', survived.error === undefined);

  // --- verifyPasswordResetCode ------------------------------------------------------

  response = {};
  check(
    'verifyPasswordResetCode passes a good code',
    (await authService.verifyPasswordResetCode('a@b.c', 'code')).success === true
  );

  response = { error: { code: 'UNAUTHORIZED', message: 'Invalid or expired verification code' } };
  check(
    'verifyPasswordResetCode rejects a bad code',
    (await authService.verifyPasswordResetCode('a@b.c', 'bad')).success === false
  );

  remember(false, '', '');

  return failures;
}
