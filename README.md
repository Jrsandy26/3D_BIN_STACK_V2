# Trolley & Pallet Packing Optimizer 3D

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19.0-61dafb.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646cff.svg)](https://vitejs.dev/)
[![Express](https://img.shields.io/badge/Express-4.21-000000.svg)](https://expressjs.com/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.1-38bdf8.svg)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-Proprietary-red.svg)](#)

An enterprise-grade, high-performance 3D spatial packing optimizer, interactive audit cockpit, and factory logistics calculator engineered for industrial plant logistics, store-to-line feeding, and assembly line trolley planning.

The platform provides multi-viewport 3D/orthographic rendering, automated Standard Operating Procedure (SOP) generation, dynamic Material Flow distance calculations, and an interactive Gemini-powered AI narrative simulator.

---

## 📋 Table of Contents

1. [Key Features](#-key-features)
2. [VS Code Quickstart & Setup](#-vs-code-quickstart--setup)
3. [VS Code Debugging & Workspace Optimizations](#-vs-code-debugging--workspace-optimizations)
4. [Available Scripts](#-available-scripts)
5. [Environment Variables](#-environment-variables)
6. [Architecture & Directory Structure](#-architecture--directory-structure)
7. [Core Modules Breakdown](#-core-modules-breakdown)
8. [Performance Diagnostics & Benchmarking](#-performance-diagnostics--benchmarking)
9. [Production Build & Container Deployment](#-production-build--container-deployment)
10. [Troubleshooting & FAQs](#-troubleshooting--faqs)
11. [License & Copyright](#-license--copyright)

---

## 🚀 Key Features

### 1. Multi-Angle 3D/Orthographic Spatial Cockpit
Synchronized, real-time spatial rendering of part bins inside industrial transport trolleys ($1.50\text{m} \times 1.00\text{m} \times 1.55\text{m}$):
* **Isometric 3D View:** Interactive orbit-and-pan canvas with depth sorting, real-time bounding boxes, and floor shadows.
* **Top View (XY Projection):** Displays spatial footprint, bounding edges, and surface area utilization percentages.
* **Front View (XZ Elevation):** Displays layer stacking heights, center-of-gravity tracking, and operator sightline compliance ($<1.20\text{m}$ front edge).
* **Side View (YZ Profile):** Monitors depth clearance and stability thresholds.

### 2. Intelligent Nesting & Safety Rules Engine
* **Part Specifications:** Dimension constraints ($L \times B \times H$), unit weights, tare weights, and maximum nesting limits.
* **Layer Grouping & Stack Calculation:** Classifies bin configurations (Single-Layer Floor, Multi-Tier Stacking, or Max Stack Overload).
* **Automated Stability Validation:** Prevents unstable bin stacking and alerts operators of height violations ($>1.55\text{m}$) or weight limits ($>500\text{kg}$).

### 3. Store-to-Line Material Distance & Logistics Calculator
* **Station Name (POC) Standards:** Configurable physical station control points (`ML-01` through `PL-22`).
* **Warehouse Stores Proximity Matrix:** Real-time round-trip transit matrices between Main Stores, Sub-Stores, and Station POCs.
* **Vehicle Profiles & Shift Load Balance:** Simulates four transit modes (AGV Tugger, Tow Tugger, Heavy Forklift, Manual Hand Trolley) with dedicated speeds, bin capacities, and ergonomic labor factors.
* **Live Telemetry & Trip Sheet Simulator:** Simulates shift buffers, takt-time consumption, replenishment schedules, and operator trip sheets with live speed controls (1x to 50x).

### 4. Professional Export & Documentation Suite
* **Photo Mode High-Res Master Blueprint:** Compiles 4 viewports, status gauges, and telemetry into a single $2000\text{px}+$ PNG schematic.
* **SOP PDF Documentation:** Instantly compiles an official Standard Operating Procedure document with step-by-step loading diagrams, part tables, and QA sign-offs using `jspdf` and `jspdf-autotable`.
* **Excel Manifest Generator:** Exports complete packing manifests with part numbers, coordinates, and weight distributions via `xlsx`.

### 5. Gemini AI-Powered Training & Simulation
Interactive Choose-Your-Own-Adventure (CYOA) training engine driven by the `@google/genai` SDK:
* **Industrial Logistics Campaign:** TPM audits, staging area congestion scenarios, and dynamic parts additions.
* **Fantasy & Sci-Fi Campaigns:** Thematic problem-solving simulations for technician engagement.
* **Deterministic Offline Fallback:** Gracefully simulates scenarios when running without API keys.

---

## 💻 VS Code Quickstart & Setup

### Prerequisites
* **Node.js**: `v18.0.0` or higher (`v20+` or `v22+` recommended)
* **Package Manager**: `npm` (v9+), `yarn`, `pnpm`, or `bun`
* **Visual Studio Code**: Latest version ([Download](https://code.visualstudio.com/))

---

### Step-by-Step Local Setup

#### 1. Open the Project in VS Code
Clone or extract the workspace, then open the directory in VS Code:
```bash
code .
```

#### 2. Install Recommended VS Code Extensions
When prompted, click **Install All** on the recommended extensions notification, or install them manually:
* **Tailwind CSS IntelliSense** (`bradlc.vscode-tailwindcss`)
* **ESLint** (`dbaeumer.vscode-eslint`)
* **Prettier - Code Formatter** (`esbenp.prettier-vscode`)
* **TypeScript Nightly** (`ms-vscode.vscode-typescript-next`)

#### 3. Install Dependencies
Open the VS Code Integrated Terminal (`Ctrl + ` ` ` on Windows/Linux, `Cmd + ` ` ` on macOS) and run:
```bash
npm install
```

#### 4. Configure Environment Variables
Create your local `.env` file from the provided `.env.example`:
```bash
# On macOS / Linux
cp .env.example .env

# On Windows PowerShell
Copy-Item .env.example .env
```

Open `.env` and configure your keys (optional for local testing):
```env
GEMINI_API_KEY="your_gemini_api_key_here"
APP_URL="http://localhost:3000"
```
*(Note: If `GEMINI_API_KEY` is omitted, the application operates smoothly with local deterministic simulation).*

#### 5. Start the Development Server
Run the dev task:
```bash
npm run dev
```

The unified full-stack server (Express API + Vite HMR) will launch at **`http://localhost:3000`**.

---

## 🛠️ VS Code Debugging & Workspace Optimizations

This repository includes pre-configured `.vscode/` settings for an optimal developer experience:

### 1. One-Click Debugging (`F5`)
Press **`F5`** in VS Code to select a pre-configured debug profile from `.vscode/launch.json`:
* **`Full-Stack Dev Server (Express + Vite)`**: Starts `server.ts` with direct breakpoint support for both backend endpoints and Vite client middleware.
* **`Client Chrome Debugger`**: Launches Google Chrome directly attached to `http://localhost:3000` with source-map debugging.
* **`Run Performance Diagnostics Benchmark`**: Runs the algorithm and latency stress harness with step-through debugging.

### 2. VS Code Task Runner (`Ctrl+Shift+B` / `Cmd+Shift+B`)
Access standard workspace tasks via **Terminal > Run Task...**:
* `npm: dev (Start Dev Server)` - Starts dev server in background
* `npm: build (Production Bundle)` - Executes full build pipeline
* `npm: lint (TypeScript Typecheck)` - Validates strict typing with zero emit
* `npm: test:perf (Run Benchmarks)` - Executes high-iteration calculation benchmark

### 3. Workspace Settings (`.vscode/settings.json`)
* Automatic Prettier formatting on save
* ESLint autofix on save
* Tailwind CSS autocomplete within template strings and helper functions
* Clean Explorer file nesting (collapses build outputs, logs, and dotfiles)

---

## 📜 Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express server with Vite middleware on `http://localhost:3000` |
| `npm run build` | Builds the React frontend (`dist/`) and bundles `server.ts` via `esbuild` into `dist/server.cjs` |
| `npm run start` | Launches the compiled, standalone production server (`dist/server.cjs`) |
| `npm run lint` | Runs `tsc --noEmit` to verify type safety across all frontend and backend modules |
| `npm run test:perf` | Executes algorithm stress benchmark (100k iterations) and tests API latency |
| `npm run clean` | Cleans up previous build artifacts and compiled distributions |

---

## 🔐 Environment Variables

| Variable | Required | Default | Description |
| :--- | :---: | :---: | :--- |
| `GEMINI_API_KEY` | Optional | `""` | Gemini API key for real-time generative AI story simulation. If absent, local mock simulation is used. |
| `APP_URL` | Optional | `http://localhost:3000` | Base URL used for self-referential links and manifest endpoints. |
| `PORT` | Optional | `3000` | Port where the Express/Vite server listens. (Must remain `3000` in container sandboxes). |
| `NODE_ENV` | Optional | `development` | Environment mode (`development` or `production`). |

---

## 📁 Architecture & Directory Structure

```text
├── .vscode/                   # VS Code IDE integration
│   ├── extensions.json        # Recommended extension list
│   ├── launch.json            # Debugging profiles (Full-stack, Chrome, Tests)
│   ├── settings.json          # Workspace formatter & TypeScript settings
│   └── tasks.json             # Workspace build, lint, and dev tasks
├── public/                    # Static assets
│   ├── tvs-logo.svg           # Official TVS Motor vector logo
│   └── favicon.ico            # App icon
├── src/                       # Frontend application
│   ├── components/            # Extracted UI & Functional components
│   │   ├── CampaignSelector.tsx   # Homepage & Campaign hub
│   │   ├── CockpitView.tsx        # 4-Viewport spatial packing cockpit
│   │   ├── ControlPanel.tsx       # Bin configuration, parts selector & limits
│   │   ├── LogisticsCalculator.tsx# Material distance, vehicle models & transit
│   │   ├── TripSheetGenerator.tsx # Operator trip sheets & shift simulator
│   │   └── TVSSplashScreen.tsx    # Branded animated entry splash screen
│   ├── App.tsx                # Root state coordinator and navigation
│   ├── index.css              # Global styles with Tailwind CSS 4
│   ├── main.tsx               # Client React DOM mounting entry point
│   └── types.ts               # Shared TypeScript data models, enums & interfaces
├── server.ts                  # Express backend & Gemini API proxy service
├── test_performance.cjs       # Benchmark & stress-testing harness
├── package.json               # NPM package manifest & dependency locks
├── tsconfig.json              # TypeScript compiler configuration
├── vite.config.ts             # Vite bundler & Tailwind plugin configuration
├── .env.example               # Template environment configuration
└── README.md                  # Master documentation
```

---

## 📦 Core Modules Breakdown

```
+-------------------------------------------------------------------------+
|                   Trolley & Pallet Packing Optimizer 3D                 |
+------------------------------------+------------------------------------+
|         Spatial Packaging Engine    |     Material Flow Logistics        |
|  - 3D Isometric Orbit Viewport     |  - Store-to-Station Distance Map   |
|  - Orthographic XY / XZ / YZ Views |  - Tugger / Forklift / AGV Profiles|
|  - Part Nesting & Volume Ratios    |  - Shift Load Balancing Table      |
|  - Weight & Sightline Verification |  - Dynamic Trip Sheet Generator    |
+------------------------------------+------------------------------------+
|          Documentation & SOP       |     AI Simulation (Gemini)         |
|  - 2000px Master Blueprint PNG     |  - Structured Narrative Generator  |
|  - ISO-Compliant PDF SOP Export    |  - TPM Training Game Mode          |
|  - Excel Packing Manifest (.xlsx)  |  - Deterministic Offline Fallback  |
+------------------------------------+------------------------------------+
```

---

## ⚡ Performance Diagnostics & Benchmarking

The application includes an automated latency and algorithm profiling suite to ensure enterprise reliability:

### 1. Automated Latency Logging (`performance_test.log`)
The Express server records every network interaction with high-resolution timers (`process.hrtime()`):
```text
[2026-08-04T19:30:12.410Z] POST /api/adventure/start - Status: 200 - Time: 24.12ms
[2026-08-04T19:30:15.112Z] GET /assets/index.js - Status: 200 - Time: 1.84ms
```

### 2. High-Stress Benchmark Harness (`npm run test:perf`)
Simulates 100,000 iterations of spatial coordinate math, boundary checks, and layer nesting algorithms:
```bash
npm run test:perf
```
Expected output:
* **Memory Spatial Math**: $<0.001\text{ms}$ per packing verification.
* **Server Health Ping**: $<5\text{ms}$ local latency.

---

## 🚢 Production Build & Container Deployment

The application compiles into a single, standalone distribution ready for Google Cloud Run, Docker, or bare-metal Node.js servers:

### 1. Compile Bundle
```bash
npm run build
```
This produces:
* Optimized, compressed client assets in `dist/`
* Self-contained, bundled backend server in `dist/server.cjs`

### 2. Launch in Production
```bash
npm run start
```
The server will bind to `0.0.0.0:3000` with near-instant cold starts.

---

## ❓ Troubleshooting & FAQs

#### Q: Port 3000 is already in use on my machine.
**A:** You can change the port locally by running:
```bash
PORT=3001 npm run dev
```
*(Note: Keep port `3000` when deploying to Google AI Studio or Cloud Run containers).*

#### Q: The 3D canvas is lagging on an older GPU.
**A:** In the Cockpit top toolbar, toggle off "Ambient Wireframe Floor Grid" or switch from Isometric 3D to Top/Front 2D views for ultra-low GPU overhead.

#### Q: How do I run without a Gemini API Key?
**A:** The application has a built-in deterministic simulation engine that automatically activates when `GEMINI_API_KEY` is not present, allowing full exploration of all workflows offline.

---

## 📄 License & Copyright

Copyright &copy; 2026 **TVS Motor Company Limited**. All Rights reserved.

*Developed for Industrial Logistics, Total Productive Maintenance (TPM), and Production Planning.*
#   3 D _ B I N _ S T A C K _ V 2  
 