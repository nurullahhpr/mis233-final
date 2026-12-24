/**
 * A small neural network without any AI library: one hidden layer with tanh,
 * one linear output, trained with plain stochastic gradient descent.
 * It is small on purpose, so it can train in the browser on every refresh.
 */

/** Seeded random generator (mulberry32), so the same data always gives the same model. */
export function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class TinyNetwork {
  private hiddenWeights: number[][];
  private hiddenBias: number[];
  private outputWeights: number[];
  private outputBias = 0;
  private random: () => number;

  constructor(inputCount: number, hiddenCount: number, seed = 233) {
    this.random = createRandom(seed);
    const scale = 1 / Math.sqrt(inputCount);
    const randomWeight = () => (this.random() * 2 - 1) * scale;

    this.hiddenWeights = Array.from({ length: hiddenCount }, () => Array.from({ length: inputCount }, randomWeight));
    this.hiddenBias = new Array(hiddenCount).fill(0);
    this.outputWeights = Array.from({ length: hiddenCount }, randomWeight);
  }

  private hiddenLayer(input: number[]): number[] {
    return this.hiddenWeights.map((weights, h) => {
      let sum = this.hiddenBias[h];
      for (let i = 0; i < input.length; i++) {
        sum += weights[i] * input[i];
      }
      return Math.tanh(sum);
    });
  }

  private output(hidden: number[]): number {
    return hidden.reduce((sum, value, h) => sum + value * this.outputWeights[h], this.outputBias);
  }

  predict(input: number[]): number {
    return this.output(this.hiddenLayer(input));
  }

  train(inputs: number[][], targets: number[], epochs: number, startRate = 0.02): void {
    const order = inputs.map((_, i) => i);

    for (let epoch = 0; epoch < epochs; epoch++) {
      const rate = startRate * (1 - epoch / epochs);
      this.shuffle(order);

      for (const sample of order) {
        const input = inputs[sample];
        const hidden = this.hiddenLayer(input);
        // Clipping the error keeps one strange point from ruining the training.
        const error = clamp(this.output(hidden) - targets[sample], -1, 1);

        for (let h = 0; h < hidden.length; h++) {
          const hiddenError = error * this.outputWeights[h] * (1 - hidden[h] * hidden[h]);
          this.outputWeights[h] -= rate * error * hidden[h];
          this.hiddenBias[h] -= rate * hiddenError;
          for (let i = 0; i < input.length; i++) {
            this.hiddenWeights[h][i] -= rate * hiddenError * input[i];
          }
        }
        this.outputBias -= rate * error;
      }
    }
  }

  private shuffle(items: number[]): void {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
