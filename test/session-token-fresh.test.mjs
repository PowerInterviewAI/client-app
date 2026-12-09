/**
 * Both interview sockets authenticate with the token main holds now, never the renderer's copy.
 *
 * Main writes `sessionToken` on sign-in, but the renderer's config store reloads only when
 * MainFrame, the login page or `/main` mounts. The mock route is none of those, so after signing
 * out and back in without a restart the mock session sent the signed-out token: every socket was
 * refused with 401 and the interview never started, with nothing on screen to say why. The live
 * session only escaped because `/main` happens to reload the store on mount.
 *
 * Source-level, like `mock-billing-contract.test.mjs`: renderer code with no runtime harness here.
 */
import { codeOnly, createChecker, readSource } from './helpers.mjs';

const read = (path) => codeOnly(readSource(new URL(path, import.meta.url)));

export async function run() {
  const { check, failures } = createChecker('session-token-fresh');

  const mock = read('../src/renderer/hooks/use-mock-interview.ts');
  const live = read('../src/renderer/hooks/use-assistant-service.ts');

  check(
    'the mock session reads the config from main before opening its socket',
    /await electron\.config\.get\(\)/.test(mock)
  );
  check(
    'the mock socket is not given the renderer copy of the token',
    !/config\?\.sessionToken/.test(mock)
  );
  check(
    'the live session reads the config from main before opening its sockets',
    /await electron\.config\.get\(\)/.test(live)
  );

  return failures;
}
