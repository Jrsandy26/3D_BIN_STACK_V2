import React, { useState, useMemo, useEffect, useRef } from "react";
import { Bin, PlacedBin, PartData } from "../types";
import { SCREENSHOT_DEMO_DATA } from "../data/screenshotDemo";
import { PROCESS_2_DEFAULT_TRIPS } from "../data/process2TripSheetData";
import * as XLSX from "xlsx";
import { apiService } from "../services/apiService";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  LineChart,
  Line
} from "recharts";
import {
  Route,
  MapPin,
  Truck,
  TrendingUp,
  Activity,
  Sliders,
  Settings,
  Search,
  ArrowRight,
  Sparkles,
  Layers,
  ChevronDown,
  Info,
  Zap,
  Clock,
  Gauge,
  Navigation,
  AlertTriangle,
  RefreshCw,
  HelpCircle,
  Play,
  Pause,
  RotateCcw,
  FileText,
  Download,
  FileDown,
  Upload,
  CheckSquare,
  Printer
} from "lucide-react";

interface DistanceCalculatorProps {
  bins: Bin[];
  placedBins: PlacedBin[];
  parts?: PartData[];
  setParts?: React.Dispatch<React.SetStateAction<PartData[]>>;
  onValidationError?: (err: { code: string; message: string }) => void;
}

// Pre-defined vehicle profiles
interface VehicleProfile {
  id: string;
  name: string;
  capacity: number; // in bins
  speed: number; // meters per second
  energyCost: "Low" | "Medium" | "High";
  laborFactor: number; // index of operator focus required
  icon: string;
}

const VEHICLE_PROFILES: VehicleProfile[] = [
  { id: "tugger", name: "AGV Automated Tugger", capacity: 8, speed: 2.2, energyCost: "Low", laborFactor: 0.1, icon: "⚡" },
  { id: "tow_tugger", name: "Electric Tow Tugger", capacity: 6, speed: 2.8, energyCost: "Medium", laborFactor: 1.0, icon: "🚜" },
  { id: "forklift", name: "Heavy Forklift", capacity: 4, speed: 2.0, energyCost: "High", laborFactor: 1.0, icon: "🏗️" },
  { id: "hand_trolley", name: "Manual Hand Trolley", capacity: 2, speed: 1.2, energyCost: "Low", laborFactor: 2.0, icon: "🛒" }
];

// Frame-synchronized high-fidelity count up animator
function AnimatedCounter({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [current, setCurrent] = useState(0);
  
  useEffect(() => {
    let startTimestamp: number | null = null;
    const duration = 1200; // 1.2 seconds duration
    
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      setCurrent(progress * value);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        setCurrent(value);
      }
    };
    
    window.requestAnimationFrame(step);
  }, [value]);
  
  return <>{current.toFixed(decimals)}</>;
}

