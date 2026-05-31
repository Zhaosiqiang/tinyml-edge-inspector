/** Shared types for TinyML Edge Inspector */

export interface SensorSample {
  timestamp: number;
  value: number;
  mode: SignalMode;
}

export type SignalMode = 'normal' | 'noisy' | 'drift' | 'anomaly';

export interface SimulatorConfig {
  mode: SignalMode;
  samplingRateHz: number;
  baseValue: number;
  noiseLevel: number;
  driftRate: number;
  anomalyProbability: number;
  anomalyMagnitude: number;
}

export interface AnomalyResult {
  timestamp: number;
  value: number;
  anomalyScore: number;        // 0–1
  riskLevel: RiskLevel;
  confidence: number;           // 0–1
  method: DetectionMethod;
  threshold: number;
}

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type DetectionMethod =
  | 'moving_average'
  | 'zscore'
  | 'threshold'
  | 'tiny_linear';

export interface DetectorConfig {
  method: DetectionMethod;
  windowSize: number;
  threshold: number;            // z-score or deviation threshold
  sensitivity: number;          // 0–1, maps to internal params
}

export interface MCUCodeGenParams {
  method: DetectionMethod;
  windowSize: number;
  threshold: number;
  samplingRateHz: number;
  dataType: 'float32' | 'int16' | 'fixed16';
}

export interface MCUCodeGenOutput {
  cCode: string;
  estimatedRAM: number;         // bytes
  estimatedROM: number;         // bytes
  inferenceLatencyUs: number;   // microseconds
  windowSizeSamples: number;
}

export interface SensorStreamState {
  samples: SensorSample[];
  results: AnomalyResult[];
  simConfig: SimulatorConfig;
  detectorConfig: DetectorConfig;
  isRunning: boolean;
  mcuOutput: MCUCodeGenOutput | null;
}
