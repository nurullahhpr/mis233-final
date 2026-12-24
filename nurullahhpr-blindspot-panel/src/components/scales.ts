export interface Scale {
  toPixel: (value: number) => number;
  toValue: (pixel: number) => number;
}

export function linearScale(domain: [number, number], pixels: [number, number]): Scale {
  const ratio = (pixels[1] - pixels[0]) / (domain[1] - domain[0] || 1);
  return {
    toPixel: (value) => pixels[0] + (value - domain[0]) * ratio,
    toValue: (pixel) => domain[0] + (pixel - pixels[0]) / ratio,
  };
}

/** Round numbers (1, 2, 5, 10, ...) that fit between min and max. */
export function niceTicks(min: number, max: number, count: number): number[] {
  const rough = (max - min) / Math.max(1, count);
  if (!(rough > 0)) {
    return [min];
  }
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((factor) => factor * power).find((candidate) => candidate >= rough)!;
  const ticks: number[] = [];
  for (let i = Math.ceil(min / step); i * step <= max; i++) {
    ticks.push(Number((i * step).toPrecision(12)));
  }
  return ticks;
}

/** Index of the closest time. The times must be sorted. */
export function nearestIndex(times: number[], time: number): number {
  let low = 0;
  let high = times.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (times[middle] < time) {
      low = middle;
    } else {
      high = middle;
    }
  }
  return time - times[low] <= times[high] - time ? low : high;
}

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const TIME_STEPS = [HOUR / 4, HOUR, 3 * HOUR, 6 * HOUR, 12 * HOUR, DAY, 2 * DAY, 4 * DAY, 7 * DAY, 14 * DAY, 30 * DAY];

/** Ticks on full hours or midnights in the dashboard time zone. utcOffset is in milliseconds. */
export function timeTicks(from: number, to: number, count: number, utcOffset: number) {
  const step = TIME_STEPS.find((candidate) => (to - from) / candidate <= count) ?? to - from;
  const ticks: number[] = [];
  for (let i = Math.ceil((from + utcOffset) / step); i * step - utcOffset <= to; i++) {
    ticks.push(i * step - utcOffset);
  }
  return { ticks, showHours: step < DAY };
}
