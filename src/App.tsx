import { useState, useRef, useCallback, useEffect } from 'react';
import type { SensorSample, AnomalyResult, SimulatorConfig, DetectorConfig } from './lib/types';
import { createSimulator } from './lib/simulator';
import { detectAnomaly, RunningStats } from './lib/anomaly';
import SensorChart from './components/SensorChart';
import ControlPanel from './components/ControlPanel';
import MetricsPanel from './components/MetricsPanel';
import DeploymentPanel from './components/DeploymentPanel';

const DEFAULT_SIM_CONFIG: SimulatorConfig = {
  mode: 'normal',
  samplingRateHz: 20,
  baseValue: 2048,
  noiseLevel: 5,
  driftRate: 1.0,
  anomalyProbability: 0.05,
  anomalyMagnitude: 400,
};

const DEFAULT_DETECTOR_CONFIG: DetectorConfig = {
  method: 'zscore',
  windowSize: 30,
  threshold: 50,
  sensitivity: 0.7,
};

const MAX_SAMPLES = 1000;

export default function App() {
  const [simConfig, setSimConfig] = useState<SimulatorConfig>(DEFAULT_SIM_CONFIG);
  const [detectorConfig, setDetectorConfig] = useState<DetectorConfig>(DEFAULT_DETECTOR_CONFIG);
  const [isRunning, setIsRunning] = useState(true);
  const [samples, setSamples] = useState<SensorSample[]>([]);
  const [results, setResults] = useState<AnomalyResult[]>([]);

  const simRef = useRef(createSimulator({ ...DEFAULT_SIM_CONFIG }));
  const statsRef = useRef(new RunningStats());
  const historyRef = useRef<number[]>([]);
  const animFrameRef = useRef<number>(0);
  const lastTickRef = useRef<number>(0);
  const simConfigRef = useRef(simConfig);
  const detectorConfigRef = useRef(detectorConfig);

  // Keep refs in sync
  simConfigRef.current = simConfig;
  detectorConfigRef.current = detectorConfig;

  const tick = useCallback((timestampMs: number) => {
    if (!lastTickRef.current) lastTickRef.current = timestampMs;
    const elapsed = timestampMs - lastTickRef.current;
    const dtMs = 1000 / simConfigRef.current.samplingRateHz;

    if (elapsed >= dtMs) {
      const steps = Math.min(Math.floor(elapsed / dtMs), 5);
      lastTickRef.current = timestampMs;

      setSamples(prev => {
        const next = [...prev];
        const newResults: AnomalyResult[] = [];

        for (let i = 0; i < steps; i++) {
          const sample = simRef.current.next();
          next.push(sample);

          historyRef.current.push(sample.value);
          // Keep history window bounded
          const windowSize = detectorConfigRef.current.windowSize * 2;
          while (historyRef.current.length > windowSize) {
            historyRef.current.shift();
          }

          const result = detectAnomaly(
            sample.value,
            sample.timestamp,
            historyRef.current.slice(0, -1),
            statsRef.current,
            detectorConfigRef.current,
          );
          newResults.push(result);
        }

        // Trim to max
        while (next.length > MAX_SAMPLES) {
          next.shift();
        }

        // Batch results update
        if (newResults.length > 0) {
          setResults(prevResults => {
            const updated = [...prevResults, ...newResults];
            while (updated.length > MAX_SAMPLES) updated.shift();
            return updated;
          });
        }

        return next;
      });
    }

    animFrameRef.current = requestAnimationFrame(tick);
  }, []);

  // Start/stop the loop
  useEffect(() => {
    if (isRunning) {
      lastTickRef.current = 0;
      animFrameRef.current = requestAnimationFrame(tick);
    }
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isRunning, tick]);

  // Update simulator config when it changes
  useEffect(() => {
    simRef.current = createSimulator({ ...simConfig });
    statsRef.current = new RunningStats();
    historyRef.current = [];
  }, [simConfig]);

  // Reset detector stats when config changes
  useEffect(() => {
    statsRef.current = new RunningStats();
    historyRef.current = [];
    setResults([]);
  }, [detectorConfig]);

  const handleToggleRunning = useCallback(() => setIsRunning(r => !r), []);

  const handleReset = useCallback(() => {
    setSamples([]);
    setResults([]);
    simRef.current = createSimulator({ ...simConfigRef.current });
    statsRef.current = new RunningStats();
    historyRef.current = [];
    lastTickRef.current = 0;
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <h1>TinyML Edge Inspector</h1>
          <span className="header-subtitle">
            Embedded Sensor Simulation · Anomaly Detection · MCU Code Generation
          </span>
        </div>
        <div className="header-right">
          <span className={`status-dot ${isRunning ? 'live' : 'paused'}`} />
          <span className="status-text">{isRunning ? 'Streaming' : 'Paused'}</span>
          <span className="status-samples">{samples.length} samples</span>
        </div>
      </header>

      <main className="app-main">
        <div className="top-row">
          <SensorChart samples={samples} results={results} />
          <MetricsPanel results={results} sampleCount={samples.length} />
        </div>

        <div className="bottom-row">
          <ControlPanel
            simConfig={simConfig}
            detectorConfig={detectorConfig}
            isRunning={isRunning}
            onSimConfigChange={setSimConfig}
            onDetectorConfigChange={setDetectorConfig}
            onToggleRunning={handleToggleRunning}
            onReset={handleReset}
          />
          <DeploymentPanel
            detectorConfig={detectorConfig}
            simConfig={simConfig}
          />
        </div>
      </main>

      <footer className="app-footer">
        <span>TinyML Edge Inspector v1.0.0</span>
        <span>·</span>
        <span>MIT License</span>
        <span>·</span>
        <span>No backend required — all inference runs in-browser</span>
      </footer>
    </div>
  );
}
