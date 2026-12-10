/**
 * The sign-up, reset and login pages refuse a malformed address before the request.
 *
 * `isMalformedEmail` is a blacklist: it must name every shape the backend can never accept, and
 * must never refuse an address the backend takes (a real user locked out of signing in is far
 * worse than a 422). The verdicts are run on the transpiled helper, and the pages are read off disk
 * to check that each one asks before it calls the backend.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import ts from 'typescript';

import { createChecker, readSource } from './helpers.mjs';

const SOURCE = fileURLToPath(new URL('../src/renderer/lib/email.ts', import.meta.url));

export async function run(userDataDir) {
  const { check, failures } = createChecker('malformed-email');

  const { outputText } = ts.transpileModule(fs.readFileSync(SOURCE, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    fileName: 'email.ts',
  });
  const out = path.join(fs.mkdtempSync(path.join(userDataDir, 'email-')), 'email.mjs');
  fs.writeFileSync(out, outputText, 'utf8');
  const { isMalformedEmail } = await import(pathToFileURL(out).href);

  for (const address of [
    'me@x.com,victim@y.com',
    'me@x.com; victim@y.com',
    'Name <me@x.com>',
    '"quoted"@x.com',
    'me@[127.0.0.1]',
    'a b@x.com',
    'me@x.com\r\nBcc: victim@y.com',
    'no-at-sign',
    'two@@x.com',
    '@x.com',
    'me@',
    'me@localhost',
    'me@x',
    '.me@x.com',
    'me.@x.com',
    'a..b@x.com',
    'me@x..com',
    'me@x.com.',
    'me@-x.com',
    'me@x-.com',
    `${'x'.repeat(65)}@x.com`,
    '',
  ]) {
    check(`malformed: ${JSON.stringify(address)}`, isMalformedEmail(address) === true);
  }

  for (const address of [
    'Me@Gmail.com',
    '  a.b+tag@proton.me ',
    'bücher@bücher.de',
    'x@mailinator．com',
    'x＠gmail.com',
    'x@gmail。com',
    'a.b+tag。@gmail.com',
    `${'x'.repeat(64)}@x.com`,
    // Not on the list, so not refused here, even where the backend is stricter.
    'me:x@x.com',
  ]) {
    check(`not malformed: ${JSON.stringify(address)}`, isMalformedEmail(address) === false);
  }

  // Each page checks before the call that would send mail or sign in.
  for (const [page, call] of [
    ['signup.tsx', 'sendVerificationCode(email.trim())'],
    ['forgot-password.tsx', 'forgotPassword(email.trim())'],
    ['login.tsx', 'login(email.trim(), password)'],
  ]) {
    const source = readSource(new URL(`../src/renderer/pages/auth/${page}`, import.meta.url));
    const guard = source.indexOf('isMalformedEmail(email.trim())');
    const request = source.indexOf(call);
    check(`${page} checks the address before ${call.split('(')[0]}`, guard > 0 && guard < request);
    check(
      `${page} says why in the user's language`,
      source.slice(guard, request).includes('setError(t.auth.invalidEmail)')
    );
  }

  return failures;
}
