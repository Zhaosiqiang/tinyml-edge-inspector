import { useMemo } from 'react';
import type { DetectorConfig, SimulatorConfig } from '../lib/types';
import { generateMcuCode } from '../lib/mcuCodegen';

interface Props {
  detectorConfig: DetectorConfig;
  simConfig: SimulatorConfig;
}

export default function DeploymentPanel({ detectorConfig, simConfig }: Props) {
  const mcuOutput = useMemo(() => {
    return generateMcuCode({
      method: detectorConfig.method,
      windowSize: detectorConfig.windowSize,
      threshold: detectorConfig.threshold,
      samplingRateHz: simConfig.samplingRateHz,
      dataType: 'float32',
    });
  }, [detectorConfig, simConfig]);

  return (
    <div className="panel deployment-panel">
      <div className="panel-header">
        <h3>MCU Deployment</h3>
        <span className="badge">Cortex-M Target</span>
      </div>

      {/* Resource estimation cards */}
      <div className="deploy-stats">
        <div className="deploy-stat-card">
          <div className="deploy-stat-value">{mcuOutput.estimatedRAM} B</div>
          <div className="deploy-stat-label">Est. RAM</div>
        </div>
        <div className="deploy-stat-card">
          <div className="deploy-stat-value">{mcuOutput.estimatedROM} B</div>
          <div className="deploy-stat-label">Est. ROM</div>
        </div>
        <div className="deploy-stat-card">
          <div className="deploy-stat-value">~{mcuOutput.inferenceLatencyUs} µs</div>
          <div className="deploy-stat-label">Inference Latency</div>
        </div>
        <div className="deploy-stat-card">
          <div className="deploy-stat-value">{mcuOutput.windowSizeSamples}</div>
          <div className="deploy-stat-label">Window (samples)</div>
        </div>
      </div>

      {/* Deployment notes */}
      <div className="deploy-notes">
        <div className="note-item">
          <span className="note-icon">📐</span>
          <span>Sampling: <strong>{simConfig.samplingRateHz} Hz</strong> — ADC reads at {simConfig.samplingRateHz} sps</span>
        </div>
        <div className="note-item">
          <span className="note-icon">💾</span>
          <span>Buffer: <strong>ring buffer</strong> — {detectorConfig.windowSize} × 4B (float32) = {detectorConfig.windowSize * 4} B</span>
        </div>
        <div className="note-item">
          <span className="note-icon">⚡</span>
          <span>Inference: <strong>fixed-point friendly</strong> — no FPU required for threshold/zscore</span>
        </div>
        <div className="note-item">
          <span className="note-icon">🔌</span>
          <span>Interface: <strong>I²C / SPI</strong> sensor → ADC → MCU → anomaly score → UART/GPIO alert</span>
        </div>
      </div>

      {/* Code block */}
      <div className="code-block-container">
        <div className="code-block-header">
          <span>Generated C Code</span>
          <button
            className="btn btn-small btn-ghost"
            onClick={() => {
              navigator.clipboard.writeText(mcuOutput.cCode);
            }}
          >
            📋 Copy
          </button>
        </div>
        <pre className="code-block">
          <code>{mcuOutput.cCode}</code>
        </pre>
      </div>
    </div>
  );
}
