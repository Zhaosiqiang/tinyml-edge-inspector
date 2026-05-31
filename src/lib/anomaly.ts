/**
 * Lightweight anomaly detection algorithms suitable for TinyML deployment.
 *
 * Each detector is stateless and designed to be translatable to
 * fixed-point C code running on Cortex-M class MCUs.
 *
 * Methods:
 *   moving_average — deviation from exponential moving average
 *   zscore         — rolling z-score with Welford-style online stats
 *   threshold      — simple upper/lower bound check
 *   tiny_linear    — minimal linear model y = w*x + b with residual check
 */

import type { AnomalyResult, DetectorConfig, DetectionMethod, RiskLevel } from './types';

/** Online mean/variance accumulator (Welford) */
class RunningStats {
  private n = 0;
  private mean = 0;
  private m2 = 0;

  push(x: number) {
    this.n++;
    const delta = x - this.mean;
    this.mean += delta / this.n;
    const delta2 = x - this.mean;
    this.m2 += delta * delta2;
  }

  get variance(): number {
    return this.n < 2 ? 1 : this.m2 / (this.n - 1);
  }

  get stddev(): number {
    return Math.sqrt(this.variance);
  }

  get avg(): number {
    return this.mean;
  }

  get count(): number {
    return this.n;
  }

  clone(): RunningStats {
    const s = new RunningStats();
    s.n = this.n;
    s.mean = this.mean;
    s.m2 = this.m2;
    return s;
  }
}

function scoreToRisk(score: number): RiskLevel {
  if (score < 0.25) return 'low';
  if (score < 0.5) return 'medium';
  if (score < 0.75) return 'high';
  return 'critical';
}

/** Exponential moving average deviation detector */
function detectMovingAverage(
  value: number,
  history: number[],
  config: DetectorConfig,
): { score: number; threshold: number } {
  if (history.length < 3) return { score: 0, threshold: config.threshold };

  const alpha = 2 / (config.windowSize + 1);
  let ema = history[0];
  for (let i = 1; i < history.length; i++) {
    ema = alpha * history[i] + (1 - alpha) * ema;
  }

  const deviation = Math.abs(value - ema);
  // Adaptive threshold: base threshold scaled by local signal magnitude
  const adaptiveThreshold = config.threshold * (1 + Math.abs(ema) * 0.001);
  const score = Math.min(1, deviation / (adaptiveThreshold * 3));

  return { score, threshold: adaptiveThreshold };
}

/** Rolling Z-score detector */
function detectZScore(
  value: number,
  history: number[],
  stats: RunningStats,
  config: DetectorConfig,
): { score: number; threshold: number } {
  if (stats.count < 5) return { score: 0, threshold: config.threshold };

  const z = stats.stddev > 1e-9 ? Math.abs(value - stats.avg) / stats.stddev : 0;
  const zThreshold = 6 - config.sensitivity * 4.5; // maps sensitivity 0→6, 1→1.5
  const score = Math.min(1, z / 6);

  return { score, threshold: zThreshold };
}

/** Simple threshold classifier */
function detectThreshold(
  value: number,
  _history: number[],
  _stats: RunningStats,
  config: DetectorConfig,
): { score: number; threshold: number } {
  const center = 2047.5; // mid-scale for 12-bit ADC
  const band = 2000 - config.sensitivity * 1800;
  const deviation = Math.abs(value - center);
  const score = Math.min(1, Math.max(0, (deviation - band) / (4095 - band)));

  return { score, threshold: band };
}

/** Tiny linear model: y = w*x + b, anomaly = residual */
function detectTinyLinear(
  value: number,
  history: number[],
  _stats: RunningStats,
  config: DetectorConfig,
): { score: number; threshold: number } {
  if (history.length < 4) return { score: 0, threshold: config.threshold };

  // Fit y = w*x + b using last windowSize points via simple linear regression
  const n = Math.min(config.windowSize, history.length);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = history.length - n; i < history.length; i++) {
    xs.push(i - history.length + n);
    ys.push(history[i]);
  }

  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;

  let num = 0, den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }

  const w = den > 1e-9 ? num / den : 0;
  const b = meanY - w * meanX;
  const predicted = w * n + b;
  const residual = Math.abs(value - predicted);

  const score = Math.min(1, residual / (config.threshold * 0.5));
  return { score, threshold: config.threshold };
}

/** Run anomaly detection on a single sample */
export function detectAnomaly(
  value: number,
  timestamp: number,
  history: number[],
  stats: RunningStats,
  config: DetectorConfig,
): AnomalyResult {
  stats.push(value);

  let raw: { score: number; threshold: number };

  switch (config.method) {
    case 'moving_average':
      raw = detectMovingAverage(value, history, config);
      break;
    case 'zscore':
      raw = detectZScore(value, history, stats, config);
      break;
    case 'threshold':
      raw = detectThreshold(value, history, stats, config);
      break;
    case 'tiny_linear':
      raw = detectTinyLinear(value, history, stats, config);
      break;
    default:
      raw = { score: 0, threshold: config.threshold };
  }

  // Apply sensitivity as a score scaler
  const adjustedScore = Math.min(1, raw.score * (0.5 + config.sensitivity));

  return {
    timestamp,
    value,
    anomalyScore: Math.round(adjustedScore * 10000) / 10000,
    riskLevel: scoreToRisk(adjustedScore),
    confidence: Math.round(Math.min(1, adjustedScore * 1.5) * 10000) / 10000,
    method: config.method,
    threshold: Math.round(raw.threshold * 100) / 100,
  };
}

export { RunningStats };
