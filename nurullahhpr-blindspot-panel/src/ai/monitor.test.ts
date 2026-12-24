import { applyFault } from './faults';
import { analyse, isAlarm, isFaultCaught } from './monitor';
import { createRandom } from './network';

/** 20 days of hourly data with a day and night cycle and a bit of noise. */
function createDailyCycle(): number[] {
  const random = createRandom(1);
  return Array.from({ length: 480 }, (_, i) => 15 + 5 * Math.sin((i / 24) * 2 * Math.PI) + (random() - 0.5) * 0.4);
}

describe('applyFault', () => {
  const flat = new Array(20).fill(10);

  it('changes one point for a spike', () => {
    const result = applyFault(flat, 'spike', 5, 3);
    expect(result.filter((value) => value !== 10)).toEqual([13]);
    expect(result[5]).toBe(13);
  });

  it('changes 12 points for a shift', () => {
    expect(applyFault(flat, 'shift', 2, 3).filter((value) => value === 13)).toHaveLength(12);
  });

  it('grows step by step for a drift', () => {
    const result = applyFault(flat, 'drift', 2, 12);
    expect(result.slice(2, 5)).toEqual([11, 12, 13]);
    expect(result[13]).toBe(22);
  });

  it('does not change the original series', () => {
    applyFault(flat, 'shift', 0, 100);
    expect(flat.every((value) => value === 10)).toBe(true);
  });
});

describe('analyse', () => {
  const values = createDailyCycle();
  const analysis = analyse(values, 24, 4);
  const [neural, rollingMean, lastValue] = analysis.reports;

  it('splits the data into training, calibration and test zones', () => {
    expect(analysis.trainEnd).toBe(288);
    expect(analysis.testStart).toBe(384);
  });

  it('learns the daily cycle better than the simple methods', () => {
    expect(neural.monitor.threshold).toBeLessThan(lastValue.monitor.threshold);
    // null means that the rolling mean did not catch any of the sizes.
    expect(neural.blindspots.spike.limit!).toBeLessThan(rollingMean.blindspots.spike.limit ?? Infinity);
  });

  it('catches spikes above the limit and misses tiny ones', () => {
    const quiet = new Set(neural.alarms);
    const limit = neural.blindspots.spike.limit!;
    expect(isFaultCaught(neural.monitor, values, 'spike', 400, limit * 3, quiet)).toBe(true);
    expect(isFaultCaught(neural.monitor, values, 'spike', 400, 0, quiet)).toBe(false);
  });

  it('gives the same answer for the same data', () => {
    expect(analyse(values, 24, 4).reports[0].blindspots).toEqual(neural.blindspots);
  });

  it('does not ring on a constant series', () => {
    const constant = new Array(100).fill(7);
    const { reports, testStart } = analyse(constant, 24, 4);
    expect(isAlarm(reports[0].monitor, constant, testStart)).toBe(false);
    expect(reports.every((report) => report.alarms.length === 0)).toBe(true);
  });
});
