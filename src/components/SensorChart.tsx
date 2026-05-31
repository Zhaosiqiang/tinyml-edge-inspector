import { useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Legend,
} from 'recharts';
import type { SensorSample, AnomalyResult } from '../lib/types';

interface Props {
  samples: SensorSample[];
  results: AnomalyResult[];
  maxPoints?: number;
}

export default function SensorChart({ samples, results, maxPoints = 200 }: Props) {
  const chartData = useMemo(() => {
    const recent = samples.slice(-maxPoints);

    // Map sample index to anomaly score for overlay
    const anomalyMap = new Map<number, AnomalyResult>();
    for (const r of results) {
      const idx = samples.findIndex(s => Math.abs(s.timestamp - r.timestamp) < 0.001);
      if (idx >= 0) anomalyMap.set(idx, r);
    }

    return recent.map((s, i) => ({
      t: s.timestamp.toFixed(1),
      value: s.value,
      anomalyScore: anomalyMap.get(samples.indexOf(s))?.anomalyScore ?? 0,
      isAnomaly: (anomalyMap.get(samples.indexOf(s))?.anomalyScore ?? 0) > 0.3 ? s.value : null,
    }));
  }, [samples, results, maxPoints]);

  const yDomain = useMemo(() => {
    if (chartData.length === 0) return [0, 4095];
    const vals = chartData.map(d => d.value);
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const pad = (hi - lo) * 0.1 || 50;
    return [Math.max(0, lo - pad), Math.min(4095, hi + pad)];
  }, [chartData]);

  return (
    <div className="panel chart-panel">
      <div className="panel-header">
        <h3>Sensor Stream</h3>
        <span className="badge">Live — {samples.length > 0 ? samples[samples.length-1]?.mode?.toUpperCase() : '—'}</span>
      </div>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
            <XAxis
              dataKey="t"
              stroke="#718096"
              tick={{ fontSize: 11 }}
              label={{ value: 'time (s)', position: 'insideBottomRight', offset: -5, style: { fill: '#718096', fontSize: 11 } }}
            />
            <YAxis
              stroke="#718096"
              tick={{ fontSize: 11 }}
              domain={yDomain}
              label={{ value: 'ADC value', angle: -90, position: 'insideLeft', style: { fill: '#718096', fontSize: 11 } }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1a202c',
                border: '1px solid #4a5568',
                borderRadius: '6px',
                color: '#e2e8f0',
                fontSize: '12px',
              }}
            />
            <Legend />
            <ReferenceLine y={4095} stroke="#4a5568" strokeDasharray="2 2" />
            <ReferenceLine y={0} stroke="#4a5568" strokeDasharray="2 2" />
            <Line
              type="monotone"
              dataKey="value"
              stroke="#63b3ed"
              strokeWidth={1.5}
              dot={false}
              name="Sensor Value"
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="isAnomaly"
              stroke="#fc8181"
              strokeWidth={0}
              dot={{ r: 3, fill: '#fc8181', stroke: '#fc8181', strokeWidth: 1 }}
              name="Anomaly"
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
