import { TinyNetwork } from './network';
import { mean, standardDeviation } from './stats';

/** Guesses values[index] by looking only at the points before it. */
export type Predictor = (values: number[], index: number) => number;

const HIDDEN_NEURONS = 8;
const EPOCHS = 60;

/** Baseline 1: the next value is the average of the recent ones. */
export function rollingMeanPredictor(historyLength: number): Predictor {
  return (values, index) => mean(values.slice(index - historyLength, index));
}

/** Baseline 2: the next value is the same as the last one. */
export const lastValuePredictor: Predictor = (values, index) => values[index - 1];

/**
 * The network sees the last `historyLength` values relative to the newest one
 * and learns how much the next value will move away from it.
 */
export function trainNeuralPredictor(values: number[], trainEnd: number, historyLength: number): Predictor {
  const scale = standardDeviation(values.slice(0, trainEnd)) || 1;

  const toInput = (series: number[], index: number) => {
    const last = series[index - 1];
    const input: number[] = [];
    for (let i = index - historyLength; i < index - 1; i++) {
      input.push((series[i] - last) / scale);
    }
    return input;
  };

  const inputs: number[][] = [];
  const targets: number[] = [];
  for (let index = historyLength; index < trainEnd; index++) {
    inputs.push(toInput(values, index));
    targets.push((values[index] - values[index - 1]) / scale);
  }

  const network = new TinyNetwork(historyLength - 1, HIDDEN_NEURONS);
  network.train(inputs, targets, EPOCHS);

  return (series, index) => series[index - 1] + network.predict(toInput(series, index)) * scale;
}
