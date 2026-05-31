# Contributing to TinyML Edge Inspector

Thanks for your interest in contributing! This project aims to be a practical, browser-based TinyML tool for embedded learners.

## Getting Started

1. Fork the repo
2. Clone your fork: `git clone https://github.com/<your-username>/tinyml-edge-inspector.git`
3. Install dependencies: `npm install`
4. Start dev server: `npm run dev`
5. Make changes on a feature branch: `git checkout -b feat/my-feature`

## Development Guidelines

- **TypeScript** throughout — no `any` without a good reason
- **Core logic** (`src/lib/`) must stay pure and framework-agnostic
- **Components** should be self-contained with clear props interfaces
- **Styling** uses plain CSS in `src/styles.css` — follow the existing dark theme
- **No external runtime dependencies** beyond React and Recharts

## Before Submitting

- Run `npm run build` and fix any TypeScript errors
- Run `npm test` and ensure all tests pass
- If adding a new anomaly detection method, add it to `src/lib/anomaly.ts` and update the code generator in `src/lib/mcuCodegen.ts`
- If adding UI features, make sure they work in the Chrome Extension popup too

## Pull Request Process

1. Open a PR against the `main` branch
2. Fill in the PR template
3. Ensure CI passes
4. A maintainer will review within a few days

## Code of Conduct

Please read [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Be respectful and constructive.
