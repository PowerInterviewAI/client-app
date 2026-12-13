import type { SuggestionMode } from './llm';

export enum SuggestionState {
  Idle = 'idle',
  Uploading = 'uploading',
  Pending = 'pending',
  Loading = 'loading',
  Success = 'success',
  Stopped = 'stopped',
  Error = 'error',
}

export interface LiveSuggestion {
  timestamp: number;
  /**
   * The interviewer turn this answers. Cards sharing one are successive answers to a question that
   * grew, and the newest with something to read replaces the others. Every card is kept, so a
   * replacement that fails leaves the earlier answer standing. Absent on mock hints.
   */
  turn?: number;
  last_question: string;
  answer: string;
  state: SuggestionState;
  error: string;
  /** The mode this answer was generated under, which is what selects the renderer. */
  mode: SuggestionMode;
}

export interface ActionSuggestion {
  timestamp: number;
  last_question: string;
  answer: string;
  /** Null for a screenshot still being sent. */
  image_urls: (string | null)[];
  state: SuggestionState;
  error: string;
}
