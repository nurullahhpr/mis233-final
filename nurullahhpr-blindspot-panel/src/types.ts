export type VisiblePart = 'test' | 'all';

export interface BlindspotOptions {
  /** How many typical errors away a point must be to raise an alarm. */
  strictness: number;
  /** How many previous points the monitor looks at. */
  historyLength: number;
  visiblePart: VisiblePart;
  lineColor: string;
  showComparison: boolean;
}
