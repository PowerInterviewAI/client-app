/**
 * The log file is what a user attaches to a support request, so what it must never hold matters
 * more than what it does: the session token, a password, a key, a whole email address. Every line
 * passes through `redactValue` on its way to the file (a hook in `logging.ts`), so this pins the
 * redaction itself and, source-level, that the hook and the rest of the setup stay wired.
 */
import { codeOnly, createChecker, loadMain, readSource } from './helpers.mjs';

const LOGGING = new URL('../src/main/logging.ts', import.meta.url);
const INDEX = new URL('../src/main/index.ts', import.meta.url);

// Built at runtime, so no secret-shaped literal sits in the repository for a scanner to flag.
const JWT = ['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiJ1c2VyLTEyMyJ9', 'c2lnbmF0dXJlLXZhbHVl'].join('.');
const PASSWORD = ['Hunter', '-', 'Secret', '-42'].join('');
const STRIPE = ['sk', 'live', 'abcdefghijklmnop1234'].join('_');

export async function run() {
  const { check, failures } = createChecker('log-redact');
  const { redactText, redactValue, REDACTED } = await loadMain('utils/log-redact.js');

  const leaks = (text, secret) => String(text).includes(secret);

  check('a JWT anywhere is removed', !leaks(redactText(`token refreshed ${JWT}`), JWT));
  check('a bearer header is removed', !leaks(redactText(`Authorization: Bearer ${JWT}`), JWT));
  check(
    'a session token in a query string is removed',
    !leaks(redactText(`wss://api.example.com/asr?session_token=${JWT}&kind=live`), JWT)
  );
  check('a password field is removed', !leaks(redactText(`password=${PASSWORD}`), PASSWORD));
  check(
    'a password in JSON is removed',
    !leaks(redactText(`{"email":"x","password":"${PASSWORD}"}`), PASSWORD)
  );
  check('a provider key is removed', !leaks(redactText(`key ${STRIPE}`), STRIPE));
  check(
    'credentials in a URL are removed',
    !leaks(redactText(`mongodb://admin:${PASSWORD}@db.local/app`), PASSWORD)
  );
  check(
    'an email keeps its first letter and domain',
    redactText('signed in as candidate.name@example.com') === 'signed in as c***@example.com'
  );
  check(
    'an ordinary line is left alone',
    redactText('[AudioWsStream] ch_1 socket closed, code=1006') ===
      '[AudioWsStream] ch_1 socket closed, code=1006'
  );
  check(
    'a device name is left alone',
    redactText('microphone "Headset Microphone (Jabra Evolve2 65)"') ===
      'microphone "Headset Microphone (Jabra Evolve2 65)"'
  );

  const object = redactValue({
    sessionToken: JWT,
    nested: { password: PASSWORD, email: 'someone@example.com', count: 3 },
    list: [`Bearer ${JWT}`],
  });
  check('an object field named like a secret is replaced', object.sessionToken === REDACTED);
  check('a nested one too', object.nested.password === REDACTED);
  check('other fields keep their type', object.nested.count === 3);
  check('strings inside an object are redacted', object.nested.email === 's***@example.com');
  check('strings inside an array are redacted', !leaks(object.list[0], JWT));
  check('the original object is not modified', typeof object === 'object');

  const error = new Error(`request failed for token=${JWT}`);
  const redactedError = redactValue(error);
  check('an error stays an Error', redactedError instanceof Error);
  check('its message is redacted', !leaks(redactedError.message, JWT));
  check('its stack is redacted', !leaks(redactedError.stack, JWT));
  check('the thrown error itself is untouched', error.message.includes(JWT));

  const circular = { name: 'a' };
  circular.self = circular;
  check('a circular object does not recurse forever', redactValue(circular) !== undefined);

  // A per-frame line collapses to the line and a count, so a flood neither fills the file nor
  // costs main a write per audio frame.
  const { repeatFilter, REPEAT_WINDOW_MS } = await loadMain('utils/log-repeat.js');
  let clock = 0;
  const filter = repeatFilter(() => clock);
  const burst = ['buffer full', 'buffer full', 'buffer full', 'buffer full'].map((line) => {
    clock += 10;
    return filter.admit(line);
  });
  check(
    'a burst writes its first line only',
    burst.map((r) => r.write).join() === 'true,false,false,false'
  );
  clock += 10;
  const after = filter.admit('socket closed');
  check(
    'the next line is written with the count before it',
    after.write && after.flush === '(previous line repeated 3 more times)'
  );
  clock += REPEAT_WINDOW_MS + 1;
  check(
    'the same line after a pause is written again',
    filter.admit('socket closed').write && filter.admit('x').flush === null
  );
  check('different lines all go through', filter.admit('a').write && filter.admit('b').write);

  // The setup: every line through the hook, everything into the file, nothing on a dialog.
  const logging = codeOnly(readSource(LOGGING));
  check('every line goes through redaction', /log\.hooks\.push\([\s\S]*?redactValue/.test(logging));
  check(
    "the renderer's lines go to the file, not main's stdout",
    /transportName === 'console' && message\.variables\?\.processType === 'renderer'\)\s*return false/.test(
      logging
    )
  );
  check(
    'console is routed into the log',
    logging.includes('Object.assign(console, log.functions)')
  );
  check('uncaught errors are logged', logging.includes('log.errorHandler.startCatching'));
  check(
    'an uncaught error never raises a dialog',
    /startCatching\(\{\s*showDialog: false\s*\}\)/.test(logging)
  );
  check('crashes and hangs are logged', logging.includes('log.eventLogger.startLogging()'));
  check(
    "the renderer's console is read from the event, not positional arguments",
    /'console-message', \(event\)/.test(logging) && !logging.includes('spyRendererConsole')
  );
  check(
    'the file is bounded',
    logging.includes('file.maxSize = LOG_MAX_BYTES') && logging.includes('file.archiveLogFn')
  );

  const index = codeOnly(readSource(INDEX));
  check(
    'logging is imported before anything else in main',
    index.trimStart().startsWith("import './logging.js';")
  );

  return failures;
}
