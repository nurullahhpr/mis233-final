import { applyOperation, Point } from './operations';

const HOUR = 3600 * 1000;
const hours = (values: number[]): Point[] => values.map((value, i) => ({ time: i * HOUR, value }));

describe('applyOperation', () => {
  it('returns raw values unchanged', () => {
    const points = hours([1, 2, 3]);
    expect(applyOperation(points, 'raw')).toEqual(points);
  });

  it('calculates the hourly change and skips gaps', () => {
    const points = [...hours([10, 12, 11]), { time: 5 * HOUR, value: 20 }];
    expect(applyOperation(points, 'change')).toEqual([
      { time: HOUR, value: 2 },
      { time: 2 * HOUR, value: -1 },
    ]);
  });

  it('calculates the 24 hour average', () => {
    const result = applyOperation(hours(Array.from({ length: 25 }, (_, i) => i)), 'average24');
    expect(result).toEqual([
      { time: 23 * HOUR, value: 11.5 },
      { time: 24 * HOUR, value: 12.5 },
    ]);
  });

  it('calculates one average per day', () => {
    const result = applyOperation(hours([...Array(24).fill(5), ...Array(24).fill(7)]), 'daily');
    expect(result).toEqual([
      { time: 0, value: 5 },
      { time: 24 * HOUR, value: 7 },
    ]);
  });
});
