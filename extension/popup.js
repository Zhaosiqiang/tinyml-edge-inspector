/**
 * TinyML Edge Inspector — Chrome Extension Popup Script
 *
 * Shows a simplified anomaly detection status view.
 * Clicking "Open Full Dashboard" navigates to the main web app.
 *
 * In a production Chrome Extension:
 * - This could poll a content script or background service worker
 * - Connect to WebUSB / Web Serial for real sensor data
 * - Display sensor readings from a connected MCU
 */

// Simulated state — in practice, read from chrome.storage or a background worker
const state = {
  anomalyScore: 0.0,
  riskLevel: 'LOW',
  confidence: 0.0,
  method: 'Z-Score',
  sampleCount: 0,
};

const riskColors = {
  LOW: '#48bb78',
  MED: '#ecc94b',
  HIGH: '#ed8936',
  CRIT: '#fc8181',
};

function updateDisplay() {
  document.getElementById('anomalyScore').textContent = state.anomalyScore.toFixed(3);
  document.getElementById('riskLevel').textContent = state.riskLevel;
  document.getElementById('confidence').textContent = state.confidence.toFixed(3);
  document.getElementById('method').textContent = state.method;
  document.getElementById('sampleCount').textContent = `${state.sampleCount} samples`;

  const riskBox = document.getElementById('riskBox');
  riskBox.textContent = `Risk: ${state.riskLevel}`;
  riskBox.style.background = riskColors[state.riskLevel] + '22';
  riskBox.style.borderColor = riskColors[state.riskLevel];
  riskBox.style.color = riskColors[state.riskLevel];

  const dot = document.getElementById('statusDot');
  dot.style.background = riskColors[state.riskLevel];
}

// Simulate periodic updates — replace with real data source in production
function simulateUpdate() {
  state.anomalyScore = Math.random() * 0.3;
  const r = Math.random();
  state.riskLevel = r < 0.7 ? 'LOW' : r < 0.85 ? 'MED' : r < 0.95 ? 'HIGH' : 'CRIT';
  state.confidence = 0.5 + Math.random() * 0.5;
  state.sampleCount += Math.floor(Math.random() * 5) + 1;
  updateDisplay();
}

// Open the main web app in a new tab
document.getElementById('openApp').addEventListener('click', () => {
  // In development, this would point to the deployed app URL
  // For local dev, users should run `npm run dev` and visit the Vite URL
  chrome.tabs.create({
    url: 'http://localhost:5173',
  });
});

// Initial display
updateDisplay();

// Simulate data refresh every 2 seconds
setInterval(simulateUpdate, 2000);

// In a real extension, listen for messages from background script:
// chrome.runtime.onMessage.addListener((msg) => {
//   if (msg.type === 'anomaly_update') {
//     Object.assign(state, msg.data);
//     updateDisplay();
//   }
// });
