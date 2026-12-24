import { linearScale, nearestIndex, niceTicks, timeTicks } from './scales';

it('converts values to pixels and back', () => {
  const scale = linearScale([0, 10], [100, 0]);
  expect(scale.toPixel(2.5)).toBe(75);
  expect(scale.toValue(75)).toBe(2.5);
});

it('makes round ticks', () => {
  expect(niceTicks(0.3, 9.7, 5)).toEqual([2, 4, 6, 8]);
  expect(niceTicks(5, 5, 4)).toEqual([5]);
});

it('finds the nearest time', () => {
  expect(nearestIndex([0, 10, 20, 30], 14)).toBe(1);
  expect(nearestIndex([0, 10, 20, 30], 99)).toBe(3);
});

it('puts time ticks on local midnights', () => {
  const hour = 3600 * 1000;
  const { ticks, showHours } = timeTicks(0, 72 * hour, 4, 3 * hour);
  expect(ticks).toEqual([21 * hour, 45 * hour, 69 * hour]);
  expect(showHours).toBe(false);
});
