/**
 * Sensor data simulator — generates time-series data mimicking
 * MCU ADC readings from common embedded sensors (temperature,
 * voltage, current, vibration).
 *
 * Four signal modes are supported:
 *   normal  — sinusoidal baseline + small Gaussian noise
 *   noisy   — normal with amplified noise (e.g. EMI)
 *   drift   — slow monotonic trend (e.g. thermal drift)
 *   anomaly — normal with occasional spike bursts
 */

import type { SensorSample, SimulatorConfig, SignalMode } from './types';

const TWO_PI = Math.PI * 2;

/** Box-Muller transform for Gaussian random numbers */
function gaussian(mean: number, stddev: number): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return mean + stddev * Math.sqrt(-2 * Math.log(u)) * Math.cos(TWO_PI * v);
}

/** Clamp value to realistic sensor range */
function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function createSimulator(config: SimulatorConfig) {
  let t = 0;
  const dt = 1 / config.samplingRateHz;
  let driftAccum = 0;

  return {
    next(): SensorSample {
      t += dt;

      // Base sinusoidal signal (simulate temperature cycling, vibration, etc.)
      const signal = config.baseValue +
        2.5 * Math.sin(TWO_PI * 0.05 * t) +
        1.2 * Math.sin(TWO_PI * 0.13 * t + 1.7);

      let value: number;

      switch (config.mode) {
        case 'normal':
          value = signal + gaussian(0, config.noiseLevel * 0.3);
          break;

        case 'noisy':
          value = signal + gaussian(0, config.noiseLevel * 1.5);
          break;

        case 'drift':
          driftAccum += config.driftRate * dt;
          value = signal + driftAccum + gaussian(0, config.noiseLevel * 0.3);
          break;

        case 'anomaly':
          value = signal + gaussian(0, config.noiseLevel * 0.3);
          if (Math.random() < config.anomalyProbability) {
            const spike = (Math.random() > 0.5 ? 1 : -1) *
              config.anomalyMagnitude * (0.5 + Math.random());
            value += spike;
          }
          break;

        default:
          value = signal;
      }

      // Clamp to a reasonable ADC-like range (0–4095 for 12-bit ADC simulation)
      value = clamp(value, 0, 4095);

      return {
        timestamp: t,
        value: Math.round(value * 100) / 100,
        mode: config.mode,
      };
    },

    reset() {
      t = 0;
      driftAccum = 0;
    },

    setMode(mode: SignalMode) {
      config.mode = mode;
      if (mode !== 'drift') driftAccum = 0;
    },
  };
}
