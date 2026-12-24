import { OperationId } from './types';

export interface Point {
  time: number;
  value: number;
}

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

export function applyOperation(points: Point[], operation: OperationId): Point[] {
  switch (operation) {
    case 'change':
      return hourlyChange(points);
    case 'average24':
      return rollingAverage(points, 24);
    case 'daily':
      return dailyAverage(points);
    default:
      return points;
  }
}

function hourlyChange(points: Point[]): Point[] {
  return points.slice(1).flatMap((point, i) => {
    const previous = points[i];
    // Skip gaps, a change over several hours is not an hourly change.
    return point.time - previous.time === HOUR ? [{ time: point.time, value: point.value - previous.value }] : [];
  });
}

function rollingAverage(points: Point[], size: number): Point[] {
  return points.slice(size - 1).map((point, i) => ({
    time: point.time,
    value: average(points.slice(i, i + size)),
  }));
}

function dailyAverage(points: Point[]): Point[] {
  const days = new Map<number, Point[]>();
  for (const point of points) {
    const day = Math.floor(point.time / DAY) * DAY;
    days.set(day, [...(days.get(day) ?? []), point]);
  }
  return [...days].map(([time, dayPoints]) => ({ time, value: average(dayPoints) }));
}

function average(points: Point[]): number {
  return points.reduce((sum, point) => sum + point.value, 0) / points.length;
}
