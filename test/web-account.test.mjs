/**
 * The URL the app opens to reach the website's account area.
 *
 * Everything that matters about it is invisible when it works: the single-use sign-in code must
 * ride in the fragment, which no server log or Referer sees, never in the query; the path must
 * be the account page asked for in the app's own language; a plan id is the only free text that
 * reaches the URL, so it is held to a plan's shape; and when the backend gives no code the page
 * still opens, for the website to ask the user to sign in.
 */
import { createChecker, loadMain } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('web-account');

  const electron = await import('electron');
  const { configStore } = await loadMain('store/config.store.js');
  const { webAccountService, WebAccountPage } = await loadMain('services/web-account.service.js');

  const original = configStore.getConfig().uiLanguage;
  configStore.updateConfig({ uiLanguage: 'en' });

  const withCode = new URL(webAccountService.buildUrl(WebAccountPage.Billing, 'quarterly', 'c0de'));
  check('signs in through /app-sign-in', withCode.pathname === '/app-sign-in');
  check('the code is in the fragment', withCode.hash === '#code=c0de');
  check('and never in the query', !withCode.search.includes('c0de'));
  check(
    'next is the billing page with the plan',
    withCode.searchParams.get('next') === '/account/billing?plan=quarterly'
  );

  const plain = new URL(webAccountService.buildUrl(WebAccountPage.Security));
  check('without a code it opens the page itself', plain.pathname === '/account/security');
  check('with no fragment', plain.hash === '');

  const odd = new URL(
    webAccountService.buildUrl(WebAccountPage.Billing, '../../evil?x=1#y', 'c0de')
  );
  check(
    'a plan that is not a plan id is dropped',
    odd.searchParams.get('next') === '/account/billing'
  );

  configStore.updateConfig({ uiLanguage: 'de' });
  const german = new URL(webAccountService.buildUrl(WebAccountPage.Overview, undefined, 'c0de'));
  check('follows the app language', german.pathname === '/de/app-sign-in');
  check('next stays locale-neutral', german.searchParams.get('next') === '/account');

  // No code from the backend: the page opens anyway.
  configStore.updateConfig({ uiLanguage: 'en' });
  // Put back after the stubs below, so a later test never gets one.
  const realClient = webAccountService.client;
  webAccountService.client = {
    createHandoff: async () => ({ status: 404, error: { message: 'Not Found' } }),
  };
  const before = electron.shell.openExternalCalls.length;
  const result = await webAccountService.open(WebAccountPage.Billing, 'monthly');
  const opened = electron.shell.openExternalCalls.at(-1);
  check(
    'opens without a code',
    result.success && electron.shell.openExternalCalls.length === before + 1
  );
  check(
    'straight to the page',
    typeof opened === 'string' &&
      new URL(opened).pathname === '/account/billing' &&
      !opened.includes('#')
  );

  webAccountService.client = {
    createHandoff: async () => ({ status: 200, data: { code: 'fresh', expires_in: 60 } }),
  };
  await webAccountService.open(WebAccountPage.Billing, 'monthly');
  check(
    'with a code it goes through sign-in',
    electron.shell.openExternalCalls.at(-1).endsWith('#code=fresh')
  );

  // The code is asked for with a limit, so a stalled backend cannot hold the button for minutes.
  let askedWith;
  webAccountService.client = {
    createHandoff: async (timeoutMs) => {
      askedWith = timeoutMs;
      return { status: 200, data: { code: 'x', expires_in: 60 } };
    },
  };
  await webAccountService.open(WebAccountPage.Overview);
  check('the code request has a time limit', typeof askedWith === 'number' && askedWith > 0);

  // A page name off Object.prototype is not a page.
  for (const page of ['constructor', '__proto__', 'toString']) {
    const url = new URL(webAccountService.buildUrl(page));
    check(`unknown page ${page} falls back to the overview`, url.pathname === '/account');
  }

  webAccountService.client = realClient;
  configStore.updateConfig({ uiLanguage: original });
  return failures;
}
