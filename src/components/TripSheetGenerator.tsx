import React, { useState, useEffect, useMemo, useRef } from "react";
import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { PROCESS_2_DEFAULT_TRIPS, Process2TripSheetRow } from "../data/process2TripSheetData";
import {
  Clock,
  Play,
  Pause,
  RotateCcw,
  Printer,
  FileText,
  CheckSquare,
  AlertTriangle,
  Gauge,
  Zap,
  Check,
  Settings,
  HelpCircle,
  Truck,
  Sliders,
  Sparkles,
  Layers,
  ChevronRight,
  Download,
  FileDown,
  RefreshCw,
  Route,
  Upload,
  CheckCircle2,
  Info
} from "lucide-react";
// ... (rest of the imports and PartData)

interface PartData {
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
  operatorId: string; // ADDED
}


export const INITIAL_PARTS: PartData[] = [
  {
    sNo: 1,
    jumboManual: "Jumbo",
    modelNo: "I Qube",
    partNo: "KE090530",
    description: "SWINGARM SUB",
    binTrolley: "Trolley",
    qty: 60,
    store: "E 03,04",
    pocPoint: "PL-03",
    usages: 1,
    shiftPlan: 1000,
    hourlyPlan: 130,
    loadDistance: 194,
    returnDistance: 194,
    initialStock: 1.0,
    tripsPerSeq: 1,
    operatorId: "OP001",
  },
  {
    sNo: 2,
    jumboManual: "Jumbo",
    modelNo: "I Qube",
    partNo: "K6100890",
    description: "LOWER BRKT CO",
    binTrolley: "Trolley",
    qty: 80,
    store: "E 05,06",
    pocPoint: "PL-13",
    usages: 1,
    shiftPlan: 1000,
    hourlyPlan: 130,
    loadDistance: 278,
    returnDistance: 278,
    initialStock: 0.5,
    tripsPerSeq: 1,
    operatorId: "OP001",
  },
  {
    sNo: 3,
    jumboManual: "Jumbo",
    modelNo: "I Qube",
    partNo: "KE121500",
    description: "SUB FRAME COM",
    binTrolley: "Trolley",
    qty: 64,
    store: "E 07,09",
    pocPoint: "PL-03",
    usages: 1,
    shiftPlan: 1000,
    hourlyPlan: 130,
    loadDistance: 186,
    returnDistance: 186,
    initialStock: 1.0,
    tripsPerSeq: 1,
    operatorId: "OP001",
  },
  {
    sNo: 4,
    jumboManual: "Jumbo",
    modelNo: "I Qube",
    partNo: "KE121530",
    description: "FRAME, SCOOTE",
    binTrolley: "Trolley",
    qty: 6,
    store: "E 10-17",
    pocPoint: "PL-03",
    usages: 1,
    shiftPlan: 1000,
    hourlyPlan: 65,
    loadDistance: 192,
    returnDistance: 192,
    initialStock: 4.0,
    tripsPerSeq: 2,
    operatorId: "OP001",
  },
  {
    sNo: 5,
    jumboManual: "Jumbo",
    modelNo: "I Qube",
    partNo: "KE110470",
    description: "WHEEL ASSY DIS",
    binTrolley: "Trolley",
    qty: 30,
    store: "B 15,16",
    pocPoint: "PL-13",
    usages: 1,
    shiftPlan: 1000,
    hourlyPlan: 130,
    loadDistance: 204,
    returnDistance: 204,
    initialStock: 2.0,
    tripsPerSeq: 2,
    operatorId: "OP001",
  },
];

interface TransferMode {
  id: string;
  name: string;
  loadSpeed: number; // mtr/sec
  emptySpeed: number; // mtr/sec
  unit: string;
}

const TRANSFER_MODES: TransferMode[] = [
  { id: "manual", name: "Manual", loadSpeed: 1.65, emptySpeed: 1.2, unit: "mtr/sec" },
  { id: "pallet", name: "Hand Pallet", loadSpeed: 2.0, emptySpeed: 1.0, unit: "mtr/sec" },
  { id: "jumbo", name: "Jumbo/Vehicle", loadSpeed: 0.72, emptySpeed: 0.72, unit: "mtr/sec" },
  { id: "truck", name: "Truck - Battery Operated", loadSpeed: 0.5, emptySpeed: 0.5, unit: "mtr/sec" },
];

interface TripSheetGeneratorProps {
  onValidationError?: (err: { code: string; message: string }) => void;
  parts?: PartData[];
  setParts?: React.Dispatch<React.SetStateAction<PartData[]>>;
}

