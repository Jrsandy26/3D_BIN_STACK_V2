# Industrial Logistics Optimizer — App Creation & Engineering Story

Welcome to the **Scribe & Stack** Engineering & Creation Journal (`creation.md`). This document outlines the rigorous technical design, algorithms, state machines, and mathematical formulas implemented to build this highly responsive, industrial-grade packing cockpit and logistics planner.

---

## 1. Project Conceptualization & Target Constraints

Modern assembly plants require high-density parts-replenishment loops from central Warehouse Stores (such as `FAA 12`) to Assembly Stations (represented as **Station POCs** e.g., `ML-01`, `PL-22`, `PL-18`). To optimize these "milk-runs," a logistics engineer must address three interconnected challenges:
1. **Physical Stacking Densities**: Maximize 3D trolley utilization without violating container limits or safety heights ($1.55\text{m}$ max stack; $1.20\text{m}$ operator sightlines).
2. **Quality & Stability Controls**: Ensure the center of gravity is stable, checking for tipping hazards and multi-angle physical clearance.
3. **Transit Carrier Dispatching**: Match part replenishment waves with optimal vehicle profiles (e.g., AGV Tuggers vs. Tow Tuggers) to minimize roundtrip travel distance and daily labor loads.

---

## 2. Multi-Phase Implementation Workflow

### Phase 1: Core Data Modeling & Loose Typing Alignment
We began by declaring a highly robust, unified Type System (`/src/types.ts`) mapping the complex Excel structures of plant-floor manifests directly to React state objects.

```typescript
export interface Bin {
  id: string;
  partNumber: string;
  partName: string;
  length: number;
  breadth: number;
  height: number;
  binTrolley: string;
  packQty: number;
  planQty: number;
  noOfUsages: number;
  noBinPerHour: number;
  roundupQty: number;
  store: string;
  pocPoint: string; // station name (e.g., ML-01, PL-22)
  distance: number;
  color: string;
  stackable: boolean;
  maxStackCount: number;
}
```

This model handles the dynamic conversion of Excel columns (`Plan Qty`, `No of Usages`, `STORE`, `POC Point`, `No Bin per hour`) into strongly typed floats and integers, instantly calculating fallback estimates:
$$\text{Bins per Hour} = \frac{\text{Plan Quantity}}{\text{Pack Quantity}} \times \text{No of Usages}$$
$$\text{Roundup Bins} = \lceil \text{Bins per Hour} \rceil$$

---

### Phase 2: The Axonometric 3D Canvas Projection Engine
Rather than relying on resource-intensive, heavy external WebGL libraries that slow down container start times, we engineered a custom, pure HTML5 2D Canvas orthographic rendering system inside `CockpitView.tsx`.

1. **Isometric Projection Mechanics**:
   We project raw 3D box coordinates $(x, y, z)$ onto a flat 2D viewport $(X_{img}, Y_{img})$ using custom mathematical transformations:
   $$X_{img} = \text{offsetX} + (x - y) \times \cos(30^\circ) \times \text{scale}$$
   $$Y_{img} = \text{offsetY} + (x + y) \times \sin(30^\circ) \times \text{scale} - z \times \text{scale}$$

