export interface Process1BinRow {
  "S.NO": number;
  "Model": string;
  "Part no": string;
  "Description": string;
  "Bin/Trolley": string;
  "Qty": number;
  "No Bin required for one hour": number;
  "Bin length": number;
  "Bin width": number;
  "Bin height": number;
}

// Calculated / Derived Stacking Properties computed automatically by the system
export interface CalculatedBinProperties {
  volumeM3: number;
  baseAreaM2: number;
  unitWeightKg: number;
  maxStackTier: number;
  stackable: boolean;
  binType: string;
  handlingPriority: string;
  requiredBins: number;
  totalPartsQty: number;
  totalVolumeM3: number;
  totalWeightKg: number;
  color: string;
  volumetricSharePercent: number;
}

// Exact 9 rows from the user's latest Process 1 input spreadsheet
export const PROCESS_1_DEFAULT_BINS: Process1BinRow[] = [
  {
    "S.NO": 1,
    "Model": "J110",
    "Part no": "K2070230",
    "Description": "V BELT",
    "Bin/Trolley": "Bin",
    "Qty": 80,
    "No Bin required for one hour": 2,
    "Bin length": 0.6,
    "Bin width": 0.4,
    "Bin height": 0.3
  },
  {
    "S.NO": 2,
    "Model": "J110",
    "Part no": "K2080290",
    "Description": "RATCHET KICK STARTER",
    "Bin/Trolley": "Bin",
    "Qty": 200,
    "No Bin required for one hour": 1,
    "Bin length": 0.3,
    "Bin width": 0.4,
    "Bin height": 0.12
  },
  {
    "S.NO": 3,
    "Model": "J110",
    "Part no": "K5080060",
    "Description": "GEAR KICKSTARTER DRIVE COMP",
    "Bin/Trolley": "Bin",
    "Qty": 21,
    "No Bin required for one hour": 7,
    "Bin length": 0.6,
    "Bin width": 0.4,
    "Bin height": 0.16
  },
  {
    "S.NO": 5,
    "Model": "J110",
    "Part no": "K6110800",
    "Description": "LEVER COMP BRAKE REAR WEGO",
    "Bin/Trolley": "Bin",
    "Qty": 110,
    "No Bin required for one hour": 2,
    "Bin length": 0.6,
    "Bin width": 0.4,
    "Bin height": 0.3
  },
  {
    "S.NO": 6,
    "Model": "J110",
    "Part no": "K6110840",
    "Description": "BRAKE CAM REAR - WEGO",
    "Bin/Trolley": "Bin",
    "Qty": 300,
    "No Bin required for one hour": 1,
    "Bin length": 0.4,
    "Bin width": 0.3,
    "Bin height": 0.14
  },
  {
    "S.NO": 7,
    "Model": "J110",
    "Part no": "KA010039",
    "Description": "CAMSHAFT",
    "Bin/Trolley": "Bin",
    "Qty": 40,
    "No Bin required for one hour": 4,
    "Bin length": 0.4,
    "Bin width": 0.3,
    "Bin height": 0.14
  },
  {
    "S.NO": 8,
    "Model": "J110",
    "Part no": "KA030150",
    "Description": "COVER OILPUMP",
    "Bin/Trolley": "Bin",
    "Qty": 125,
    "No Bin required for one hour": 2,
    "Bin length": 0.5,
    "Bin width": 0.4,
    "Bin height": 0.1
  },
  {
    "S.NO": 9,
    "Model": "J110",
    "Part no": "KA060070",
    "Description": "THERMAL SENSOR",
    "Bin/Trolley": "Bin",
    "Qty": 80,
    "No Bin required for one hour": 2,
    "Bin length": 0.6,
    "Bin width": 0.4,
    "Bin height": 0.3
  },
  {
    "S.NO": 10,
    "Model": "J110",
    "Part no": "KA070010",
    "Description": "COVER FAN CVT",
    "Bin/Trolley": "Bin",
    "Qty": 105,
    "No Bin required for one hour": 2,
    "Bin length": 0.6,
    "Bin width": 0.4,
    "Bin height": 0.3
  }
];

// Color palette generator for visual distinction on the trolley
const PALETTE = [
  "#3b82f6", // Blue - V Belt
  "#10b981", // Emerald - Ratchet Kick Starter
  "#f59e0b", // Amber - Gear Kickstarter Drive Comp
  "#ec4899", // Pink - Lever Comp Brake Rear Wego
  "#8b5cf6", // Purple - Brake Cam Rear Wego
  "#06b6d4", // Cyan - Camshaft
  "#eab308", // Yellow - Cover Oilpump
  "#14b8a6", // Teal - Thermal Sensor
  "#f97316", // Orange - Cover Fan CVT
  "#6366f1", // Indigo
  "#a855f7", // Fuchsia
  "#84cc16"  // Lime
];

