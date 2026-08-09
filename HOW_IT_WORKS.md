# Scribe & Stack — How It Works & Operations Guide

Welcome to the **Scribe & Stack** Operational Architecture Guide. This document provides an in-depth breakdown of the 3D Spatial Nesting Heuristics, Multi-Angle Clearance Inspector, and the newly implemented **Logistics Distance & Delivery Calculator**.

---

## 1. Executive Summary & Accessing the Engine

The Scribe & Stack application is divided into three core operational modes, all accessible from the main landing portal or dynamically swapped via the top workspace tab-bar:

1. **3D Spatial Workspace & Excel Staging (`excel`)**: Bulk-import part specifications via standard plant spreadsheets to dynamically group and pack container bins into 3D trolleys.
2. **Multi-Angle Orthographic Cockpit (`cockpit`)**: Conduct a rigorous 6-view quality and clearance check on stacked trolleys to ensure physical stability and prevent shop-floor tipping.
3. **Distance & Delivery Calculator (`distance`)**: *[Newly Implemented]* Analyze transit run frequencies, route-specific cycle times, cumulative transport distances, and shift load balancing from Warehouse Stores to individual line locations.

### How to Access the Distance & Delivery Calculator
* **From the Landing Portal (Recommended)**: On the portal homepage under the "Operational Dispatch Workflows" section, click the **"Distance & Delivery Calculator"** card to launch the workspace with the Distance tab pre-focused.
* **From Within the Workspace**: When inside the active logistics workspace, look at the workspace tab-bar located directly below the primary application header and click on the **"Distance Calculator"** tab (indicated by the animated route icon).

---

## 2. Core Logistics Engine Formulas & Logic

The **Distance & Delivery Calculator** processes active packed bins to compute real-time logistics analytics using standard industrial formulas:

### A. Distance Calculation & Heat Map
* Each route links a specific **Warehouse Store** (e.g., `FAA 12`) to an **Assembly Station Name (POC)** (e.g., `PL-18`, `ML-01`, `PL-22`).
* The default transit distance represents the roundtrip distance (to the line and back to the store) in meters.
* **Dynamic Overrides**: Users can click on any cell in the **Store-to-Line Proximity Matrix (Heat Map)** to input a custom route distance. The calculation engine instantly updates all shift stats, fuel/energy profiles, and timeline waves accordingly.

### B. Hourly and Shift-Wise Trip Frequency
Trolley dispatch frequencies are calculated to ensure steady-state line replenishment without overflowing buffer zones:

$$\text{Trips per Hour} = \frac{\text{Bins Required per Hour}}{\text{Vehicle Transport Capacity}}$$

$$\text{Trips per Shift (8 Hours)} = \lceil \text{Trips per Hour} \times 8 \rceil$$

### C. Travel Time & Operator Labor Load
For any given vehicle and part route, the transit speed and operator attention factor dictate the required labor allocation:

$$\text{Travel Time per Roundtrip (Seconds)} = \frac{\text{Roundtrip Distance (Meters)}}{\text{Vehicle Speed (Meters/Second)}}$$

$$\text{Daily Labor Load (Hours)} = \sum_{\text{All Routes}} \left( \frac{\text{Trips per Day} \times \text{Travel Time per Trip (Seconds)}}{3600} \times \text{Labor Factor} \right)$$

---

## 3. Pre-configured Vehicle Profiles

The transport fleet features four distinct vehicle categories, each optimized for specific shop floor environments:

| Vehicle Profile | Nominal Capacity | Speed (m/s) | Energy Cost | Labor Factor | Ideal Use Case |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **AGV Automated Tugger** | 8 Bins | 2.2 m/s | Low | 0.1 | High-volume, standardized, autonomous loops |
| **Electric Tow Tugger** | 6 Bins | 2.8 m/s | Medium | 1.0 | Agile shop floor milk-runs and multi-stop deliveries |
| **Heavy Forklift** | 4 Bins | 2.0 m/s | High | 1.0 | Transporting dense, heavy cast-iron pallets and bins |
| **Manual Hand Trolley** | 2 Bins | 1.2 m/s | Low | 2.0 | Short-range, high-attention manual line replenishment |

---

## 4. Visualizing Logistics Wave Profiles

To ensure that the warehouse dispatch schedule remains balanced across shifts, the calculator provides real-time visualization widgets:

* **[01] Interactive Material Flow & Routing Blueprint**: A live SVG network diagram showing moving active delivery particles. The flow speeds correspond directly to the selected vehicle's physical speeds and real-world trip frequencies.
* **[02] 24-Hour Cumulative Movement Wave**: An area chart illustrating hourly demand waves, simulating natural shift-handover lulls and morning/afternoon assembly line peaks.
* **[03] Material Staging Quantity vs Planned**: A side-by-side bar chart verifying whether packed rounded-up container volumes are sufficient to fulfill the plan quantities.
* **[04] Transit Carrier Container Analysis**: A donut chart breakdown of container types (Bins, Cartons, Covers, Trolleys) to assist warehouse operators in preparing the physical shipping fleet.

---

## 5. Summary of Benefits & Compliance
By combining 3D spatial packing with distance delivery simulations, plant planners can:
* **Reduce Material Handling Waste**: Prevent empty tugger trips by maximizing container stacking density.
* **Improve Operator Ergonomics**: Calculate precise physical labor workloads based on realistic vehicle velocities.
* **Ensure ISO 9001 Compliance**: Align physical dispatch distances with high-fidelity digital audits.
