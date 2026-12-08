import { mulberry32 } from "./geo";

/* ---------------------------------------------------------------------------
 * Lightweight ML primitives (TypeScript port of the Python analytics service)
 *  1. K-Means clustering with seeded k-means++ initialisation
 *  2. Logistic Regression trained with batch gradient descent
 * ------------------------------------------------------------------------- */

export type Vec = [number, number];

/* --------------------------------- K-Means -------------------------------- */

export interface KMeansResult {
  centroids: Vec[];
  assignments: number[];
  iterations: number;
}

/** k-means++ seeding with a deterministic RNG for reproducible zones. */
function initCentroids(points: Vec[], k: number, rand: () => number): Vec[] {
  const centroids: Vec[] = [];
  const first = points[Math.floor(rand() * points.length)];
  centroids.push([...first]);
  while (centroids.length < k) {
    const d2 = points.map((p) => {
      let min = Number.POSITIVE_INFINITY;
      for (const c of centroids) {
        const d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2;
        if (d < min) min = d;
      }
      return min;
    });
    const total = d2.reduce((s, v) => s + v, 0);
    let r = rand() * total;
    let idx = 0;
    for (let i = 0; i < d2.length; i++) {
      r -= d2[i];
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    centroids.push([...points[idx]]);
  }
  return centroids;
}

export function kmeans(points: Vec[], k: number, seed = 7, maxIter = 80): KMeansResult {
  if (points.length === 0) return { centroids: [], assignments: [], iterations: 0 };
  const rand = mulberry32(seed);
  const kk = Math.max(1, Math.min(k, points.length));
  let centroids = initCentroids(points, kk, rand);
  let assignments = new Array<number>(points.length).fill(0);
  let iterations = 0;

  for (let iter = 0; iter < maxIter; iter++) {
    iterations = iter + 1;
    let moved = false;
    // Assignment step
    for (let i = 0; i < points.length; i++) {
      let best = 0;
      let bestD = Number.POSITIVE_INFINITY;
      for (let c = 0; c < kk; c++) {
        const d =
          (points[i][0] - centroids[c][0]) ** 2 +
          (points[i][1] - centroids[c][1]) ** 2;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      if (assignments[i] !== best) {
        assignments[i] = best;
        moved = true;
      }
    }
    // Update step
    const sums: number[][] = Array.from({ length: kk }, () => [0, 0, 0]);
    for (let i = 0; i < points.length; i++) {
      const a = assignments[i];
      sums[a][0] += points[i][0];
      sums[a][1] += points[i][1];
      sums[a][2] += 1;
    }
    for (let c = 0; c < kk; c++) {
      if (sums[c][2] > 0) {
        const nx = sums[c][0] / sums[c][2];
        const ny = sums[c][1] / sums[c][2];
        if (nx !== centroids[c][0] || ny !== centroids[c][1]) moved = true;
        centroids[c] = [nx, ny];
      }
    }
    if (!moved) break;
  }
  return { centroids, assignments, iterations };
}

/* --------------------------- Logistic Regression -------------------------- */

export interface Scaler {
  mean: number[];
  std: number[];
}

export interface LogRegModel {
  weights: number[];
  bias: number;
  scaler: Scaler;
}

export function fitScaler(X: number[][]): Scaler {
  const n = X.length;
  const dims = X[0].length;
  const mean = new Array(dims).fill(0);
  for (const row of X) for (let d = 0; d < dims; d++) mean[d] += row[d] / n;
  const std = new Array(dims).fill(0);
  for (const row of X)
    for (let d = 0; d < dims; d++) std[d] += (row[d] - mean[d]) ** 2 / n;
  for (let d = 0; d < dims; d++) std[d] = Math.sqrt(std[d]) || 1;
  return { mean, std };
}

function applyScaler(X: number[][], scaler: Scaler): number[][] {
  return X.map((row) =>
    row.map((v, d) => (v - scaler.mean[d]) / scaler.std[d]),
  );
}

export function sigmoid(z: number): number {
  if (z < -30) return 0;
  if (z > 30) return 1;
  return 1 / (1 + Math.exp(-z));
}

/** Batch gradient descent on log-loss with light L2 regularisation. */
export function trainLogisticRegression(
  Xraw: number[][],
  y: number[],
  opts: { lr?: number; iters?: number; l2?: number } = {},
): LogRegModel {
  const { lr = 0.4, iters = 700, l2 = 0.001 } = opts;
  const scaler = fitScaler(Xraw);
  const X = applyScaler(Xraw, scaler);
  const n = X.length;
  const dims = X[0].length;
  const weights = new Array(dims).fill(0);
  let bias = 0;

  for (let it = 0; it < iters; it++) {
    const gradW = new Array(dims).fill(0);
    let gradB = 0;
    for (let i = 0; i < n; i++) {
      let z = bias;
      for (let d = 0; d < dims; d++) z += weights[d] * X[i][d];
      const err = sigmoid(z) - y[i];
      for (let d = 0; d < dims; d++) gradW[d] += err * X[i][d];
      gradB += err;
    }
    for (let d = 0; d < dims; d++)
      weights[d] -= lr * (gradW[d] / n + l2 * weights[d]);
    bias -= lr * (gradB / n);
  }
  return { weights, bias, scaler };
}

export function predictProbability(model: LogRegModel, x: number[]): number {
  const xs = x.map((v, d) => (v - model.scaler.mean[d]) / model.scaler.std[d]);
  let z = model.bias;
  for (let d = 0; d < xs.length; d++) z += model.weights[d] * xs[d];
  return sigmoid(z);
}
