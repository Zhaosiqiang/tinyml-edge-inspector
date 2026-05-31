import type { SimulatorConfig, DetectorConfig, SignalMode, DetectionMethod } from '../lib/types';

interface Props {
  simConfig: SimulatorConfig;
  detectorConfig: DetectorConfig;
  isRunning: boolean;
  onSimConfigChange: (c: SimulatorConfig) => void;
  onDetectorConfigChange: (c: DetectorConfig) => void;
  onToggleRunning: () => void;
  onReset: () => void;
}

const MODES: { value: SignalMode; label: string; desc: string }[] = [
  { value: 'normal', label: 'Normal', desc: 'Baseline sinusoidal + low noise' },
  { value: 'noisy', label: 'Noisy', desc: 'EMI-like amplified noise' },
  { value: 'drift', label: 'Drift', desc: 'Slow thermal drift' },
  { value: 'anomaly', label: 'Anomaly', desc: 'Random spike bursts' },
];

const METHODS: { value: DetectionMethod; label: string }[] = [
  { value: 'moving_average', label: 'EMA Deviation' },
  { value: 'zscore', label: 'Z-Score' },
  { value: 'threshold', label: 'Threshold' },
  { value: 'tiny_linear', label: 'Tiny Linear' },
];

export default function ControlPanel({
  simConfig, detectorConfig, isRunning,
  onSimConfigChange, onDetectorConfigChange,
  onToggleRunning, onReset,
}: Props) {
  return (
    <div className="panel control-panel">
      <div className="panel-header">
        <h3>Controls</h3>
        <div className="control-actions">
          <button
            className={`btn ${isRunning ? 'btn-danger' : 'btn-primary'}`}
            onClick={onToggleRunning}
          >
            {isRunning ? '⏸ Stop' : '▶ Start'}
          </button>
          <button className="btn btn-ghost" onClick={onReset}>↺ Reset</button>
        </div>
      </div>

      {/* Signal Mode */}
      <div className="control-group">
        <label className="control-label">Signal Mode</label>
        <div className="mode-grid">
          {MODES.map(m => (
            <button
              key={m.value}
              className={`mode-btn ${simConfig.mode === m.value ? 'active' : ''}`}
              onClick={() => onSimConfigChange({ ...simConfig, mode: m.value })}
              title={m.desc}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Detection Method */}
      <div className="control-group">
        <label className="control-label">Detection Method</label>
        <select
          className="select-input"
          value={detectorConfig.method}
          onChange={e => onDetectorConfigChange({
            ...detectorConfig,
            method: e.target.value as DetectionMethod,
          })}
        >
          {METHODS.map(m => (
            <option key={m.value} value={m.value}>{m.label}</option>
          ))}
        </select>
      </div>

      {/* Simulator Params */}
      <div className="control-group">
        <label className="control-label">
          Sampling Rate: <strong>{simConfig.samplingRateHz} Hz</strong>
        </label>
        <input
          type="range"
          min={1}
          max={100}
          value={simConfig.samplingRateHz}
          onChange={e => onSimConfigChange({ ...simConfig, samplingRateHz: Number(e.target.value) })}
          className="slider"
        />
      </div>

      <div className="control-group">
        <label className="control-label">
          Noise Level: <strong>{simConfig.noiseLevel.toFixed(1)}</strong>
        </label>
        <input
          type="range"
          min={0}
          max={20}
          step={0.5}
          value={simConfig.noiseLevel}
          onChange={e => onSimConfigChange({ ...simConfig, noiseLevel: Number(e.target.value) })}
          className="slider"
        />
      </div>

      {simConfig.mode === 'drift' && (
        <div className="control-group">
          <label className="control-label">
            Drift Rate: <strong>{simConfig.driftRate.toFixed(2)}</strong>
          </label>
          <input
            type="range"
            min={0}
            max={10}
            step={0.1}
            value={simConfig.driftRate}
            onChange={e => onSimConfigChange({ ...simConfig, driftRate: Number(e.target.value) })}
            className="slider"
          />
        </div>
      )}

      {simConfig.mode === 'anomaly' && (
        <>
          <div className="control-group">
            <label className="control-label">
              Anomaly Probability: <strong>{simConfig.anomalyProbability.toFixed(2)}</strong>
            </label>
            <input
              type="range"
              min={0}
              max={0.5}
              step={0.01}
              value={simConfig.anomalyProbability}
              onChange={e => onSimConfigChange({ ...simConfig, anomalyProbability: Number(e.target.value) })}
              className="slider"
            />
          </div>
          <div className="control-group">
            <label className="control-label">
              Anomaly Magnitude: <strong>{simConfig.anomalyMagnitude.toFixed(0)}</strong>
            </label>
            <input
              type="range"
              min={50}
              max={1000}
              step={10}
              value={simConfig.anomalyMagnitude}
              onChange={e => onSimConfigChange({ ...simConfig, anomalyMagnitude: Number(e.target.value) })}
              className="slider"
            />
          </div>
        </>
      )}

      {/* Detector Params */}
      <div className="control-group">
        <label className="control-label">
          Window Size: <strong>{detectorConfig.windowSize}</strong>
        </label>
        <input
          type="range"
          min={5}
          max={100}
          step={1}
          value={detectorConfig.windowSize}
          onChange={e => onDetectorConfigChange({ ...detectorConfig, windowSize: Number(e.target.value) })}
          className="slider"
        />
      </div>

      <div className="control-group">
        <label className="control-label">
          Threshold: <strong>{detectorConfig.threshold.toFixed(1)}</strong>
        </label>
        <input
          type="range"
          min={1}
          max={500}
          step={1}
          value={detectorConfig.threshold}
          onChange={e => onDetectorConfigChange({ ...detectorConfig, threshold: Number(e.target.value) })}
          className="slider"
        />
      </div>

      <div className="control-group">
        <label className="control-label">
          Sensitivity: <strong>{detectorConfig.sensitivity.toFixed(2)}</strong>
        </label>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={detectorConfig.sensitivity}
          onChange={e => onDetectorConfigChange({ ...detectorConfig, sensitivity: Number(e.target.value) })}
          className="slider"
        />
      </div>
    </div>
  );
}
