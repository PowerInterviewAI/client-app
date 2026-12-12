/**
 * What to show for a failure. Electron wraps anything a handler in main throws in "Error invoking
 * remote method '<channel>': Error: ", which is nothing a user can act on.
 */
export function errorText(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  const text = error.message.replace(/^Error invoking remote method '[^']*': (?:\w*Error: )?/, '');
  return text.trim() || fallback;
}