export default function DistanceCalculator({ 
  bins, 
  placedBins,
  parts: propParts,
  setParts: propSetParts,
  onValidationError
}: DistanceCalculatorProps) {
  const [localParts, setLocalParts] = useState<PartData[]>([]);
  const parts = propParts !== undefined ? propParts : localParts;
  const setParts = propSetParts !== undefined ? propSetParts : setLocalParts;

  // Use active bins from optimizer, or fallback to parsed SCREENSHOT_DEMO_DATA if empty
  const activeBins: Bin[] = useMemo(() => {
    if (parts && parts.length > 0) {
      return parts.map((p, idx) => ({
        id: `process2-bin-${idx}-${p.partNo}`,
        partNumber: p.partNo,
        partName: p.description,
        length: 0.6,
        breadth: 0.4,
        height: 0.3,
        binTrolley: p.binTrolley,
        packQty: p.qty,
        planQty: p.shiftPlan,
        noOfUsages: p.usages,
        noBinPerHour: p.hourlyPlan / p.qty,
        roundupQty: Math.max(1, Math.round(p.hourlyPlan / p.qty)),
        store: p.store,
        pocPoint: p.pocPoint,
        distance: p.loadDistance,
        color: "#f59e0b",
        stackable: true,
        maxStackCount: 4,
        jumboManual: p.jumboManual,
        modelNo: p.modelNo,
        shiftPlan: p.shiftPlan,
        hourlyPlan: p.hourlyPlan,
        tripsSequence: p.tripsPerSeq,
        loadDistance: p.loadDistance,
        returnDistance: p.returnDistance,
        initialStock: p.initialStock
      } as Bin));
    }
    if (bins && bins.length > 0) {
      return bins;
    }
    // Parse demo data into standard Bin interface
    return SCREENSHOT_DEMO_DATA.map((row: any, idx) => {
      const planQty = parseFloat(row["Shift plan (8 Hrs)"] ?? row["Plan Qty"]) || 1000;
      const packQty = parseInt(row["QTY"]) || 60;
      const hourlyPlan = parseFloat(row["Hourly plan"]) || 130;
      const loadDistance = parseFloat(row["LOAD MOVING Distance /trip (M) (Store to POC)"]) || 194;
      const returnDistance = parseFloat(row["Return Distance /trip (M) (POC to Stores)"]) || 194;
      const initialStock = parseFloat(row["Initial POC trolley stock"]) || 0;
      const tripsSequence = parseInt(row["(a) No of Trips/sequence"]) || 1;
      const jumboManual = String(row["Jumbo / Manual"] || "Jumbo");

      const calculatedBinsPerHour = hourlyPlan / packQty;
      const calculatedRoundup = Math.round(calculatedBinsPerHour);
      
      const noBinPerHourVal = row["No of trolley required per hour"] ?? row["No Bin per hour"] ?? calculatedBinsPerHour;
      const roundupQtyVal = row["Round Of QTY"] ?? row["Roundup qty"] ?? calculatedRoundup;

      return {
        id: `demo-calc-bin-${idx}-${row["PART NO"]}`,
        partNumber: String(row["PART NO"] || ""),
        partName: String(row["Description"] || "Unnamed Part"),
        length: parseFloat(row["Length(m)"]) || 0.6,
        breadth: parseFloat(row["Breath(m)"]) || 0.4,
        height: parseFloat(row["Height (m)"]) || 0.3,
        binTrolley: String(row["Bin/trolley"] || "Trolley"),
        packQty,
        planQty,
        noOfUsages: parseFloat(row["No of Usages"]) || 1,
        noBinPerHour: parseFloat((parseFloat(noBinPerHourVal) || calculatedBinsPerHour).toFixed(6)),
        roundupQty: Math.max(1, parseInt(String(roundupQtyVal)) || calculatedRoundup),
        store: String(row["STORE"] || "E 03,04").trim(),
        pocPoint: String(row["POC Point"] || "PL-03").trim(),
        distance: loadDistance,
        color: "#3b82f6",
        stackable: true,
        maxStackCount: 4,
        jumboManual,
        modelNo: String(row["Model No"] || "I Qube"),
        shiftPlan: planQty,
        hourlyPlan,
        tripsSequence,
        loadDistance,
        returnDistance,
        initialStock
      } as Bin;
    });
  }, [bins]);

  // Setup state for active tab/filters
  const [subTab, setSubTab] = useState<"route" | "swct" | "trips">("route");
  const [simulating, setSimulating] = useState<boolean>(false);
  const [simTime, setSimTime] = useState<number>(0); // 0 to 480 minutes
  const [simulationRate, setSimulationRate] = useState<number>(10);

  // Progressive Optimization Live State Engine
  const [optJobId, setOptJobId] = useState<string | null>(null);
  const [optProgress, setOptProgress] = useState<number | null>(null);
  const [optStatus, setOptStatus] = useState<string>("");
  const [optSteps, setOptSteps] = useState<string[]>([]);
  const [optCurrentStepIndex, setOptCurrentStepIndex] = useState<number>(0);
  const [optResults, setOptResults] = useState<any>(null);
  const [isOptimizingJob, setIsOptimizingJob] = useState<boolean>(false);

  const triggerProgressiveOptimization = async () => {
    try {
      setIsOptimizingJob(true);
      setOptResults(null);
      setOptProgress(0);
      setOptStatus("Initializing connection with secure optimization server...");
      setOptSteps([
        "Connecting to cloud optimization nodes...",
        "Pending queue allocation...",
      ]);
      setOptCurrentStepIndex(0);
      
      const startRes = await apiService.startOptimizationJob({
        vehicleId: selectedVehicle,
        binsCount: kpis.totalBinsRequiredShift || 12
      });
      
      setOptJobId(startRes.jobId);
      setOptStatus(startRes.initialStatus);

      // Poll server progress every 350ms
      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await apiService.getJobStatus(startRes.jobId);
          setOptProgress(statusRes.progress);
          setOptStatus(statusRes.status);
          setOptSteps(statusRes.steps);
          setOptCurrentStepIndex(statusRes.currentStepIndex);
          
          if (statusRes.progress >= 100) {
            clearInterval(pollInterval);
            setOptResults(statusRes.results);
            setIsOptimizingJob(false);
          }
        } catch (err) {
          clearInterval(pollInterval);
          setIsOptimizingJob(false);
          setOptStatus("Connection interrupted during live server polling.");
        }
      }, 350);

    } catch (err: any) {
      setIsOptimizingJob(false);
      setOptStatus(err?.message || "Failed to start server-side optimization run.");
    }
  };

  useEffect(() => {
    let timer: any;
    if (simulating) {
      timer = setInterval(() => {
        setSimTime((prev) => {
          if (prev >= 480) {
            setSimulating(false);
            return 480;
          }
          return prev + 1;
        });
      }, 1000 / simulationRate);
    }
    return () => clearInterval(timer);
  }, [simulating, simulationRate]);

  const [selectedVehicle, setSelectedVehicle] = useState<string>("tow_tugger");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedStoreZone, setSelectedStoreZone] = useState<string>("All");
  const [selectedLineLocation, setSelectedLineLocation] = useState<string>("All");
  const [customDistanceMap, setCustomDistanceMap] = useState<Record<string, number>>({});
  const [editingDistanceKey, setEditingDistanceKey] = useState<string | null>(null);
  const [tempDistanceVal, setTempDistanceVal] = useState<string>("");
  const [activeRouteHover, setActiveRouteHover] = useState<{ store: string; line: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const dataUrl = evt.target?.result as string;
        const fileBase64 = dataUrl.split(",")[1];

        // 1. Call decoupled server-side validation API via Service Layer
        const validationResult = await apiService.validateExcel({
          fileBase64,
          fileName: file.name,
        });

        if (!validationResult.valid) {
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
          alert("No data found in sheet.");
        }
      } catch (err) {
        console.error("Upload error:", err);
        setParts([]);
        alert("Failed to parse the file. Please ensure it is a valid Excel/CSV spreadsheet.");
      }
    };
    reader.readAsDataURL(file);
  };

  // Derive active vehicle profile
  const vehicle = useMemo(() => {
    return VEHICLE_PROFILES.find((v) => v.id === selectedVehicle) || VEHICLE_PROFILES[1];
  }, [selectedVehicle]);

  // Extract unique zones/locations for filtering
  const storeZones = useMemo(() => {
    const zones = new Set<string>();
    activeBins.forEach((b) => {
      if (b.store) {
        // e.g. "FAA 12" -> "FAA"
        const prefix = b.store.split(" ")[0] || b.store;
        zones.add(prefix);
      }
    });
    return ["All", ...Array.from(zones)];
  }, [activeBins]);

  const lineLocations = useMemo(() => {
    const lines = new Set<string>();
    activeBins.forEach((b) => {
      if (b.pocPoint) {
        lines.add(b.pocPoint);
      }
    });
    return ["All", ...Array.from(lines)];
  }, [activeBins]);

  // Compute logistics routing rows with trip calculations
  const routeData = useMemo(() => {
    return activeBins.map((bin) => {
      // Use customized distance if available, otherwise original bin distance, fallback to 250
      const routeKey = `${bin.store}→${bin.pocPoint}`;
      const distance = customDistanceMap[routeKey] !== undefined ? customDistanceMap[routeKey] : (bin.distance || 250);
      
      const binsPerHour = bin.noBinPerHour || 1.2;
      const tripsPerHour = binsPerHour / vehicle.capacity;
      const roundupQty = bin.roundupQty || 1;
      const planQty = bin.planQty || 120;
      
      // Shift-wise (8 hour shift)
      const binsPerShift = binsPerHour * 8;
      const tripsPerShift = Math.ceil(binsPerShift / vehicle.capacity);
      
      // Daily (24 hours - 3 shifts)
      const binsPerDay = binsPerHour * 24;
      const tripsPerDay = Math.ceil(binsPerDay / vehicle.capacity);

      // Travel time (in seconds) per roundtrip: distance is to & from (roundtrip)
      const travelTimeSec = distance / vehicle.speed;
      const dailyTravelTimeHrs = (tripsPerDay * travelTimeSec) / 3600;

      return {
        ...bin,
        distance,
        binsPerHour,
        tripsPerHour,
        roundupQty,
        planQty,
        binsPerShift,
        tripsPerShift,
        binsPerDay,
        tripsPerDay,
        travelTimeSec,
        dailyTravelTimeHrs,
        routeKey
      };
    });
  }, [activeBins, vehicle, customDistanceMap]);

  // Filtered route data for UI view
  const filteredRoutes = useMemo(() => {
    return routeData.filter((r) => {
      const matchSearch =
        r.partNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.partName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.store || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.pocPoint || "").toLowerCase().includes(searchTerm.toLowerCase());

      const matchStore = selectedStoreZone === "All" || (r.store && r.store.startsWith(selectedStoreZone));
      const matchLine = selectedLineLocation === "All" || r.pocPoint === selectedLineLocation;

      return matchSearch && matchStore && matchLine;
    });
  }, [routeData, searchTerm, selectedStoreZone, selectedLineLocation]);

  // Key performance indicators (KPIs)
  const kpis = useMemo(() => {
    let totalDistTravelledDay = 0; // meters per day
    let totalTripsHour = 0;
    let totalTripsShift = 0;
    let totalBinsShift = 0;
    let totalBinsDay = 0;
    let highFrequencyRoutesCount = 0;
    let totalActiveParts = routeData.length;
    let totalLaborHrsDay = 0;

    const uniqueRoutes = new Set<string>();

    routeData.forEach((r) => {
      totalDistTravelledDay += r.distance * r.tripsPerDay;
      totalTripsHour += r.tripsPerHour;
      totalTripsShift += r.tripsPerShift;
      totalBinsShift += r.binsPerShift;
      totalBinsDay += r.binsPerDay;
      totalLaborHrsDay += r.dailyTravelTimeHrs * vehicle.laborFactor;

      uniqueRoutes.add(r.routeKey);
      if (r.tripsPerHour >= 0.25) { // Threshold for high frequency: e.g. at least once every 4 hours per part
        highFrequencyRoutesCount++;
      }
    });

    // Material Movement Efficiency Score (0-100)
    // Higher capacity vehicle + packed bins per trip yields higher scores.
    const averageUtilization = totalBinsDay > 0 ? (totalBinsDay / (totalTripsHour * 24 * vehicle.capacity)) * 100 : 100;
    const efficiencyScore = Math.min(100, Math.max(30, Math.round(averageUtilization * 0.7 + (100 - (totalDistTravelledDay / 100000)) * 0.3)));

    return {
      totalDistanceKmDay: parseFloat((totalDistTravelledDay / 1000).toFixed(1)),
      totalTripsHour: parseFloat(totalTripsHour.toFixed(2)),
      totalTripsShift: Math.ceil(totalTripsShift),
      totalBinsRequiredShift: Math.ceil(totalBinsShift),
      highFrequencyRoutes: highFrequencyRoutesCount,
      uniqueRoutesCount: uniqueRoutes.size,
      activeParts: totalActiveParts,
      laborHoursDay: parseFloat(totalLaborHrsDay.toFixed(1)),
      efficiencyScore
    };
  }, [routeData, vehicle]);

  // Hourly movement timeline data (24-hour cycle)
  const hourlyMovementTimeline = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => i);
    return hours.map((hour) => {
      let totalBins = 0;
      let totalTrips = 0;
      
      routeData.forEach((r) => {
        // Distribute bin requirements with slight realistic hourly waves (peak times: start of shift, lunch transition)
        const waveFactor = 1.0 + 0.25 * Math.sin((hour * Math.PI) / 4); 
        const binsThisHour = r.binsPerHour * waveFactor;
        totalBins += binsThisHour;
        totalTrips += binsThisHour / vehicle.capacity;
      });

      return {
        time: `${String(hour).padStart(2, "0")}:00`,
        "Bins Required": parseFloat(totalBins.toFixed(1)),
        "Trips Needed": parseFloat(totalTrips.toFixed(1))
      };
    });
  }, [routeData, vehicle]);

  // Store-Zone Distance Matrix
  const distanceMatrix = useMemo(() => {
    // Extract unique base stores (FAA, FAB, FAC, FAD) and unique line locations (PL-18, PL-19, etc.)
    const stores = Array.from(new Set(activeBins.map((b) => b.store.split(" ")[0]).filter(Boolean)));
    const lines = Array.from(new Set(activeBins.map((b) => b.pocPoint).filter(Boolean)));

    return {
      stores,
      lines,
      grid: stores.map((store) => {
        return {
          store,
          ...lines.reduce((acc, line) => {
            // Find matched bins for distance
            const matched = activeBins.find((b) => b.store.startsWith(store) && b.pocPoint === line);
            const routeKey = `${store}→${line}`;
            const dist = customDistanceMap[routeKey] !== undefined 
              ? customDistanceMap[routeKey] 
              : (matched ? matched.distance || 250 : 250);
            
            acc[line] = dist;
            return acc;
          }, {} as Record<string, number>)
        };
      })
    };
  }, [activeBins, customDistanceMap]);

  // Quantity vs Planned Quantity Chart Data
  const qtyVsPlanData = useMemo(() => {
    return filteredRoutes.slice(0, 15).map((r) => ({
      partNo: r.partNumber,
      "Planned Qty": r.planQty,
      "Round-Up Qty": r.packQty * r.roundupQty,
      name: r.partName.length > 15 ? r.partName.slice(0, 15) + "..." : r.partName
    }));
  }, [filteredRoutes]);

  // Container Type analysis (Bin, Carton, Cover, Trolley)
  const containerTypeData = useMemo(() => {
    const types: Record<string, { name: string; value: number }> = {};
    activeBins.forEach((b) => {
      const type = (b.binTrolley || "Bin").trim();
      const normType = type.toLowerCase().includes("cart") ? "Carton" : type;
      if (!types[normType]) {
        types[normType] = { name: normType, value: 0 };
      }
      types[normType].value += b.roundupQty || 1;
    });
    return Object.values(types);
  }, [activeBins]);

  // Color Palette for Pie Chart
  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4", "#ef4444"];

  // Top 10 Longest Routes
  const longestRoutesData = useMemo(() => {
    const uniqueRoutes = new Map<string, { route: string; distance: number; part: string }>();
    routeData.forEach((r) => {
      const label = `${r.store} → ${r.pocPoint}`;
      if (!uniqueRoutes.has(label)) {
        uniqueRoutes.set(label, { route: label, distance: r.distance, part: r.partNumber });
      }
    });
    return Array.from(uniqueRoutes.values())
      .sort((a, b) => b.distance - a.distance)
      .slice(0, 10);
  }, [routeData]);

  // Top 10 Highest Movement Parts
  const highestMovementParts = useMemo(() => {
    return [...routeData]
      .sort((a, b) => b.binsPerHour - a.binsPerHour)
      .slice(0, 10)
      .map((r) => ({
        part: r.partNumber,
        "Bins / Hour": r.binsPerHour,
        desc: r.partName
      }));
  }, [routeData]);

  // Handle direct inline distance editing
  const startEditingDistance = (routeKey: string, currentVal: number) => {
    setEditingDistanceKey(routeKey);
    setTempDistanceVal(String(currentVal));
  };

  const saveDistance = (routeKey: string) => {
    const val = parseFloat(tempDistanceVal);
    if (!isNaN(val) && val > 0) {
      setCustomDistanceMap((prev) => ({
        ...prev,
        [routeKey]: val
      }));
    }
    setEditingDistanceKey(null);
  };

  const renderSWCTView = () => {
    // Standardized Work Combination Table (SWCT)
    const speed = vehicle.speed; // meters per second
    
    // Takt Time is 27.4 seconds
    const TAKT_TIME = 27.4; 

    return (
      <div className="bg-white border border-slate-200 rounded-xl p-4 md:p-6 shadow-xs animate-fadeIn text-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4 mb-4">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              Standardized Work Combination Table (SWCT) — Micro Analysis
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Lean delivery time-studies mapped against customer takt time (<strong>{TAKT_TIME}s</strong> per vehicle). Cycle times should be lower than Replenishment Takt to prevent line stockouts.
            </p>
          </div>
          <div className="bg-blue-50 border border-blue-200 text-blue-800 text-xs px-3 py-2 rounded-lg font-mono shrink-0">
            <strong>Active Carrier:</strong> {vehicle.name} ({vehicle.speed} m/s)
          </div>
        </div>

        {/* SWCT Summary Legend */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 bg-slate-50 p-3 rounded-lg border border-slate-150 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 bg-red-500 rounded" />
            <div>
              <span className="font-bold block text-slate-700">Manual Time (80s)</span>
              <span className="text-[10px] text-slate-500">Pick (40s) + Exchange (40s)</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 bg-blue-500 rounded" />
            <div>
              <span className="font-bold block text-slate-700">Transit Loaded</span>
              <span className="text-[10px] text-slate-500">Store → POC at {speed} m/s</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 bg-emerald-500 rounded" />
            <div>
              <span className="font-bold block text-slate-700">Transit Empty</span>
              <span className="text-[10px] text-slate-500">POC → Store at {speed} m/s</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 bg-purple-200 border-l-2 border-dashed border-purple-600 rounded" />
            <div>
              <span className="font-bold block text-slate-700">Replenishment Takt</span>
              <span className="text-[10px] text-slate-500">Trolley Qty × {TAKT_TIME}s</span>
            </div>
          </div>
        </div>

        {/* Detailed Micro-SWCT Table */}
        <div className="overflow-x-auto mb-8">
          <table className="w-full text-xs font-mono border-collapse border border-slate-200">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <th className="p-2 border-r border-slate-200 text-left">PART / MODEL</th>
                <th className="p-2 border-r border-slate-200 text-center">ROUTE</th>
                <th className="p-2 border-r border-slate-200 text-right">QTY/TROLLEY</th>
                <th className="p-2 border-r border-slate-200 text-right">MANUAL TIME</th>
                <th className="p-2 border-r border-slate-200 text-right">TRANSIT TIME</th>
                <th className="p-2 border-r border-slate-200 text-right">TOTAL CYC. (CT)</th>
                <th className="p-2 border-r border-slate-200 text-right">REPL. TAKT (RT)</th>
                <th className="p-2 border-r border-slate-200 text-right">SAFETY MARGIN</th>
                <th className="p-2 text-center">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {routeData.map((r, idx) => {
                const manualLoad = 40;
                const manualExchange = 40;
                const totalManual = manualLoad + manualExchange;
                
                const transitLoadedSec = parseFloat(((r.loadDistance || r.distance || 194) / speed).toFixed(1));
                const transitReturnSec = parseFloat(((r.returnDistance || r.distance || 194) / speed).toFixed(1));
                const totalTransit = transitLoadedSec + transitReturnSec;
                const totalCycleTime = totalManual + totalTransit;
                
                const replTakt = parseFloat(((r.packQty || 60) * TAKT_TIME).toFixed(1));
                const safetyMargin = replTakt - totalCycleTime;
                const isSafe = safetyMargin > 0;
                
                const maxVal = Math.max(replTakt, totalCycleTime);
                const manualPct = (totalManual / maxVal) * 100;
                const transitLoadedPct = (transitLoadedSec / maxVal) * 100;
                const transitReturnPct = (transitReturnSec / maxVal) * 100;
                const replTaktPct = (replTakt / maxVal) * 100;

                return (
                  <React.Fragment key={`swct-row-${r.id}-${idx}`}>
                    <tr className="border-b border-slate-200 hover:bg-slate-50/50">
                      <td className="p-2 border-r border-slate-200">
                        <div className="font-bold text-slate-900">{r.partNumber}</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[150px]" title={r.partName}>{r.partName}</div>
                        <div className="text-[10px] font-bold text-blue-600">{r.modelNo || "I Qube"}</div>
                      </td>
                      <td className="p-2 border-r border-slate-200 text-center">
                        <div className="text-[10px] bg-slate-100 px-1 py-0.5 rounded font-black">{r.store} → {r.pocPoint}</div>
                        <div className="text-[9px] text-slate-500">L: {r.loadDistance || r.distance}m / R: {r.returnDistance || r.distance}m</div>
                      </td>
                      <td className="p-2 border-r border-slate-200 text-right font-bold text-slate-700">
                        {r.packQty}
                      </td>
                      <td className="p-2 border-r border-slate-200 text-right text-slate-600">
                        {totalManual}s
                      </td>
                      <td className="p-2 border-r border-slate-200 text-right text-slate-600">
                        {totalTransit.toFixed(1)}s
                      </td>
                      <td className="p-2 border-r border-slate-200 text-right font-black text-slate-900">
                        {totalCycleTime.toFixed(1)}s
                      </td>
                      <td className="p-2 border-r border-slate-200 text-right font-bold text-purple-700">
                        {replTakt.toFixed(1)}s
                      </td>
                      <td className={`p-2 border-r border-slate-200 text-right font-bold ${isSafe ? "text-emerald-600" : "text-rose-600"}`}>
                        {safetyMargin.toFixed(1)}s
                      </td>
                      <td className="p-2 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide inline-block ${
                          isSafe ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800 animate-pulse"
                        }`}>
                          {isSafe ? "Safe" : "DANGER"}
                        </span>
                      </td>
                    </tr>
                    
                    <tr className="border-b border-slate-200 bg-slate-50/30">
                      <td colSpan={9} className="p-2">
                        <div className="flex flex-col gap-1 px-2 py-1">
                          <div className="flex justify-between text-[9px] text-slate-400 font-mono">
                            <span>0s (Start)</span>
                            <span>Cycle: {totalCycleTime.toFixed(1)}s</span>
                            <span>Takt Limit: {replTakt.toFixed(1)}s</span>
                          </div>
                          <div className="relative w-full h-5 bg-slate-200 rounded overflow-hidden flex shadow-inner">
                            <div 
                              className="h-full bg-red-500 flex items-center justify-center text-[9px] text-white font-bold transition-all"
                              style={{ width: `${manualPct}%` }}
                              title={`Manual Handling: ${totalManual}s (Pick 40s + Exchange 40s)`}
                            >
                              {manualPct > 10 ? "Manual 80s" : "M"}
                            </div>
                            <div 
                              className="h-full bg-blue-500 flex items-center justify-center text-[9px] text-white font-bold border-l border-blue-600/20 transition-all"
                              style={{ width: `${transitLoadedPct}%` }}
                              title={`Transit Loaded: ${transitLoadedSec}s`}
                            >
                              {transitLoadedPct > 10 ? `Loaded ${transitLoadedSec}s` : "L"}
                            </div>
                            <div 
                              className="h-full bg-emerald-500 flex items-center justify-center text-[9px] text-white font-bold border-l border-emerald-600/20 transition-all"
                              style={{ width: `${transitReturnPct}%` }}
                              title={`Transit Return: ${transitReturnSec}s`}
                            >
                              {transitReturnPct > 10 ? `Return ${transitReturnSec}s` : "R"}
                            </div>
                            <div 
                              className="absolute top-0 bottom-0 border-l-2 border-dashed border-purple-600 pointer-events-none z-10"
                              style={{ left: `${replTaktPct}%` }}
                              title={`Replenishment Takt Limit: ${replTakt}s`}
                            />
                          </div>
                          {!isSafe && (
                            <div className="text-[10px] text-red-600 font-bold flex items-center gap-1 mt-0.5">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>Stoppage Risk: Part consumption rate exceeds roundtrip delivery time! Carry multiple containers per tour to buffer.</span>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2 mb-3">
            <Zap className="w-4 h-4 text-amber-600" />
            <h4 className="text-xs font-black uppercase text-slate-900 tracking-wider">Consolidated Milk-Run Sequence Tour Analysis</h4>
          </div>
          <p className="text-xs text-slate-600 mb-4">
            In standard plant Lean work design, operators do not run back-and-forth for single parts. They run a <strong>Consolidated Tour Sequence</strong> to optimize carrier loading capacity. Below is the Lean consolidation layout for the two active sequences.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-150 p-3.5 rounded-lg shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                <span className="bg-blue-100 text-blue-800 text-[10px] font-black uppercase px-2 py-0.5 rounded tracking-wider font-mono">Sequence Tour 1</span>
                <span className="text-[10px] font-bold text-slate-500 font-mono">Rows: 1, 2, 3</span>
              </div>
              <ul className="text-xs space-y-2 text-slate-700 font-mono">
                <li className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                  <span>Items Carried:</span>
                  <span className="font-bold text-slate-950 text-[10px]">KE090530, K6100890, KE121500</span>
                </li>
                <li className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                  <span>Adjacent Warehouses:</span>
                  <span className="font-bold text-blue-700 text-[10px]">E 03,04 | E 05,06 | E 07,09</span>
                </li>
                <li className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                  <span>Composite Distance:</span>
                  <span className="font-bold text-slate-900">278m (Max physical routing)</span>
                </li>
                <li className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                  <span>Consolidated Manual Time:</span>
                  <span className="font-bold text-red-600">240 seconds</span>
                </li>
                <li className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                  <span>Consolidated Transit Time:</span>
                  <span className="font-bold text-emerald-600">{(278 * 2 / speed).toFixed(1)} seconds</span>
                </li>
                <li className="flex justify-between font-bold text-slate-900 text-sm border-t border-slate-100 pt-1.5 mt-2">
                  <span>Total Tour Cycle Time (CT):</span>
                  <span className="text-blue-600">{(240 + (278 * 2 / speed)).toFixed(1)}s</span>
                </li>
                <li className="flex justify-between text-xs text-purple-700 font-bold mt-1">
                  <span>Min Replenishment Takt (RT):</span>
                  <span>1644s (27.4 mins)</span>
                </li>
                <li className="flex justify-between text-[11px] text-emerald-600 font-black mt-2 bg-emerald-50 px-2 py-1 rounded">
                  <span>Status: Highly Safe Margin</span>
                  <span>+{(1644 - (240 + (278 * 2 / speed))).toFixed(1)}s</span>
                </li>
              </ul>
            </div>

            <div className="bg-white border border-slate-150 p-3.5 rounded-lg shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                <span className="bg-purple-100 text-purple-800 text-[10px] font-black uppercase px-2 py-0.5 rounded tracking-wider font-mono">Sequence Tour 2</span>
                <span className="text-[10px] font-bold text-slate-500 font-mono">Rows: 4, 5</span>
              </div>
              <ul className="text-xs space-y-2 text-slate-700 font-mono">
                <li className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                  <span>Items Carried:</span>
                  <span className="font-bold text-slate-950 text-[10px]">KE090530, K6100890 (Jumbo)</span>
                </li>
                <li className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                  <span>Adjacent Warehouses:</span>
                  <span className="font-bold text-blue-700 text-[10px]">E 10-17 | B 15,16</span>
                </li>
                <li className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                  <span>Composite Distance:</span>
                  <span className="font-bold text-slate-900">204m (Max physical routing)</span>
                </li>
                <li className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                  <span>Consolidated Manual Time:</span>
                  <span className="font-bold text-red-600">160 seconds</span>
                </li>
                <li className="flex justify-between border-b border-dashed border-slate-100 pb-1">
                  <span>Consolidated Transit Time:</span>
                  <span className="font-bold text-emerald-600">{(204 * 2 / speed).toFixed(1)} seconds</span>
                </li>
                <li className="flex justify-between font-bold text-slate-900 text-sm border-t border-slate-100 pt-1.5 mt-2">
                  <span>Total Tour Cycle Time (CT):</span>
                  <span className="text-blue-600">{(160 + (204 * 2 / speed)).toFixed(1)}s</span>
                </li>
                <li className="flex justify-between text-xs text-purple-700 font-bold mt-1">
                  <span>Min Replenishment Takt (RT):</span>
                  <span>164.4s (2.7 mins)</span>
                </li>
                <li className="flex justify-between text-[11px] text-rose-600 font-black mt-2 bg-rose-50 px-2 py-1 rounded">
                  <span>Status: Carrier Expansion Required</span>
                  <span>-{((160 + (204 * 2 / speed)) - 164.4).toFixed(1)}s Over</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTripSheetView = () => {
    const TAKT_TIME = 27.4;
    
    const trips = scheduleTrips;

    // Derived Live inventory status calculation
    const inventoryData = derivedInventory;

    const formattedSimTime = formatMinutes(simTime);

    return (
      <div className="bg-white border border-slate-200 rounded-xl p-4 md:p-6 shadow-xs animate-fadeIn text-slate-800 font-sans">
        <div className="flex flex-col xl:flex-row gap-6 border-b border-slate-200 pb-5 mb-6">
          <div className="xl:w-2/3">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              Standardized Shift Trip Sheet & Milk-Run Sequencer
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Verify operator dispatches across an <strong>8-hour shift (07:00 AM - 03:00 PM)</strong>. Run the real-time simulation to analyze how line-side stocks deplete and replenish based on the selected vehicle and replenishment triggers.
            </p>

            <div className="flex items-center gap-3 mt-4 flex-wrap">
              <button
                onClick={() => setSimulating(!simulating)}
                className={`px-4 py-2 rounded-lg font-black text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-xs ${
                  simulating 
                    ? "bg-amber-500 text-white hover:bg-amber-600 animate-pulse" 
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                {simulating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{simulating ? "Pause Sim" : "Start Sim"}</span>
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

              <div className="flex items-center gap-1.5 ml-4">
                <span className="text-[10px] font-bold text-slate-400 uppercase font-mono">Speed:</span>
                <select
                  value={simulationRate}
                  onChange={(e) => setSimulationRate(parseInt(e.target.value))}
                  className="px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white text-slate-700 font-mono focus:outline-none"
                >
                  <option value={1}>1x (1m/sec)</option>
                  <option value={5}>5x (5m/sec)</option>
                  <option value={10}>10x (10m/sec)</option>
                  <option value={20}>20x (20m/sec)</option>
                  <option value={50}>50x (50m/sec)</option>
                </select>
              </div>

              <button
                onClick={() => window.print()}
                className="ml-auto bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all"
                title="Print Trip Sheet"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Print Tour Sheet</span>
              </button>
            </div>
          </div>

          <div className="xl:w-1/3 bg-slate-900 rounded-xl p-4 border border-slate-800 relative flex flex-col justify-center items-center shadow-md text-slate-100 font-mono">
            <div className="absolute top-2 left-3 text-[8px] uppercase tracking-widest text-slate-400 font-bold">
              Shift Telemetry Master Clock
            </div>
            <div className="text-2xl font-black tracking-wider text-amber-400 mt-2 mb-1">
              {formattedSimTime}
            </div>
            <div className="text-[10px] text-slate-300">
              Elapsed: <strong className="text-white">{simTime} mins</strong> / 480 mins
            </div>
            
            <div className="w-full bg-slate-800 rounded-full h-1.5 mt-3 overflow-hidden border border-slate-700/50">
              <div 
                className="bg-amber-400 h-full transition-all duration-300" 
                style={{ width: `${(simTime / 480) * 100}%` }}
              />
            </div>

            <div className="mt-3 flex items-center gap-2">
              {stoppageInfo.active ? (
                <span className="bg-red-500/20 text-red-400 border border-red-500/40 text-[9px] font-bold px-2 py-0.5 rounded animate-pulse">
                  ⚠️ LINE STOPPED: {stoppageInfo.partNumber}
                </span>
              ) : simulating ? (
                <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[9px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  SIMULATION ACTIVE
                </span>
              ) : (
                <span className="bg-slate-800 text-slate-400 text-[9px] font-bold px-2 py-0.5 rounded">
                  SIMULATION PAUSED
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex items-center gap-1.5 mb-3">
            <Gauge className="w-4 h-4 text-blue-600" />
            <h4 className="text-xs font-black uppercase text-slate-900 tracking-wider">
              Live Line-side Inventory Level (Staging Stock Buffer)
            </h4>
          </div>

          {stoppageInfo.active && (
            <div className="bg-rose-50 border border-rose-200 rounded-lg p-3.5 mb-4 text-xs text-rose-800 flex items-start gap-2.5 animate-bounce">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-black uppercase text-rose-900">🚨 CRITICAL PRODUCTION STOPPAGE DETECTED!</strong>
                Line-side buffer for Part <strong className="font-mono">{stoppageInfo.partNumber}</strong> at Station <strong className="font-mono">{stoppageInfo.pocPoint}</strong> has dropped to 0! The assembly line is starved of materials. 
                <span className="block mt-1 text-slate-600">
                  💡 <strong>Action Recommendation:</strong> Carry more than the rounded requirement, increase starting initial stock, or choose a faster transport vehicle profile (e.g. Electric Tow Tugger).
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {inventoryData.map((inv) => {
              const stockPct = Math.min(100, (inv.currentStockParts / (inv.initialTrolleys * inv.packQty || inv.packQty)) * 100);
              
              let barColor = "bg-emerald-500";
              let cardBorder = "border-slate-200";
              let labelBg = "bg-emerald-100 text-emerald-800";
              if (inv.isDepleted) {
                barColor = "bg-rose-500 animate-pulse";
                cardBorder = "border-rose-400 ring-1 ring-rose-300 bg-rose-50/20";
                labelBg = "bg-rose-100 text-rose-800 animate-pulse";
              } else if (inv.isLow) {
                barColor = "bg-amber-500";
                cardBorder = "border-amber-300 bg-amber-50/10";
                labelBg = "bg-amber-100 text-amber-800";
              }

              return (
                <div key={`live-inv-${inv.id}`} className={`bg-white border rounded-xl p-3 shadow-xs flex flex-col justify-between transition-all ${cardBorder}`}>
                  <div>
                    <div className="flex items-center justify-between text-slate-500 mb-1">
                      <span className="text-xs font-black text-slate-900 font-mono">{inv.partNumber}</span>
                      <span className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${labelBg}`}>
                        {inv.isDepleted ? "Out of Stock" : inv.isLow ? "Low Stock" : "Buffer Safe"}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">{inv.modelNo}</div>
                    <div className="text-[10px] text-slate-500 font-mono mt-1">Station: <strong className="text-slate-800">{inv.pocPoint}</strong></div>
                  </div>

                  <div className="mt-3">
                    <div className="flex justify-between text-xs font-mono mb-1 text-slate-700">
                      <span>Staging:</span>
                      <span className="font-bold">{Math.round(inv.currentStockParts)} / {inv.packQty} pcs</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200">
                      <div 
                        className={`h-full transition-all duration-300 ${barColor}`} 
                        style={{ width: `${stockPct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1.5">
                      <span>{inv.currentTrolleys.toFixed(2)} Trolleys</span>
                      <span className="text-blue-600">Del: {inv.delivered}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
            <div className="flex items-center gap-1.5">
              <CheckSquare className="w-4 h-4 text-blue-600" />
              <h4 className="text-xs font-black uppercase text-slate-900 tracking-wider font-mono">
                Full Shift Dispatch Timetable & Tour Ledger
              </h4>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">
              Showing chronologically sorted scheduled dispatches (8 Hrs)
            </span>
          </div>

          <div className="overflow-y-auto max-h-[300px] border border-slate-200 rounded-lg shadow-inner bg-slate-50">
            <table className="w-full text-xs font-mono border-collapse text-slate-700">
              <thead>
                <tr className="bg-slate-100 text-slate-500 border-b border-slate-200 sticky top-0 z-20">
                  <th className="p-2 text-left">TIME</th>
                  <th className="p-2 text-center">TRIP ID</th>
                  <th className="p-2 text-left">SEQUENCE</th>
                  <th className="p-2 text-left">TOUR ROUTING PATH</th>
                  <th className="p-2 text-left">CARGO CONTAINER DELIVERED</th>
                  <th className="p-2 text-right">ROUTE DISTANCE</th>
                  <th className="p-2 text-right">EST. TIME</th>
                  <th className="p-2 text-center">STATUS</th>
                </tr>
              </thead>
              <tbody>
                {trips.map((t) => {
                  let statusColor = "text-slate-400 bg-slate-100";
                  let isPulsing = false;
                  if (t.status === "Completed") {
                    statusColor = "text-emerald-800 bg-emerald-50 border border-emerald-200";
                  } else if (t.status === "In-Transit") {
                    statusColor = "text-amber-800 bg-amber-50 border border-amber-300";
                    isPulsing = true;
                  }

                  return (
                    <tr 
                      key={`trip-${t.id}`} 
                      className={`border-b border-slate-200 bg-white transition-colors hover:bg-slate-50/80 ${
                        t.status === "In-Transit" ? "bg-amber-50/10" : ""
                      }`}
                    >
                      <td className="p-2 font-bold text-slate-900">{t.timeStr}</td>
                      <td className="p-2 text-center font-bold text-slate-500">#{t.id.toString().padStart(3, '0')}</td>
                      <td className="p-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          t.seqId === 1 ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-purple-800"
                        }`}>
                          Seq {t.seqId}
                        </span>
                      </td>
                      <td className="p-2 text-slate-600 text-[11px] truncate max-w-[200px]" title={t.routeStr}>
                        {t.routeStr}
                      </td>
                      <td className="p-2">
                        <div className="flex gap-1 flex-wrap">
                          {t.cargo.map((c, i) => (
                            <span key={i} className="bg-slate-100 text-slate-700 text-[9px] px-1.5 py-0.5 rounded border border-slate-200 font-bold">
                              {c}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-2 text-right text-slate-600 font-bold">{t.distance} m</td>
                      <td className="p-2 text-right text-slate-600">{t.duration} mins</td>
                      <td className="p-2 text-center">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold tracking-wider inline-block ${statusColor} ${isPulsing ? "animate-pulse" : ""}`}>
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    );
  };

  // Helper Memoizations for Simulator to run inside Trip Sheet
  const scheduleTrips = useMemo(() => {
    const schedule: {
      id: number;
      timeStr: string;
      timeMin: number;
      seqId: number;
      routeStr: string;
      cargo: string[];
      distance: number;
      duration: number;
      status: "Completed" | "In-Transit" | "Scheduled";
    }[] = [];
    
    let tripId = 1;
    
    // Sequence 1 Departures (every 30 mins starting at 15m)
    for (let t = 15; t < 480; t += 30) {
      const hour = Math.floor(t / 60) + 7;
      const min = t % 60;
      const timeStr = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
      
      schedule.push({
        id: tripId++,
        timeStr,
        timeMin: t,
        seqId: 1,
        routeStr: "Store E03-09 → POC PL-03/PL-13",
        cargo: ["Part 1 (KE090530)", "Part 2 (K6100890)", "Part 3 (KE121500)"],
        distance: 278 * 2,
        duration: Math.round((240 + (278 * 2 / vehicle.speed)) / 60),
        status: "Scheduled"
      });
    }
    
    // Sequence 2 Departures (every 12 mins starting at 6m)
    for (let t = 6; t < 480; t += 12) {
      const hour = Math.floor(t / 60) + 7;
      const min = t % 60;
      const timeStr = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
      
      schedule.push({
        id: tripId++,
        timeStr,
        timeMin: t,
        seqId: 2,
        routeStr: "Store E10-17/B15 → POC PL-03/PL-13",
        cargo: ["Part 4 (KE090530 Jumbo)", "Part 5 (K6100890 Jumbo)"],
        distance: 204 * 2,
        duration: Math.round((160 + (204 * 2 / vehicle.speed)) / 60),
        status: "Scheduled"
      });
    }
    
    return schedule
      .sort((a, b) => a.timeMin - b.timeMin)
      .map((trip) => {
        let status: "Completed" | "In-Transit" | "Scheduled" = "Scheduled";
        if (simTime >= trip.timeMin + trip.duration) {
          status = "Completed";
        } else if (simTime >= trip.timeMin) {
          status = "In-Transit";
        }
        return {
          ...trip,
          status
        };
      });
  }, [simTime, vehicle]);

  const derivedInventory = useMemo(() => {
    return routeData.map((r, idx) => {
      const isSeq1 = idx < 3;
      const packQty = r.packQty || 60;
      const hourlyPlan = r.hourlyPlan || 130;
      const initialStockQty = (r.initialStock || 0) * packQty;
      
      const consumed = simTime * (hourlyPlan / 60);
      
      let delivered = 0;
      scheduleTrips.forEach((t) => {
        if (t.status === "Completed") {
          if (isSeq1 && t.seqId === 1) {
            delivered += (r.roundupQty || 1) * packQty;
          } else if (!isSeq1 && t.seqId === 2) {
            delivered += (r.roundupQty || 1) * packQty;
          }
        }
      });
      
      const currentStockParts = Math.max(0, initialStockQty + delivered - consumed);
      const currentTrolleys = currentStockParts / packQty;
      
      const isDepleted = currentStockParts <= 0;
      const isLow = currentTrolleys < 0.5;

      return {
        id: r.id,
        partNumber: r.partNumber,
        partName: r.partName,
        modelNo: r.modelNo,
        store: r.store,
        pocPoint: r.pocPoint,
        packQty,
        initialTrolleys: r.initialStock,
        currentStockParts,
        currentTrolleys,
        isDepleted,
        isLow,
        consumed,
        delivered
      };
    });
  }, [routeData, scheduleTrips, simTime]);

  const stoppageInfo = useMemo(() => {
    for (const inv of derivedInventory) {
      if (inv.currentStockParts <= 0 && simTime > 0) {
        return {
          active: true,
          partNumber: inv.partNumber,
          pocPoint: inv.pocPoint
        };
      }
    }
    return { active: false, partNumber: "", pocPoint: "" };
  }, [derivedInventory, simTime]);

  const formatMinutes = (mins: number) => {
    const h = Math.floor(mins / 60) + 7;
    const m = mins % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  };

  const downloadProcess2ExcelTemplate = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(PROCESS_2_DEFAULT_TRIPS);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Process2_Template");
      XLSX.writeFile(workbook, "Process_2_Material_Flow_Trip_Sheet_Template.xlsx");
    } catch (e) {
      console.error("Excel download failed:", e);
    }
  };

  const downloadProcess2CSVTemplate = () => {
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

  return (
    <div className="bg-slate-50 border border-slate-300 rounded-xl p-4 md:p-6 shadow-sm w-full font-sans text-slate-800" id="distance-calculator-container">
      
      {/* PROCESS 2 ISOLATION BANNER */}
      <div className="bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900 text-white rounded-xl p-4 mb-6 border border-amber-800/40 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[10px] font-mono font-bold uppercase tracking-wider">
              <Route className="w-3 h-3 text-amber-400" />
              PROCESS 2: MATERIAL FLOW, ROUTE DISTANCES &amp; TRIP SHEETS
            </div>
            <h2 className="text-lg font-black text-white">Store-to-Station POC Route Distances &amp; Replenishment Math</h2>
            <p className="text-xs text-slate-300 max-w-2xl">
              Strictly separate from Process 1 (Bin Placement). Process 2 calculates transit distances, vehicle velocities, cycle times (CT), and customer takt time ratios to avoid plant line stockouts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={downloadProcess2ExcelTemplate}
              className="bg-blue-600 hover:bg-blue-500 text-white font-mono font-bold text-xs px-3 py-2 rounded-lg flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
              title="Download Process 2 Excel Template (.xlsx)"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Process 2 Template (.xlsx)</span>
            </button>
            <button
              onClick={downloadProcess2CSVTemplate}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-mono font-bold text-xs px-3 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
              title="Download Process 2 CSV Template (.csv)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>
      </div>

      {/* PROCESS 2 STAGING & TEMPLATE GUIDE PORTAL */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm mb-6">
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileUpload} 
          accept=".xlsx,.xls,.csv" 
          className="hidden" 
        />
        <div className="flex flex-col lg:flex-row gap-6">
          
          {/* Drag & Drop Upload Zone */}
          <div className="flex-1 flex flex-col justify-between border-2 border-dashed border-slate-200 hover:border-amber-500/50 rounded-xl p-6 transition-all bg-slate-50/50 group">
            <div className="flex flex-col items-center text-center justify-center py-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                <Upload className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-black text-slate-800">Upload Process 2 Material Replenishment Data</h4>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                Drag and drop your Process 2 Excel spreadsheet here, or click browse to import.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-amber-600 hover:bg-amber-500 text-slate-950 font-mono font-black text-xs px-4 py-2 rounded-lg tracking-wider flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Browse Files
                </button>
                <button
                  onClick={downloadProcess2ExcelTemplate}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 font-mono font-bold text-xs px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5 text-blue-600" />
                  Download Template (.xlsx)
                </button>
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3 mt-3 flex items-center justify-between text-[11px] text-slate-500 font-mono">
              <span>Accepted Formats: .xlsx, .csv, .xls</span>
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                Active: {parts.length} parts loaded
              </span>
            </div>
          </div>

          {/* Template Column Schema Reference */}
          <div className="lg:w-2/5 bg-slate-50/80 border border-slate-200/60 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
                <h5 className="text-[11px] font-black uppercase text-slate-500 tracking-wider flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-blue-500" />
                  Process 2 Column Mapping Schema
                </h5>
                <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded-md">
                  Required Headers
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-3 leading-relaxed">
                Your Excel sheet must match the following schema structure. All columns must be defined at the top row:
              </p>
              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
                <div className="p-1.5 bg-white border border-slate-150 rounded-lg flex items-center justify-between">
                  <span className="text-slate-600 font-bold">PART NO</span>
                  <span className="text-slate-400 text-[9px]">Text</span>
                </div>
                <div className="p-1.5 bg-white border border-slate-150 rounded-lg flex items-center justify-between">
                  <span className="text-slate-600 font-bold">Description</span>
                  <span className="text-slate-400 text-[9px]">Text</span>
                </div>
                <div className="p-1.5 bg-white border border-slate-150 rounded-lg flex items-center justify-between">
                  <span className="text-slate-600 font-bold">STORE</span>
                  <span className="text-slate-400 text-[9px]">Location</span>
                </div>
                <div className="p-1.5 bg-white border border-slate-150 rounded-lg flex items-center justify-between">
                  <span className="text-slate-600 font-bold">POC Point</span>
                  <span className="text-slate-400 text-[9px]">Station</span>
                </div>
                <div className="p-1.5 bg-white border border-slate-150 rounded-lg flex items-center justify-between">
                  <span className="text-slate-600 font-bold">QTY</span>
                  <span className="text-slate-400 text-[9px]">Pack Qty</span>
                </div>
                <div className="p-1.5 bg-white border border-slate-150 rounded-lg flex items-center justify-between">
                  <span className="text-slate-600 font-bold">Shift plan</span>
                  <span className="text-slate-400 text-[9px]">Number</span>
                </div>
                <div className="p-1.5 bg-white border border-slate-150 rounded-lg flex items-center justify-between col-span-2">
                  <span className="text-slate-600 font-bold">LOAD MOVING Distance</span>
                  <span className="text-slate-400 text-[9px]">Meters</span>
                </div>
              </div>
            </div>
            <div className="mt-3 bg-blue-50 border border-blue-100 text-[11px] text-blue-700 p-2.5 rounded-lg flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 text-blue-500 mt-0.5" />
              <span>
                Always refer to the template when building your datasets to ensure accurate tactical calculations.
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Route className="w-5 h-5 text-blue-600 animate-pulse" />
            <span className="bg-blue-100 text-blue-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-full tracking-wider">
              Logistics Action Engine
            </span>
          </div>
          <h3 className="text-xl font-black text-slate-900 tracking-tight">Material Distance &amp; Delivery Calculator</h3>
          <p className="text-xs text-slate-500 mt-1">
            Analyze plant-side material transit routes from the Warehouse (Store) to Assembly Station Names (POC; e.g., ML-01, PL-22) based on active packed bins.
          </p>
        </div>

        {/* VEHICLE / CARRIER CONTROLLER & SERVER PATH OPTIMIZATION */}
        <div className="flex flex-col sm:flex-row items-stretch gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs max-w-sm flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Sliders className="w-3.5 h-3.5 text-blue-600" />
              <span>Transport vehicle Capacity Config</span>
            </div>
            <div className="grid grid-cols-2 gap-1">
              {VEHICLE_PROFILES.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedVehicle(p.id)}
                  className={`px-2 py-1.5 rounded-lg border text-left transition-all ${
                    selectedVehicle === p.id
                      ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                      : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="text-xs font-bold flex items-center gap-1">
                    <span>{p.icon}</span>
                    <span className="truncate">{p.name.split(" ")[1] || p.name}</span>
                  </div>
                  <div className="text-[10px] opacity-90 font-mono mt-0.5">
                    Cap: {p.capacity} Bins | {p.speed}m/s
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* PROGRESSIVE OPTIMIZATION CONSOLE BLOCK */}
          <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs w-full sm:w-[260px] flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>3D Run Optimization</span>
              </div>
              {optProgress !== null && (
                <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded font-mono">
                  {optProgress}%
                </span>
              )}
            </div>
            
            {isOptimizingJob ? (
              <div className="space-y-1.5">
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="bg-amber-500 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${optProgress}%` }}
                  />
                </div>
                <p className="text-[9px] font-mono text-slate-500 leading-tight truncate">{optStatus}</p>
                <div className="bg-slate-950 text-[8px] font-mono p-1 rounded border border-slate-800 max-h-[48px] overflow-y-auto space-y-0.5 text-emerald-400">
                  {optSteps.map((step, idx) => (
                    <div key={idx} className={idx === optCurrentStepIndex ? "text-amber-300 font-bold" : "opacity-60"}>
                      &gt; {step}
                    </div>
                  ))}
                </div>
              </div>
            ) : optResults ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2 space-y-1">
                <div className="flex justify-between items-center text-[9px] font-bold text-emerald-800 uppercase font-mono">
                  <span>Success</span>
                  <span className="text-emerald-600">+{optResults.efficiencyGainPercent}% Efficiency</span>
                </div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[8px] font-mono text-slate-600 leading-tight">
                  <div>Trolleys: <span className="font-bold text-slate-900">{optResults.optimizedTrolleysCount}</span></div>
                  <div>Utilization: <span className="font-bold text-slate-900">{optResults.spaceUtilizationPercent}%</span></div>
                  <div className="col-span-2">Stability violations solved: <span className="font-bold text-slate-900">{optResults.violationsSolvedCount} items</span></div>
                </div>
                <button 
                  onClick={triggerProgressiveOptimization}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white text-[9px] py-0.5 rounded font-mono font-bold mt-1 cursor-pointer"
                >
                  Re-Optimize Path
                </button>
              </div>
            ) : (
              <div className="space-y-1.5 flex flex-col justify-between h-full">
                <p className="text-[10px] text-slate-500 leading-tight">
                  Solve 3D sightline, stacking height, and center-of-gravity parameters on Express server.
                </p>
                <button
                  onClick={triggerProgressiveOptimization}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs py-1.5 rounded-lg tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Run Server Optimization
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SUB-TABS NAVIGATION BAR */}
      <div className="flex border-b border-slate-200 mb-6 gap-2 flex-wrap">
        <button
          onClick={() => setSubTab("route")}
          className={`px-4 py-2 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 ${
            subTab === "route"
              ? "border-blue-600 text-blue-600 font-black"
              : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
          }`}
        >
          <Route className="w-4 h-4" />
          <span>Route & Map Flow</span>
        </button>

        <button
          onClick={() => setSubTab("swct")}
          className={`px-4 py-2 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 ${
            subTab === "swct"
              ? "border-blue-600 text-blue-600 font-black"
              : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Standardized Work Table (SWCT)</span>
        </button>

        <button
          onClick={() => setSubTab("trips")}
          className={`px-4 py-2 text-xs font-black uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 ${
            subTab === "trips"
              ? "border-blue-600 text-blue-600 font-black"
              : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Shift Trip Sheet & Simulator</span>
        </button>
      </div>

      {subTab === "route" && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 mb-6">
        
        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex flex-col justify-between hover:border-blue-300 transition-colors">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Travelled</span>
            <Navigation className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          </div>
          <div className="mt-2">
            <span className="text-lg font-black text-slate-900">
              <AnimatedCounter value={kpis.totalDistanceKmDay} decimals={2} />
            </span>
            <span className="text-[10px] font-bold text-slate-500 ml-1">km/Day</span>
          </div>
          <div className="text-[9px] text-emerald-600 font-bold mt-1 bg-emerald-50 px-1.5 py-0.5 rounded w-max">
            Active Routes: {kpis.uniqueRoutesCount}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex flex-col justify-between hover:border-blue-300 transition-colors">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Hourly Trips</span>
            <TrendingUp className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          </div>
          <div className="mt-2">
            <span className="text-lg font-black text-slate-900">
              <AnimatedCounter value={kpis.totalTripsHour} decimals={2} />
            </span>
            <span className="text-[10px] font-bold text-slate-500 ml-1">trips/hr</span>
          </div>
          <div className="text-[9px] text-blue-600 font-bold mt-1 bg-blue-50 px-1.5 py-0.5 rounded w-max">
            Part count: {kpis.activeParts}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex flex-col justify-between hover:border-blue-300 transition-colors">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Shift Trips</span>
            <Truck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          </div>
          <div className="mt-2">
            <span className="text-lg font-black text-slate-900">
              <AnimatedCounter value={kpis.totalTripsShift} decimals={0} />
            </span>
            <span className="text-[10px] font-bold text-slate-500 ml-1">trips/shift</span>
          </div>
          <div className="text-[9px] text-amber-600 font-bold mt-1 bg-amber-50 px-1.5 py-0.5 rounded w-max">
            8 Hrs per Shift
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex flex-col justify-between hover:border-blue-300 transition-colors">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Bins Per Shift</span>
            <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          </div>
          <div className="mt-2">
            <span className="text-lg font-black text-slate-900">
              <AnimatedCounter value={kpis.totalBinsRequiredShift} decimals={0} />
            </span>
            <span className="text-[10px] font-bold text-slate-500 ml-1">bins/shift</span>
          </div>
          <div className="text-[9px] text-slate-500 font-bold mt-1">
            Capacity factor: {vehicle.capacity} per trip
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex flex-col justify-between hover:border-blue-300 transition-colors">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Critical Routes</span>
            <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
          </div>
          <div className="mt-2">
            <span className="text-lg font-black text-red-600">
              <AnimatedCounter value={kpis.highFrequencyRoutes} decimals={0} />
            </span>
            <span className="text-[10px] font-bold text-slate-500 ml-1">high freq</span>
          </div>
          <div className="text-[9px] text-red-600 font-bold mt-1 bg-red-50 px-1.5 py-0.5 rounded w-max">
            &gt;= 0.25 trips / hr
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex flex-col justify-between hover:border-blue-300 transition-colors">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[10px] font-bold uppercase tracking-wider">Labor / Fleet</span>
            <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          </div>
          <div className="mt-2">
            <span className="text-lg font-black text-slate-900">
              <AnimatedCounter value={kpis.laborHoursDay} decimals={1} />
            </span>
            <span className="text-[10px] font-bold text-slate-500 ml-1">hrs/Day</span>
          </div>
          <div className="text-[9px] text-emerald-600 font-bold mt-1 bg-emerald-50 px-1.5 py-0.5 rounded w-max">
            Efficiency: <AnimatedCounter value={kpis.efficiencyScore} decimals={0} />%
          </div>
        </div>

      </div>

      {/* PLANT MATERIAL ROUTE FLOW MAP (SVG INTERACTIVE NETWORK DIAGRAM) */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 p-4 shadow-md mb-6 relative overflow-hidden">
        
        {/* Glow effect background */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 border-b border-slate-800 pb-3 mb-4">
          <div className="flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider text-slate-200 font-mono">
              [01] Interactive Material Flow & Routing Blueprint
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">
            Flow Particle Speed: {vehicle.speed} m/s | Capacity: {vehicle.capacity} Bins
          </span>
        </div>

        {/* 2D Schematic Map Container */}
        <div className="relative w-full h-[320px] bg-slate-950/70 border border-slate-800/80 rounded-xl overflow-hidden flex flex-col justify-center items-center">
          
          {/* Legend indicator */}
          <div className="absolute top-3 left-3 flex items-center gap-4 text-[10px] font-mono text-slate-400 bg-slate-900/90 px-2.5 py-1.5 rounded-lg border border-slate-800 shadow-sm shrink-0">
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 border border-blue-400" />
              <span>Warehouse Store</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-amber-400" />
              <span>Transit Staging Buffer</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-emerald-400" />
              <span>Station Name (POC: e.g., ML-01, PL-22)</span>
            </div>
          </div>

          {/* SVG Map Drawing */}
          <svg className="w-full h-full" viewBox="0 0 800 300">
            {/* Grid Pattern */}
            <defs>
              <pattern id="plant-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#plant-grid)" />

            {/* DRAWING ROUTES (CONNECTIONS) */}
            {routeData.map((route, idx) => {
              // Determine coordinate mappings deterministically based on location naming
              // Store Column (Left): x = 120
              // POC Column (Middle): x = 400
              // Line Column (Right): x = 680
              
              const sPrefix = route.store.split(" ")[0] || "FAA";
              const sNum = parseInt(route.store.split(" ")[1]) || 12;
              
              // Map Store to dynamic Y
              let storeY = 150;
              if (sPrefix.includes("FAA")) storeY = 70 + (sNum % 4) * 15;
              else if (sPrefix.includes("FAB")) storeY = 120 + (sNum % 4) * 15;
              else if (sPrefix.includes("FAC")) storeY = 180 + (sNum % 4) * 15;
              else if (sPrefix.includes("FAD")) storeY = 230 + (sNum % 4) * 15;
              else storeY = 150;

              // Map Line Location to dynamic Y
              const lNum = parseInt(route.pocPoint.split("-")[1]) || 18;
              let lineY = 150;
              if (route.pocPoint.startsWith("PL")) {
                lineY = 60 + (lNum % 10) * 18;
              } else if (route.pocPoint.startsWith("ML")) {
                lineY = 180 + (lNum % 10) * 18;
              }

              // POC staging coordinates
              const pocY = (storeY + lineY) / 2;

              const isHovered = activeRouteHover?.store === route.store && activeRouteHover?.line === route.pocPoint;
              const isHighFreq = route.tripsPerHour >= 0.25;

              return (
                <g key={route.id} 
                   className="cursor-pointer"
                   onMouseEnter={() => setActiveRouteHover({ store: route.store, line: route.pocPoint })}
                   onMouseLeave={() => setActiveRouteHover(null)}
                >
                  {/* Route Paths */}
                  <path
                    d={`M 140 ${storeY} Q 270 ${pocY - 20}, 400 ${pocY} T 660 ${lineY}`}
                    fill="none"
                    stroke={isHovered ? "#60a5fa" : (isHighFreq ? "rgba(239, 68, 68, 0.4)" : "rgba(59, 130, 246, 0.15)")}
                    strokeWidth={isHovered ? 4 : (isHighFreq ? 2.5 : 1.5)}
                    className="transition-all duration-300"
                  />

                  {/* Flow Particles (Little moving dots) */}
                  <circle r={isHovered ? 4 : (isHighFreq ? 3 : 2)} fill={isHighFreq ? "#f87171" : "#60a5fa"}>
                    <animateMotion
                      path={`M 140 ${storeY} Q 270 ${pocY - 20}, 400 ${pocY} T 660 ${lineY}`}
                      dur={`${10 / (route.tripsPerHour + 0.1)}s`}
                      repeatCount="indefinite"
                    />
                  </circle>
                </g>
              );
            })}

            {/* DRAWING NODES (STORES) */}
            {Array.from(new Set(activeBins.map(b => b.store))).map((storeName, idx) => {
              const prefix = storeName.split(" ")[0] || "FAA";
              const sNum = parseInt(storeName.split(" ")[1]) || 12;
              let storeY = 150;
              if (prefix.includes("FAA")) storeY = 70 + (sNum % 4) * 15;
              else if (prefix.includes("FAB")) storeY = 120 + (sNum % 4) * 15;
              else if (prefix.includes("FAC")) storeY = 180 + (sNum % 4) * 15;
              else if (prefix.includes("FAD")) storeY = 230 + (sNum % 4) * 15;

              return (
                <g key={`store-node-${idx}`}>
                  <circle
                    cx="140"
                    cy={storeY}
                    r="8"
                    fill="#1e3a8a"
                    stroke="#3b82f6"
                    strokeWidth="2"
                    className="hover:scale-125 transition-transform cursor-pointer"
                  />
                  <text
                    x="125"
                    y={storeY + 4}
                    fill="#94a3b8"
                    fontSize="9"
                    fontFamily="monospace"
                    textAnchor="end"
                    fontWeight="bold"
                  >
                    {storeName}
                  </text>
                </g>
              );
            })}

            {/* DRAWING NODES (POC STAGING AREAS) */}
            {Array.from(new Set(activeBins.map(b => b.store + "→" + b.pocPoint))).map((routeStr, idx) => {
              const [store, line] = routeStr.split("→");
              // Recompute matching coordinates
              const sPrefix = store.split(" ")[0] || "FAA";
              const sNum = parseInt(store.split(" ")[1]) || 12;
              let storeY = 150;
              if (sPrefix.includes("FAA")) storeY = 70 + (sNum % 4) * 15;
              else if (sPrefix.includes("FAB")) storeY = 120 + (sNum % 4) * 15;
              else if (sPrefix.includes("FAC")) storeY = 180 + (sNum % 4) * 15;
              else if (sPrefix.includes("FAD")) storeY = 230 + (sNum % 4) * 15;

              const lNum = parseInt(line.split("-")[1]) || 18;
              let lineY = 150;
              if (line.startsWith("PL")) {
                lineY = 60 + (lNum % 10) * 18;
              } else if (line.startsWith("ML")) {
                lineY = 180 + (lNum % 10) * 18;
              }
              const pocY = (storeY + lineY) / 2;

              return (
                <g key={`poc-node-${idx}`}>
                  <circle
                    cx="400"
                    cy={pocY}
                    r="5"
                    fill="#78350f"
                    stroke="#f59e0b"
                    strokeWidth="1.5"
                    className="hover:scale-125 transition-transform"
                  />
                </g>
              );
            })}

            {/* DRAWING NODES (PRODUCTION LINE LOCATIONS) */}
            {Array.from(new Set(activeBins.map(b => b.pocPoint))).map((lineName, idx) => {
              const lNum = parseInt(lineName.split("-")[1]) || 18;
              let lineY = 150;
              if (lineName.startsWith("PL")) {
                lineY = 60 + (lNum % 10) * 18;
              } else if (lineName.startsWith("ML")) {
                lineY = 180 + (lNum % 10) * 18;
              }

              return (
                <g key={`line-node-${idx}`}>
                  <circle
                    cx="660"
                    cy={lineY}
                    r="8"
                    fill="#064e3b"
                    stroke="#10b981"
                    strokeWidth="2"
                    className="hover:scale-125 transition-transform cursor-pointer"
                  />
                  <text
                    x="675"
                    y={lineY + 4}
                    fill="#94a3b8"
                    fontSize="9"
                    fontFamily="monospace"
                    textAnchor="start"
                    fontWeight="bold"
                  >
                    {lineName}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Dynamic route status popover overlay */}
          {activeRouteHover && (
            <div className="absolute bottom-3 right-3 bg-slate-900 border border-slate-800 p-3 rounded-lg max-w-xs text-xs font-mono shadow-xl shrink-0">
              <div className="text-emerald-400 font-bold mb-1 border-b border-slate-800 pb-1 flex items-center justify-between">
                <span>ACTIVE ROUTE INFO</span>
                <span className="text-[9px] text-slate-500">PROXIMITY DETECTED</span>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
                <span className="text-slate-400">Store Loc:</span>
                <span className="text-slate-100 font-bold text-right">{activeRouteHover.store}</span>
                <span className="text-slate-400">Line Station:</span>
                <span className="text-slate-100 font-bold text-right">{activeRouteHover.line}</span>
                
                {(() => {
                  const matchingBin = routeData.find(r => r.store === activeRouteHover.store && r.pocPoint === activeRouteHover.line);
                  if (!matchingBin) return null;
                  return (
                    <>
                      <span className="text-slate-400">Distance:</span>
                      <span className="text-slate-100 font-bold text-right">{matchingBin.distance} meters</span>
                      <span className="text-slate-400">Part Number:</span>
                      <span className="text-amber-400 font-bold text-right truncate">{matchingBin.partNumber}</span>
                      <span className="text-slate-400">Demand Rate:</span>
                      <span className="text-emerald-400 font-bold text-right">{matchingBin.binsPerHour} Bins/hr</span>
                      <span className="text-slate-400">Trip Freq:</span>
                      <span className="text-blue-400 font-bold text-right">
                        {matchingBin.tripsPerHour.toFixed(2)} trips/hr
                      </span>
                    </>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* THREE COLUMN DETAILS SECTION: Chart Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
        
        {/* Hourly Bin Movement Wave Profile (Recharts Area Chart) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center gap-1.5 mb-3">
            <Clock className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 font-mono">
              [02] 24-Hour Cumulative Movement Wave
            </h3>
          </div>
          <p className="text-[10px] text-slate-500 mb-4">
            Estimated hourly bin volume demand profiles, reflecting standard shift handovers and buffer replenishment times.
          </p>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyMovementTimeline}>
                <defs>
                  <linearGradient id="colorBins" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorTrips" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 9 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 9 }} stroke="#64748b" />
                <Tooltip wrapperStyle={{ fontSize: "10px", fontFamily: "monospace" }} />
                <Legend wrapperStyle={{ fontSize: "10px" }} />
                <Area type="monotone" dataKey="Bins Required" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorBins)" />
                <Area type="monotone" dataKey="Trips Needed" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorTrips)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quantity vs Planned Quantity Comparison (Recharts Bar Chart) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center gap-1.5 mb-3">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 font-mono">
              [03] Material Staging Quantity vs Planned
            </h3>
          </div>
          <p className="text-[10px] text-slate-500 mb-4">
            Comparison of active physical dispatch capacity (utilizing round-up bins) against scheduled production plan quantity.
          </p>
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={qtyVsPlanData} margin={{ bottom: 15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="partNo" angle={-35} textAnchor="end" tick={{ fontSize: 8 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 9 }} stroke="#64748b" />
                <Tooltip wrapperStyle={{ fontSize: "10px", fontFamily: "monospace" }} />
                <Legend wrapperStyle={{ fontSize: "10px" }} />
                <Bar dataKey="Planned Qty" fill="#94a3b8" />
                <Bar dataKey="Round-Up Qty" fill="#3b82f6" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Container Split Type Pie Chart Analysis (Recharts Pie) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 mb-3">
              <Layers className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-black uppercase text-slate-900 font-mono">
                [04] Transit Carrier Container Analysis
              </h3>
            </div>
            <p className="text-[10px] text-slate-500 mb-4">
              Visual share breakdown of packaging carriers (Bin, Trolley, Carton, Cover) dispatched along milk-runs.
            </p>
          </div>
          <div className="h-[150px] w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={containerTypeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={65}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {containerTypeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip wrapperStyle={{ fontSize: "10px" }} />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Center metric inside Donut chart */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs font-black text-slate-800 leading-none">
                {containerTypeData.reduce((acc, c) => acc + c.value, 0)}
              </span>
              <span className="text-[8px] text-slate-400 font-bold uppercase mt-0.5">Total Carriers</span>
            </div>
          </div>
          {/* Legend indicators list */}
          <div className="flex flex-wrap gap-2 justify-center mt-3">
            {containerTypeData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                <span className="text-[9px] font-bold text-slate-600 font-mono">{entry.name} ({entry.value})</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* SHIFT-WISE DELIVERY PLAN & SHIFT LOAD SUMMARY */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs mb-6">
        <div className="flex items-center gap-1.5 mb-4">
          <Truck className="w-4 h-4 text-blue-600" />
          <h3 className="text-xs font-black uppercase text-slate-900 font-mono">
            [05] Shift-wise Strategic Delivery & Replenishment Plan
          </h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Shift A */}
          <div className="border border-slate-200 bg-slate-50/50 rounded-xl p-3.5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
              <div>
                <span className="text-xs font-black text-slate-900">SHIFT A</span>
                <span className="text-[9px] text-slate-500 font-mono block">06:00 - 14:00</span>
              </div>
              <span className="bg-blue-100 text-blue-800 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                Morning Peak
              </span>
            </div>
            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Trips Scheduled:</span>
                <span className="font-bold text-slate-900">{Math.ceil(kpis.totalTripsShift)} trips</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Required Bins:</span>
                <span className="font-bold text-slate-900">{kpis.totalBinsRequiredShift} bins</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Est. Distance:</span>
                <span className="font-bold text-slate-900">{(kpis.totalDistanceKmDay / 3).toFixed(1)} km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transit Duration:</span>
                <span className="font-bold text-slate-900">{(kpis.laborHoursDay / 3).toFixed(1)} hours</span>
              </div>
              <div className="pt-2 border-t border-slate-200/50">
                <div className="w-full bg-slate-200 rounded-full h-1.5">
                  <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: "85%" }}></div>
                </div>
                <div className="flex justify-between text-[8px] text-slate-400 mt-1 font-bold">
                  <span>CAPACITY PRESSURE:</span>
                  <span className="text-blue-600">85% (HIGH)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Shift B */}
          <div className="border border-slate-200 bg-slate-50/50 rounded-xl p-3.5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
              <div>
                <span className="text-xs font-black text-slate-900">SHIFT B</span>
                <span className="text-[9px] text-slate-500 font-mono block">14:00 - 22:00</span>
              </div>
              <span className="bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                Steady Run
              </span>
            </div>
            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Trips Scheduled:</span>
                <span className="font-bold text-slate-900">{Math.ceil(kpis.totalTripsShift * 0.95)} trips</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Required Bins:</span>
                <span className="font-bold text-slate-900">{Math.ceil(kpis.totalBinsRequiredShift * 0.95)} bins</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Est. Distance:</span>
                <span className="font-bold text-slate-900">{(kpis.totalDistanceKmDay * 0.95 / 3).toFixed(1)} km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transit Duration:</span>
                <span className="font-bold text-slate-900">{(kpis.laborHoursDay * 0.95 / 3).toFixed(1)} hours</span>
              </div>
              <div className="pt-2 border-t border-slate-200/50">
                <div className="w-full bg-slate-200 rounded-full h-1.5">
                  <div className="bg-emerald-600 h-1.5 rounded-full" style={{ width: "65%" }}></div>
                </div>
                <div className="flex justify-between text-[8px] text-slate-400 mt-1 font-bold">
                  <span>CAPACITY PRESSURE:</span>
                  <span className="text-emerald-600">65% (NOMINAL)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Shift C */}
          <div className="border border-slate-200 bg-slate-50/50 rounded-xl p-3.5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
              <div>
                <span className="text-xs font-black text-slate-900">SHIFT C</span>
                <span className="text-[9px] text-slate-500 font-mono block">22:00 - 06:00</span>
              </div>
              <span className="bg-purple-100 text-purple-800 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                Maintenance Wave
              </span>
            </div>
            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500">Trips Scheduled:</span>
                <span className="font-bold text-slate-900">{Math.ceil(kpis.totalTripsShift * 0.65)} trips</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Required Bins:</span>
                <span className="font-bold text-slate-900">{Math.ceil(kpis.totalBinsRequiredShift * 0.65)} bins</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Est. Distance:</span>
                <span className="font-bold text-slate-900">{(kpis.totalDistanceKmDay * 0.65 / 3).toFixed(1)} km</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Transit Duration:</span>
                <span className="font-bold text-slate-900">{(kpis.laborHoursDay * 0.65 / 3).toFixed(1)} hours</span>
              </div>
              <div className="pt-2 border-t border-slate-200/50">
                <div className="w-full bg-slate-200 rounded-full h-1.5">
                  <div className="bg-purple-600 h-1.5 rounded-full" style={{ width: "40%" }}></div>
                </div>
                <div className="flex justify-between text-[8px] text-slate-400 mt-1 font-bold">
                  <span>CAPACITY PRESSURE:</span>
                  <span className="text-purple-600">40% (LIGHT)</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* ROUTE INTERACTIVE DISTANCE HEAT MAP */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs mb-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 font-mono">
              [06] Store-to-Line Proximity Matrix (Interactive Heat Map)
            </h3>
          </div>
          <span className="text-[10px] text-slate-400 font-mono bg-slate-50 border border-slate-100 px-2 py-0.5 rounded">
            Click cell to override route distance
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-slate-200 text-xs font-mono text-slate-700">
            <thead>
              <tr className="bg-slate-50">
                <th className="border border-slate-200 p-2 text-left text-slate-500 font-bold uppercase tracking-wider">
                  Store \ Station (POC)
                </th>
                {distanceMatrix.lines.map((line) => (
                  <th key={line} className="border border-slate-200 p-2 text-center text-slate-600 font-bold">
                    {line}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {distanceMatrix.grid.map((row) => (
                <tr key={row.store} className="hover:bg-slate-50">
                  <td className="border border-slate-200 p-2 font-bold text-slate-900 bg-slate-50/50">
                    {row.store} Zone
                  </td>
                  {distanceMatrix.lines.map((line) => {
                    const dist = (row as any)[line];
                    const routeKey = `${row.store}→${line}`;
                    const isEditing = editingDistanceKey === routeKey;

                    // Compute dynamic heat shade based on proximity
                    let bgStyle: React.CSSProperties = { backgroundColor: "rgba(241, 245, 249, 0.5)" };
                    if (dist > 0) {
                      if (dist < 150) {
                        bgStyle = { backgroundColor: "rgba(16, 185, 129, 0.15)", color: "#065f46" }; // Close = Greenish
                      } else if (dist < 300) {
                        bgStyle = { backgroundColor: "rgba(59, 130, 246, 0.15)", color: "#1e40af" }; // Moderate = Bluish
                      } else {
                        bgStyle = { backgroundColor: "rgba(245, 158, 11, 0.15)", color: "#92400e" }; // Long = Amberish
                      }
                    }

                    return (
                      <td
                        key={line}
                        onClick={() => !isEditing && startEditingDistance(routeKey, dist)}
                        className="border border-slate-200 p-2 text-center transition-all cursor-pointer relative font-bold"
                        style={bgStyle}
                      >
                        {isEditing ? (
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="text"
                              value={tempDistanceVal}
                              onChange={(e) => setTempDistanceVal(e.target.value)}
                              className="w-16 text-center text-[10px] border border-blue-500 rounded bg-white text-slate-900 font-bold focus:outline-none"
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") saveDistance(routeKey);
                                if (e.key === "Escape") setEditingDistanceKey(null);
                              }}
                              autoFocus
                            />
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                saveDistance(routeKey);
                              }}
                              className="bg-blue-600 text-white px-1 py-0.5 rounded text-[8px] font-black"
                            >
                              SAVE
                            </button>
                          </div>
                        ) : (
                          <div className="group flex flex-col justify-center items-center">
                            <span>{dist} m</span>
                            <span className="text-[8px] opacity-0 group-hover:opacity-100 absolute bottom-0.5 text-blue-600 transition-opacity">
                              [EDIT]
                            </span>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* TOP 10 VISUAL ANALYTICS CHART ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        
        {/* Top 10 Longest Routes */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center gap-1.5 mb-3">
            <TrendingUp className="w-4 h-4 text-slate-800" />
            <h3 className="text-xs font-black uppercase text-slate-900 font-mono">
              [07] Top 10 Longest Transit Routes (meters)
            </h3>
          </div>
          <p className="text-[10px] text-slate-500 mb-4">
            Analysis of the most distant physical storage bays which increase transit duration and milk-run fuel costs.
          </p>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={longestRoutesData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" stroke="#64748b" tick={{ fontSize: 9 }} />
                <YAxis dataKey="route" type="category" stroke="#64748b" tick={{ fontSize: 8 }} />
                <Tooltip wrapperStyle={{ fontSize: "10px" }} />
                <Bar dataKey="distance" fill="#f59e0b" radius={[0, 4, 4, 0]}>
                  {longestRoutesData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? "#ef4444" : "#f59e0b"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top 10 Highest Movement Parts */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center gap-1.5 mb-3">
            <TrendingUp className="w-4 h-4 text-slate-800" />
            <h3 className="text-xs font-black uppercase text-slate-900 font-mono">
              [08] Top 10 High-Frequency Material Replenishments
            </h3>
          </div>
          <p className="text-[10px] text-slate-500 mb-4">
            Component parts generating the highest hourly volume pressure (Bins needed per hour). Ideal for milk-run scheduling.
          </p>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={highestMovementParts}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="part" tick={{ fontSize: 8 }} stroke="#64748b" />
                <YAxis stroke="#64748b" tick={{ fontSize: 9 }} />
                <Tooltip wrapperStyle={{ fontSize: "10px", fontFamily: "monospace" }} />
                <Bar dataKey="Bins / Hour" fill="#10b981">
                  {highestMovementParts.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index < 3 ? "#ef4444" : "#10b981"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* FILTERABLE STORE-TO-LINE DETAILED ROUTE DIRECTORY (TABLE) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
        
        {/* Table Filters Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-1.5">
            <Search className="w-4 h-4 text-blue-600" />
            <h3 className="text-xs font-black uppercase text-slate-900 font-mono">
              [09] Detailed Part Route & Staging Flow Directory
            </h3>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Search Bar */}
            <input
              type="text"
              placeholder="Search Parts/Stores..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 placeholder:text-slate-400 font-mono w-48 bg-slate-50/50"
            />

            {/* Store filter */}
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase font-mono">Store:</span>
              <select
                value={selectedStoreZone}
                onChange={(e) => setSelectedStoreZone(e.target.value)}
                className="px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white text-slate-700 font-mono focus:outline-none"
              >
                {storeZones.map((z) => (
                  <option key={z} value={z}>{z}</option>
                ))}
              </select>
            </div>

            {/* Line Filter */}
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase font-mono">Station (POC):</span>
              <select
                value={selectedLineLocation}
                onChange={(e) => setSelectedLineLocation(e.target.value)}
                className="px-2 py-1 text-xs border border-slate-300 rounded-lg bg-white text-slate-700 font-mono focus:outline-none"
              >
                {lineLocations.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Big Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <th className="p-2.5 text-left font-bold">PART NO</th>
                <th className="p-2.5 text-left font-bold hidden md:table-cell">DESCRIPTION</th>
                <th className="p-2.5 text-left font-bold">ROUTING PATH (STORE → STATION POC)</th>
                <th className="p-2.5 text-center font-bold">DISTANCE</th>
                <th className="p-2.5 text-center font-bold">CARRIER TYPE</th>
                <th className="p-2.5 text-right font-bold">BINS/HR</th>
                <th className="p-2.5 text-right font-bold">TRIPS/SHIFT</th>
                <th className="p-2.5 text-right font-bold">DAILY TIME</th>
              </tr>
            </thead>
            <tbody>
              {filteredRoutes.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 font-bold bg-slate-50">
                    No matching logistics records found for active filters.
                  </td>
                </tr>
              ) : (
                filteredRoutes.map((r, idx) => {
                  const isHighFreq = r.tripsPerHour >= 0.25;
                  
                  return (
                    <tr
                      key={r.id}
                      className={`border-b border-slate-150 hover:bg-slate-50/80 transition-colors ${
                        isHighFreq ? "bg-amber-50/20" : ""
                      }`}
                    >
                      <td className="p-2.5 text-slate-900 font-black flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                        {r.partNumber}
                        {isHighFreq && (
                          <span className="bg-red-100 text-red-800 text-[8px] font-black uppercase px-1.5 py-0.5 rounded tracking-wide shrink-0">
                            HOT
                          </span>
                        )}
                      </td>
                      <td className="p-2.5 text-slate-500 hidden md:table-cell truncate max-w-xs" title={r.partName}>
                        {r.partName}
                      </td>
                      <td className="p-2.5">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <span className="bg-blue-50 text-blue-700 border border-blue-200 rounded px-2 py-0.5 font-bold text-[10px]" title="Warehouse Store">
                            {r.store}
                          </span>
                          <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 rounded px-2 py-0.5 font-bold text-[10px]" title="Station Name (POC)">
                            Station POC: {r.pocPoint}
                          </span>
                        </div>
                      </td>
                      <td className="p-2.5 text-center font-bold text-slate-800">
                        {r.distance} m
                      </td>
                      <td className="p-2.5 text-center">
                        <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200 text-[10px] font-bold">
                          {r.binTrolley}
                        </span>
                      </td>
                      <td className="p-2.5 text-right font-black text-slate-800">
                        {r.binsPerHour}
                      </td>
                      <td className="p-2.5 text-right font-bold text-emerald-600">
                        {r.tripsPerShift}
                      </td>
                      <td className="p-2.5 text-right text-slate-500">
                        {(r.dailyTravelTimeHrs * 60).toFixed(1)} mins
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      </>
    )}

      {subTab === "swct" && renderSWCTView()}
      {subTab === "trips" && renderTripSheetView()}

    </div>
  );
}
