/**
 * Whether an address is malformed: a blacklist of the shapes that can never be one deliverable
 * mailbox. Anything not on it passes, so an unusual but real address is never refused here.
 *
 * The sign-up, reset and login pages check it before they call the backend. The input's own
 * `type="email"` check lets through shapes the backend refuses (`me@x`, `me@localhost`,
 * `a..b@x.com`, `.me@x.com`), and each of those was a request to a rate-limited endpoint that
 * could only answer 422.
 *
 * Every entry is a shape backend's `valid_email` also refuses, so this never turns away an address
 * the backend would take; what it lets through, the backend still refuses. The same list is in
 * backend (`is_malformed_email` in `app/utils/email.py`, checked before every send), the admin app
 * and the website: change all four together.
 */
export function isMalformedEmail(value: unknown): boolean {
  if (typeof value !== 'string') return true;
  // Read the way backend reads it: NFKC first (a fullwidth `＠` or `．` is the ASCII one), then
  // trimmed as Python's `strip` trims.
  const address = value.normalize('NFKC').replace(EDGE_SPACE, '');

  // A space or control character (a header break, or two words), or the list, quoting and
  // display-name punctuation that turn one string into several recipients.
  if (FORBIDDEN_CHARACTER.test(address)) return true;

  // No `@`, nothing before it, or more than one.
  const at = address.indexOf('@');
  if (at <= 0 || at !== address.lastIndexOf('@')) return true;
  const local = address.slice(0, at);
  // Only the domain goes through IDNA, which reads an ideographic full stop as `.`; in the local
  // part it is just another character.
  const domain = address.slice(at + 1).replace(IDEOGRAPHIC_STOP, '.');

  // A local part over 64 characters (counted in code points, never more than the octets backend
  // counts), or a dot at either end of it or doubled.
  if (Array.from(local).length > MAX_LOCAL_PART) return true;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return true;

  // A domain with no dot (`me@localhost`), an empty label (`x..com`, a leading or trailing dot), or
  // a label that starts or ends with a hyphen.
  const labels = domain.split('.');
  if (labels.length < 2) return true;
  return labels.some((label) => label === '' || label.startsWith('-') || label.endsWith('-'));
}

const MAX_LOCAL_PART = 64;

const IDEOGRAPHIC_STOP = /\u3002/g;

// What Python's `str.strip()` takes off, spelled out: JavaScript's `\s` also takes U+FEFF and leaves
// the information separators and NEL.
/* eslint-disable no-control-regex -- the separators are control characters, matched on purpose */
const EDGE_SPACE =
  /^[\t\n\v\f\r\x1c-\x20\x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+|[\t\n\v\f\r\x1c-\x20\x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+$/g;
/* eslint-enable no-control-regex */

// U+FEFF and the zero-width characters are not on the list: IDNA drops them from a domain.
const FORBIDDEN_CHARACTER = /[\p{Cc}\p{Zs}\u2028\u2029,;<>"()[\]\\]/u;
