export enum Speaker {
  Self = 'self',
  Other = 'other',
}

export interface Transcript {
  timestamp: number;
  text: string;
  speaker: Speaker;
  /** When the block's last words arrived. Main always sends it; optional for placeholder data. */
  endTimestamp?: number;
}
