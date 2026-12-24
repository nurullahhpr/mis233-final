export function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function standardDeviation(values: number[]): number {
  const average = mean(values);
  return Math.sqrt(mean(values.map((value) => (value - average) ** 2)));
}

/** q is between 0 and 1, for example 0.5 for the median. */
export function quantile(values: number[], q: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

/**
 * Typical size of the errors, measured with the median so a few real
 * anomalies do not blow it up. 1.4826 makes it comparable to a standard deviation.
 */
export function robustSpread(errors: number[]): number {
  const spread = 1.4826 * quantile(errors.map(Math.abs), 0.5);
  return spread > 0 ? spread : standardDeviation(errors);
}
