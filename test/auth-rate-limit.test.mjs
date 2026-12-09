/**
 * The sign-in and recovery forms are rate limited, and the backend words its 429 in English.
 * Every other backend message is passed through untouched; this one is said in the interface
 * language instead, because it is the one every form can hit and nothing about it is specific.
 */
import { createChecker, loadMain } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('auth-rate-limit');

  const { configStore } = await loadMain('store/config.store.js');
  const { authService } = await loadMain('services/auth.service.js');
  const credentials = await loadMain('services/credential-store.js');

  const tooMany = {
    status: 429,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many attempts. Wait a minute and try again.',
    },
  };
  const refused = {
    status: 401,
    error: { code: 'INVALID_CREDENTIALS', message: 'Wrong password' },
  };
  let response = tooMany;
  const realClient = authService.client;
  authService.client = {
    login: async () => response,
    sendVerificationCode: async () => response,
    forgotPassword: async () => response,
  };

  const previous = configStore.getConfig();
  const previousPassword = credentials.getSavedPassword();
  try {
    // No remembered login, so a refused password takes the ordinary path whatever earlier tests left.
    configStore.updateConfig({ uiLanguage: 'ru', rememberMe: false, email: '' });
    credentials.clearPassword();
    const login = await authService.login('a@b.c', 'pw');
    check('a 429 on sign-in fails', login.success === false);
    check('a 429 on sign-in is said in the interface language', /попыток/.test(login.error ?? ''));

    const reset = await authService.forgotPassword('a@b.c');
    check('a 429 on reset is said in the interface language', /попыток/.test(reset.error ?? ''));

    configStore.updateConfig({ uiLanguage: 'en' });
    response = refused;
    const wrong = await authService.login('a@b.c', 'pw');
    check('any other backend message still passes through', wrong.error === 'Wrong password');
  } finally {
    configStore.updateConfig({
      uiLanguage: previous.uiLanguage,
      rememberMe: previous.rememberMe,
      email: previous.email,
    });
    if (previousPassword) credentials.savePassword(previousPassword);
    else credentials.clearPassword();
    authService.client = realClient;
  }

  return failures;
}
