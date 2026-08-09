/**
 * Shared types for Choose Your Own Adventure and Bin Stack Optimizer
 */

export interface Choice {
  id: string;
  text: string;
}

export interface Bin {
  id: string;
  partNumber: string;
  partName: string;
  length: number; // in meters
  breadth: number; // in meters
  height: number; // in meters
  weight?: number; // in kg
  stackable: boolean;
  maxStackCount: number;
  color: string;
  sNo?: number;
  model?: string;
  binTrolley?: string; // "Bin" or "Trolley"
  packQty?: number; // Part quantity contained per bin (Qty)
  pickingTime?: number;
  movingClass?: string;
  distance?: number;
  // New fields from spreadsheet import
  store?: string;
  pocPoint?: string;
  noOfUsages?: number;
  planQty?: number;
  noBinPerHour?: number;
  roundupQty?: number;
  jumboManual?: string;
  modelNo?: string;
  shiftPlan?: number;
  hourlyPlan?: number;
  tripsSequence?: number;
  loadDistance?: number;
  returnDistance?: number;
  initialStock?: number;
}

export interface PackingInputItem {
  bin: Bin;
  qty: number;
}

export interface PlacedBin {
  id: string;
  partNumber: string;
  partName: string;
  x: number; // coordinate on trolley (meters)
  y: number; // coordinate on trolley (meters)
  z: number; // coordinate on trolley (meters)
  length: number; // actual placed length (rotated or not)
  breadth: number; // actual placed breadth
  height: number;
  rotated: boolean;
  color: string;
  trolleyIndex: number;
  stackable: boolean;
  maxStackCount: number;
  isViolating?: boolean;
  violationReason?: string;
  sNo?: number;
  model?: string;
  binTrolley?: string;
  packQty?: number;
  pickingTime?: number;
  movingClass?: string;
  distance?: number;
  // New fields from spreadsheet import
  store?: string;
  pocPoint?: string;
  noOfUsages?: number;
  planQty?: number;
  noBinPerHour?: number;
  roundupQty?: number;
  jumboManual?: string;
  modelNo?: string;
  shiftPlan?: number;
  hourlyPlan?: number;
  tripsSequence?: number;
  loadDistance?: number;
  returnDistance?: number;
  initialStock?: number;
}

export interface TrolleyDimensions {
  length: number; // 1.50m
  breadth: number; // 1.00m
  height: number; // 1.55m (max loading height)
  maxWeightKg?: number; // max payload weight capacity (e.g. 500kg)
}

export interface LogisticsKPIs {
  totalTrolleys: number;
  totalBins: number;
  placedBinsCount: number;
  volumeUtilization: number; // percentage
  floorSpaceSaved: number; // percentage
  tripsReduced: number; // percentage
  savedTrolleysCount: number;
  stabilityScore: number; // percentage
}

export interface LogisticsState {
  bins: Bin[];
  placedBins: PlacedBin[];
  kpis: LogisticsKPIs;
  dimensions: TrolleyDimensions;
  violations: string[];
}

export interface AdventureState {
  campaignId: string;
  storyText: string;
  options: Choice[];
  inventory: string[];
  currentQuest: string;
  imagePrompt: string;
  isCompleted: boolean;
  logisticsState?: LogisticsState;
  isSimulated?: boolean;
  simulationReason?: string;
}

export interface Campaign {
  id: string;
  name: string;
  description: string;
  icon: string;
  initialQuest: string;
  initialInventory: string[];
}

export interface PartData {
  sNo: number;
  jumboManual: string;
  modelNo: string;
  partNo: string;
  description: string;
  binTrolley: string;
  qty: number;
  store: string;
  pocPoint: string;
  usages: number;
  shiftPlan: number;
  hourlyPlan: number;
  loadDistance: number;
  returnDistance: number;
  initialStock: number;
  tripsPerSeq: number;
  operatorId: string;
}

