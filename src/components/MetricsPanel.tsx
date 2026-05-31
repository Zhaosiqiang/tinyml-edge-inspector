import type { AnomalyResult, RiskLevel } from '../lib/types';

interface Props {
  results: AnomalyResult[];
  sampleCount: number;
}

const RISK_COLORS: Record<RiskLevel, string> = {
  low: '#48bb78',
  medium: '#ecc94b',
  high: '#ed8936',
  critical: '#fc8181',
};

const RISK_LABELS: Record<RiskLevel, string> = {
  low: 'LOW',
  medium: 'MED',
  high: 'HIGH',
  critical: 'CRIT',
};

export default function MetricsPanel({ results, sampleCount }: Props) {
  const latest = results.length > 0 ? results[results.length - 1] : null;

  // Count risk levels in the last window
  const recentResults = results.slice(-100);
  const riskCounts = { low: 0, medium: 0, high: 0, critical: 0 };
  for (const r of recentResults) {
    riskCounts[r.riskLevel]++;
  }

  // Basic stats
  const avgScore = recentResults.length > 0
    ? recentResults.reduce((a, b) => a + b.anomalyScore, 0) / recentResults.length
    : 0;

  const maxScore = recentResults.length > 0
    ? Math.max(...recentResults.map(r => r.anomalyScore))
    : 0;

  return (
    <div className="panel metrics-panel">
      <div className="panel-header">
        <h3>Anomaly Detection</h3>
        <span className="badge">{sampleCount} samples</span>
      </div>

      {/* Current Risk */}
      <div className="metric-main" style={{ borderColor: latest ? RISK_COLORS[latest.riskLevel] : '#4a5568' }}>
        <div className="metric-risk-label">Current Risk Level</div>
        <div
          className="metric-risk-value"
          style={{ color: latest ? RISK_COLORS[latest.riskLevel] : '#718096' }}
        >
          {latest ? RISK_LABELS[latest.riskLevel] : '—'}
        </div>
      </div>

      {/* Stats grid */}
      <div className="metric-grid">
        <div className="metric-card">
          <div className="metric-value">{latest ? latest.anomalyScore.toFixed(3) : '—'}</div>
          <div className="metric-label">Anomaly Score</div>
        </div>
        <div className="metric-card">
          <div className="metric-value">{latest ? latest.confidence.toFixed(3) : '—'}</div>
          <div className="metric-label">Confidence</div>
        </div>
        <div className="metric-card">
          <div className="metric-value">{avgScore.toFixed(3)}</div>
          <div className="metric-label">Avg Score (100)</div>
        </div>
        <div className="metric-card">
          <div className="metric-value">{maxScore.toFixed(3)}</div>
          <div className="metric-label">Max Score (100)</div>
        </div>
        <div className="metric-card">
          <div className="metric-value">{latest ? latest.threshold.toFixed(1) : '—'}</div>
          <div className="metric-label">Threshold</div>
        </div>
        <div className="metric-card">
          <div className="metric-value">{latest?.method?.replace('_', ' ') ?? '—'}</div>
          <div className="metric-label">Method</div>
        </div>
      </div>

      {/* Risk distribution bar */}
      <div className="risk-bar-container">
        <div className="risk-bar-label">Risk Distribution (last 100)</div>
        <div className="risk-bar">
          {(['low', 'medium', 'high', 'critical'] as RiskLevel[]).map(level => {
            const pct = recentResults.length > 0
              ? (riskCounts[level] / recentResults.length) * 100
              : 0;
            return (
              <div
                key={level}
                className="risk-bar-segment"
                style={{
                  width: `${pct}%`,
                  backgroundColor: RISK_COLORS[level],
                }}
                title={`${RISK_LABELS[level]}: ${riskCounts[level]} (${pct.toFixed(1)}%)`}
              />
            );
          })}
        </div>
        <div className="risk-bar-legend">
          {(['low', 'medium', 'high', 'critical'] as RiskLevel[]).map(level => (
            <span key={level} style={{ color: RISK_COLORS[level] }}>
              ● {RISK_LABELS[level]} {riskCounts[level]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