/**
 * Automatically computes all derived stacking calculations from the 10 input fields:
 * - Volume (m³) = Bin length * Bin width * Bin height
 * - Base Footprint (m²) = Bin length * Bin width
 * - Max Stack Tier = floor(1.55m / Bin height)
 * - Stackable (YES/NO) = True if height <= 0.45m and length <= 1.0m
 * - Unit Weight (kg) = Estimated based on volume and pack density
 * - Total Parts Qty = Qty * (No Bin required for one hour)
 * - Total Staged Volume (m³) = Volume * (No Bin required for one hour)
 * - Carrier Bin Type = Categorized by dimensions
 * - Handling Class = Priority classification
 */
export function deriveCalculationsForBin(row: Process1BinRow, index: number, trolleyUsableHeight: number = 1.55): CalculatedBinProperties {
  const L = row["Bin length"] || 0.6;
  const W = row["Bin width"] || 0.4;
  const H = row["Bin height"] || 0.3;
  const packQty = row["Qty"] || 80;
  const requiredBins = row["No Bin required for one hour"] || 1;
  const desc = (row["Description"] || "").toLowerCase();
  
  const volumeM3 = parseFloat((L * W * H).toFixed(4));
  const baseAreaM2 = parseFloat((L * W).toFixed(4));
  
  // Stacking calculation based on trolley height envelope (1.55m limit)
  const rawTiers = Math.floor(trolleyUsableHeight / Math.max(0.05, H));
  const isLargeFrame = L >= 1.0 || W >= 0.55 || H >= 0.45;
  const maxStackTier = isLargeFrame ? Math.min(2, Math.max(1, rawTiers)) : Math.min(15, Math.max(1, rawTiers));
  const stackable = !isLargeFrame || H <= 0.45;

  // Total parts delivered in 1 hour run
  const totalPartsQty = packQty * requiredBins;
  const totalVolumeM3 = parseFloat((volumeM3 * requiredBins).toFixed(4));

  // Weight estimation model: density baseline ~180-250 kg/m3 adjusted for mechanical components
  let unitWeightKg = 12.0;
  if (desc.includes("camshaft")) {
    unitWeightKg = 18.5; // dense steel forged part
  } else if (desc.includes("gear kickstarter")) {
    unitWeightKg = 14.2;
  } else if (desc.includes("v belt")) {
    unitWeightKg = 8.4;
  } else if (desc.includes("lever")) {
    unitWeightKg = 11.0;
  } else if (desc.includes("brake cam")) {
    unitWeightKg = 9.8;
  } else if (desc.includes("ratchet")) {
    unitWeightKg = 15.0;
  } else if (desc.includes("oilpump") || desc.includes("oil pump")) {
    unitWeightKg = 7.5;
  } else if (desc.includes("thermal sensor")) {
    unitWeightKg = 6.2;
  } else if (desc.includes("cover fan") || desc.includes("fan cvt")) {
    unitWeightKg = 9.0;
  } else {
    unitWeightKg = parseFloat(Math.max(4.0, Math.min(40.0, volumeM3 * 220)).toFixed(1));
  }

  const totalWeightKg = parseFloat((unitWeightKg * requiredBins).toFixed(1));

  // Carrier Bin Type auto-classification
  let binType = "Standard Trolley Bin";
  if (H <= 0.12) binType = "Shallow Component Tray";
  else if (H <= 0.16) binType = "Medium Gear Box";
  else if (L >= 0.6 && H >= 0.3) binType = "Deep Molded Tote";
  else if (L <= 0.4 && W <= 0.3) binType = "Compact Precision Bin";
  else binType = "Standard Assembly Bin";

  // Handling Priority Classification
  let handlingPriority = "Standard";
  if (desc.includes("camshaft")) handlingPriority = "Precision Engine Component";
  else if (desc.includes("gear kickstarter")) handlingPriority = "High Frequency Fast-Moving";
  else if (desc.includes("thermal sensor")) handlingPriority = "Electronics / Sensor Handling";
  else if (desc.includes("v belt")) handlingPriority = "Rubber Transmission Part";
  else if (desc.includes("brake")) handlingPriority = "Safety Critical Brake Ass'y";
  else if (desc.includes("oilpump")) handlingPriority = "Lubrication Precision";

  // Volumetric share relative to standard trolley (2.325 m³)
  const volumetricSharePercent = parseFloat(((totalVolumeM3 / 2.325) * 100).toFixed(2));
  const color = PALETTE[index % PALETTE.length];

  return {
    volumeM3,
    baseAreaM2,
    unitWeightKg,
    maxStackTier,
    stackable,
    binType,
    handlingPriority,
    requiredBins,
    totalPartsQty,
    totalVolumeM3,
    totalWeightKg,
    color,
    volumetricSharePercent
  };
}
