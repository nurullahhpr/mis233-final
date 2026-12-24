export type FaultType = 'spike' | 'shift' | 'drift';

/** Shift and drift last this many points. A spike is a single point. */
const LONG_FAULT_LENGTH = 12;

export const FAULTS: Array<{ type: FaultType; label: string; description: string }> = [
  { type: 'spike', label: 'Spike', description: 'One wrong reading' },
  { type: 'shift', label: 'Shift', description: `Suddenly jumps and stays there for ${LONG_FAULT_LENGTH} points` },
  { type: 'drift', label: 'Drift', description: `Slowly moves away over ${LONG_FAULT_LENGTH} points` },
];

export function faultLength(type: FaultType): number {
  return type === 'spike' ? 1 : LONG_FAULT_LENGTH;
}

/** Returns a copy of the series with a fake fault in it. */
export function applyFault(values: number[], type: FaultType, start: number, size: number): number[] {
  const length = faultLength(type);
  const result = [...values];
  for (let step = 0; step < length && start + step < values.length; step++) {
    const amount = type === 'drift' ? (size * (step + 1)) / length : size;
    result[start + step] += amount;
  }
  return result;
}
