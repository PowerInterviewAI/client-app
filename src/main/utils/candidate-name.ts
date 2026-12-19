// Imports nothing, so the renderer can import it too.

/**
 * The account's username as a name: each word capitalised, the rest left as typed, so "anna" reads
 * "Anna" and "mcDonald" keeps its own capitals.
 */
export function nameFromUsername(username: string): string {
  return username
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      // By code point, so a name that opens outside the BMP is not split in half.
      const [first = '', ...rest] = Array.from(word);
      return first.toLocaleUpperCase() + rest.join('');
    })
    .join(' ');
}

/**
 * The name the interview goes by: the full name when one is set, otherwise the username given at
 * signup. A full name used to be required before any interview could start, which stopped new
 * accounts at a form before they had seen the app do anything; the username is always there.
 */
export function candidateName(fullName: string, username: string): string {
  return fullName.trim() || nameFromUsername(username);
}
