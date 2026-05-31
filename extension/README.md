# Chrome Extension — TinyML Edge Inspector

This directory contains a Chrome Extension (Manifest V3) that provides quick access to the TinyML Edge Inspector from the browser toolbar.

## Structure

```
extension/
  manifest.json    — Chrome Extension manifest (MV3)
  popup.html       — Extension popup UI
  popup.js         — Popup logic
  icons/           — Extension icons (placeholder — add your own PNGs)
  README.md        — This file
```

## Features

- **At-a-glance anomaly status** — View current anomaly score, risk level, and confidence directly in the popup
- **One-click dashboard access** — "Open Full Dashboard" button launches the main web app
- **Simulated sensor feed** — Popup shows a live-updating simulated view (replace with real MCU data in production)

## Development

1. Go to `chrome://extensions/` in Chrome
2. Enable **Developer mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select this `extension/` directory
5. The extension icon appears in your toolbar

## Production Roadmap

- Connect to real MCU sensor data via Web Serial API or WebUSB
- Background service worker for continuous monitoring
- Chrome storage for configuration persistence
- Notifications for critical anomaly events
- Badge text showing current risk level on the extension icon

## Icon Placeholders

Replace the placeholder icon files in `icons/` with real PNG icons:
- `icon16.png` (16×16)
- `icon48.png` (48×48)  
- `icon128.png` (128×128)

You can generate these from any SVG icon using tools like ImageMagick:
```bash
convert icon.svg -resize 16x16 icons/icon16.png
convert icon.svg -resize 48x48 icons/icon48.png
convert icon.svg -resize 128x128 icons/icon128.png
```
