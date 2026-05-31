import { describe, it, expect } from 'vitest';
import { createSimulator } from '../lib/simulator';
import { detectAnomaly, RunningStats } from '../lib/anomaly';
import { generateMcuCode } from '../lib/mcuCodegen';
import type { SimulatorConfig, DetectorConfig, MCUCodeGenParams } from '../lib/types';

describe('Simulator', () => {
  const config: SimulatorConfig = {
    mode: 'normal',
    samplingRateHz: 20,
    baseValue: 2048,
    noiseLevel: 5,
    driftRate: 1.0,
    anomalyProbability: 0.05,
    anomalyMagnitude: 400,
  };

  it('generates samples in ADC range [0, 4095]', () => {
    const sim = createSimulator(config);
    for (let i = 0; i < 50; i++) {
      const s = sim.next();
      expect(s.value).toBeGreaterThanOrEqual(0);
      expect(s.value).toBeLessThanOrEqual(4095);
    }
  });

  it('generates samples with increasing timestamps', () => {
    const sim = createSimulator(config);
    let prev = sim.next();
    for (let i = 0; i < 30; i++) {
      const curr = sim.next();
      expect(curr.timestamp).toBeGreaterThan(prev.timestamp);
      prev = curr;
    }
  });

  it('resets timestamp on reset()', () => {
    const sim = createSimulator(config);
    sim.next();
    sim.next();
    sim.reset();
    const s = sim.next();
    expect(s.timestamp).toBeLessThan(0.3);
  });

  it('switches modes correctly', () => {
    const sim = createSimulator(config);
    expect(sim.next().mode).toBe('normal');
    sim.setMode('noisy');
    expect(sim.next().mode).toBe('noisy');
  });
});

describe('Anomaly Detection', () => {
  const detectorConfig: DetectorConfig = {
    method: 'zscore',
    windowSize: 20,
    threshold: 3.0,
    sensitivity: 0.7,
  };

  it('returns low score for stable data (zscore)', () => {
    const stats = new RunningStats();
    const history: number[] = [];
    const baseStats = new RunningStats();

    // Feed stable data
    for (let i = 0; i < 20; i++) {
      const v = 2048 + Math.sin(i * 0.1) * 5;
      history.push(v);
      baseStats.push(v);
    }
    const statsClone = baseStats.clone();
    const result = detectAnomaly(2050, 1.0, history, statsClone, detectorConfig);
    expect(result.anomalyScore).toBeLessThan(0.5);
    expect(result.riskLevel).toBe('low');
  });

  it('returns high score for spike (zscore)', () => {
    const stats = new RunningStats();
    const history: number[] = [];

    for (let i = 0; i < 30; i++) {
      const v = 2048 + (Math.random() - 0.5) * 10;
      history.push(v);
      stats.push(v);
    }

    const result = detectAnomaly(3000, 2.0, history, stats, detectorConfig);
    expect(result.anomalyScore).toBeGreaterThan(0.3);
  });

  it('returns valid results for all methods', () => {
    const methods = ['moving_average', 'zscore', 'threshold', 'tiny_linear'] as const;
    const stats = new RunningStats();
    const history: number[] = [];
    for (let i = 0; i < 30; i++) {
      const v = 2048 + (Math.random() - 0.5) * 20;
      history.push(v);
    }

    for (const method of methods) {
      const config: DetectorConfig = {
        method,
        windowSize: 20,
        threshold: 50,
        sensitivity: 0.5,
      };
      const freshStats = new RunningStats();
      for (const v of history) freshStats.push(v);
      const result = detectAnomaly(2500, 1.0, history, freshStats, config);
      expect(result.anomalyScore).toBeGreaterThanOrEqual(0);
      expect(result.anomalyScore).toBeLessThanOrEqual(1);
      expect(result.method).toBe(method);
      expect(['low', 'medium', 'high', 'critical']).toContain(result.riskLevel);
    }
  });

  it('threshold detector catches out-of-band values', () => {
    const stats = new RunningStats();
    const history: number[] = Array(20).fill(2048);
    const config: DetectorConfig = {
      method: 'threshold',
      windowSize: 20,
      threshold: 500,
      sensitivity: 0.9, // tighter band → easier to trigger anomaly
    };
    const statsClone = new RunningStats();
    history.forEach(v => statsClone.push(v));
    const result = detectAnomaly(3800, 1.0, history, statsClone, config);
    expect(result.anomalyScore).toBeGreaterThan(0.5);
  });
});

describe('MCU Code Generator', () => {
  const params: MCUCodeGenParams = {
    method: 'zscore',
    windowSize: 20,
    threshold: 3.0,
    samplingRateHz: 20,
    dataType: 'float32',
  };

  it('generates C code string', () => {
    const output = generateMcuCode(params);
    expect(output.cCode).toContain('#include');
    expect(output.cCode).toContain('void tinyml_detector_init');
    expect(output.cCode).toContain('tinyml_detect_anomaly');
  });

  it('estimates RAM and ROM', () => {
    const output = generateMcuCode(params);
    expect(output.estimatedRAM).toBeGreaterThan(0);
    expect(output.estimatedROM).toBeGreaterThan(0);
    expect(output.inferenceLatencyUs).toBeGreaterThan(0);
  });

  it('generates different code for different methods', () => {
    const methods = ['moving_average', 'zscore', 'threshold', 'tiny_linear'] as const;
    const codes = methods.map(m => generateMcuCode({ ...params, method: m }).cCode);
    const unique = new Set(codes);
    expect(unique.size).toBe(4);
  });

  it('uses correct window size in generated code', () => {
    const output = generateMcuCode({ ...params, windowSize: 42 });
    expect(output.cCode).toContain('42');
    expect(output.windowSizeSamples).toBe(42);
  });
});

describe('RunningStats', () => {
  it('computes mean correctly', () => {
    const s = new RunningStats();
    [1, 2, 3, 4, 5].forEach(v => s.push(v));
    expect(s.avg).toBeCloseTo(3, 5);
  });

  it('computes stddev > 0 for varying data', () => {
    const s = new RunningStats();
    [1, 2, 3, 4, 5].forEach(v => s.push(v));
    expect(s.stddev).toBeGreaterThan(0);
  });
});
