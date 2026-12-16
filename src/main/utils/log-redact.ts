/**
 * What the log file never holds, whatever a caller passes: the session token, passwords, keys, and
 * whole email addresses. A backstop for code that should not have logged them, not permission to.
 * Interview content (transcripts, suggestions, the profile and context) is kept out by not logging
 * it at all; this cannot tell a sentence from any other text.
 */

export const REDACTED = '[REDACTED]';

const REDACTIONS: [RegExp, string][] = [
  // A JWT anywhere: the session and every one-time code are JWTs.
  [/\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}/g, REDACTED],
  [/\b(bearer|basic)\s+[A-Za-z0-9._~+/=-]{8,}/gi, `$1 ${REDACTED}`],
  // `name=value`, `name: value` and `"name": "value"`, for any name that carries a secret.
  [
    /(["']?\b[\w-]*(?:password|passwd|secret|token|api[_-]?key|authorization|cookie|passwordenc)[\w-]*["']?\s*[=:]\s*["']?)([^\s"',;&}]+)/gi,
    `$1${REDACTED}`,
  ],
  [/\b(?:sk|re|rk)_(?:live_|test_)?[A-Za-z0-9]{16,}/g, REDACTED],
  [/\bsk-[A-Za-z0-9_-]{16,}/g, REDACTED],
  [/:\/\/[^\s/@:]+:[^\s/@]+@/g, `://${REDACTED}@`],
];

// The first character of the mailbox and the domain: enough to tell two accounts apart in a
// support thread, not enough to mail anyone.
const EMAIL =
  /\b([A-Za-z0-9])[A-Za-z0-9._%+-]*@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})\b/g;

const SECRET_KEY = /password|passwd|secret|token|api[_-]?key|authorization|cookie/i;

export function redactText(text: string): string {
  let out = text;
  for (const [pattern, replacement] of REDACTIONS) out = out.replace(pattern, replacement);
  return out.replace(EMAIL, '$1***@$2');
}

/**
 * Any value a `console` call might be given. Strings are redacted, an Error keeps its type with its
 * message and stack redacted, and an object is copied with every string redacted and every field
 * named like a secret replaced - the file transport would otherwise print it in full.
 */
export function redactValue(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return redactText(value);
  if (value instanceof Error) {
    const copy = new Error(redactText(value.message));
    copy.name = value.name;
    copy.stack = value.stack ? redactText(value.stack) : undefined;
    return copy;
  }
  if (value === null || typeof value !== 'object') return value;
  if (depth > 4) return '[Object]';
  if (Array.isArray(value)) return value.map((item) => redactValue(item, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    out[key] = SECRET_KEY.test(key) && item ? REDACTED : redactValue(item, depth + 1);
  }
  return out;
}