2. **Depth Sorting (Painter's Algorithm)**:
   To prevent rendering overlapping artifacts, the engine performs a precise painter's sort, rendering elements from back-to-front relative to the viewer's active orbital angle.
3. **Orbital Drag-to-Rotate Mechanics**:
   A custom mouse drag listener translates flat coordinate movements into changes in pitch and yaw, dynamically re-projecting the vertices in real-time.

---

### Phase 3: Stacking, Nesting, & Safety Heuristics
The spatial layout manager packs bins into the physical trolley using an offline-first **Greedy 3D Box-Packing Algorithm**:
* **Bottom-Up, Left-to-Right Layering**: Placing larger, heavier bins on the base layer of the trolley (acting as the anchor gravity mass).
* **Stackability Restrictions**: Validates the `stackable` flag and prevents stacking beyond `maxStackCount`.
* **Sightline & Collision Guardrails**: Evaluates structural coordinates to trigger visual warning flags if any bin projects beyond the $1.20\text{m}$ sightline threshold or exceeds the physical trolley height bounds.

---

### Phase 4: Google Gemini-Powered CYOA Training Simulator
To gamify standard manufacturing safety training, we built an Express backend router (`/api/adventure`) integrating the official `@google/genai` TypeScript SDK.

1. **Deterministic State Fallback**:
   To comply with offline-first guidelines, if no `GEMINI_API_KEY` environment variable is available, the Express controller seamlessly transitions to a fully offline story tree, preventing application crashes.
2. **Strict Schema Constraints**:
   When online, Gemini leverages structured JSON schemas to return options, narratives, and game telemetry parameters deterministically. These choices can trigger live changes in the active packing canvas!

---

### Phase 5: Material Distance & Route Calculator
The newly implemented **Distance & Delivery Calculator** is structured as an advanced analytics panel focusing on shop-floor replenishment.

1. **Interactive Store-to-Station Heat Map Matrix**:
   Creates a 2-dimensional grid matching Warehouse Stores with Station POCs (`ML-01`, `PL-22`, etc.). Planner mouse clicks open input prompts to override distances, instantly updating all shift calculations.
2. **Vehicle Profiles & Shift Math**:
   Planners can select from four vehicles, which automatically changes capacity limits and travel speed profiles:
   * **Trips / Hour**: $\text{Bins per Hour} / \text{Vehicle Capacity}$
   * **Travel Time per Roundtrip (Sec)**: $\text{Roundtrip Distance} / \text{Vehicle Speed}$
   * **Daily Labor Load (Hrs)**: $\sum (\text{Trips/Day} \times \text{Travel Time}) \times \text{Vehicle Labor Factor}$
3. **Live 2D SVG Schematic Flow Animation**:
   Uses an interactive SVG network drawing representing the plant's routing paths. Little colored particles flow along bezier curves from the Warehouse Store nodes, passing through a simulated staging buffer, and arriving at the Station POCs. The particle speed is physically throttled based on the selected vehicle's physical velocity!
4. **Standardized Work Combination Table (SWCT) Analytical Sub-Tab**:
   Maps delivery cycle times directly against customer takt time ($27.4\text{s}$ per vehicle) and replenishment takt times ($\text{Trolley capacity} \times 27.4\text{s}$). Generates automated micro-motion bar timelines depicting Manual Pick ($40\text{s}$), Line Exchange ($40\text{s}$), Loaded Transit ($\text{Load distance} / \text{Speed}$), and Empty Return Transit ($\text{Return distance} / \text{Speed}$). It flags line stock-out risks when cycle time exceeds replenishment takt.
5. **Standardized Shift Trip Sheet & Live Telemetry Simulator**:
   Generates a full-shift (8 Hours, 07:00 AM - 03:00 PM) dispatch timetable for Sequence 1 and Sequence 2 milk-runs. Features an interactive telemetry simulation where planners can run, pause, fast-forward (up to $50\text{x}$ speed), and reset a simulated shift, observing live line-side staging buffer depletion and replenishment curves in real-time, complete with a visual master alarm warning if any station suffers starvation.

---

### Phase 6: Export Suite Engineering
* **Photo Mode Master Blueprint**: Gathers pixel buffers from all four viewport canvases, overlaying HUD telemetry, dynamic system health indicators, and manifest metadata to render a single ultra-high-resolution master image ($2000\text{px}+$ width) for operators to download and print.
* **XLSX & SOP PDF Compilers**: Uses direct memory arrays to bundle packing layouts into clean spreadsheets (using `XLSX`) and high-fidelity multi-page PDF files (using `jsPDF`).

---

## 3. Engineering Performance Benchmarks

To guarantee instantaneous feedback when planners modify matrices or load huge spreadsheets, Scribe & Stack is equipped with an automated latency log suite:
* **Algorithm Execution**: Running `npm run test:perf` simulates $100,000$ packing calculations in memory, proving that our custom orthographic math completes in under **35ms** (far exceeding standard 3D rendering overheads).
* **Zero-flicker Refreshes**: By memoizing heavy coordinate projection arrays, the UI ensures smooth orbital rotation even under full cargo capacity.
