/** Mirrors the backend's MIN_PASSWORD_LENGTH for a password being set (sign-up, reset). */
export const MIN_PASSWORD_LENGTH = 8;

/** bcrypt reads only the first 72 bytes; the backend refuses a new password longer than that. */
export const MAX_PASSWORD_BYTES = 72;
export const passwordTooLong = (value: string): boolean =>
  new TextEncoder().encode(value).length > MAX_PASSWORD_BYTES;

/** Counted in characters (code points) as the backend does, not UTF-16 units: an emoji is one. */
export const passwordTooShort = (value: string): boolean => [...value].length < MIN_PASSWORD_LENGTH;
