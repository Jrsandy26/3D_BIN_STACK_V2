# Trolley & Pallet Packing Optimizer 3D

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.0-61dafb.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646cff.svg)](https://vitejs.dev/)
[![Express](https://img.shields.io/badge/Express-4.21-000000.svg)](https://expressjs.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.1-38bdf8.svg)](https://tailwindcss.com/)

An enterprise-grade 3D spatial packing optimizer for industrial plant logistics, store-to-line feeding, and assembly-line trolley planning.

It combines multi-view 3D rendering, SOP generation, material-flow distance calculations, and AI-assisted scenario simulation in one workflow.

## Key Features

### 3D Spatial Cockpit
- Real-time 3D and orthographic views
- Bounding boxes, floor shadows, and stack visualization
- Space utilization and layout validation

### Nesting and Safety Rules
- Dimension, weight, and stacking constraints
- Stability checks and height-limit warnings
- Automatic layer grouping and overload detection

### Logistics Calculator
- Station-to-station distance calculations
- Vehicle profiles for different transport modes
- Shift simulation and trip sheet planning

### Export Tools
- High-resolution image export
- SOP PDF generation
- Excel manifest generation

### AI Simulation
- Interactive campaign-style training
- Offline fallback when API keys are unavailable
- Industrial and exploratory scenarios

## Getting Started

### Prerequisites
- Node.js 18 or later
- npm, yarn, pnpm, or bun
- Visual Studio Code recommended

### Install

```bash
npm install
```

### Run

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Lint

```bash
npm run lint
```

## Environment Variables

Copy `.env.example` to `.env` and fill in the required values for your setup.

## Project Structure

- `src/pages` - app screens
- `src/components` - reusable UI
- `src/services` - API and error services
- `src/data` - sample datasets
- `api` - server-side endpoints

## Notes

- This repo uses Vite + React + TypeScript.
- Sentry tracing is enabled in `src/main.tsx`.
- The project includes an error button on the home screen for local Sentry testing.

## License

Proprietary
