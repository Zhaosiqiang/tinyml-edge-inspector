<p align="center">
  <h1 align="center">🔬 TinyML Edge Inspector</h1>
  <p align="center">
    <strong>Browser-side TinyML Toolkit for Embedded & Microelectronics Learners</strong>
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/build-passing-brightgreen" alt="Build">
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="License">
  <img src="https://img.shields.io/badge/TypeScript-5.5-3178c6" alt="TypeScript">
  <img src="https://img.shields.io/badge/React-18-61dafb" alt="React">
  <img src="https://img.shields.io/badge/Vite-5-646cff" alt="Vite">
</p>

---

## What is TinyML Edge Inspector?

A **browser-only** tool that simulates MCU sensor data streams, runs lightweight anomaly detection directly in the browser, and generates C-style inference code ready for deployment on ARM Cortex-M microcontrollers.

No backend. No cloud. No Python environment. Just open the page and start inspecting.

## Why This Matters

Embedded engineers and students learning TinyML face a gap:

- **Existing TinyML tools** (TensorFlow Lite Micro, Edge Impulse) require complex toolchain setup
- **Sensor data** is hard to collect without real hardware
- **Understanding inference** on constrained devices is difficult without seeing the actual C code

TinyML Edge Inspector bridges this gap by letting you:

1. **Simulate** realistic sensor data (temperature, voltage, ADC readings)
2. **Detect** anomalies with 4 production-viable algorithms
3. **Generate** MCU-ready C code with memory/latency estimates
4. **Learn** how TinyML inference maps to embedded hardware

## Features

### 🌡️ Sensor Data Simulator
- Four signal modes: **Normal**, **Noisy** (EMI), **Drift** (thermal), **Anomaly** (spike bursts)
- Configurable sampling rate (1–100 Hz), noise level, drift rate, anomaly probability/magnitude
- Real-time streaming with adjustable parameters

### 📊 Anomaly Detection Engine
| Method | Description | MCU-Friendly |
|--------|-------------|:---:|
| **EMA Deviation** | Exponential moving average with adaptive threshold | ✅ |
| **Z-Score** | Rolling Z-score with Welford's online algorithm | ✅ |
| **Threshold Classifier** | Simple band-pass on ADC range — no FPU needed | ✅ |
| **Tiny Linear Model** | Linear regression residual with rolling fit | ✅ |

All algorithms run in-browser with O(1) memory per sample and are designed for fixed-point translation.

### 📈 Live Dashboard
- Real-time sensor curve with anomaly highlighting (Recharts)
- Anomaly score, confidence, risk level gauges
- Risk distribution bar (LOW / MEDIUM / HIGH / CRITICAL)
- Mode switching and parameter tuning sliders

### 💾 MCU Deployment Panel
- **Auto-generated C code** for your selected method and parameters
- Memory estimation: RAM (ring buffer + state), ROM (code size)
- Inference latency estimate (Cortex-M4 @ 48 MHz)
- CMSIS-compatible, fixed-point-friendly code style
- One-click copy to clipboard

### 🔌 Chrome Extension (Skeleton)
- Manifest V3 extension with popup UI
- At-a-glance anomaly status in the browser toolbar
- "Open Full Dashboard" button to launch the web app
- Ready for Web Serial / WebUSB integration

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | React 18 + TypeScript 5.5 |
| **Build** | Vite 5 |
| **Charts** | Recharts 2.12 |
| **Testing** | Vitest |
| **Styling** | Plain CSS (dark theme) |
| **Extension** | Chrome Manifest V3 |
| **Runtime** | Browser only — zero backend dependencies |

## Screenshots

> _Screenshots coming soon. Run the project locally to see the dashboard in action._

The dashboard layout:

```
┌──────────────────────────────────────────────────┐
│  TinyML Edge Inspector  ·  Streaming  ·  N samp  │
├───────────────────────────┬──────────────────────┤
│                           │   ANOMALY DETECTION   │
│    SENSOR STREAM          │   Risk Level: LOW     │
│    [live line chart]      │   Score  Conf         │
│    · ADC values           │   Avg    Max          │
│    · anomaly dots         │   [risk dist bar]     │
│                           │                      │
├─────────────────┬─────────┴──────────────────────┤
│   CONTROLS      │   MCU DEPLOYMENT                │
│   Mode: buttons │   RAM  ROM  Latency  Window     │
│   Method: sel   │   [deployment notes]            │
│   Rate: slider  │   ┌────────────────────────┐    │
│   Noise: slider │   │ /* C Code Generated */ │    │
│   Window: slide │   │ #include <stdint.h>    │    │
│   Threshold: sl │   │ float tinyml_detect... │    │
│   Sens: slider  │   └────────────────────────┘    │
└─────────────────┴─────────────────────────────────┘
```

