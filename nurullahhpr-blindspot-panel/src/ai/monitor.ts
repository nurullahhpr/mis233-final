import { applyFault, faultLength, FaultType } from './faults';
import { lastValuePredictor, Predictor, rollingMeanPredictor, trainNeuralPredictor } from './predictors';
import { quantile, robustSpread } from './stats';

export type MethodName = 'Neural network' | 'Rolling mean' | 'Last value';

/** A predictor plus the error size at which it raises an alarm. */
export interface Monitor {
  name: MethodName;
  predict: Predictor;
  threshold: number;
}

export interface BlindspotResult {
  /** Smallest fault caught at least 90% of the time. null = not even the biggest one we tried. */
  limit: number | null;
  sizes: number[];
  /** Detection rate (0 to 1) for each size. */
  rates: number[];
}

export interface MonitorReport {
  monitor: Monitor;
  /** Points of the untouched test zone that raise an alarm. */
  alarms: number[];
  blindspots: Record<FaultType, BlindspotResult>;
}

export interface Analysis {
  /** The network learns on [0, trainEnd), thresholds are set on [trainEnd, testStart), the rest is the exam. */
  trainEnd: number;
  testStart: number;
  reports: MonitorReport[];
}

const TRAIN_SHARE = 0.6;
const CALIBRATION_SHARE = 0.2;
const REQUIRED_RATE = 0.9;
const SIZE_STEPS = 40;
const MAX_POSITIONS = 40;

export function minimumPoints(historyLength: number): number {
  return Math.max(60, historyLength * 4);
}

export function isAlarm(monitor: Monitor, values: number[], index: number): boolean {
  return Math.abs(values[index] - monitor.predict(values, index)) > monitor.threshold;
}

export function analyse(values: number[], historyLength: number, strictness: number): Analysis {
  const trainEnd = Math.floor(values.length * TRAIN_SHARE);
  const testStart = Math.floor(values.length * (TRAIN_SHARE + CALIBRATION_SHARE));

  const predictors: Array<[MethodName, Predictor]> = [
    ['Neural network', trainNeuralPredictor(values, trainEnd, historyLength)],
    ['Rolling mean', rollingMeanPredictor(historyLength)],
    ['Last value', lastValuePredictor],
  ];

  const sizes = faultSizes(values);
  const reports = predictors.map(([name, predict]) => {
    const monitor = { name, predict, threshold: findThreshold(values, predict, trainEnd, testStart, strictness) };
    const alarms = range(testStart, values.length).filter((index) => isAlarm(monitor, values, index));
    const test = (type: FaultType) => findBlindspot(monitor, values, testStart, type, sizes, alarms);
    return { monitor, alarms, blindspots: { spike: test('spike'), shift: test('shift'), drift: test('drift') } };
  });

  return { trainEnd, testStart, reports };
}

/** Every method gets its threshold with the same rule, so the comparison is fair. */
function findThreshold(values: number[], predict: Predictor, from: number, to: number, strictness: number): number {
  const errors = range(from, to).map((index) => values[index] - predict(values, index));
  return strictness * robustSpread(errors);
}

/** Sizes to try: from small up to 1.5 times the normal spread of the data. */
function faultSizes(values: number[]): number[] {
  const spread = quantile(values, 0.95) - quantile(values, 0.05) || 1;
  return range(1, SIZE_STEPS + 1).map((step) => (step / SIZE_STEPS) * 1.5 * spread);
}

/** The self test: put fake faults of growing size in the test zone and count how many are caught. */
function findBlindspot(
  monitor: Monitor,
  values: number[],
  testStart: number,
  type: FaultType,
  sizes: number[],
  cleanAlarms: number[]
): BlindspotResult {
  const lastStart = values.length - faultLength(type);
  const stride = Math.max(1, Math.ceil((lastStart - testStart + 1) / MAX_POSITIONS));
  const starts = range(testStart, lastStart + 1).filter((start) => (start - testStart) % stride === 0);
  const alreadyRinging = new Set(cleanAlarms);

  const rates = sizes.map((size) => {
    const caught = starts.filter((start, i) => {
      const direction = i % 2 === 0 ? 1 : -1;
      return isFaultCaught(monitor, values, type, start, size * direction, alreadyRinging);
    });
    return caught.length / starts.length;
  });

  // Look from the biggest size down, so one lucky small size does not count.
  let limit: number | null = null;
  for (let i = sizes.length - 1; i >= 0 && rates[i] >= REQUIRED_RATE; i--) {
    limit = sizes[i];
  }
  return { limit, sizes, rates };
}

/** Only alarms caused by the fault count, not the ones that were already there. */
export function isFaultCaught(
  monitor: Monitor,
  values: number[],
  type: FaultType,
  start: number,
  size: number,
  alreadyRinging: Set<number>
): boolean {
  const broken = applyFault(values, type, start, size);
  const end = Math.min(values.length, start + faultLength(type));
  return range(start, end).some((index) => !alreadyRinging.has(index) && isAlarm(monitor, broken, index));
}

function range(from: number, to: number): number[] {
  return Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
}
