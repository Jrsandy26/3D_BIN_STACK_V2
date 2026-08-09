# Trolley & Pallet Packing Optimizer 3D

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.0-61dafb.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646cff.svg)](https://vitejs.dev/)
[![Express](https://img.shields.io/badge/Express-4.21-000000.svg)](https://expressjs.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.1-38bdf8.svg)](https://tailwindcss.com/)
[![Sentry](https://img.shields.io/badge/Sentry-Enabled-F38020.svg)](https://sentry.io/)

An industrial logistics planning application for optimizing trolley layouts, pallet/bin stacking, and material movement workflows.

The app combines a React + Vite frontend with an Express backend and includes:
- 3D and orthographic packing views
- Logistics distance calculations
- SOP and manifest exports
- Maintenance and error handling flows
- Sentry error tracking and tracing

## Features

### Spatial Packing Cockpit
- Multi-view visualization of trolley loads
- Stack height, footprint, and stability checks
- Interactive layout controls and validation

### Logistics Planning
- Material-flow distance calculations
- Station and vehicle planning workflows
- Trip sheet and shift simulation utilities

### Documentation and Export
- SOP generation with PDF output
- Excel manifest export
- Printable operational views and reports

### Reliability and Monitoring
- Global error boundary
- Dedicated error pages and maintenance mode
- Sentry client-side error capture and tracing

## Tech Stack

- React 19
- TypeScript
- Vite
- Express
- Tailwind CSS
- `react-router-dom`
- `react-error-boundary`
- `@sentry/react`
- `jspdf` and `jspdf-autotable`
- `xlsx`
- `@google/genai`

## Getting Started

### Prerequisites

- Node.js 18 or newer
- npm, yarn, pnpm, or bun

### Install dependencies

```bash
npm install
```

### Run locally

```bash
npm run dev
```

### Build for production

```bash
npm run build
```

### Type-check

```bash
npm run lint
```

### Performance test

```bash
npm run test:perf
```

## Environment Variables

Create a local `.env` file from `.env.example`.

The app supports:

- `GEMINI_API_KEY` for AI-powered campaign simulation
- `PORT` for local server configuration
- `APP_URL` for self-referential links and generated output

If `GEMINI_API_KEY` is not set, the app falls back to deterministic local simulation.

## Scripts

- `npm run dev` - start the development server
- `npm run build` - build the frontend and bundle the server
- `npm run start` - run the production build
- `npm run lint` - run the TypeScript checker
- `npm run test:perf` - run the benchmark harness
- `npm run clean` - remove generated build artifacts

## Project Structure

- `src/` - React app, pages, components, services, and utilities
- `api/` - server API endpoints
- `public/` - static assets
- `server.ts` - Express server and API orchestration
- `test_performance.cjs` - benchmark script
- `test_errors.ts` - error handling test helpers

## Routes

- `/` - main dashboard
- `/401`, `/403`, `/429`, `/500`, `/503` - error demonstration pages
- `/network-error` - network failure page

## Sentry

Sentry is initialized in [`src/main.tsx`](src/main.tsx) so client errors and tracing data are captured early in app startup.

## Notes

- The app uses a maintenance mode flow backed by `localStorage`.
- The home page includes a test error button for verifying Sentry capture.
- The repo is configured for modern React root rendering with `createRoot`.

## License

Proprietary
