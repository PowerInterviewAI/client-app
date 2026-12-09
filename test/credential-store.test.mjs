/**
 * The remembered password lives on disk only as safeStorage ciphertext under `passwordEnc`.
 *
 * What this pins: the plaintext never reaches config.json (written by a sign-in, a reset or the
 * renderer's `config:update`), an older install's plaintext is migrated away, a machine with no
 * secure backend remembers the email only, and ciphertext that no longer decrypts is dropped
 * rather than offered to the login form. The stubbed safeStorage is in test/helpers.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';

import { createChecker, loadMain } from './helpers.mjs';

const PW = 'Plain-Text-Pa55word';

export async function run(userDataDir) {
  const { check, failures } = createChecker('credential-store');

  const { safeStorage } = await import('electron');
  const { configStore } = await loadMain('store/config.store.js');
  const credentials = await loadMain('services/credential-store.js');
  const { authService } = await loadMain('services/auth.service.js');
  const { accountService } = await loadMain('services/account.service.js');
  const { appStateService } = await loadMain('services/app-state.service.js');

  const configText = () => fs.readFileSync(path.join(userDataDir, 'config.json'), 'utf8');
  const raw = () => configStore.getStoredRuntime() ?? {};
  const withPlatform = (platform, fn) => {
    const original = Object.getOwnPropertyDescriptor(process, 'platform');
    Object.defineProperty(process, 'platform', { value: platform, configurable: true });
    try {
      return fn();
    } finally {
      Object.defineProperty(process, 'platform', original);
    }
  };

  const previous = configStore.getConfig();
  const realClient = authService.client;
  const realPull = accountService.pullFromBackend;
  try {
    // --- round trip -------------------------------------------------------------------

    credentials.savePassword(PW);
    check('the password is stored under passwordEnc', typeof raw().passwordEnc === 'string');
    check('no plaintext password key is written', !('password' in raw()));
    check('the plaintext appears nowhere in config.json', !configText().includes(PW));
    check('it decrypts back to what was saved', credentials.getSavedPassword() === PW);
    const config = configStore.getConfig();
    check(
      'config:get carries neither the password nor its ciphertext',
      !('password' in config) && !('passwordEnc' in config)
    );

    // `config:update` is renderer-reachable; it must not be a way to put plaintext on disk.
    configStore.updateConfig({ password: 'from-renderer', passwordEnc: 'forged' });
    check('updateConfig ignores a password key', !configText().includes('from-renderer'));
    check('updateConfig ignores a passwordEnc key', credentials.getSavedPassword() === PW);

    credentials.clearPassword();
    check('clearPassword removes the ciphertext', !('passwordEnc' in raw()));

    // --- migration ---------------------------------------------------------------------

    configStore.setStoredRuntime({ ...raw(), rememberMe: true, email: 'a@b.c', password: PW });
    credentials.migratePlaintextPassword();
    check('migration removes the plaintext key', !('password' in raw()));
    check('migration leaves no plaintext in config.json', !configText().includes(PW));
    check('the migrated password decrypts', credentials.getSavedPassword() === PW);
    check('migration keeps the email', configStore.getConfig().email === 'a@b.c');

    credentials.clearPassword();
    safeStorage.available = false;
    configStore.setStoredRuntime({ ...raw(), password: PW });
    credentials.migratePlaintextPassword();
    safeStorage.available = true;
    check('with no encryption, migration deletes the plaintext', !('password' in raw()));
    check('and saves nothing in its place', !('passwordEnc' in raw()));

    // --- no secure backend -------------------------------------------------------------

    safeStorage.available = false;
    credentials.savePassword(PW);
    safeStorage.available = true;
    check('encryption unavailable: nothing is saved', !('passwordEnc' in raw()));

    safeStorage.backend = 'basic_text';
    withPlatform('linux', () => credentials.savePassword(PW));
    safeStorage.backend = 'gnome_libsecret';
    check('Linux basic_text backend: nothing is saved', !('passwordEnc' in raw()));

    credentials.savePassword(PW);
    safeStorage.available = false;
    credentials.savePassword('a-newer-one');
    safeStorage.available = true;
    check(
      'saving with no secure backend drops an earlier saved password too',
      !('passwordEnc' in raw())
    );

    // --- undecryptable -----------------------------------------------------------------

    configStore.setStoredRuntime({
      ...raw(),
      passwordEnc: Buffer.from('from another machine').toString('base64'),
    });
    check(
      'an undecryptable value reads as no saved password',
      credentials.getSavedPassword() === ''
    );
    check('and is removed from disk', !('passwordEnc' in raw()));

    // --- through the sign-in flow ------------------------------------------------------

    accountService.pullFromBackend = async () => {};
    let response = { status: 200, data: { session_token: 'tok' } };
    authService.client = { login: async () => response, logout: async () => ({}) };

    configStore.updateConfig({ rememberMe: true, email: '' });
    await authService.login('a@b.c', PW);
    check(
      'a remembered sign-in stores the password encrypted',
      credentials.getSavedPassword() === PW
    );
    check('a remembered sign-in leaves no plaintext on disk', !configText().includes(PW));
    const saved = authService.getSavedCredentials();
    check(
      'the login prefill gets the decrypted password',
      saved.rememberMe === true && saved.email === 'a@b.c' && saved.password === PW
    );

    response = { status: 401, error: { code: 'INVALID_CREDENTIALS', message: 'Wrong password' } };
    const refused = await authService.login('a@b.c', PW);
    check('a refused saved password is reported as such', refused.savedPasswordCleared === true);
    check('and removed', !('passwordEnc' in raw()));

    response = { status: 200, data: { session_token: 'tok' } };
    safeStorage.available = false;
    await authService.login('a@b.c', PW);
    safeStorage.available = true;
    check(
      'no secure backend: a remembered sign-in keeps the email only',
      configStore.getConfig().email === 'a@b.c' && !('passwordEnc' in raw())
    );

    configStore.updateConfig({ rememberMe: false });
    await authService.login('a@b.c', PW);
    check(
      'a sign-in without rememberMe stores nothing',
      configStore.getConfig().email === '' && !('passwordEnc' in raw())
    );
    check(
      'and the prefill is empty',
      authService.getSavedCredentials().password === '' &&
        authService.getSavedCredentials().email === ''
    );
  } finally {
    safeStorage.available = true;
    safeStorage.backend = 'gnome_libsecret';
    authService.client = realClient;
    accountService.pullFromBackend = realPull;
    credentials.clearPassword();
    configStore.updateConfig({
      rememberMe: previous.rememberMe,
      email: previous.email,
      sessionToken: previous.sessionToken,
    });
    appStateService.updateState({ isLoggedIn: false });
  }

  return failures;
}