export default function TripSheetGenerator({ 
  onValidationError,
  parts: propParts,
  setParts: propSetParts
}: TripSheetGeneratorProps = {}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [localParts, setLocalParts] = useState<PartData[]>(INITIAL_PARTS);
  const parts = propParts !== undefined ? propParts : localParts;
  const setParts = propSetParts !== undefined ? propSetParts : setLocalParts;
  const [selectedModeId, setSelectedModeId] = useState<string>("jumbo");
  
  // Packing Optimizer Modal States
  const [packingOptimizerModalOpen, setPackingOptimizerModalOpen] = useState(false);
  const [packingOptimizerPartIndex, setPackingOptimizerPartIndex] = useState<number | null>(null);
  const [binDim, setBinDim] = useState({ l: 400, w: 300, h: 200 });
  const [trolleyDim, setTrolleyDim] = useState({ l: 1200, w: 800, h: 1000 });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const dataUrl = evt.target?.result as string;
        const fileBase64 = dataUrl.split(",")[1];

        // 1. Call server-side validation API
        const response = await fetch("/api/validate-excel", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fileBase64,
            fileName: file.name,
          }),
        });

        const validationResult = await response.json();

        if (!response.ok || !validationResult.valid) {
          // Server-side validation failed! Clear state immediately.
          setParts([]);
          if (onValidationError) {
            onValidationError({
              code: "VALIDATION_FAILED",
              message: validationResult.error || "Server validation failed: Invalid Excel file."
            });
          } else {
            alert(validationResult.error || "Server validation failed: Invalid Excel file.");
          }
          return;
        }

        // 2. Read valid file content
        const bstr = atob(fileBase64);
        const workbook = XLSX.read(bstr, { type: "binary" });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];
        
        if (jsonData && jsonData.length > 0) {
          const mappedData: PartData[] = jsonData.map((row: any, index: number) => ({
            sNo: row["S.NO"] || row["SL.NO"] || index + 1,
            jumboManual: row["Jumbo / Manual"] || row["Jumbo/Manual"] || row["Carrier Mode"] || row["Vehicle Mode"] || "Jumbo",
            modelNo: row["Model No"] || row["Model"] || "I Qube",
            partNo: row["PART NO"] || row["Part No"] || row["Part no"] || `PN-${index + 1}`,
            description: row["Description"] || row["PART NAME"] || row["Part Name"] || "Assembly Part",
            binTrolley: row["BIN/Trolley"] || row["Bin/trolley"] || row["Bin Type"] || "Trolley",
            qty: parseFloat(row["QTY"] || row["Qty"] || row["Pack Qty"]) || 60,
            store: row["STORE"] || row["Store"] || row["Store Location"] || "E 03,04",
            pocPoint: row["POC Point"] || row["POC point"] || row["Station POC"] || "PL-03",
            usages: parseFloat(row["No of Usages"] || row["Usages"]) || 1,
            shiftPlan: parseFloat(row["Shift plan (8 Hrs)"] || row["Shift Plan"]) || 1000,
            hourlyPlan: parseFloat(row["Hourly plan"] || row["Hourly Plan"]) || 130,
            loadDistance: parseFloat(row["LOAD MOVING Distance /trip (M) (Store to POC)"] || row["Load Distance"] || row["LOAD MOVING Distance"]) || 194,
            returnDistance: parseFloat(row["Return Distance /trip (M) (POC to Stores)"] || row["Return Distance"]) || 194,
            initialStock: parseFloat(row["Initial POC trolley stock"] || row["Initial Stock"]) || 1.0,
            tripsPerSeq: parseInt(row["No of Trips/ sequence"] || row["(a) No of Trips/sequence"] || row["Trips/Seq"]) || 1,
            operatorId: row["Operator ID"] || row["operatorId"] || row["Operator"] || `OP00${(index % 3) + 1}`,
          }));
          setParts(mappedData);
          alert(`Successfully imported ${mappedData.length} parts for Process 2 Trip Sheet!`);
        } else {
          setParts([]);
          if (onValidationError) {
            onValidationError({
              code: "EMPTY_FILE",
              message: "Uploaded file contains no rows."
            });
          } else {
            alert("Uploaded file contains no rows.");
          }
        }
      } catch (err) {
        console.error("Failed to parse Process 2 file:", err);
        setParts([]);
        if (onValidationError) {
          onValidationError({
            code: "PARSE_ERROR",
            message: "Failed to parse file. Please verify format matches Process 2 Trip Sheet specifications."
          });
        } else {
          alert("Failed to parse file. Please verify format matches Process 2 Trip Sheet specifications.");
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const loadProcess2DefaultData = () => {
    const mapped: PartData[] = PROCESS_2_DEFAULT_TRIPS.map((row) => ({
      sNo: row["S.NO"],
      jumboManual: row["Jumbo / Manual"],
      modelNo: row["Model No"],
      partNo: row["PART NO"],
      description: row["Description"],
      binTrolley: row["BIN/Trolley"],
      qty: row["QTY"],
      store: row["STORE"],
      pocPoint: row["POC Point"],
      usages: row["No of Usages"],
      shiftPlan: row["Shift plan (8 Hrs)"],
      hourlyPlan: row["Hourly plan"],
      loadDistance: row["LOAD MOVING Distance /trip (M) (Store to POC)"],
      returnDistance: row["Return Distance /trip (M) (POC to Stores)"],
      initialStock: row["Initial POC trolley stock"],
      tripsPerSeq: row["No of Trips/ sequence"],
      operatorId: row["Operator ID"],
    }));
    setParts(mapped);
  };

  const downloadTripSheet = () => {
    try {
        const data = scheduleTrips.flatMap(trip => 
            trip.parts.map(p => ({
              Time: trip.timeStr,
              PartNo: p.partNo,
              Description: p.desc,
              Store: p.store,
              POC: p.poc,
              Distance: trip.distance,
              DurationMins: (trip.durationSec / 60).toFixed(1),
              Status: trip.status
            }))
        );
        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "TripSheet");
        XLSX.writeFile(workbook, "Process_2_Generated_TripSheet.xlsx");
    } catch (e) {
        console.error("Excel download failed:", e);
        alert("Failed to download Excel file. Please ensure data is loaded correctly.");
    }
  };

  const downloadPDF = () => {
    try {
        if (!scheduleTrips || scheduleTrips.length === 0) {
            alert("No data available to download.");
            return;
        }
        const doc = new jsPDF("l", "pt", "a4");
        doc.text("Process 2: Trip Sheet Generator - SWCT Format", 40, 40);
        const tableData = scheduleTrips.map((t, index) => [
            index + 1,
            t.parts.map(p => p.partNo).join(' + '),
            pickingTime,
            t.durationSec.toFixed(0),
            exchangeTime,
            Math.round(t.distance / 0.72)
        ]);
        
        autoTable(doc, {
            head: [['Order', 'Operation', 'Pick Time (s)', 'Consum. (s)', 'Empty (s)', 'Transport (s)']],
            body: tableData,
        });
        doc.save("Process_2_TripSheet_SWCT.pdf");
    } catch (e) {
        console.error("PDF download failed:", e);
        alert("Failed to download PDF file. Please ensure data is loaded correctly.");
    }
  };

  // Dedicated Process 2 Excel Template Download
  const downloadTemplate = () => {
    try {
        const templateData = PROCESS_2_DEFAULT_TRIPS;
        const worksheet = XLSX.utils.json_to_sheet(templateData);
        worksheet["!cols"] = [
          { wch: 8 },  // S.NO
          { wch: 18 }, // Jumbo / Manual
          { wch: 12 }, // Model No
          { wch: 16 }, // PART NO
          { wch: 28 }, // Description
          { wch: 14 }, // BIN/Trolley
          { wch: 10 }, // QTY
          { wch: 16 }, // STORE
          { wch: 14 }, // POC Point
          { wch: 14 }, // No of Usages
          { wch: 18 }, // Shift plan (8 Hrs)
          { wch: 14 }, // Hourly plan
          { wch: 32 }, // LOAD MOVING Distance /trip (M) (Store to POC)
          { wch: 30 }, // Return Distance /trip (M) (POC to Stores)
          { wch: 22 }, // Initial POC trolley stock
          { wch: 22 }, // No of Trips/ sequence
          { wch: 24 }, // Picking time activities (Sec)
          { wch: 14 }, // Operator ID
        ];
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Process2_TripSheet_Template");
        XLSX.writeFile(workbook, "Process_2_Material_Flow_Trip_Sheet_Template.xlsx");
    } catch (e) {
        console.error("Template download failed:", e);
        alert("Failed to download template. Please ensure data is loaded correctly.");
    }
  };

  // Dedicated Process 2 CSV Template Download
  const downloadCSVTemplate = () => {
    try {
        const worksheet = XLSX.utils.json_to_sheet(PROCESS_2_DEFAULT_TRIPS);
        const csvOutput = XLSX.utils.sheet_to_csv(worksheet);
        const blob = new Blob([csvOutput], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", "Process_2_Material_Flow_Trip_Sheet_Template.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (e) {
        console.error("CSV download failed:", e);
    }
  };

  const [taktTime, setTaktTime] = useState<number>(27.4); // Customer Takt Time in seconds
  const [pickingTime, setPickingTime] = useState<number>(28); // Picking & loading time for 1 trolley
  const [exchangeTime, setExchangeTime] = useState<number>(28); // Empty return exchange time
  const [selectedPartIndex, setSelectedPartIndex] = useState<number>(0);
  const [currentViewTab, setCurrentViewTab] = useState<"database" | "swct" | "tripsheet">("swct");

  // Simulation State
  const [simulating, setSimulating] = useState<boolean>(false);
  const [simTime, setSimTime] = useState<number>(0); // in minutes, 0 to 480 (8 hours)
  const [simulationRate, setSimulationRate] = useState<number>(5); // minutes per update

  // SWCT Form custom details (Kaizumi metadata)
  const [swctDate, setSwctDate] = useState<string>(new Date().toLocaleDateString());
  const [swctArea, setSwctArea] = useState<string>("I Qube Assembly - Line 3");
  const [swctUnitsPerShift, setSwctUnitsPerShift] = useState<number>(1000);

  // Grab active transfer mode
  const activeMode = useMemo(() => {
    return TRANSFER_MODES.find((m) => m.id === selectedModeId) || TRANSFER_MODES[2];
  }, [selectedModeId]);

  // Selected Part for SWCT
  const selectedPart = useMemo(() => {
    return parts[selectedPartIndex] || parts[0];
  }, [parts, selectedPartIndex]);

  // Calculations for all parts (Replenishment metrics)
  const calculatedParts = useMemo(() => {
    return parts.map((p) => {
      const trolleysPerHour = p.hourlyPlan / p.qty;
      const roundupQty = Math.ceil(trolleysPerHour);
      
      // Calculate transit times using active transfer mode speeds
      const loadedTransitSec = p.loadDistance / activeMode.loadSpeed;
      const emptyTransitSec = p.returnDistance / activeMode.emptySpeed;
      
      // Total Cycle Time (CT) = Picking + Loaded Transit + Exchange + Empty Return
      const totalCycleTimeSec = pickingTime + loadedTransitSec + exchangeTime + emptyTransitSec;
      
      // Replenishment Takt (RT) = Quantity per trolley * Customer Takt Time
      const replenishmentTaktSec = p.qty * taktTime;
      
      // Safety Margin (Seconds)
      const safetyMarginSec = replenishmentTaktSec - totalCycleTimeSec;
      
      return {
        ...p,
        trolleysPerHour,
        roundupQty,
        loadedTransitSec,
        emptyTransitSec,
        totalCycleTimeSec,
        replenishmentTaktSec,
        safetyMarginSec,
        isSafe: safetyMarginSec > 0,
      };
    });
  }, [parts, activeMode, taktTime, pickingTime, exchangeTime]);

  // Auto run simulator
  useEffect(() => {
    let interval: any = null;
    if (simulating) {
      interval = setInterval(() => {
        setSimTime((prev) => {
          const next = prev + simulationRate;
          if (next >= 480) {
            setSimulating(false);
            return 480;
          }
          return next;
        });
      }, 1000);
    } else {
      if (interval) clearInterval(interval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [simulating, simulationRate]);

  // Scheduled trips generator (8-hour shift, 480 mins)
  const scheduleTrips = useMemo(() => {
    const schedule: {
      id: number;
      timeMin: number;
      timeStr: string;
      parts: {
        partIndex: number;
        partNo: string;
        desc: string;
        store: string;
        poc: string;
        qty: number;
      }[];
      distance: number;
      durationSec: number;
      status: "Completed" | "In-Transit" | "Scheduled";
    }[] = [];

    let tripCounter = 1;
    let currentTime = 0; // minutes
    
    // Initial stocks in trolleys
    let stocks = calculatedParts.map(p => ({
        ...p,
        currentStockTrolleys: p.initialStock,
    }));

    // Simulation for 8 hours (480 mins)
    while (currentTime < 480) {
        let partsNeedingReplenishment = [];
        
        // Check for starvation/low stock
        for (let i = 0; i < stocks.length; i++) {
            let p = stocks[i];
            let consumptionRatePerMin = (p.hourlyPlan / 60) / p.qty;
            let timeToDepletion = p.currentStockTrolleys / consumptionRatePerMin;
            
            // Trigger replenishment if stock will run out in the next 90 mins
            if (timeToDepletion < 90) {
                partsNeedingReplenishment.push({partIndex: i, p});
            }
        }

        if (partsNeedingReplenishment.length > 0) {
            // Group by POC
            let groupedByPOC: Record<string, typeof partsNeedingReplenishment> = {};
            partsNeedingReplenishment.forEach(p => {
                if (!groupedByPOC[p.p.pocPoint]) groupedByPOC[p.p.pocPoint] = [];
                groupedByPOC[p.p.pocPoint].push(p);
            });

            // Pick a POC group
            let pocPoints = Object.keys(groupedByPOC);
            let targetPOC = pocPoints[0]; 
            let tripParts = groupedByPOC[targetPOC].slice(0, 3);
            
            const depMin = Math.round(currentTime);
            const hour = Math.floor(depMin / 60) + 7;
            const min = depMin % 60;
            const timeStr = `${hour.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`;

            schedule.push({
                id: tripCounter++,
                timeMin: depMin,
                timeStr,
                parts: tripParts.map(tp => ({
                    partIndex: tp.partIndex,
                    partNo: tp.p.partNo,
                    desc: tp.p.description,
                    store: tp.p.store,
                    poc: tp.p.pocPoint,
                    qty: tp.p.qty,
                })),
                distance: Math.max(...tripParts.map(tp => tp.p.loadDistance + tp.p.returnDistance)),
                durationSec: Math.max(...tripParts.map(tp => tp.p.totalCycleTimeSec)),
                status: "Scheduled",
            });

            // Update stocks: add 1 trolley for each scheduled part
            tripParts.forEach(tp => {
                stocks[tp.partIndex].currentStockTrolleys += 1;
            });
            
            // Advance time
            currentTime += Math.max(...tripParts.map(tp => tp.p.totalCycleTimeSec)) / 60;
        } else {
            // Advance time
            currentTime += 5;
        }
        
        // Update stock consumption
        stocks.forEach(p => {
             let consumptionRatePerMin = (p.hourlyPlan / 60) / p.qty;
             p.currentStockTrolleys = Math.max(0, p.currentStockTrolleys - (consumptionRatePerMin * 5));
        });
    }

    return schedule
      .sort((a, b) => a.timeMin - b.timeMin)
      .map((trip) => {
        const tripDurationMins = trip.durationSec / 60;
        let status: "Completed" | "In-Transit" | "Scheduled" = "Scheduled";
        if (simTime >= trip.timeMin + tripDurationMins) {
          status = "Completed";
        } else if (simTime >= trip.timeMin) {
          status = "In-Transit";
        }
        return {
          ...trip,
          status,
        };
      });
  }, [calculatedParts, simTime]);

  // Derived live inventory stock tracker
  const liveInventory = useMemo(() => {
    return calculatedParts.map((p, idx) => {
      const initialStockParts = p.initialStock * p.qty;
      const consumptionRatePerMin = p.hourlyPlan / 60;
      const consumedParts = simTime * consumptionRatePerMin;

      // Sum delivered parts from completed trips
      let deliveredParts = 0;
      let deliveredCount = 0;
      scheduleTrips.forEach((t) => {
        if (t.status === "Completed") {
          const matchingPart = t.parts.find(tp => tp.partIndex === idx);
          if (matchingPart) {
            deliveredParts += p.qty; // delivered 1 trolley
            deliveredCount++;
          }
        }
      });

      const currentStockParts = Math.max(0, initialStockParts + deliveredParts - consumedParts);
      const currentStockTrolleys = currentStockParts / p.qty;
      const isLow = currentStockTrolleys < 0.5;
      const isStarved = currentStockParts <= 0 && simTime > 0;

      return {
        ...p,
        currentStockParts,
        currentStockTrolleys,
        consumedParts,
        deliveredParts,
        deliveredCount,
        isLow,
        isStarved,
      };
    });
  }, [calculatedParts, scheduleTrips, simTime]);

  // Check if any station is currently experiencing a starvation stoppage
  const activeStarvationAlert = useMemo(() => {
    return liveInventory.find((inv) => inv.isStarved);
  }, [liveInventory]);

  // Generate SWCT Steps for the selected part
  const swctSteps = useMemo(() => {
    const cp = calculatedParts[selectedPartIndex];
    const loadedTransit = Math.round(cp.loadedTransitSec);
    const emptyTransit = Math.round(cp.emptyTransitSec);

    // Standard work steps matching the barista example but converted to milk run logistics
    const isVehicleTravelAuto = activeMode.id === "jumbo" || activeMode.id === "truck";

    return [
      {
        id: 1,
        desc: "Inventory Check & Verification at POC " + cp.pocPoint,
        hand: 8,
        auto: 0,
        walk: 0,
        type: "hand",
      },
      {
        id: 2,
        desc: `Return Walk/Transit empty from ${cp.pocPoint} to Store ${cp.store}`,
        hand: 0,
        auto: isVehicleTravelAuto ? emptyTransit : 0,
        walk: isVehicleTravelAuto ? 0 : emptyTransit,
        type: isVehicleTravelAuto ? "auto" : "walk",
      },
      {
        id: 3,
        desc: `Acquire and Pick/Load new parts at Store ${cp.store} buffer`,
        hand: pickingTime,
        auto: 0,
        walk: 0,
        type: "hand",
      },
      {
        id: 4,
        desc: `Transit loaded parts from Store ${cp.store} to POC ${cp.pocPoint}`,
        hand: 0,
        auto: isVehicleTravelAuto ? loadedTransit : 0,
        walk: isVehicleTravelAuto ? 0 : loadedTransit,
        type: isVehicleTravelAuto ? "auto" : "walk",
      },
      {
        id: 5,
        desc: `Unload, exchange and secure trolley at POC line-side station`,
        hand: exchangeTime,
        auto: 0,
        walk: 0,
        type: "hand",
      },
      {
        id: 6,
        desc: "Standard Operator Reset / Handover Checklist",
        hand: 4,
        auto: 0,
        walk: 0,
        type: "hand",
      },
    ];
  }, [selectedPartIndex, calculatedParts, activeMode, pickingTime, exchangeTime]);

  // Total times for selected SWCT
  const swctTotals = useMemo(() => {
    let hand = 0;
    let auto = 0;
    let walk = 0;

    swctSteps.forEach((step) => {
      hand += step.hand;
      auto += step.auto;
      walk += step.walk;
    });

    const totalCycle = hand + walk; // Standard definition of cycle time for operator is Hand + Walk
    const activePartData = calculatedParts[selectedPartIndex];
    const replenishmentTakt = Math.round(activePartData.replenishmentTaktSec);
    const isOver = totalCycle > replenishmentTakt;
    const waitTime = isOver ? 0 : replenishmentTakt - totalCycle;

    return {
      hand,
      auto,
      walk,
      totalCycle,
      replenishmentTakt,
      waitTime,
      isOver,
    };
  }, [swctSteps, calculatedParts, selectedPartIndex]);

  // Formatter for military time
  const formatTime = (mins: number) => {
    const h = Math.floor(mins / 60) + 7;
    const m = mins % 60;
    const period = h >= 12 ? "PM" : "AM";
    const displayHour = h > 12 ? h - 12 : h;
    return `${displayHour.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")} ${period}`;
  };

  return (
    <div className="bg-slate-50 min-h-screen text-slate-800 font-sans pb-12 print:bg-white print:pb-0" id="tripsheet-generator-container">
      
      {/* PROCESS 2 ISOLATION BANNER & WORKFLOW HEADER */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-slate-950 border-b border-amber-800/50 px-4 py-6 md:px-8 text-white shadow-xl print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 text-xs font-mono font-bold uppercase tracking-wider">
              <Route className="w-3.5 h-3.5 text-amber-400" />
              PROCESS 2 DEDICATED INPUT FILE FORMAT: MATERIAL FLOW &amp; TRIP SHEET SCHEDULE
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-3">
              Process 2 Material Flow, Route Distance &amp; Trip Sheet Workspace
            </h1>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              This workspace and file format are <strong>strictly dedicated to material replenishment logistics from Stores to Station POCs</strong>. Configure travel speeds, customer takt times, hourly production plans, trip frequencies, and generate Standard Work Combination Tables (SWCT) &amp; Shift Trip Sheets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".xlsx, .xls, .csv"
              className="hidden"
            />
            {/* Upload Process 2 Excel */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-amber-600 hover:bg-amber-500 text-slate-950 font-mono font-black text-xs px-4 py-2.5 rounded-xl uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-amber-600/30 transition-all cursor-pointer"
              title="Upload Process 2 Trip Sheet Excel / CSV file"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Process 2 Excel</span>
            </button>

            {/* Download Process 2 Excel Template */}
            <button
              onClick={downloadTemplate}
              className="bg-blue-600 hover:bg-blue-500 text-white font-mono font-bold text-xs px-4 py-2.5 rounded-xl uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
              title="Download Process 2 Trip Sheet Template (.xlsx)"
            >
              <FileDown className="w-4 h-4" />
              <span>Download Process 2 Template (.xlsx)</span>
            </button>

            {/* Download CSV Template */}
            <button
              onClick={downloadCSVTemplate}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono font-bold text-xs px-3.5 py-2.5 rounded-xl uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
              title="Download Process 2 CSV Format (.csv)"
            >
              <Download className="w-4 h-4 text-slate-400" />
              <span>CSV</span>
            </button>

            {/* Reset Process 2 Default Data */}
            <button
              onClick={loadProcess2DefaultData}
              className="bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-900/60 font-mono font-bold text-xs px-3.5 py-2.5 rounded-xl uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
              title="Load Standard Process 2 Material Replenishment Dataset"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              <span>Reset Standard Data</span>
            </button>
          </div>
        </div>

        {/* Action secondary row */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-4 border-t border-slate-800 font-mono text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
            <span>Active Parts in Route: <strong>{parts.length} Components</strong></span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={downloadTripSheet}
              className="bg-emerald-700 hover:bg-emerald-600 text-white px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export TripSheet (.xlsx)</span>
            </button>
            <button
              onClick={downloadPDF}
              className="bg-rose-700 hover:bg-rose-600 text-white px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all text-xs"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Export SWCT PDF</span>
            </button>
            <button
              onClick={() => window.print()}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-3.5 py-1.5 rounded-lg font-bold flex items-center gap-1.5 transition-all text-xs border border-slate-700"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Sheet</span>
            </button>
          </div>
        </div>
      </div>



        {/* WORKSPACE CONFIGURATION TOOLBAR */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-4 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Truck className="w-3.5 h-3.5 text-blue-600" />
              Mode of Transfer (Carrier)
            </label>
            <select
              value={selectedModeId}
              onChange={(e) => setSelectedModeId(e.target.value)}
              className="w-full text-xs font-medium border border-slate-300 rounded-lg p-2 bg-white text-slate-700 focus:ring-1 focus:ring-blue-500 focus:outline-none"
            >
              {TRANSFER_MODES.map((mode) => (
                <option key={mode.id} value={mode.id}>
                  {mode.name} (L: {mode.loadSpeed}m/s | E: {mode.emptySpeed}m/s)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5 text-blue-600" />
              Customer Takt Time (Sec)
            </label>
            <input
              type="number"
              step="0.1"
              value={taktTime}
              onChange={(e) => setTaktTime(Math.max(1, parseFloat(e.target.value) || 27.4))}
              className="w-full text-xs font-mono font-bold border border-slate-300 rounded-lg p-2 bg-white text-slate-700 focus:ring-1 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              Picking / Loading Time (Sec)
            </label>
            <input
              type="number"
              value={pickingTime}
              onChange={(e) => setPickingTime(Math.max(0, parseInt(e.target.value) || 0))}
              className="w-full text-xs font-mono font-bold border border-slate-300 rounded-lg p-2 bg-white text-slate-700 focus:ring-1 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <RotateCcw className="w-3.5 h-3.5 text-blue-600" />
              Line Exchange Time (Sec)
            </label>
            <input
              type="number"
              value={exchangeTime}
              onChange={(e) => setExchangeTime(Math.max(0, parseInt(e.target.value) || 0))}
              className="w-full text-xs font-mono font-bold border border-slate-300 rounded-lg p-2 bg-white text-slate-700 focus:ring-1 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* TAB NAVIGATION FOR SUB VIEWS */}
        <div className="flex border-b border-slate-200 mt-5 gap-2">
          <button
            onClick={() => setCurrentViewTab("swct")}
            className={`px-4 py-2 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 ${
              currentViewTab === "swct"
                ? "border-blue-600 text-blue-600 font-black"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Interactive SWCT Graph</span>
          </button>

          <button
            onClick={() => setCurrentViewTab("tripsheet")}
            className={`px-4 py-2 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 ${
              currentViewTab === "tripsheet"
                ? "border-blue-600 text-blue-600 font-black"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Shift Trip Sheet & Simulator</span>
          </button>

          <button
            onClick={() => setCurrentViewTab("database")}
            className={`px-4 py-2 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-1.5 ${
              currentViewTab === "database"
                ? "border-blue-600 text-blue-600 font-black"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Part Parameters Database</span>
          </button>
        </div>

      {/* RENDER VIEWPORTS */}
      <div className="p-4 md:p-6 max-w-7xl mx-auto w-full">
        
        {/* VIEWPORT 1: KAIZUMI STANDARD SWCT */}
        {currentViewTab === "swct" && (
          <div className="flex flex-col gap-6 animate-fadeIn">
            {/* PART SELECTOR BAR (HIDDEN ON PRINT) */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
                <span className="text-xs font-black text-slate-700 uppercase tracking-wider">Select active Part Model for study:</span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto max-w-full pb-1">
                {parts.map((p, idx) => (
                  <button
                    key={`${p.partNo}-${idx}`}
                    onClick={() => setSelectedPartIndex(idx)}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all shrink-0 font-mono ${
                      selectedPartIndex === idx
                        ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {p.partNo} ({p.description})
                  </button>
                ))}
              </div>
            </div>

            {/* SWCT FORM & VISUAL TABLE */}
            <div className="bg-white border border-slate-300 rounded-2xl shadow-md p-6 max-w-[1100px] mx-auto w-full font-sans print:border-0 print:shadow-none print:p-0">
              
              {/* PRINT ONLY HEADER */}
              <div className="hidden print:block mb-4 text-center border-b border-slate-300 pb-2">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 uppercase">
                  Standardized Work Combination Table (SWCT)
                </h1>
                <p className="text-[10px] text-slate-500 font-mono">
                  Cycle analysis mapped against safety threshold limits
                </p>
              </div>

              {/* Kaizumi Header */}
              <div className="bg-blue-600 text-white p-3.5 flex items-center justify-between border-b-4 border-slate-900 rounded-t-lg print:bg-blue-600">
                <div className="flex items-center gap-3">
                  <div className="bg-white p-1 rounded-lg shadow-sm w-9 h-9 flex items-center justify-center">
                    <Clock className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h2 className="text-sm font-black uppercase tracking-tight text-white leading-none">
                      Standardized Work Combination Table
                    </h2>
                    <p className="text-[9px] opacity-80 font-mono mt-1">
                      Replenishment Cycle vs Takt Time Analysis
                    </p>
                  </div>
                </div>
                <div className="text-right font-mono text-[9px] opacity-90">
                  <div className="font-bold">STUDY ID: L-MLK-0{selectedPartIndex + 1}</div>
                  <div className="mt-0.5">kaizumi.com</div>
                </div>
              </div>

              {/* Kaizumi Metadata Fields */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-0 border-x border-b border-slate-200 text-[10px] font-mono bg-slate-50">
                <div className="p-2.5 border-r border-slate-200 flex flex-col justify-between gap-1">
                  <span className="text-[8px] text-slate-400 uppercase">Part Number:</span>
                  <strong className="text-slate-800 text-xs font-bold leading-none">{selectedPart.partNo}</strong>
                </div>
                <div className="p-2.5 border-r border-slate-200 flex flex-col justify-between gap-1">
                  <span className="text-[8px] text-slate-400 uppercase">Description:</span>
                  <strong className="text-slate-800 text-[11px] font-bold leading-none truncate" title={selectedPart.description}>
                    {selectedPart.description}
                  </strong>
                </div>
                <div className="p-2.5 border-r border-slate-200 flex flex-col justify-between gap-1">
                  <span className="text-[8px] text-slate-400 uppercase">Active Carrier:</span>
                  <strong className="text-slate-800 text-xs font-bold leading-none">{activeMode.name}</strong>
                </div>
                <div className="p-2.5 flex flex-col justify-between gap-1">
                  <span className="text-[8px] text-slate-400 uppercase">Replenishment Takt (RT):</span>
                  <strong className="text-purple-700 text-xs font-bold leading-none font-mono">
                    {swctTotals.replenishmentTakt} seconds ({(swctTotals.replenishmentTakt / 60).toFixed(1)} mins)
                  </strong>
                </div>
              </div>

              {/* Form details section */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-0 border-x border-b border-slate-200 text-[10px] font-mono">
                <div className="p-2 border-r border-slate-200 flex items-center gap-1.5">
                  <span className="text-slate-400">Date:</span>
                  <input
                    type="text"
                    value={swctDate}
                    onChange={(e) => setSwctDate(e.target.value)}
                    className="border-0 p-0 m-0 w-full focus:ring-0 focus:outline-none bg-transparent font-bold text-slate-700 text-[10px]"
                  />
                </div>
                <div className="p-2 border-r border-slate-200 flex items-center gap-1.5">
                  <span className="text-slate-400">Area:</span>
                  <input
                    type="text"
                    value={swctArea}
                    onChange={(e) => setSwctArea(e.target.value)}
                    className="border-0 p-0 m-0 w-full focus:ring-0 focus:outline-none bg-transparent font-bold text-slate-700 text-[10px]"
                  />
                </div>
                <div className="p-2 flex items-center gap-1.5">
                  <span className="text-slate-400">Req. Units/Shift:</span>
                  <input
                    type="number"
                    value={swctUnitsPerShift}
                    onChange={(e) => setSwctUnitsPerShift(parseInt(e.target.value) || 1000)}
                    className="border-0 p-0 m-0 w-full focus:ring-0 focus:outline-none bg-transparent font-bold text-slate-700 text-[10px]"
                  />
                </div>
              </div>

              {/* MAIN LAYOUT: STEPS (LEFT) + SVG TIMELINE GRAPH (RIGHT) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 border-x border-b border-slate-300">
                
                {/* LEFT COLUMN: ELEMENTS TABLE (4.5 / 12) */}
                <div className="lg:col-span-5 flex flex-col border-r border-slate-200">
                  <div className="display:grid grid-cols-12 gap-0 bg-slate-900 text-white text-[9px] font-mono font-bold tracking-wider uppercase py-2 px-3 border-b border-slate-300 flex">
                    <div className="w-[15px] shrink-0 text-slate-400">#</div>
                    <div className="flex-1 min-w-0 pr-2">Work Element Description</div>
                    <div className="w-[30px] text-center shrink-0">Hnd</div>
                    <div className="w-[30px] text-center shrink-0">Aut</div>
                    <div className="w-[30px] text-center shrink-0">Wlk</div>
                  </div>

                  <div className="flex-1 divide-y divide-slate-100 min-h-[300px]">
                    {swctSteps.map((step, sidx) => (
                      <div
                        key={step.id}
                        className="p-3 text-[10px] font-mono flex items-center leading-relaxed hover:bg-slate-50/50"
                      >
                        <span className="w-[15px] text-slate-400 font-bold shrink-0">{sidx + 1}</span>
                        <div className="flex-1 min-w-0 pr-2">
                          <span className="text-slate-800 font-bold block truncate" title={step.desc}>
                            {step.desc}
                          </span>
                        </div>
                        <span className="w-[30px] text-center text-slate-900 font-bold shrink-0">
                          {step.hand || "—"}
                        </span>
                        <span className="w-[30px] text-center text-rose-600 font-bold shrink-0">
                          {step.auto || "—"}
                        </span>
                        <span className="w-[30px] text-center text-emerald-600 font-bold shrink-0">
                          {step.walk || "—"}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Totals Summary */}
                  <div className="bg-slate-100 p-3 border-t border-slate-200 font-mono text-[10px] flex items-center justify-between">
                    <strong className="text-slate-800 font-black">Operator Totals (s):</strong>
                    <div className="flex gap-4 font-bold">
                      <span>H: <strong className="text-slate-900">{swctTotals.hand}</strong></span>
                      <span>A: <strong className="text-rose-600">{swctTotals.auto}</strong></span>
                      <span>W: <strong className="text-emerald-600">{swctTotals.walk}</strong></span>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: DETAILED SVG GRAPH (7.5 / 12) */}
                <div className="lg:col-span-7 overflow-x-auto bg-white p-3 flex flex-col justify-between select-none">
                  <div className="text-[8px] text-slate-400 uppercase tracking-wider font-mono font-bold mb-2">
                    Visual Process Gantt-Study Timeline (Sec)
                  </div>

                  <div className="relative w-full flex justify-center">
                    {/* Dynamic SVG graph rendering */}
                    <svg width="100%" height="320" viewBox="0 0 600 320" className="w-full">
                      {/* Grid Lines & Labels */}
                      {Array.from({ length: 13 }).map((_, gidx) => {
                        const secValue = gidx * 30; // 0, 30, 60, ... to 360 seconds
                        const xPos = 40 + (secValue / 360) * 520;
                        const isMain = secValue % 60 === 0;

                        return (
                          <g key={secValue}>
                            <line
                              x1={xPos}
                              y1={20}
                              x2={xPos}
                              y2={250}
                              stroke={isMain ? "#cbd5e1" : "#f1f5f9"}
                              strokeWidth={isMain ? 1.2 : 0.8}
                              strokeDasharray={isMain ? "" : "2,2"}
                            />
                            <text
                              x={xPos}
                              y={268}
                              textAnchor="middle"
                              className="text-[8px] fill-slate-400 font-mono font-black"
                            >
                              {secValue}s
                            </text>
                          </g>
                        );
                      })}

                      {/* Legend info in chart */}
                      <g transform="translate(420, 295)" className="font-mono text-[8px] font-bold">
                        <line x1="0" y1="0" x2="15" y2="0" stroke="#1e293b" strokeWidth="2.5" />
                        <text x="20" y="3" fill="#1e293b">Hand</text>
                        
                        <line x1="60" y1="0" x2="75" y2="0" stroke="#e11d48" strokeWidth="2.5" strokeDasharray="3,3" />
                        <text x="80" y="3" fill="#e11d48">Auto</text>
                        
                        <path d="M 120 -2 Q 123 2, 126 -2 T 132 -2" fill="none" stroke="#10b981" strokeWidth="2" />
                        <text x="137" y="3" fill="#10b981">Walk</text>
                      </g>

                      {/* Render Work steps as Gantt bars */}
                      {(() => {
                        let currentAccumulatedTimeSec = 0;
                        return swctSteps.map((step, sidx) => {
                          const yPos = 35 + sidx * 35;
                          const stepTime = step.hand + step.auto + step.walk;
                          const startX = 40 + (currentAccumulatedTimeSec / 360) * 520;
                          const width = (stepTime / 360) * 520;
                          
                          currentAccumulatedTimeSec += stepTime;

                          return (
                            <g key={step.id}>
                              {/* Step row label */}
                              <text x="12" y={yPos + 5} className="text-[9px] fill-slate-500 font-mono font-bold">
                                E{step.id}
                              </text>

                              {/* Gantt line visualization */}
                              {step.type === "hand" && (
                                <g>
                                  <line
                                    x1={startX}
                                    y1={yPos}
                                    x2={startX + width}
                                    y2={yPos}
                                    stroke="#1e293b"
                                    strokeWidth="4"
                                    strokeLinecap="round"
                                  />
                                  <circle cx={startX} cy={yPos} r="2.5" fill="#1e293b" />
                                  <circle cx={startX + width} cy={yPos} r="2.5" fill="#1e293b" />
                                </g>
                              )}

                              {step.type === "auto" && (
                                <g>
                                  <line
                                    x1={startX}
                                    y1={yPos}
                                    x2={startX + width}
                                    y2={yPos}
                                    stroke="#e11d48"
                                    strokeWidth="3.5"
                                    strokeDasharray="4,3"
                                    strokeLinecap="round"
                                  />
                                  <circle cx={startX} cy={yPos} r="2" fill="#e11d48" />
                                  <circle cx={startX + width} cy={yPos} r="2" fill="#e11d48" />
                                </g>
                              )}

                              {step.type === "walk" && (
                                <g>
                                  {/* Wave bezier walk visualization */}
                                  <path
                                    d={`M ${startX} ${yPos} Q ${startX + width / 4} ${yPos + 4}, ${startX + width / 2} ${yPos} T ${startX + width} ${yPos}`}
                                    fill="none"
                                    stroke="#10b981"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                  />
                                  <circle cx={startX} cy={yPos} r="2" fill="#10b981" />
                                  <circle cx={startX + width} cy={yPos} r="2" fill="#10b981" />
                                </g>
                              )}

                              {/* Value label tooltip */}
                              {width > 12 && (
                                <text
                                  x={startX + width / 2}
                                  y={yPos - 6}
                                  textAnchor="middle"
                                  className="text-[8px] fill-slate-500 font-mono font-bold"
                                >
                                  {stepTime}s
                                </text>
                              )}
                            </g>
                          );
                        });
                      })()}

                      {/* Red line representing Takt Time limit */}
                      {(() => {
                        const replTakt = swctTotals.replenishmentTakt;
                        const taktX = 40 + (replTakt / 360) * 520;
                        if (taktX > 560) return null; // off-chart

                        return (
                          <g>
                            <line
                              x1={taktX}
                              y1={10}
                              x2={taktX}
                              y2={250}
                              stroke="#be123c"
                              strokeWidth="3"
                            />
                            <rect
                              x={taktX - 25}
                              y={5}
                              width="50"
                              height="14"
                              rx="3"
                              fill="#be123c"
                            />
                            <text
                              x={taktX}
                              y={15}
                              textAnchor="middle"
                              className="text-[7.5px] fill-white font-mono font-black"
                            >
                              RT {replTakt}s
                            </text>
                          </g>
                        );
                      })()}
                    </svg>
                  </div>
                </div>

              </div>

              {/* STATS ROW CARDS */}
              <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mt-6">
                <div className="border-l-4 border-slate-900 bg-slate-50 p-3 rounded-r-xl">
                  <span className="text-[8px] text-slate-400 font-mono uppercase block">Manual Pick</span>
                  <strong className="text-slate-900 text-lg font-mono font-black">{pickingTime}s</strong>
                </div>

                <div className="border-l-4 border-blue-600 bg-slate-50 p-3 rounded-r-xl">
                  <span className="text-[8px] text-slate-400 font-mono uppercase block">Loaded Travel</span>
                  <strong className="text-slate-900 text-lg font-mono font-black">
                    {Math.round(selectedPart.loadDistance / activeMode.loadSpeed)}s
                  </strong>
                </div>

                <div className="border-l-4 border-emerald-500 bg-slate-50 p-3 rounded-r-xl">
                  <span className="text-[8px] text-slate-400 font-mono uppercase block">Exchange</span>
                  <strong className="text-slate-900 text-lg font-mono font-black">{exchangeTime}s</strong>
                </div>

                <div className="border-l-4 border-teal-500 bg-slate-50 p-3 rounded-r-xl">
                  <span className="text-[8px] text-slate-400 font-mono uppercase block">Return Run</span>
                  <strong className="text-slate-900 text-lg font-mono font-black">
                    {Math.round(selectedPart.returnDistance / activeMode.emptySpeed)}s
                  </strong>
                </div>

                <div className="border-l-4 border-purple-600 bg-slate-50 p-3 rounded-r-xl">
                  <span className="text-[8px] text-slate-400 font-mono uppercase block">Total Cycle (CT)</span>
                  <strong className="text-slate-900 text-lg font-mono font-black">
                    {Math.round(swctTotals.totalCycle)}s
                  </strong>
                </div>

                <div className={`border-l-4 p-3 rounded-r-xl ${
                  swctTotals.isOver ? "border-rose-600 bg-rose-50/45 text-rose-950" : "border-emerald-600 bg-slate-50"
                }`}>
                  <span className="text-[8px] text-slate-400 font-mono uppercase block">vs Takt Margin</span>
                  <strong className="text-lg font-mono font-black">
                    {swctTotals.isOver ? "OVER STAGE" : `${Math.round(swctTotals.waitTime)}s Safe`}
                  </strong>
                </div>
              </div>

              {/* Starvation safety alert if cycle time is dangerous */}
              {swctTotals.isOver && (
                <div className="mt-4 bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800 flex items-start gap-2 animate-pulse">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold">CRITICAL BOTTLE-NECK RISK:</strong> Cycle time ({Math.round(swctTotals.totalCycle)}s) is higher than Replenishment Takt ({swctTotals.replenishmentTakt}s). The operator cannot return in time before line stocks are depleted. Carry more trolleys per tour or use a faster transfer mode!
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

        {/* VIEWPORT 2: SHIFT TRIP SHEET & LIVE SIMULATOR */}
        {currentViewTab === "tripsheet" && (
          <div className="flex flex-col gap-6 animate-fadeIn">
            {/* CONTROL BAR WITH SIMULATION TELEMETRY */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="flex flex-col lg:flex-row gap-6 items-stretch lg:items-center justify-between">
                
                {/* Simulated clock block */}
                <div className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 px-5 py-4 flex flex-col justify-center items-center shadow-md font-mono relative shrink-0 min-w-[200px]">
                  <span className="absolute top-1 text-[8px] text-slate-400 uppercase tracking-widest font-black">
                    Shift Master Clock
                  </span>
                  <div className="text-3xl font-black tracking-wider text-amber-400 mt-1">
                    {formatTime(simTime)}
                  </div>
                  <div className="text-[10px] text-slate-300 mt-1">
                    Elapsed: <strong>{simTime} mins</strong> / 480 mins
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1 mt-3 overflow-hidden">
                    <div className="bg-amber-400 h-full" style={{ width: `${(simTime / 480) * 100}%` }} />
                  </div>
                </div>

                <div className="flex-1">
                  <h3 className="text-sm font-black text-slate-900 uppercase">
                    Operator Dispatch Telemetry Simulator
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Verify material replenishments across an 8-hour shift. Observe how staging buffer capacities fluctuate based on production rates and operator run cycle times.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 mt-4">
                    <button
                      onClick={() => setSimulating(!simulating)}
                      className={`px-4 py-2 rounded-lg font-black text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-xs ${
                        simulating
                          ? "bg-amber-500 text-white hover:bg-amber-600 animate-pulse"
                          : "bg-blue-600 text-white hover:bg-blue-700"
                      }`}
                    >
                      {simulating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{simulating ? "Pause Simulation" : "Start Shift"}</span>
                    </button>

                    <button
                      onClick={() => {
                        setSimulating(false);
                        setSimTime(0);
                      }}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg font-bold text-xs flex items-center gap-1.5 border border-slate-200 transition-all shadow-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Shift</span>
                    </button>

                    <div className="flex items-center gap-1.5 ml-3 font-mono text-xs">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Warp Speed:</span>
                      <select
                        value={simulationRate}
                        onChange={(e) => setSimulationRate(parseInt(e.target.value))}
                        className="px-2 py-1 border border-slate-300 rounded bg-white text-slate-700 focus:outline-none"
                      >
                        <option value={1}>1 min/tick</option>
                        <option value={5}>5 mins/tick</option>
                        <option value={10}>10 mins/tick</option>
                        <option value={20}>20 mins/tick</option>
                        <option value={40}>40 mins/tick</option>
                      </select>
                    </div>
                  </div>
                </div>

              </div>

              {/* MASTER LINE ALARM WARNING */}
              {activeStarvationAlert && (
                <div className="mt-5 bg-rose-50 border-2 border-rose-200 text-rose-800 p-4 rounded-xl flex items-start gap-3.5 animate-bounce">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-black uppercase text-rose-900 text-xs">
                      🚨 CRITICAL ASSEMBLY LINE STOPPAGE DETECTED!
                    </h4>
                    <p className="text-xs mt-1">
                      Line stock for Part <strong className="font-mono">{activeStarvationAlert.partNo}</strong> at station <strong className="font-mono">{activeStarvationAlert.pocPoint}</strong> is completely depleted at <strong className="font-mono">{formatTime(simTime)}</strong>! Assembly line has stopped due to parts starvation.
                    </p>
                    <span className="block mt-2 text-[10px] text-slate-600">
                      💡 <strong>Action Required:</strong> Choose a faster vehicle, optimize transit times, or increase initial POC staging trolley stock.
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* LIVE LINE SIDE BUFFER STATUS CARDS */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Gauge className="w-5 h-5 text-blue-600" />
                <h3 className="text-xs font-black uppercase text-slate-700 tracking-wider">
                  Live Line-Side Station Staging Buffers
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {liveInventory.map((item) => {
                  const maxCapacityParts = item.qty * 3; // cap indicator
                  const fillPct = Math.min(100, (item.currentStockParts / maxCapacityParts) * 100);

                  let indicatorColor = "bg-emerald-500";
                  let borderCardClass = "border-slate-200 hover:border-slate-300";
                  let badgeText = "Secure Buffer";
                  let badgeColor = "bg-emerald-100 text-emerald-800 border-emerald-200";

                  if (item.isStarved) {
                    indicatorColor = "bg-rose-600 animate-pulse";
                    borderCardClass = "border-rose-400 ring-2 ring-rose-300 bg-rose-50/20";
                    badgeText = "LINE STARVED";
                    badgeColor = "bg-rose-200 text-rose-800 border-rose-300 animate-pulse";
                  } else if (item.isLow) {
                    indicatorColor = "bg-amber-500";
                    borderCardClass = "border-amber-300 bg-amber-50/10";
                    badgeText = "Low Stock";
                    badgeColor = "bg-amber-100 text-amber-800 border-amber-200";
                  }

                  return (
                    <div
                      key={item.partNo}
                      className={`bg-white border rounded-2xl p-4 shadow-xs transition-all flex flex-col justify-between ${borderCardClass}`}
                    >
                      <div>
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-xs font-black text-slate-900 font-mono block">
                              {item.partNo}
                            </span>
                            <span className="text-[9px] text-slate-400 font-mono">
                              {item.description}
                            </span>
                          </div>
                          <span className={`text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${badgeColor}`}>
                            {badgeText}
                          </span>
                        </div>

                        <div className="mt-4 text-[10px] text-slate-500 font-mono space-y-1">
                          <div>POC: <strong className="text-slate-800 font-bold">{item.pocPoint}</strong></div>
                          <div>Store: <strong className="text-slate-800 font-bold">{item.store}</strong></div>
                        </div>
                      </div>

                      <div className="mt-5">
                        <div className="flex justify-between text-xs font-mono mb-1 text-slate-700">
                          <span>Staging Stock:</span>
                          <span className="font-bold">{Math.round(item.currentStockParts)} pcs</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                          <div className={`h-full transition-all duration-300 ${indicatorColor}`} style={{ width: `${fillPct}%` }} />
                        </div>
                        
                        <div className="grid grid-cols-2 gap-1 text-[9px] text-slate-400 font-mono mt-2.5 pt-2 border-t border-slate-100">
                          <div>Delivered: <strong className="text-slate-700">{item.deliveredCount} trolleys</strong></div>
                          <div className="text-right">Consumed: <strong className="text-slate-700">{Math.round(item.consumedParts)} pcs</strong></div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* FULL TIMETABLE TRIP LEDGER */}
            <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
                <div className="flex items-center gap-1.5">
                  <CheckSquare className="w-5 h-5 text-blue-600" />
                  <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider">
                    8-Hour Operator Shift Dispatch Log
                  </h3>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  Chronologically sorted milk-runs
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={downloadTripSheet}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] px-2 py-1 rounded font-bold transition-all"
                  >
                    Excel
                  </button>
                  <button
                    onClick={downloadPDF}
                    className="bg-red-600 hover:bg-red-700 text-white text-[10px] px-2 py-1 rounded font-bold transition-all"
                  >
                    PDF
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto max-h-[500px] border border-slate-200 rounded-lg">
                {Object.entries(
                  scheduleTrips.reduce((acc, trip) => {
                    const firstPartIndex = trip.parts[0]?.partIndex;
                    const operator = (firstPartIndex !== undefined && parts[firstPartIndex]) 
                      ? parts[firstPartIndex].operatorId 
                      : "OP001";
                    if (!acc[operator]) acc[operator] = [];
                    acc[operator].push(trip);
                    return acc;
                  }, {} as Record<string, typeof scheduleTrips>)
                ).map(([operator, tripsList]) => {
                  const trips = tripsList as typeof scheduleTrips;
                  return (
                  <div key={operator} className="mb-6">
                    <div className="bg-blue-50 px-4 py-2 font-black text-blue-900 uppercase text-xs border-b border-blue-100 flex justify-between items-center">
                      <span>Operator: {operator}</span>
                      <span className="text-[10px] text-blue-600 font-bold normal-case">
                        {trips.length} Active Runs
                      </span>
                    </div>
                    <table className="w-full text-xs font-mono border-collapse text-slate-700">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                          <th className="p-2 border">Order</th>
                          <th className="p-2 border">Operation</th>
                          <th className="p-2 border">Pick Time (s)</th>
                          <th className="p-2 border">Consum. (s)</th>
                          <th className="p-2 border">Empty (s)</th>
                          <th className="p-2 border">Transport (s)</th>
                          {Array.from({ length: 16 }, (_, i) => (
                            <th key={i} className="p-1 border text-center">{(i + 1) * 5}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {trips.map((t, index) => {
                          const globalIndex = scheduleTrips.findIndex(gt => gt.id === t.id);
                          return (
                            <tr key={t.id} className="border-b bg-white hover:bg-slate-50/40">
                              <td className="p-2 border text-center">{globalIndex !== -1 ? globalIndex + 1 : index + 1}</td>
                              <td className="p-2 border font-bold text-slate-800">
                                  {t.parts.map(p => p.partNo).join(' + ')}
                              </td>
                              <td className="p-2 border text-center">{pickingTime}</td>
                              <td className="p-2 border text-center">{(t.durationSec).toFixed(0)}</td>
                              <td className="p-2 border text-center">{exchangeTime}</td>
                              <td className="p-2 border text-center">{Math.round(t.distance / 0.72)}</td>
                              {Array.from({ length: 16 }, (_, i) => (
                                  <td key={i} className="p-1 border text-center h-6">
                                      {i === globalIndex && <div className="h-2 bg-yellow-400 w-full animate-pulse" />}
                                  </td>
                              ))}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })}
              </div>
            </div>

          </div>
        )}

        {/* VIEWPORT 3: PARTS DATABASE */}
        {currentViewTab === "database" && (
          <div className="bg-white border border-slate-300 rounded-2xl p-6 shadow-sm animate-fadeIn">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3 mb-4">
              <Layers className="w-5 h-5 text-blue-600" />
              <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider">
                Full Parts Staging Parameters Database (8h Plan)
              </h3>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs font-mono border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                    <th className="p-2.5 text-center">S.NO</th>
                    <th className="p-2.5 text-center">MODE</th>
                    <th className="p-2.5 text-center">MODEL</th>
                    <th className="p-2.5 text-left">PART NO</th>
                    <th className="p-2.5 text-left">DESCRIPTION</th>
                    <th className="p-2.5 text-center">QTY/TROLLEY</th>
                    <th className="p-2.5 text-center">PACKING</th>
                    <th className="p-2.5 text-center">STORE</th>
                    <th className="p-2.5 text-center">POC POINT</th>
                    <th className="p-2.5 text-right">SHIFT PLAN</th>
                    <th className="p-2.5 text-right">HOURLY PLAN</th>
                    <th className="p-2.5 text-right">REQ/HOUR</th>
                    <th className="p-2.5 text-right">ROUND QTY</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {calculatedParts.map((p, idx) => (
                    <tr key={`${p.partNo}-${idx}`} className="hover:bg-slate-50/50">
                      <td className="p-2.5 text-center text-slate-400 font-bold">{p.sNo}</td>
                      <td className="p-2.5 text-center">
                        <span className="bg-slate-100 text-slate-700 text-[10px] px-1.5 py-0.5 rounded font-bold">
                          {p.jumboManual}
                        </span>
                      </td>
                      <td className="p-2.5 text-center font-bold text-slate-500">{p.modelNo}</td>
                      <td className="p-2.5 text-left font-bold text-blue-600">{p.partNo}</td>
                      <td className="p-2.5 text-left font-bold text-slate-800">{p.description}</td>
                      <td className="p-2.5 text-center font-bold text-slate-700">{p.qty}</td>
                      <td className="p-2.5 text-center">
                        <button
                          onClick={() => {
                            setPackingOptimizerPartIndex(idx);
                            setPackingOptimizerModalOpen(true);
                          }}
                          className="bg-blue-100 hover:bg-blue-200 text-blue-700 text-[10px] px-2 py-1 rounded font-bold transition-all"
                        >
                          Optimize
                        </button>
                      </td>
                      <td className="p-2.5 text-center font-bold text-slate-600">{p.store}</td>
                      <td className="p-2.5 text-center font-bold text-slate-600">{p.pocPoint}</td>
                      <td className="p-2.5 text-right font-bold text-slate-700">{p.shiftPlan}</td>
                      <td className="p-2.5 text-right font-bold text-slate-700">{p.hourlyPlan}</td>
                      <td className="p-2.5 text-right text-slate-500">{p.trolleysPerHour.toFixed(2)}</td>
                      <td className="p-2.5 text-right font-bold text-blue-700 bg-blue-50/30">{p.roundupQty}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      {/* PACKING OPTIMIZER MODAL */}
      {packingOptimizerModalOpen && packingOptimizerPartIndex !== null && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-slate-900 p-4 flex justify-between items-center text-white">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-sm tracking-wide uppercase">3D Bin Stacking & Packing Optimizer</h3>
              </div>
              <button 
                onClick={() => setPackingOptimizerModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 flex-1">
              {/* INPUTS */}
              <div className="space-y-6">
                <div>
                  <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-3">Trolley Internal Dimensions (mm)</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold block mb-1">Length</label>
                      <input type="number" value={trolleyDim.l} onChange={(e) => setTrolleyDim({...trolleyDim, l: Number(e.target.value)})} className="w-full border border-slate-300 rounded p-2 text-xs font-mono" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold block mb-1">Width</label>
                      <input type="number" value={trolleyDim.w} onChange={(e) => setTrolleyDim({...trolleyDim, w: Number(e.target.value)})} className="w-full border border-slate-300 rounded p-2 text-xs font-mono" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold block mb-1">Height</label>
                      <input type="number" value={trolleyDim.h} onChange={(e) => setTrolleyDim({...trolleyDim, h: Number(e.target.value)})} className="w-full border border-slate-300 rounded p-2 text-xs font-mono" />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-3">Single Bin Dimensions (mm)</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold block mb-1">Length</label>
                      <input type="number" value={binDim.l} onChange={(e) => setBinDim({...binDim, l: Number(e.target.value)})} className="w-full border border-slate-300 rounded p-2 text-xs font-mono" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold block mb-1">Width</label>
                      <input type="number" value={binDim.w} onChange={(e) => setBinDim({...binDim, w: Number(e.target.value)})} className="w-full border border-slate-300 rounded p-2 text-xs font-mono" />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold block mb-1">Height</label>
                      <input type="number" value={binDim.h} onChange={(e) => setBinDim({...binDim, h: Number(e.target.value)})} className="w-full border border-slate-300 rounded p-2 text-xs font-mono" />
                    </div>
                  </div>
                </div>
              </div>

              {/* CALCULATION & VISUALIZATION */}
              {(() => {
                const fitL = Math.max(0, Math.floor(trolleyDim.l / (binDim.l || 1)));
                const fitW = Math.max(0, Math.floor(trolleyDim.w / (binDim.w || 1)));
                const fitH = Math.max(0, Math.floor(trolleyDim.h / (binDim.h || 1)));
                const totalBins = fitL * fitW * fitH;

                return (
                  <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between">
                    <div>
                      <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider mb-4 border-b border-slate-100 pb-2">Stacking Configuration</h4>
                      
                      <div className="space-y-3 font-mono text-xs">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Bins along Length:</span>
                          <strong className="text-slate-900 bg-slate-100 px-2 py-0.5 rounded">{fitL}</strong>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Bins along Width:</span>
                          <strong className="text-slate-900 bg-slate-100 px-2 py-0.5 rounded">{fitW}</strong>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Stacking Height (Tiers):</span>
                          <strong className="text-slate-900 bg-slate-100 px-2 py-0.5 rounded">{fitH}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-200">
                      <div className="flex justify-between items-end">
                        <div>
                          <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Total Capacity (QTY)</span>
                          <div className="text-3xl font-black text-blue-600 font-mono leading-none">{totalBins}</div>
                        </div>
                        <button
                          onClick={() => {
                            if (totalBins > 0) {
                              const newParts = [...parts];
                              newParts[packingOptimizerPartIndex].qty = totalBins;
                              setParts(newParts);
                              setPackingOptimizerModalOpen(false);
                            }
                          }}
                          disabled={totalBins === 0}
                          className="bg-slate-900 hover:bg-black text-white px-5 py-2.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50"
                        >
                          Apply to Part
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
