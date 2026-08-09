# Industrial Logistics Input Data Format Documentation

This document describes the structured logistics input format used to load, calculate, and optimize trolley bin placements in the **Industrial Logistics & Trolley Packing Optimizer**. It explains how user spreadsheet uploads are parsed, how dimensions are normalized, how bin allocation rules are computed, and lists the files involved in this data pipe.

---

## 📂 System File Architecture

The data ingestion, parsing, calculation, and visual mapping pipelines are implemented across the following core files:

1. **`src/types.ts`**: Defines the central data interfaces (`Part` and `PlacedBin`) with specific spreadsheet-mapping attributes.
2. **`src/App.tsx`**: Implements the drag-and-drop file uploader, the parsing helper, the mathematical normalization logic, and the interactive frontend spreadsheet editor table.
3. **`src/data/screenshotDemo.ts`**: Houses the pre-configured high-fidelity dataset mirroring the official spreadsheet blueprint layout for one-click testing.
4. **`src/utils/optimizer.ts`**: Houses the nesting placement engine that acts on the calculated `roundupQty` of bins to stack them inside the 3D trolley space.
5. **`src/components/CockpitView.tsx`**: Renders the multi-angle 3D canvas viewport and compiles telemetry dashboards utilizing `useMemo` for high performance.

---

## 📊 Logistics Input Fields & Descriptions

When a user drags and drops an Excel/CSV spreadsheet (or loads the screenshot demo data), the system inspects the headers. Below is an explanation of every accepted column and how the system interprets it:

| Column Name | Key Code Matching | Data Type | Description & Purpose |
| :--- | :--- | :--- | :--- |
| **SL.NO** | `SL.NO` / `SL. No` / `S.No` | Number | Serial/Index number of the part in the list. |
| **PART NO** | `PART NO` / `Part no` / `Part No` | String | Unique manufacturing identifier key (e.g. `KE150540`). |
| **Description** | `Description` / `Part Name` | String | Plain-text name of the industrial part inside the bin (e.g. `GRIP L`). |
| **QTY** | `QTY` / `Qty` / `qty` | Number | Quantity of parts packed within a single bin (e.g. `100` parts per bin). |
| **Bin/trolley** | `Bin/trolley` / `Bin/Trolley` | String | Denotes container packaging type. Supports `"Bin"` (blue badge), `"Trolley"` (purple badge), or `"Cartoon"` / `"Carton"` (amber/cardboard badge). Defaults to `"Bin"`. |
| **STORE** | `STORE` / `store` / `Store` | String | Storage aisle or shelf location designation (e.g. `FAA 12`). |
| **POC Point** | `POC Point` / `poc point` | String | Point-of-Consumption assembly station on the line (e.g. `PL-18`). |
| **No of Usages** | `No of Usages` / `no of usages` | Number | The usage multiplier of the part per line station cycle. |
| **Plan Qty** | `Plan Qty` / `plan qty` | Number | Total planned manufacturing demand of parts per hour (e.g. `120` parts/hr). |
| **No Bin per hour** | `No Bin per hour` / Computed | Decimal | Speed of replenishment needed, measured in fractional bins per hour. |
| **Roundup qty** | `Roundup qty` / Computed | Integer | The ceiling-rounded, integer number of bins allocated to the trolley for the hour. |
| **Length(m)** | `Length(m)` / `Bin length` | Decimal | Outer length of the container bin, auto-normalized to meters. |
| **Breath(m)** | `Breath(m)` / `Bin width` | Decimal | Outer width of the container bin, auto-normalized to meters. |
| **Height (m)** | `Height (m)` / `Bin height` | Decimal | Outer height of the container bin, auto-normalized to meters. |

---

## 🧮 Mathematical Engine & Bin Calculations

The system automatically parses spreadsheet values and applies robust fallback algorithms to calculate bin requirements:

### 1. Dimensional Normalization
To prevent units mismatch (meters vs. centimeters vs. millimeters), the parsing engine applies a smart threshold conversion in `src/App.tsx`:
* **Millimeters (mm) to Meters (m)**: If a dimension is `> 100`, it is divided by `1000` (e.g., `630mm` → `0.63m`).
* **Centimeters (cm) to Meters (m)**: If a dimension is `[2.0, 100]`, it is divided by `100` (e.g., `43cm` → `0.43m`).
* **Meters (m)**: If a dimension is `< 2.0`, it is treated directly as meters (e.g., `0.65` → `0.65m`).

### 2. Hourly Replenishment Bins Needed
```
No Bin per hour = (Plan Qty / QTY) * No of Usages
```
* **Example for GRIP L**: `Plan Qty` = `120`, `QTY` (Bin capacity) = `100`, `No of Usages` = `1`.
* **Calculation**: `(120 / 100) * 1 = 1.20 Bins/hour`.

### 3. Allocation Quantity (Roundup qty)
To fulfill the line assembly demand without partial parts shortage, the system rounds up the fractional bin requirement to the nearest whole integer:
```
Roundup qty = Math.ceil(No Bin per hour)
```
* **Example for GRIP L**: `Math.ceil(1.20) = 2` bins allocated to the trolley.

---

## 🔁 Data Flow Model

```text
  [ USER INPUT ]
  - User Drags & Drops Excel/CSV Spreadsheet
  - OR clicks "Load Screenshot Demo Data"
         │
         ▼
  [ PARSING & NORMALIZATION (`src/App.tsx`) ]
  - Reads columns: "PART NO", "Description", "Length(m)", "Breath(m)", "Height (m)"
  - Normalizes dimensions (mm/cm to standard meters)
         │
         ▼
  [ AUTO-CALCULATION ENGINE (`src/App.tsx`) ]
  - Computes: No Bin per hour = (Plan Qty / QTY) * No of Usages
  - Computes: Roundup qty = Math.ceil(No Bin per hour)
         │
         ▼
  [ BIN ALLOCATION & PACKING (`src/utils/optimizer.ts`) ]
  - Packs "Roundup qty" number of 3D bins onto selected Trolley
  - Enforces stacking layout stability rules and height boundaries
         │
         ▼
  [ FRONTEND DISPLAY (`src/App.tsx` & `src/components/CockpitView.tsx`) ]
  - Interactive multi-column Spreadsheet grid displaying computed outputs
  - 3D multi-angle loading cockpit views (Isometric, Top, Front, Side)
```

---

## 📝 Sample Data (Ingest & Output)

Below is a mock representations of input parsed by the system versus the computed and mapped object.

### Sample Input (Spreadsheet Row)
| SL.NO | PART NO | Description | QTY | Bin/trolley | STORE | POC Point | No of Usages | Plan Qty | Length(m) | Breath(m) | Height (m) |
| :---: | :--- | :--- | :---: | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| 1 | KE150540 | GRIP L | 100 | Bin | FAA 12 | PL-18 | 1 | 120 | 0.63 | 0.43 | 0.09 |

### Sample Output (State Object)
```json
{
  "partNumber": "KE150540",
  "partName": "GRIP L",
  "length": 0.63,
  "breadth": 0.43,
  "height": 0.09,
  "color": "#3b82f6",
  "model": "J110",
  "packQty": 100,
  "binTrolley": "Bin",
  "pickingTime": 28,
  "movingClass": "Fast",
  "distance": 282,
  "store": "FAA 12",
  "pocPoint": "PL-18",
  "noOfUsages": 1,
  "planQty": 120,
  "noBinPerHour": 1.2,
  "roundupQty": 2,
  "qty": 2
}
```
