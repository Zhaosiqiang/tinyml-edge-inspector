# Changelog

All notable changes to TinyML Edge Inspector are documented here.

## [1.0.0] — Initial Release

### Added
- Browser-side sensor data simulator (normal, noisy, drift, anomaly modes)
- Four anomaly detection algorithms: EMA deviation, Z-Score, Threshold, Tiny Linear
- Real-time sensor chart with anomaly highlighting (Recharts)
- Control panel with mode switching and parameter tuning sliders
- Metrics panel with anomaly score, confidence, risk level, and distribution bar
- MCU deployment panel with C code generation, memory/latency estimates
- Chrome Extension skeleton (Manifest V3) with popup UI
- Professional dark-themed engineering dashboard
- GitHub CI workflow (build + test)
- Issue templates and PR template
- MIT License

### Stack
- Vite 5 + React 18 + TypeScript 5.5
- Recharts 2.12 for visualization
- Vitest for testing
- No backend dependencies — runs entirely in the browser