## Quick Start

```bash
# Clone the repo
git clone https://github.com/<your-username>/tinyml-edge-inspector.git
cd tinyml-edge-inspector

# Install dependencies
npm install

# Start the dev server
npm run dev

# Open http://localhost:5173 in your browser
```

## Local Development

```bash
npm install        # Install dependencies
npm run dev        # Start Vite dev server (hot reload)
npm run build      # Production build to dist/
npm run preview    # Preview production build
npm test           # Run unit tests
npm run test:watch # Run tests in watch mode
```

## Build

```bash
npm run build
```

Output is in `dist/` — deploy to any static host (GitHub Pages, Netlify, Vercel).

## Project Structure

```
tinyml-edge-inspector/
├── src/
│   ├── lib/                    # Core engine (framework-agnostic)
│   │   ├── types.ts            # Shared TypeScript interfaces
│   │   ├── simulator.ts        # Sensor data simulation engine
│   │   ├── anomaly.ts          # Anomaly detection algorithms
│   │   └── mcuCodegen.ts       # C code generation for MCU deployment
│   ├── components/
│   │   ├── SensorChart.tsx      # Real-time sensor line chart
│   │   ├── ControlPanel.tsx     # Mode switching & parameter controls
│   │   ├── MetricsPanel.tsx     # Anomaly score & risk level display
│   │   └── DeploymentPanel.tsx  # MCU code preview & resource estimates
│   ├── App.tsx                  # Main application layout & state
│   ├── main.tsx                 # React entry point
│   └── styles.css               # Professional dark dashboard theme
├── extension/                  # Chrome Extension (Manifest V3)
│   ├── manifest.json
│   ├── popup.html
│   ├── popup.js
│   └── README.md
├── .github/
│   ├── workflows/ci.yml        # GitHub Actions CI
│   ├── ISSUE_TEMPLATE/
│   └── pull_request_template.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── LICENSE                     # MIT
├── README.md                   # You are here
├── CONTRIBUTING.md
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
└── SECURITY.md
```

## TinyML / Embedded Design

### Why These Algorithms?

When deploying ML on microcontrollers (Cortex-M0/M4, ~64–256 KB RAM), you cannot run a full TensorFlow model. The four algorithms implemented here are:

1. **Fixed-point compatible** — Use integer arithmetic where possible
2. **O(1) memory per sample** — Ring buffer + running statistics, no growing heap
3. **Interpretable** — You can read the C code and understand every line
4. **Real-world proven** — Used in industrial anomaly detection, predictive maintenance, sensor health monitoring

### Signal Modes & Embedded Relevance

| Mode | Simulates | Embedded Scenario |
|------|-----------|-------------------|
| Normal | Clean ADC readings | Ideal lab conditions |
| Noisy | EMI/RFI interference | Motor controllers, switching PSUs |
| Drift | Thermal/aging drift | Long-running field deployments |
| Anomaly | Spike/surge events | Loose connections, ESD events, sensor failure |

## Chrome Extension

The `extension/` directory contains a complete Chrome Extension skeleton:

1. Go to `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked** → select the `extension/` directory
4. Click the extension icon to see the popup

**Future extension features:**
- Web Serial API for real MCU sensor data
- Background anomaly monitoring
- Desktop notifications for critical events
- Config sync between dashboard and popup

## Roadmap

- [ ] **v1.1** — Export sensor data as CSV/JSON
- [ ] **v1.1** — Additional detection methods (isolation forest, LOF-inspired)
- [ ] **v1.2** — Web Serial API integration for real MCU sensor data
- [ ] **v1.2** — Save/load configurations
- [ ] **v1.3** — Multi-sensor simulation (temperature + voltage + vibration)
- [ ] **v1.3** — TensorFlow Lite Micro model export (C array)
- [ ] **v1.4** — Chrome extension with WebUSB/Web Serial
- [ ] **v1.5** — Dark/light theme toggle
- [ ] **v2.0** — Real hardware benchmark comparison (measured vs. estimated latency)

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

Areas where help is especially valuable:
- New anomaly detection algorithms
- Real MCU hardware testing and benchmark feedback
- Chrome Extension enhancements
- Documentation and tutorials
- Test coverage

## License

MIT — see [LICENSE](LICENSE) for details.

---

<p align="center">
  <sub>Built for embedded engineers, microelectronics students, and TinyML practitioners.</sub>
</p>
