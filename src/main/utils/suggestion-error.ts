import { ApiRequestError } from '../api/client.js';
import { uiStrings } from './ui-strings.js';

/**
 * What to put on a suggestion card that failed. Always one of our own sentences, in the chrome
 * language: the error's own text is for the log, and on a dropped connection it is "terminated".
 */
export function getSuggestionErrorMessage(error: unknown): string {
  const strings = uiStrings().suggestionErrors;
  if (error instanceof ApiRequestError) {
    if (error.status === 429) return strings.tooManyRequests;
    if (error.status === 0) return strings.cannotReachServer;
  }
  return strings.generateFailed;
}

/**
 * Failures worth one more try. Not a 4xx or a 429, which would only be refused again, and not a
 * server that could not be reached (status 0): the same connection will not reach it either.
 */
export function isTransientError(error: unknown): boolean {
  return !(error instanceof ApiRequestError) || error.status >= 500;
}

/**
 * Which deadline a suggestion request was sitting on when it was abandoned.
 *
 * All three abort the same controller with the same `TimeoutError`, so the stage is the only
 * thing that distinguishes them - and they fail for unrelated reasons. `connect` is the request
 * never reaching the backend, which trying again on the same connection cannot fix; the other
 * two are the model, which it often can.
 */
export type SuggestionStallStage = 'connect' | 'first-token' | 'stream';

/** What to tell the candidate about a request abandoned at `stage`. */
export function getStallMessage(stage: SuggestionStallStage): string {
  const strings = uiStrings();
  return stage === 'connect'
    ? strings.suggestionErrors.cannotReachServer
    : strings.suggestionErrors.responseTimedOut;
}
