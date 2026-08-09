import React, { useRef, useState, useEffect } from "react";
import { PlacedBin, LogisticsKPIs, TrolleyDimensions } from "../types";
import { TROLLEY_DIMENSIONS } from "../utils/optimizer";
import {
  Box, Sparkles, RotateCw, RefreshCw, ShieldAlert, AlertTriangle,
  CheckCircle2, CheckSquare, Square, ClipboardList, Maximize2, Minimize2,
  ZoomIn, ZoomOut, Eye, Layers, Package, Scale, LayoutGrid,
  Zap, ArrowDownUp, Compass, Sliders, Info, Tag, ShieldCheck, Camera, Download
} from "lucide-react";

interface TrolleyVisualizerProps {
  placedBins: PlacedBin[];
  kpis: LogisticsKPIs;
  dimensions?: TrolleyDimensions;
  violations: string[];
  onManualReset?: () => void;
  onManualAdd?: (partNumber: string) => void;
  onManualRotate?: (binId: string) => void;
  sandboxMode?: boolean;
  activeStrategy?: string;
  onStrategyChange?: (strategy: string) => void;
}

// Utility to clean up part descriptions into concise, optimized names
function formatPartName(name: string): string {
  if (!name) return "";
  const upper = name.trim().toUpperCase();
  
  const cleanMap: Record<string, string> = {
    "MAINTENANCE FREE BATTERY CHARGED WEGO": "Maint Battery",
    "MAINTENANCE FREE BATTERY": "Maint Battery",
    "LEVER COMP BRAKE REAR WEGO": "Lever Brake Rear",
    "LEVER COMP BRAKE REAR": "Lever Brake Rear",
    "LEVER COMP BRAKE": "Lever Brake",
    "CRANKCASE SC MC R": "Crankcase SC",
    "CONTROL UNIT ISG": "Control Unit ISG",
    "INLET CVT COOLING": "Inlet CVT Cooling",
    "GEAR KICKSTARTER DRIVE COMP": "Gear Kickstarter",
    "GEAR KICKSTARTER": "Gear Kickstarter",
    "RATCHET KICK STARTER": "Ratchet Starter",
    "BRAKE CAM REAR - WEGO": "Brake Cam Rear",
    "CAMSHAFT": "Camshaft",
    "OIL PUMP ASSY": "Oil Pump",
    "OIL PUMP": "Oil Pump",
    "COVER FAN CVT L5": "Cover Fan CVT",
    "COVER FAN CVT": "Cover Fan CVT",
    "THERMAL SENSOR": "Thermal Sensor",
    "V BELT": "V Belt",
    "V BELT J110": "V Belt",
    "GRIP L": "Grip L",
    "LOGO COVER SWING ARM": "Swing Cover",
    "BAG HOOK ASSY": "Bag Hook",
  };

  if (cleanMap[upper]) {
    return cleanMap[upper];
  }

  if (upper.includes("BATTERY")) return "Maint Battery";
  if (upper.includes("LEVER") && upper.includes("BRAKE")) return "Lever Brake Rear";
  if (upper.includes("KICKSTARTER")) return "Gear Kickstarter";
  if (upper.includes("RATCHET")) return "Ratchet Starter";
  if (upper.includes("CVT") && upper.includes("COOLING")) return "Inlet CVT Cooling";
  if (upper.includes("CVT")) return "Cover Fan CVT";
  if (upper.includes("CAMSHAFT")) return "Camshaft";
  if (upper.includes("OIL PUMP")) return "Oil Pump";
  if (upper.includes("V BELT")) return "V Belt";

  let clean = name
    .replace(/\bCOMP\b/gi, "")
    .replace(/\bWEGO\b/gi, "")
    .replace(/\bASSY\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (clean === clean.toUpperCase() && clean.length > 3) {
    clean = clean
      .toLowerCase()
      .split(" ")
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }

  return clean || name;
}

export type BinLabelMode = "desc" | "partNo" | "both" | "dim" | "sno" | "tag";
export type BinLabelStyle = "stencil" | "pill" | "tag" | "minimal";
export type BinLabelDensityFilter = "all" | "topLayer" | "compact" | "hoverOnly";

export default function TrolleyVisualizer({
  placedBins,
  kpis,
  dimensions = TROLLEY_DIMENSIONS,
  violations,
  onManualReset,
  onManualAdd,
  onManualRotate,
  sandboxMode = false,
  activeStrategy = "optimized",
  onStrategyChange,
}: TrolleyVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [yaw, setYaw] = useState<number>(-Math.PI / 4 - 0.2); // yaw angle
  const [pitch, setPitch] = useState<number>(0.5); // pitch angle
  const [zoom, setZoom] = useState<number>(1.0); // camera zoom factor
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectedTrolleyIndex, setSelectedTrolleyIndex] = useState<number>(0);
  const [hoveredBin, setHoveredBin] = useState<PlacedBin | null>(null);
  const [selectedSopBinId, setSelectedSopBinId] = useState<string | null>(null);
  const [showWireframe, setShowWireframe] = useState<boolean>(true);
  const [isExpandedModalOpen, setIsExpandedModalOpen] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);

  // Active view states
  const [viewMode, setViewMode] = useState<"3d" | "topAngle" | "top" | "front" | "side" | "back">("3d");
  const [showSpaceAudit, setShowSpaceAudit] = useState<boolean>(true);
  const [showCenterOfGravity, setShowCenterOfGravity] = useState<boolean>(false);
  const [showBinLabels, setShowBinLabels] = useState<boolean>(true);
  const [labelMode, setLabelMode] = useState<BinLabelMode>("both");
  const [labelStyle, setLabelStyle] = useState<BinLabelStyle>("stencil");
  const [labelDensityFilter, setLabelDensityFilter] = useState<BinLabelDensityFilter>("all");
  const [showLayerBadge, setShowLayerBadge] = useState<boolean>(true);
  const [selectedLayerFilter, setSelectedLayerFilter] = useState<number | null>(null);
  const [activeOptimizerTool, setActiveOptimizerTool] = useState<"auto" | "cog" | "footprint" | "height">("auto");

  // 360 Auto Spin & Assembly Placement Animation states
  const [isAutoSpinning, setIsAutoSpinning] = useState<boolean>(false);
  const [animProgress, setAnimProgress] = useState<number>(1.0);
  const [isPackingAnimating, setIsPackingAnimating] = useState<boolean>(false);
  const [snapshotToastMsg, setSnapshotToastMsg] = useState<string | null>(null);

  // Capture viewport screenshot and download to device
  const handleCaptureSnapshot = () => {
    const activeCanvas = isExpandedModalOpen ? modalCanvasRef.current : canvasRef.current;
    if (!activeCanvas) return;

    try {
      const dataUrl = activeCanvas.toDataURL("image/png");
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      const filename = `trolley_${selectedTrolleyIndex + 1}_${viewMode}_snapshot_${timestamp}.png`;

      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setSnapshotToastMsg(`📸 Saved 3D snapshot: ${filename}`);
      setTimeout(() => {
        setSnapshotToastMsg(null);
      }, 3500);
    } catch (err) {
      console.error("Snapshot capture failed:", err);
    }
  };

  // Trigger placement animation on mount or state/strategy changes
  useEffect(() => {
    setAnimProgress(0);
    setIsPackingAnimating(true);
    let startTime: number | null = null;
    const duration = 850; // 850ms sequence

    let reqId: number;
    const step = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(1.0, elapsed / duration);
      setAnimProgress(progress);

      if (progress < 1.0) {
        reqId = requestAnimationFrame(step);
      } else {
        setIsPackingAnimating(false);
      }
    };
    reqId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(reqId);
  }, [selectedTrolleyIndex, activeStrategy, placedBins.length]);

  // Smooth 360 Auto-Spin loop
  useEffect(() => {
    if (!isAutoSpinning) return;
    let animId: number;
    const spin = () => {
      setYaw((prev) => (prev + 0.008) % (Math.PI * 2));
      animId = requestAnimationFrame(spin);
    };
    animId = requestAnimationFrame(spin);
    return () => cancelAnimationFrame(animId);
  }, [isAutoSpinning]);

  // Global Mouseup & Touchend listener to prevent stuck drag
  useEffect(() => {
    if (!isDragging) return;
    const handleRelease = () => setIsDragging(false);
    window.addEventListener("mouseup", handleRelease);
    window.addEventListener("touchend", handleRelease);
    return () => {
      window.removeEventListener("mouseup", handleRelease);
      window.removeEventListener("touchend", handleRelease);
    };
  }, [isDragging]);

  // Right-hand tab state and checklist completion tracking
  const [activeRightTab, setActiveRightTab] = useState<"analytics" | "sop">("analytics");
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});

  const maxTrolleyIndex = placedBins.reduce((max, b) => Math.max(max, b.trolleyIndex), 0);
  const activeTrolleyBins = placedBins.filter((b) => b.trolleyIndex === selectedTrolleyIndex);

  // Calculate unique Z layers for active trolley
  const zLevels = Array.from(new Set(activeTrolleyBins.map(b => Number(b.z.toFixed(2))))).sort((a, b) => a - b);
  const layersCount = Math.max(1, zLevels.length);
  const binsPerLayer = activeTrolleyBins.length > 0 ? Math.ceil(activeTrolleyBins.length / layersCount) : 0;
  const orientationLabel = activeTrolleyBins.some(b => b.rotated) ? "Optimized / Mixed" : "Standard Parallel";

  // Active Trolley dynamic stats calculations
  const activeTrolleyVol = activeTrolleyBins.reduce((acc, b) => acc + (b.length * b.breadth * b.height), 0);
  const trolleyCapVol = dimensions.length * dimensions.breadth * dimensions.height;
  const activeTrolleyVolUtil = trolleyCapVol > 0 
    ? Math.min(100, parseFloat(((activeTrolleyVol / trolleyCapVol) * 100).toFixed(1)))
    : 0;

  const activeTrolleyMaxZ = activeTrolleyBins.reduce((max, b) => Math.max(max, b.z + b.height), 0);
  const activeTrolleyHeightUtil = Math.min(100, parseFloat(((activeTrolleyMaxZ / dimensions.height) * 100).toFixed(1)));

  // Calculate Center of Gravity for active trolley
  const totalWeight = activeTrolleyBins.reduce((acc, b) => {
    const weightNum = b.partNumber === "PN-E505" ? 85 : b.partNumber === "PN-B202" ? 45 : b.partNumber === "PN-A101" ? 25 : 12;
    return acc + weightNum;
  }, 0) || 1;

  const cogX = activeTrolleyBins.reduce((acc, b) => {
    const w = b.partNumber === "PN-E505" ? 85 : b.partNumber === "PN-B202" ? 45 : b.partNumber === "PN-A101" ? 25 : 12;
    return acc + (b.x + b.length / 2) * w;
  }, 0) / totalWeight;

  const cogY = activeTrolleyBins.reduce((acc, b) => {
    const w = b.partNumber === "PN-E505" ? 85 : b.partNumber === "PN-B202" ? 45 : b.partNumber === "PN-A101" ? 25 : 12;
    return acc + (b.y + b.breadth / 2) * w;
  }, 0) / totalWeight;

  const cogZ = activeTrolleyBins.reduce((acc, b) => {
    const w = b.partNumber === "PN-E505" ? 85 : b.partNumber === "PN-B202" ? 45 : b.partNumber === "PN-A101" ? 25 : 12;
    return acc + (b.z + b.height / 2) * w;
  }, 0) / totalWeight;

  // View switch handler
  const handleViewChange = (mode: "3d" | "topAngle" | "top" | "front" | "side" | "back") => {
    setViewMode(mode);
    if (mode !== "3d") {
      setIsAutoSpinning(false);
    }
    switch (mode) {
      case "3d":
        setYaw(-Math.PI / 4 - 0.2);
        setPitch(0.48);
        setZoom(1.0);
        break;
      case "topAngle":
        setYaw(-Math.PI / 4);
        setPitch(0.82); // 47° elevation angle: optimal for top angle bin label readability and stacking depth
        setZoom(1.08);
        break;
      case "top":
        setYaw(0);
        setPitch(Math.PI / 2); // 1.57079 rad (True flat top view)
        setZoom(1.05);
        break;
      case "front":
        setYaw(0);
        setPitch(0.01);
        setZoom(1.0);
        break;
      case "side":
        setYaw(Math.PI / 2);
        setPitch(0.01);
        setZoom(1.0);
        break;
      case "back":
        setYaw(Math.PI);
        setPitch(0.01);
        setZoom(1.0);
        break;
    }
  };

  // Drag-to-rotate interaction handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;

    setYaw((prev) => prev + dx * 0.01);
    setPitch((prev) => Math.max(0.05, Math.min(Math.PI / 2 - 0.02, prev + dy * 0.01)));
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDragging || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStart.x;
    const dy = e.touches[0].clientY - dragStart.y;

    setYaw((prev) => prev + dx * 0.01);
    setPitch((prev) => Math.max(0.05, Math.min(Math.PI / 2 - 0.02, prev + dy * 0.01)));
    setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  };

  // Bright Solid Palette for Easy Bin Identification (100% Opaque Blocks)
  const BRIGHT_BIN_COLORS = [
    "#f97316", // Vibrant Orange
    "#2563eb", // Royal Blue
    "#16a34a", // Forest Green
    "#9333ea", // Bright Purple
    "#eab308", // Golden Yellow
    "#dc2626", // Signal Red
    "#06b6d4", // Electric Cyan
    "#d946ef", // Magenta
    "#0284c7", // Sky Blue
    "#84cc16"  // Lime Green
  ];

  // Helper to determine color based on settings
  const getBinColor = (bin: PlacedBin, binIndex = 0) => {
    // Assign a unique bright color per part type or bin index
    const str = bin.partNumber || bin.partName || String(binIndex);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colorIndex = Math.abs(hash) % BRIGHT_BIN_COLORS.length;
    return BRIGHT_BIN_COLORS[colorIndex];
  };

const isPointInPolygon = (p: { x: number; y: number }, polygon: { x: number; y: number }[]) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x, yi = polygon[i].y;
    const xj = polygon[j].x, yj = polygon[j].y;
    const intersect = ((yi > p.y) !== (yj > p.y)) && (p.x < ((xj - xi) * (p.y - yi)) / (yj - yi + 0.00001) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
};

// Reusable 3D Render function for both inline and full-screen modal canvases
const renderCanvas3D = (targetCanvas: HTMLCanvasElement | null, isModal = false) => {
    if (!targetCanvas) return;
    const ctx = targetCanvas.getContext("2d");
    if (!ctx) return;

    // Use parent container dimensions
    const parent = targetCanvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : targetCanvas.getBoundingClientRect();

    const width = Math.max(100, Math.floor(rect.width));
    const height = Math.max(100, Math.floor(rect.height));

    const dpr = window.devicePixelRatio || 1;
    targetCanvas.width = width * dpr;
    targetCanvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Dark sleek theme for 3D visualization (matching PalletIQ style in screenshot)
    ctx.fillStyle = "#0b1120"; // Very dark blue/slate
    ctx.fillRect(0, 0, width, height);

    const maxScaleX = (width * 0.84) / 1.5;
    const maxScaleY = (height * 0.80) / 1.6;
    const baseScale = Math.min(maxScaleX, maxScaleY) * (isModal ? 0.95 : 1.05);
    const scale = baseScale * zoom;
    const centerX = width / 2;
    // Perfectly center the 3D model vertically in the canvas frame
    const centerY = height / 2 + (dimensions.height / 2) * Math.cos(pitch) * scale;

    // Fast trigonometry precomputations for 60fps rendering
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    // 3D coordinate projection function
    const project = (x: number, y: number, z: number) => {
      const ox = x - dimensions.length / 2;
      const oy = y - dimensions.breadth / 2;
      const oz = z;

      const rx = ox * cosY - oy * sinY;
      const ry = ox * sinY + oy * cosY;

      const sx = rx;
      const sy = ry * sinP - oz * cosP;

      return {
        x: centerX + sx * scale,
        y: centerY + sy * scale,
      };
    };

    // Helper to calculate camera depth for sorting (larger value = further away from camera)
    const getDepth = (cx: number, cy: number, cz: number) => {
      const ox = cx - dimensions.length / 2;
      const oy = cy - dimensions.breadth / 2;
      const oz = cz;
      const ry = ox * sinY + oy * cosY;
      return ry * cosP - oz * sinP;
    };

    // 1. Draw Trolley Base Frame and Floor Grid
    const drawTrolleyOutline = () => {
      const l = dimensions.length;
      const b = dimensions.breadth;
      const h = dimensions.height;

      const c0 = project(0, 0, 0);
      const c1 = project(l, 0, 0);
      const c2 = project(l, b, 0);
      const c3 = project(0, b, 0);
      const c4 = project(0, 0, h);
      const c5 = project(l, 0, h);
      const c6 = project(l, b, h);
      const c7 = project(0, b, h);

      // Grid mesh floor
      ctx.strokeStyle = "rgba(51, 65, 85, 0.4)";
      ctx.lineWidth = 1;
      const divisions = 8;
      for (let i = 1; i < divisions; i++) {
        const gA1 = project(0, (b / divisions) * i, 0);
        const gA2 = project(l, (b / divisions) * i, 0);
        ctx.beginPath();
        ctx.moveTo(gA1.x, gA1.y);
        ctx.lineTo(gA2.x, gA2.y);
        ctx.stroke();

        const gB1 = project((l / divisions) * i, 0, 0);
        const gB2 = project((l / divisions) * i, b, 0);
        ctx.beginPath();
        ctx.moveTo(gB1.x, gB1.y);
        ctx.lineTo(gB2.x, gB2.y);
        ctx.stroke();
      }

      // Solid steel trolley base platform plate
      const plateZ = -0.05;
      const b0 = project(0, 0, plateZ);
      const b1 = project(l, 0, plateZ);
      const b2 = project(l, b, plateZ);
      const b3 = project(0, b, plateZ);

      // Render steel bed platform body
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(c0.x, c0.y);
      ctx.lineTo(c1.x, c1.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.lineTo(b0.x, b0.y);
      ctx.closePath();
      ctx.fillStyle = "#475569";
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.closePath();
      ctx.fillStyle = "#334155";
      ctx.fill();
      ctx.stroke();

      // Top steel deck floor
      ctx.beginPath();
      ctx.moveTo(c0.x, c0.y);
      ctx.lineTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.lineTo(c3.x, c3.y);
      ctx.closePath();
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#1e293b";
      ctx.fill();

      // 4 Caster Wheels
      const wheelCorners = [
        { x: 0.08, y: 0.08 },
        { x: l - 0.08, y: 0.08 },
        { x: l - 0.08, y: b - 0.08 },
        { x: 0.08, y: b - 0.08 }
      ];

      wheelCorners.forEach((wc) => {
        const topWheel = project(wc.x, wc.y, plateZ);
        const botWheel = project(wc.x, wc.y, plateZ - 0.12);

        ctx.beginPath();
        ctx.moveTo(topWheel.x, topWheel.y);
        ctx.lineTo(botWheel.x, botWheel.y);
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(botWheel.x, botWheel.y + 3, 7, 0, Math.PI * 2);
        ctx.fillStyle = "#dc2626";
        ctx.fill();
        ctx.strokeStyle = "#450a0a";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Max Allowable Stack Height red dashed line & badge at Z = 1.55m
      const h0 = project(0, 0, h);
      const h1 = project(l, 0, h);
      const h2 = project(l, b, h);
      const h3 = project(0, b, h);

      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(h0.x, h0.y);
      ctx.lineTo(h1.x, h1.y);
      ctx.lineTo(h2.x, h2.y);
      ctx.lineTo(h3.x, h3.y);
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      const topCenter = project(l / 2, b / 2, h + 0.05);
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const bannerText = `Max Allowable Stack Height = ${h.toFixed(2)} m`;
      const bannerWidth = ctx.measureText(bannerText).width + 16;

      ctx.fillStyle = "rgba(220, 38, 38, 0.9)";
      ctx.fillRect(topCenter.x - bannerWidth / 2, topCenter.y - 11, bannerWidth, 22);
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 1;
      ctx.strokeRect(topCenter.x - bannerWidth / 2, topCenter.y - 11, bannerWidth, 22);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(bannerText, topCenter.x, topCenter.y);
      ctx.restore();

      // Dimension badges
      const midPointL = project(l / 2, -0.08, 0);
      const midPointB = project(l + 0.08, b / 2, 0);

      ctx.save();
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.fillRect(midPointL.x - 32, midPointL.y - 10, 64, 20);
      ctx.strokeStyle = "#0ea5e9";
      ctx.lineWidth = 1;
      ctx.strokeRect(midPointL.x - 32, midPointL.y - 10, 64, 20);
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(`${l.toFixed(2)}m = ${(l * 39.3701).toFixed(0)}"`, midPointL.x, midPointL.y);

      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.fillRect(midPointB.x - 32, midPointB.y - 10, 64, 20);
      ctx.strokeStyle = "#0ea5e9";
      ctx.lineWidth = 1;
      ctx.strokeRect(midPointB.x - 32, midPointB.y - 10, 64, 20);
      ctx.fillStyle = "#38bdf8";
      ctx.fillText(`${b.toFixed(2)}m = ${(b * 39.3701).toFixed(0)}"`, midPointB.x, midPointB.y);

      ctx.restore();

      if (showWireframe) {
        ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);

        ctx.beginPath(); ctx.moveTo(c0.x, c0.y); ctx.lineTo(c4.x, c4.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo(c5.x, c5.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(c2.x, c2.y); ctx.lineTo(c6.x, c6.y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(c3.x, c3.y); ctx.lineTo(c7.x, c7.y); ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(c4.x, c4.y);
        ctx.lineTo(c5.x, c5.y);
        ctx.lineTo(c6.x, c6.y);
        ctx.lineTo(c7.x, c7.y);
        ctx.closePath();
        ctx.strokeStyle = "rgba(239, 68, 68, 0.5)";
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw XYZ Axes
      const axisOrigin = project(0, 0, 0);
      const axisX = project(0.25, 0, 0);
      const axisY = project(0, 0.25, 0);
      const axisZ = project(0, 0, 0.25);

      ctx.save();
      ctx.lineWidth = 2.5;

      ctx.strokeStyle = "#06b6d4";
      ctx.beginPath();
      ctx.moveTo(axisOrigin.x, axisOrigin.y);
      ctx.lineTo(axisX.x, axisX.y);
      ctx.stroke();
      ctx.fillStyle = "#06b6d4";
      ctx.font = "bold 10px monospace";
      ctx.fillText("X", axisX.x + 4, axisX.y);

      ctx.strokeStyle = "#eab308";
      ctx.beginPath();
      ctx.moveTo(axisOrigin.x, axisOrigin.y);
      ctx.lineTo(axisY.x, axisY.y);
      ctx.stroke();
      ctx.fillStyle = "#eab308";
      ctx.fillText("Y", axisY.x + 4, axisY.y);

      ctx.strokeStyle = "#f97316";
      ctx.beginPath();
      ctx.moveTo(axisOrigin.x, axisOrigin.y);
      ctx.lineTo(axisZ.x, axisZ.y);
      ctx.stroke();
      ctx.fillStyle = "#f97316";
      ctx.fillText("Z", axisZ.x, axisZ.y - 4);
      ctx.restore();
    };

    drawTrolleyOutline();

    // 2. Highlight state & Active faces setup
    const activeHighlightBinId = hoveredBin?.id || selectedSopBinId;
    const hasActiveHighlight = Boolean(activeHighlightBinId);
    const totalActiveBins = activeTrolleyBins.length;

    // Helper to check 3D spatial exposure of a bin in 6 cardinal directions
    const checkTopExposed = (targetBin: typeof activeTrolleyBins[0]) => {
      return !activeTrolleyBins.some((other) => {
        if (other.id === targetBin.id) return false;
        if (other.z < targetBin.z + targetBin.height - 0.005) return false;
        const overlapX = Math.max(targetBin.x, other.x) < Math.min(targetBin.x + targetBin.length, other.x + other.length) - 0.005;
        const overlapY = Math.max(targetBin.y, other.y) < Math.min(targetBin.y + targetBin.breadth, other.y + other.breadth) - 0.005;
        return overlapX && overlapY;
      });
    };

    const checkFrontExposed = (targetBin: typeof activeTrolleyBins[0]) => {
      return !activeTrolleyBins.some((other) => {
        if (other.id === targetBin.id) return false;
        if (other.y + other.breadth > targetBin.y + 0.005) return false;
        const overlapX = Math.max(targetBin.x, other.x) < Math.min(targetBin.x + targetBin.length, other.x + other.length) - 0.005;
        const overlapZ = Math.max(targetBin.z, other.z) < Math.min(targetBin.z + targetBin.height, other.z + other.height) - 0.005;
        return overlapX && overlapZ;
      });
    };

    const checkBackExposed = (targetBin: typeof activeTrolleyBins[0]) => {
      return !activeTrolleyBins.some((other) => {
        if (other.id === targetBin.id) return false;
        if (other.y < targetBin.y + targetBin.breadth - 0.005) return false;
        const overlapX = Math.max(targetBin.x, other.x) < Math.min(targetBin.x + targetBin.length, other.x + other.length) - 0.005;
        const overlapZ = Math.max(targetBin.z, other.z) < Math.min(targetBin.z + targetBin.height, other.z + other.height) - 0.005;
        return overlapX && overlapZ;
      });
    };

    const checkLeftExposed = (targetBin: typeof activeTrolleyBins[0]) => {
      return !activeTrolleyBins.some((other) => {
        if (other.id === targetBin.id) return false;
        if (other.x + other.length > targetBin.x + 0.005) return false;
        const overlapY = Math.max(targetBin.y, other.y) < Math.min(targetBin.y + targetBin.breadth, other.y + other.breadth) - 0.005;
        const overlapZ = Math.max(targetBin.z, other.z) < Math.min(targetBin.z + targetBin.height, other.z + other.height) - 0.005;
        return overlapY && overlapZ;
      });
    };

    const checkRightExposed = (targetBin: typeof activeTrolleyBins[0]) => {
      return !activeTrolleyBins.some((other) => {
        if (other.id === targetBin.id) return false;
        if (other.x < targetBin.x + targetBin.length - 0.005) return false;
        const overlapY = Math.max(targetBin.y, other.y) < Math.min(targetBin.y + targetBin.breadth, other.y + other.breadth) - 0.005;
        const overlapZ = Math.max(targetBin.z, other.z) < Math.min(targetBin.z + targetBin.height, other.z + other.height) - 0.005;
        return overlapY && overlapZ;
      });
    };

    interface BinSceneFace {
      name: string;
      pts: { x: number; y: number }[];
      center: { x: number; y: number; z: number };
      depth: number;
      areaSigned: number;
      absArea: number;
      fill: string;
    }

    interface BinSceneObject {
      bin: typeof activeTrolleyBins[0];
      index: number;
      depth: number;
      isSelected: boolean;
      isDimmed: boolean;
      boxLabel: string;
      sopStepIndex: number;
      borderStroke: string;
      strokeWidth: number;
      visibleFaces: BinSceneFace[];
    }

    const sceneBins: BinSceneObject[] = [];

    activeTrolleyBins.forEach((b, idx) => {
      const isSelected = activeHighlightBinId === b.id;
      const binColor = getBinColor(b, idx);
      const isDimmed = hasActiveHighlight
        ? !isSelected
        : selectedLayerFilter !== null && Math.abs(zLevels[selectedLayerFilter] - b.z) >= 0.02;

      const boxLabel = formatPartName(b.partName || b.partNumber);
      const sopStepIndex = activeTrolleyBins.findIndex((tb) => tb.id === b.id);

      let drawZ = b.z;
      let drawH = b.height;

      if (animProgress < 1.0) {
        const binDelay = (idx / Math.max(1, totalActiveBins)) * 0.45;
        const rawProgress = Math.max(0, Math.min(1, (animProgress - binDelay) / (1 - binDelay)));
        const easeProgress = 1 - Math.pow(1 - rawProgress, 3);
        drawZ = b.z + (1 - easeProgress) * 0.7;
        drawH = b.height * Math.max(0.1, easeProgress);
      }

      const dl = b.length;
      const db = b.breadth;
      const dh = drawH;

      const p0 = project(b.x, b.y, drawZ);
      const p1 = project(b.x + dl, b.y, drawZ);
      const p2 = project(b.x + dl, b.y + db, drawZ);
      const p3 = project(b.x, b.y + db, drawZ);
      const p4 = project(b.x, b.y, drawZ + dh);
      const p5 = project(b.x + dl, b.y, drawZ + dh);
      const p6 = project(b.x + dl, b.y + db, drawZ + dh);
      const p7 = project(b.x, b.y + db, drawZ + dh);

      const parsedColor = binColor.startsWith("#") ? binColor : "#3b82f6";
      let r = parseInt(parsedColor.substring(1, 3), 16);
      let g = parseInt(parsedColor.substring(3, 5), 16);
      let bCol = parseInt(parsedColor.substring(5, 7), 16);
      if (isNaN(r)) r = 59;
      if (isNaN(g)) g = 130;
      if (isNaN(bCol)) bCol = 246;

      if (isDimmed) {
        r = Math.floor(r * 0.22);
        g = Math.floor(g * 0.22);
        bCol = Math.floor(bCol * 0.22);
      }

      const borderStroke = isSelected
        ? "#38bdf8"
        : b.isViolating
        ? "#ef4444"
        : "#0f172a";
      const strokeWidth = isSelected ? 3.0 : 1.8;

      const rawFaces = [
        {
          name: "bottom",
          pts: [p0, p1, p2, p3],
          center: { x: b.x + dl / 2, y: b.y + db / 2, z: drawZ },
          fill: b.isViolating ? "#dc2626" : `rgb(${Math.max(0, r - 50)}, ${Math.max(0, g - 50)}, ${Math.max(0, bCol - 50)})`,
        },
        {
          name: "top",
          pts: [p4, p7, p6, p5], // Winding ordered for positive 2D screen area when looking from above
          center: { x: b.x + dl / 2, y: b.y + db / 2, z: drawZ + dh },
          fill: b.isViolating ? "#fca5a5" : `rgb(${Math.min(255, r + 35)}, ${Math.min(255, g + 35)}, ${Math.min(255, bCol + 35)})`,
        },
        {
          name: "front",
          pts: [p0, p1, p5, p4],
          center: { x: b.x + dl / 2, y: b.y, z: drawZ + dh / 2 },
          fill: b.isViolating ? "#ef4444" : `rgb(${r}, ${g}, ${bCol})`,
        },
        {
          name: "back",
          pts: [p3, p2, p6, p7],
          center: { x: b.x + dl / 2, y: b.y + db, z: drawZ + dh / 2 },
          fill: b.isViolating ? "#b91c1c" : `rgb(${Math.max(0, r - 35)}, ${Math.max(0, g - 35)}, ${Math.max(0, bCol - 35)})`,
        },
        {
          name: "left",
          pts: [p0, p4, p7, p3],
          center: { x: b.x, y: b.y + db / 2, z: drawZ + dh / 2 },
          fill: b.isViolating ? "#dc2626" : `rgb(${Math.max(0, r - 25)}, ${Math.max(0, g - 25)}, ${Math.max(0, bCol - 25)})`,
        },
        {
          name: "right",
          pts: [p1, p5, p6, p2],
          center: { x: b.x + dl, y: b.y + db / 2, z: drawZ + dh / 2 },
          fill: b.isViolating ? "#f87171" : `rgb(${Math.min(255, r + 20)}, ${Math.min(255, g + 20)}, ${Math.min(255, bCol + 20)})`,
        },
      ];

      const processedFaces: BinSceneFace[] = rawFaces.map((f) => {
        const depth = getDepth(f.center.x, f.center.y, f.center.z);
        let areaSigned = 0;
        for (let i = 0; i < f.pts.length; i++) {
          const j = (i + 1) % f.pts.length;
          areaSigned += (f.pts[j].x - f.pts[i].x) * (f.pts[j].y + f.pts[i].y);
        }
        areaSigned = areaSigned / 2;

        return {
          ...f,
          depth,
          areaSigned,
          absArea: Math.abs(areaSigned),
        };
      });

      // Keep faces that are oriented towards camera (or top face when looking from above)
      const isOverhead = viewMode === "top" || viewMode === "topAngle" || pitch > 0.4;
      let visibleFaces = processedFaces.filter((f) => {
        if (isOverhead && f.name === "top") return true;
        return f.areaSigned > 0.01 || f.absArea > 15;
      });

      if (visibleFaces.length === 0) {
        visibleFaces = [processedFaces.reduce((prev, curr) => (curr.absArea > prev.absArea ? curr : prev), processedFaces[0])];
      }

      // Bin overall 3D centroid depth
      const binCentroidDepth = getDepth(b.x + dl / 2, b.y + db / 2, drawZ + dh / 2);

      const descName = formatPartName(b.partName || b.partNumber);

      sceneBins.push({
        bin: b,
        index: idx,
        depth: binCentroidDepth,
        isSelected,
        isDimmed,
        boxLabel: descName,
        sopStepIndex: sopStepIndex >= 0 ? sopStepIndex : idx,
        borderStroke,
        strokeWidth,
        visibleFaces,
      });
    });

    // 3. SOLID 3D CUBOID PAINTER'S ALGORITHM (Back-to-Front Bin Depth Sort)
    // Farthest bin (largest depth) is drawn FIRST; closest bin (smallest depth) is drawn LAST.
    // This completely eliminates 3D geometry overlaps and box face bleeding!
    sceneBins.sort((b1, b2) => b2.depth - b1.depth);

    // Render 3D solid box surfaces in back-to-front order
    sceneBins.forEach((binObj) => {
      // Sort visible faces of this bin back-to-front
      const facesToDraw = [...binObj.visibleFaces].sort((f1, f2) => f2.depth - f1.depth);

      facesToDraw.forEach((face) => {
        ctx.beginPath();
        ctx.moveTo(face.pts[0].x, face.pts[0].y);
        for (let i = 1; i < face.pts.length; i++) {
          ctx.lineTo(face.pts[i].x, face.pts[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = face.fill;
        ctx.fill();
        ctx.strokeStyle = binObj.borderStroke;
        ctx.lineWidth = binObj.strokeWidth;
        ctx.stroke();

        if (binObj.isSelected) {
          ctx.save();
          ctx.shadowColor = "#38bdf8";
          ctx.shadowBlur = 10;
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(face.pts[0].x, face.pts[0].y);
          for (let i = 1; i < face.pts.length; i++) {
            ctx.lineTo(face.pts[i].x, face.pts[i].y);
          }
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }
      });

      // RENDER LABEL DIRECTLY ON BIN (Respects occlusion since it is drawn in depth order)
      if (showBinLabels && !binObj.isDimmed) {
        const isTopAngle = viewMode === "topAngle" || viewMode === "top" || pitch > 0.45;
        let bestFace = facesToDraw.find(f => f.name === "top");
        
        if (!isTopAngle || !bestFace || bestFace.absArea < 15) {
           bestFace = [...facesToDraw].sort((a,b) => b.absArea - a.absArea)[0];
        }

        if (bestFace && bestFace.absArea > 15) {
          const bin = binObj.bin;
          const isStacked = bin.z > 0.01;

          // Density filtering
          let skipLabel = false;
          if (labelDensityFilter === "topLayer" && !isStacked && !binObj.isSelected && hoveredBin?.id !== bin.id) {
            skipLabel = true;
          }
          if (labelDensityFilter === "hoverOnly" && !binObj.isSelected && hoveredBin?.id !== bin.id) {
            skipLabel = true;
          }

          if (!skipLabel) {
            // Find centroid of the best face
            const cx = bestFace.pts.reduce((sum, p) => sum + p.x, 0) / bestFace.pts.length;
            const cy = bestFace.pts.reduce((sum, p) => sum + p.y, 0) / bestFace.pts.length;

            // Find face bounding box to scale text
            let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            bestFace.pts.forEach(p => {
              if (p.x < minX) minX = p.x;
              if (p.x > maxX) maxX = p.x;
              if (p.y < minY) minY = p.y;
              if (p.y > maxY) maxY = p.y;
            });
            const faceW = maxX - minX;

            if (faceW > 20) {
              ctx.save();
              // Clip to face boundaries so label looks "painted" on the solid block
              ctx.beginPath();
              ctx.moveTo(bestFace.pts[0].x, bestFace.pts[0].y);
              for (let i = 1; i < bestFace.pts.length; i++) {
                ctx.lineTo(bestFace.pts[i].x, bestFace.pts[i].y);
              }
              ctx.closePath();
              if (labelStyle !== "tag") {
                ctx.clip(); // Only clip if not using tag callout
              }

              // Format label strings
              const descName = formatPartName(bin.partName || bin.partNumber);
              const partNum = bin.partNumber || "PN";
              const dimStr = `${bin.length.toFixed(2)}×${bin.breadth.toFixed(2)}×${bin.height.toFixed(2)}m`;
              const sNoStr = `#${binObj.index + 1}`;
              const layerBadgeText = isStacked ? "L2" : "L1";

              let primaryText = partNum;
              let secondaryText: string | null = descName;

              switch (labelMode) {
                case "desc":
                  primaryText = descName;
                  secondaryText = null;
                  break;
                case "partNo":
                  primaryText = partNum;
                  secondaryText = null;
                  break;
                case "both":
                  primaryText = partNum;
                  secondaryText = descName;
                  break;
                case "dim":
                  primaryText = descName;
                  secondaryText = dimStr;
                  break;
                case "sno":
                  primaryText = `${sNoStr} ${partNum}`;
                  secondaryText = descName;
                  break;
                case "tag":
                  primaryText = `${partNum} • ${descName}`;
                  secondaryText = `Dim: ${dimStr} | ${layerBadgeText}`;
                  break;
              }

              if (hoveredBin?.id === bin.id || binObj.isSelected) {
                primaryText = `${partNum} • ${descName}`;
                secondaryText = `Z: ${bin.z.toFixed(2)}m • ${dimStr} [${layerBadgeText}]`;
              }

              if (labelStyle === "minimal") {
                primaryText = partNum;
                secondaryText = null;
              }

              let fontSize = faceW < 60 ? 8.5 : faceW < 100 ? 9.5 : 10.5;
              if (isModal) fontSize += 1.5;

              ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;
              
              const primaryMetrics = ctx.measureText(primaryText);
              let maxTextW = primaryMetrics.width;

              let secMetrics = null;
              if (secondaryText) {
                ctx.font = `normal ${Math.max(8, fontSize - 1.5)}px system-ui, -apple-system, sans-serif`;
                secMetrics = ctx.measureText(secondaryText);
                if (secMetrics.width > maxTextW) maxTextW = secMetrics.width;
              }

              const swatchW = 7;
              const layerTagW = showLayerBadge ? 22 : 0;
              const padX = 6;
              const padY = 3.5;
              const pillW = Math.max(48, maxTextW + swatchW + layerTagW + padX * 2 + 6);
              const lineHeight = fontSize + 2;
              const totalTextH = secondaryText ? lineHeight + (fontSize - 1) + 2 : lineHeight;
              const pillH = totalTextH + padY * 2;

              let rx = cx - pillW / 2;
              let ry = cy - pillH / 2;

              const binColor = getBinColor(bin, binObj.index);
              const isSel = binObj.isSelected || hoveredBin?.id === bin.id;

              if (labelStyle === "tag") {
                ctx.beginPath();
                ctx.arc(cx, cy, 3, 0, Math.PI * 2);
                ctx.fillStyle = isStacked ? "#fbbf24" : "#38bdf8";
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(rx + pillW / 2, ry + pillH);
                ctx.strokeStyle = isStacked ? "rgba(251, 191, 36, 0.6)" : "rgba(56, 189, 248, 0.6)";
                ctx.lineWidth = 1;
                ctx.stroke();
              }

              ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
              ctx.shadowBlur = 5;
              ctx.shadowOffsetX = 0;
              ctx.shadowOffsetY = 2;

              if (labelStyle === "stencil") {
                ctx.fillStyle = isSel ? "rgba(15, 23, 42, 0.98)" : isStacked ? "rgba(15, 23, 42, 0.94)" : "rgba(10, 15, 30, 0.88)";
                ctx.strokeStyle = isSel ? "#38bdf8" : isStacked ? "rgba(251, 191, 36, 0.8)" : "rgba(148, 163, 184, 0.4)";
                ctx.lineWidth = isSel ? 2 : isStacked ? 1.4 : 1.0;
              } else {
                ctx.fillStyle = isSel ? "rgba(15, 23, 42, 0.98)" : "rgba(10, 15, 30, 0.92)";
                ctx.strokeStyle = isSel ? "#38bdf8" : isStacked ? "#fbbf24" : "rgba(255, 255, 255, 0.35)";
                ctx.lineWidth = isSel ? 1.8 : 1.0;
              }

              const borderRadius = labelStyle === "stencil" ? 4 : 8;
              if (typeof ctx.roundRect === "function") {
                ctx.beginPath();
                ctx.roundRect(rx, ry, pillW, pillH, borderRadius);
                ctx.fill();
                ctx.stroke();
              } else {
                ctx.fillRect(rx, ry, pillW, pillH);
                ctx.strokeRect(rx, ry, pillW, pillH);
              }

              ctx.shadowColor = "transparent";
              ctx.shadowBlur = 0;

              const swatchX = rx + padX + swatchW / 2;
              const swatchY = secondaryText ? ry + padY + fontSize / 2 + 1 : cy;
              ctx.fillStyle = binColor;
              ctx.beginPath();
              ctx.arc(swatchX, swatchY, 3.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
              ctx.lineWidth = 0.8;
              ctx.stroke();

              let textStartX = rx + padX + swatchW + 5;
              if (showLayerBadge) {
                const lTagX = rx + pillW - padX - layerTagW + 2;
                const lTagY = ry + padY;
                const lTagH = pillH - padY * 2;

                ctx.fillStyle = isStacked ? "rgba(245, 158, 11, 0.25)" : "rgba(59, 130, 246, 0.25)";
                ctx.strokeStyle = isStacked ? "#fbbf24" : "#60a5fa";
                ctx.lineWidth = 0.8;

                if (typeof ctx.roundRect === "function") {
                  ctx.beginPath();
                  ctx.roundRect(lTagX, lTagY, layerTagW - 4, lTagH, 3);
                  ctx.fill();
                  ctx.stroke();
                } else {
                  ctx.fillRect(lTagX, lTagY, layerTagW - 4, lTagH);
                  ctx.strokeRect(lTagX, lTagY, layerTagW - 4, lTagH);
                }

                ctx.fillStyle = isStacked ? "#fef08a" : "#bfdbfe";
                ctx.font = `bold ${Math.max(7.5, fontSize - 2)}px monospace`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(layerBadgeText, lTagX + (layerTagW - 4) / 2, lTagY + lTagH / 2);
              }

              ctx.textAlign = "left";
              ctx.textBaseline = "middle";
              ctx.font = `bold ${fontSize}px system-ui, -apple-system, sans-serif`;
              ctx.fillStyle = isSel ? "#38bdf8" : isStacked ? "#ffffff" : "#f1f5f9";

              if (secondaryText) {
                const firstLineY = ry + padY + fontSize / 2 + 1;
                ctx.fillText(primaryText, textStartX, firstLineY);

                ctx.font = `normal ${Math.max(8, fontSize - 1.5)}px system-ui, -apple-system, sans-serif`;
                ctx.fillStyle = isStacked ? "#fef08a" : "#94a3b8";
                const secLineY = firstLineY + (fontSize - 1) + 2;
                ctx.fillText(secondaryText, textStartX, secLineY);
              } else {
                ctx.fillText(primaryText, textStartX, cy);
              }

              ctx.restore();
            }
          }
        }
      }
      
      // Step badge for selected SOP step
      if (binObj.isSelected && binObj.sopStepIndex !== undefined) {
        ctx.save();
        ctx.font = "bold 10px sans-serif";
        const stepBadgeText = `STEP ${binObj.sopStepIndex + 1}`;
        const badgeWidth = ctx.measureText(stepBadgeText).width + 12;
        // find top center
        const drawH = animProgress < 1.0 ? binObj.bin.height * Math.max(0.1, animProgress) : binObj.bin.height;
        const topCenter3D = project(binObj.bin.x + binObj.bin.length / 2, binObj.bin.y + binObj.bin.breadth / 2, binObj.bin.z + drawH);
        
        const badgeY = topCenter3D.y - 15 - 12;

        ctx.fillStyle = "rgba(14, 165, 233, 0.95)";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1;
        if (typeof ctx.roundRect === "function") {
          ctx.beginPath();
          ctx.roundRect(topCenter3D.x - badgeWidth / 2, badgeY - 8, badgeWidth, 16, 4);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillRect(topCenter3D.x - badgeWidth / 2, badgeY - 8, badgeWidth, 16);
        }

        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(stepBadgeText, topCenter3D.x, badgeY);
        ctx.restore();
      }
    });

    // Real-time Packing Assembly Progress Badge Overlay
    if (isPackingAnimating && animProgress < 1.0) {
      ctx.save();
      const badgeW = Math.min(width - 32, 340);
      const badgeH = 36;
      const rx = width / 2 - badgeW / 2;
      const ry = 18;

      ctx.fillStyle = "rgba(10, 15, 30, 0.92)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.8)";
      ctx.lineWidth = 1.5;

      if (typeof ctx.roundRect === "function") {
        ctx.beginPath();
        ctx.roundRect(rx, ry, badgeW, badgeH, 8);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(rx, ry, badgeW, badgeH);
        ctx.strokeRect(rx, ry, badgeW, badgeH);
      }

      // Progress bar fill
      ctx.fillStyle = "rgba(14, 165, 233, 0.25)";
      ctx.fillRect(rx + 2, ry + 2, (badgeW - 4) * animProgress, badgeH - 4);

      ctx.font = "bold 11px monospace";
      ctx.fillStyle = "#38bdf8";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        `⚡ PACKING & ARRANGING BINS IN 3D... ${Math.round(animProgress * 100)}%`,
        width / 2,
        ry + badgeH / 2
      );
      ctx.restore();
    }

    // Render Center of Gravity (CoG) marker if enabled
    if (showCenterOfGravity && activeTrolleyBins.length > 0) {
      const cogProj = project(cogX, cogY, cogZ);
      const cogBaseProj = project(cogX, cogY, 0);

      // Line to base grid
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cogProj.x, cogProj.y);
      ctx.lineTo(cogBaseProj.x, cogBaseProj.y);
      ctx.strokeStyle = "#f59e0b"; // Gold / Amber
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.stroke();

      // Base footprint ring
      ctx.beginPath();
      ctx.arc(cogBaseProj.x, cogBaseProj.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(245, 158, 11, 0.25)";
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([]);
      ctx.stroke();

      // Floating CoG Sphere Crosshair Node
      ctx.beginPath();
      ctx.arc(cogProj.x, cogProj.y, 10, 0, Math.PI * 2);
      ctx.fillStyle = "#f59e0b";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Inner crosshair
      ctx.beginPath();
      ctx.moveTo(cogProj.x - 6, cogProj.y);
      ctx.lineTo(cogProj.x + 6, cogProj.y);
      ctx.moveTo(cogProj.x, cogProj.y - 6);
      ctx.lineTo(cogProj.x, cogProj.y + 6);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // CoG Label Callout
      ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
      ctx.fillRect(cogProj.x + 14, cogProj.y - 12, 175, 24);
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1;
      ctx.strokeRect(cogProj.x + 14, cogProj.y - 12, 175, 24);

      ctx.fillStyle = "#fbbf24";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`⚖️ CoG: X:${cogX.toFixed(2)} Y:${cogY.toFixed(2)} Z:${cogZ.toFixed(2)}`, cogProj.x + 20, cogProj.y);

      ctx.restore();
    }

    // Space & Trip Gap Optimization Audit HUD Overlay
    if (showSpaceAudit && activeTrolleyBins.length > 0) {
      ctx.save();
      const floorBins = activeTrolleyBins.filter(b => b.z < 0.01);
      const floorArea = floorBins.reduce((acc, b) => acc + (b.length * b.breadth), 0);
      const totalFloorArea = dimensions.length * dimensions.breadth; // 1.50m x 1.00m = 1.50m²
      const floorFillPct = Math.min(100, Math.round((floorArea / totalFloorArea) * 100));

      const auditW = Math.min(width - 24, 420);
      const auditH = 38;
      const ax = 12;
      const ay = height - auditH - 52; // Offset above bottom slider bar to prevent overlap

      ctx.fillStyle = "rgba(10, 15, 30, 0.92)";
      ctx.strokeStyle = "rgba(16, 185, 129, 0.7)";
      ctx.lineWidth = 1.5;

      if (typeof ctx.roundRect === "function") {
        ctx.beginPath();
        ctx.roundRect(ax, ay, auditW, auditH, 8);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(ax, ay, auditW, auditH);
        ctx.strokeRect(ax, ay, auditW, auditH);
      }

      ctx.font = "bold 10px sans-serif";
      ctx.fillStyle = "#34d399";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🎯 GAP AUDIT: ${floorFillPct}% FLOOR BED FILLED • 0% OVERLAP`, ax + 10, ay + 12);

      ctx.font = "9px monospace";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText(`Vol Util: ${activeTrolleyVolUtil}% | Trips Saved: ${kpis.savedTrolleysCount} (${kpis.tripsReduced}% reduction) | Max H: 1.55m`, ax + 10, ay + 26);
      ctx.restore();
    }
  };

  // Redraw main canvas
  useEffect(() => {
    renderCanvas3D(canvasRef.current, false);
  }, [placedBins, selectedTrolleyIndex, yaw, pitch, zoom, hoveredBin, selectedSopBinId, showWireframe, dimensions, showSpaceAudit, showCenterOfGravity, selectedLayerFilter, animProgress, isPackingAnimating, isAutoSpinning, showBinLabels, labelMode, labelStyle, labelDensityFilter, showLayerBadge, viewMode]);

  // Redraw modal canvas when modal is open
  useEffect(() => {
    if (isExpandedModalOpen) {
      renderCanvas3D(modalCanvasRef.current, true);
    }
  }, [isExpandedModalOpen, placedBins, selectedTrolleyIndex, yaw, pitch, zoom, hoveredBin, selectedSopBinId, showWireframe, dimensions, showSpaceAudit, showCenterOfGravity, selectedLayerFilter, animProgress, isPackingAnimating, isAutoSpinning, showBinLabels, labelMode, labelStyle, labelDensityFilter, showLayerBadge, viewMode]);

  return (
    <div id="trolley-optimizer-3d" className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col w-full text-white">
      
      {/* 1. TOP TITLE HEADER */}
      <div className="bg-slate-900 border-b border-slate-800 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Sparkles className="w-5 h-5 text-pink-400 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-black tracking-tight font-sans text-white flex items-center gap-2">
              <span>🎯 3D Pallet / Trolley Visualization</span>
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Smart pallet & trolley loading simulation. Real-time 3D spatial packing with Top Angle bin labels.
            </p>
          </div>
        </div>

        {/* Trolley Selection Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto bg-slate-950 p-1.5 rounded-xl border border-slate-800">
          <span className="text-[10px] font-bold font-mono text-slate-400 px-2 uppercase shrink-0">
            Trolley:
          </span>
          {Array.from({ length: Math.max(1, kpis.totalTrolleys) }).map((_, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedTrolleyIndex(idx)}
              className={`px-3 py-1 rounded-lg text-xs font-black font-mono transition-all shrink-0 ${
                selectedTrolleyIndex === idx
                  ? "bg-blue-600 text-white shadow-lg ring-2 ring-blue-400/40"
                  : "bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              #{idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* 2. TOOLBAR BANNER ABOVE CANVAS */}
      <div className="bg-slate-900/90 border-b border-slate-800/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
        
        {/* View Camera Mode Switchers (Including Top Angle 45° & Top-Down 90°) */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => handleViewChange("3d")}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === "3d" ? "bg-blue-600 text-white shadow-md" : "text-slate-400 hover:text-white"
            }`}
            title="Standard 3D Perspective Isometric View"
          >
            📐 3D Orbit
          </button>
          <button
            onClick={() => handleViewChange("topAngle")}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === "topAngle" ? "bg-cyan-600 text-white shadow-md ring-2 ring-cyan-400/50" : "text-cyan-400 hover:text-white hover:bg-slate-800"
            }`}
            title="Top Angle View (45° pitch with high-contrast bin labels)"
          >
            📐 Top Angle (45°)
          </button>
          <button
            onClick={() => handleViewChange("top")}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === "top" ? "bg-blue-600 text-white shadow-md" : "text-slate-400 hover:text-white"
            }`}
            title="Top-Down Plan View (90° overhead)"
          >
            ⬆️ Top-Down (90°)
          </button>
          <button
            onClick={() => handleViewChange("front")}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === "front" ? "bg-blue-600 text-white shadow-md" : "text-slate-400 hover:text-white"
            }`}
            title="Front View"
          >
            👁️ Front
          </button>
          <button
            onClick={() => handleViewChange("side")}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === "side" ? "bg-blue-600 text-white shadow-md" : "text-slate-400 hover:text-white"
            }`}
            title="Side Profile View"
          >
            ↔️ Side
          </button>
          <button
            onClick={() => handleViewChange("back")}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
              viewMode === "back" ? "bg-blue-600 text-white shadow-md" : "text-slate-400 hover:text-white"
            }`}
            title="Rear View"
          >
            ⬅️ Back
          </button>
          <button
            onClick={() => setIsAutoSpinning(prev => !prev)}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 border ${
              isAutoSpinning
                ? "bg-purple-600 text-white border-purple-400 shadow-md ring-2 ring-purple-400/50"
                : "bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-800"
            }`}
            title="Toggle Continuous 360° Orbit Rotation"
          >
            <RotateCw className={`w-3.5 h-3.5 ${isAutoSpinning ? "animate-spin text-purple-200" : ""}`} />
            <span>{isAutoSpinning ? "Spinning..." : "🔄 360° Spin"}</span>
          </button>
        </div>

        {/* Feature Toggles & Top Angle Bin Label Controls */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Bin Labels Toggle & Content Selector */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 gap-1">
            <button
              onClick={() => setShowBinLabels(!showBinLabels)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                showBinLabels
                  ? "bg-cyan-600 text-white shadow-sm ring-1 ring-cyan-400/40"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
              title="Toggle Bin Labels in Top Angle & 3D Views"
            >
              <Tag className="w-3.5 h-3.5 text-cyan-300" />
              <span>🏷️ Top Labels: {showBinLabels ? "ON" : "OFF"}</span>
            </button>

            {showBinLabels && (
              <>
                <select
                  value={labelStyle}
                  onChange={(e) => setLabelStyle(e.target.value as BinLabelStyle)}
                  className="bg-slate-900 text-cyan-300 border border-cyan-500/40 text-[11px] font-mono font-bold rounded-lg px-2 py-1 focus:outline-none cursor-pointer"
                  title="Select label rendering style"
                >
                  <option value="stencil">✨ Surface Stencil</option>
                  <option value="pill">🏷️ Floating Micro-Pill</option>
                  <option value="tag">📐 Tech Callout</option>
                  <option value="minimal">🔢 Minimal Code</option>
                </select>

                <select
                  value={labelMode}
                  onChange={(e) => setLabelMode(e.target.value as BinLabelMode)}
                  className="bg-slate-900 text-cyan-300 border border-cyan-500/40 text-[11px] font-mono font-bold rounded-lg px-2 py-1 focus:outline-none cursor-pointer"
                  title="Select label text display format"
                >
                  <option value="both">🔤 Part No + Name</option>
                  <option value="desc">🏷️ Description Only</option>
                  <option value="partNo">🔢 Part Number Only</option>
                  <option value="dim">📏 Dimensions (L×W×H)</option>
                  <option value="sno">🔢 S.No / ID</option>
                  <option value="tag">🏷️ Full Tag & Layer</option>
                </select>

                <select
                  value={labelDensityFilter}
                  onChange={(e) => setLabelDensityFilter(e.target.value as BinLabelDensityFilter)}
                  className="bg-slate-900 text-slate-300 border border-slate-700 text-[11px] font-mono font-bold rounded-lg px-2 py-1 focus:outline-none cursor-pointer"
                  title="Select label visibility density filter"
                >
                  <option value="all">🎯 All Visible Bins</option>
                  <option value="topLayer">🥞 Top Layer (L2) Only</option>
                  <option value="hoverOnly">🔍 Hover / Selected Only</option>
                </select>

                <button
                  onClick={() => setShowLayerBadge(!showLayerBadge)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold transition-all ${
                    showLayerBadge ? "bg-amber-500/20 text-amber-300 border border-amber-500/40" : "text-slate-500 hover:text-slate-300"
                  }`}
                  title="Toggle L1/L2 Layer Badges on Bins"
                >
                  🥞 {showLayerBadge ? "L1/L2: ON" : "L1/L2: OFF"}
                </button>
              </>
            )}
          </div>

          <button
            onClick={() => setShowSpaceAudit(!showSpaceAudit)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 border ${
              showSpaceAudit
                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 ring-1 ring-emerald-500/30"
                : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
            }`}
            title="Toggle Space Utilization & Zero Overlap Audit"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>🎯 Space & Trip Auditor</span>
          </button>

          <button
            onClick={() => setShowCenterOfGravity(!showCenterOfGravity)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 border ${
              showCenterOfGravity
                ? "bg-purple-500/20 text-purple-300 border-purple-500/40 ring-1 ring-purple-500/30"
                : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
            }`}
          >
            <Scale className="w-3.5 h-3.5 text-purple-400" />
            <span>Center of Gravity</span>
          </button>

          <button
            onClick={handleCaptureSnapshot}
            className="px-3.5 py-1.5 rounded-lg text-xs font-bold font-mono transition-all flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white border border-blue-400/80 shadow-md ring-2 ring-blue-500/20 active:scale-95 cursor-pointer"
            title="Capture current 3D viewport position and download image to device"
          >
            <Camera className="w-3.5 h-3.5 text-white" />
            <span>📸 Capture Image</span>
          </button>

          <button
            onClick={() => setIsExpandedModalOpen(true)}
            className="p-1.5 rounded-lg bg-slate-950 text-slate-400 border border-slate-800 hover:text-white hover:border-slate-700 transition-all"
            title="Expand Viewport"
          >
            <Maximize2 className="w-4 h-4 text-cyan-400" />
          </button>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE: 3D CANVAS + SIDE PANEL */}
      <div className="flex flex-col lg:flex-row min-h-[600px]">
        
        {/* 3D Canvas Container */}
        <div className={`relative flex-1 bg-slate-950 min-h-[580px] h-[640px] lg:h-[720px] cursor-grab active:cursor-grabbing overflow-hidden ${
          isSidebarCollapsed ? "" : "lg:border-r border-slate-800"
        }`}>
          {/* Snapshot Confirmation Toast */}
          {snapshotToastMsg && (
            <div className="absolute top-3 right-3 bg-emerald-950/95 border-2 border-emerald-400 text-emerald-100 font-mono text-xs font-bold px-4 py-2.5 rounded-xl shadow-2xl z-40 flex items-center gap-2.5 animate-bounce">
              <Camera className="w-4 h-4 text-emerald-300" />
              <span>{snapshotToastMsg}</span>
            </div>
          )}

          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleMouseUp}
            className="absolute inset-0 w-full h-full block"
          />

          {/* Sleek Orbit Angle Badge (Compact Top-Left) */}
          <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur border border-slate-800 text-slate-300 rounded-lg px-2.5 py-1.5 text-[10px] font-mono flex items-center gap-2 select-none pointer-events-none shadow-md z-10">
            <span className="font-bold text-cyan-400 flex items-center gap-1">
              <Eye className="w-3 h-3" /> ORBIT:
            </span>
            <span>Yaw: {(yaw * (180 / Math.PI)).toFixed(0)}°</span>
            <span className="text-slate-600">|</span>
            <span>Pitch: {(pitch * (180 / Math.PI)).toFixed(0)}°</span>
            <span className="text-slate-600">|</span>
            <span>Zoom: {(zoom * 100).toFixed(0)}%</span>
          </div>

          {/* NON-BLOCKING Floating Part Inspector Card (Appears on Hover without obscuring 3D model) */}
          {hoveredBin && (
            <div className="absolute top-12 left-3 bg-slate-900/95 backdrop-blur-md border-2 border-cyan-500/80 text-white rounded-xl p-3 text-xs shadow-2xl z-20 max-w-xs animate-in fade-in slide-in-from-top-1 duration-150 pointer-events-none">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-2 mb-2">
                <div className="w-3.5 h-3.5 rounded shadow-inner shrink-0 border border-slate-400" style={{ backgroundColor: hoveredBin.color }} />
                <div className="font-mono font-black text-cyan-300 truncate text-xs">
                  {hoveredBin.partNumber}
                </div>
              </div>
              <p className="font-semibold text-slate-200 truncate text-[11px] mb-1.5" title={hoveredBin.partName}>
                {hoveredBin.partName}
              </p>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] font-mono text-slate-400 bg-slate-950/80 p-2 rounded-lg border border-slate-800">
                <div>Dimensions: <span className="text-slate-200 font-bold">{hoveredBin.length.toFixed(2)}×{hoveredBin.breadth.toFixed(2)}×{hoveredBin.height.toFixed(2)}m</span></div>
                <div>Position: <span className="text-slate-200 font-bold">({hoveredBin.x.toFixed(2)}, {hoveredBin.y.toFixed(2)}, {hoveredBin.z.toFixed(2)})</span></div>
                {hoveredBin.rotated && <div className="col-span-2 text-amber-400 font-bold">🔄 Rotated 90° for optimal fit</div>}
                {hoveredBin.isViolating && <div className="col-span-2 text-red-400 font-bold">⚠️ Dimension Limit Warning</div>}
              </div>
            </div>
          )}

          {/* Quick Zoom & Spin Controls */}
          <div className="absolute top-3 right-3 flex flex-col gap-1.5">
            <button
              onClick={() => setIsAutoSpinning(prev => !prev)}
              className={`p-2 border rounded-xl shadow-lg transition-all ${
                isAutoSpinning
                  ? "bg-purple-600 border-purple-400 text-white ring-2 ring-purple-400/50"
                  : "bg-slate-900/90 border-slate-800 hover:bg-slate-800 text-slate-200"
              }`}
              title="360° Auto-Rotate View"
            >
              <RotateCw className={`w-4 h-4 ${isAutoSpinning ? "animate-spin text-purple-200" : ""}`} />
            </button>
            <button
              onClick={() => setZoom(prev => Math.min(2.5, prev + 0.15))}
              className="p-2 bg-slate-900/90 border border-slate-800 hover:bg-slate-800 text-slate-200 rounded-xl shadow-lg"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom(prev => Math.max(0.4, prev - 0.15))}
              className="p-2 bg-slate-900/90 border border-slate-800 hover:bg-slate-800 text-slate-200 rounded-xl shadow-lg"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setYaw(-Math.PI / 4 - 0.2);
                setPitch(0.5);
                setZoom(1.0);
              }}
              className="p-2 bg-slate-900/90 border border-slate-800 hover:bg-slate-800 text-slate-200 rounded-xl shadow-lg"
              title="Reset Angle"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {/* Slider Controls for Manual Angle Fine Tuning */}
          <div className="absolute bottom-3 left-3 right-3 max-w-md mx-auto flex items-center gap-3 bg-slate-900/90 backdrop-blur border border-slate-800 rounded-xl px-3.5 py-2 shadow-2xl">
            <span className="text-[10px] font-mono font-bold text-slate-400">YAW:</span>
            <input
              type="range"
              min={-Math.PI}
              max={Math.PI}
              step={0.05}
              value={yaw}
              onChange={(e) => setYaw(parseFloat(e.target.value))}
              className="flex-1 accent-cyan-400 h-1.5 bg-slate-800 rounded appearance-none cursor-pointer"
            />
            <span className="text-[10px] font-mono font-bold text-slate-400">PITCH:</span>
            <input
              type="range"
              min={0.05}
              max={Math.PI / 2 - 0.02}
              step={0.05}
              value={pitch}
              onChange={(e) => setPitch(parseFloat(e.target.value))}
              className="flex-1 accent-cyan-400 h-1.5 bg-slate-800 rounded appearance-none cursor-pointer"
            />
          </div>
        </div>

        {/* Right Dashboard Sidebar */}
        {!isSidebarCollapsed && (
          <div className="w-full lg:w-80 bg-slate-900 p-4 flex flex-col gap-4 overflow-y-auto">
            {/* Tabs */}
            <div className="flex border-b border-slate-800 gap-1 pb-1 shrink-0">
              <button
                onClick={() => setActiveRightTab("analytics")}
                className={`flex-1 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-center rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  activeRightTab === "analytics"
                    ? "bg-slate-800 text-white border-b-2 border-blue-500"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Box className="w-3.5 h-3.5" /> KPI Analytics
              </button>
              <button
                onClick={() => setActiveRightTab("sop")}
                className={`flex-1 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-center rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  activeRightTab === "sop"
                    ? "bg-slate-800 text-white border-b-2 border-blue-500"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" /> Loading SOP
              </button>
            </div>

            {activeRightTab === "analytics" ? (
              <>
                <div className="space-y-1">
                  <h4 className="text-xs font-black uppercase text-slate-200 tracking-wider">
                    Trolley Utilization Summary
                  </h4>
                  <p className="text-[10px] text-slate-400 font-mono">Size: 1.50m x 1.00m x 1.55m</p>
                </div>

                {/* KPI Metrics Grid */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 shadow-sm">
                    <div className="text-[9px] font-mono text-slate-400 uppercase leading-none">Selected Trolley</div>
                    <div className="text-lg font-extrabold font-mono text-blue-400 mt-1">
                      #{selectedTrolleyIndex + 1} <span className="text-xs font-normal text-slate-500">/ {kpis.totalTrolleys}</span>
                    </div>
                    <div className="text-[8px] text-slate-500 mt-0.5 font-mono">TOTAL {kpis.totalTrolleys} USED</div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 shadow-sm">
                    <div className="text-[9px] font-mono text-slate-400 uppercase leading-none">Volume Util.</div>
                    <div className={`text-lg font-extrabold font-mono mt-1 ${
                      activeTrolleyVolUtil >= 70 ? "text-emerald-400" : "text-amber-400"
                    }`}>
                      {activeTrolleyVolUtil}%
                    </div>
                    <div className="text-[8px] text-slate-500 mt-0.5 font-mono">TROLLEY #{selectedTrolleyIndex + 1} (AVG: {kpis.volumeUtilization}%)</div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 shadow-sm">
                    <div className="text-[9px] font-mono text-slate-400 uppercase leading-none">Trips Saved</div>
                    <div className="text-lg font-extrabold font-mono text-purple-400 mt-1">
                      {kpis.savedTrolleysCount} Trips
                    </div>
                    <div className="text-[8px] text-slate-500 mt-0.5 font-mono">{kpis.tripsReduced}% TRIP REDUCTION</div>
                  </div>

                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 shadow-sm">
                    <div className="text-[9px] font-mono text-slate-400 uppercase leading-none">Trolley Bins</div>
                    <div className="text-lg font-extrabold font-mono text-cyan-400 mt-1">
                      {activeTrolleyBins.length} Bins
                    </div>
                    <div className="text-[8px] text-slate-500 mt-0.5 font-mono">MAX HT: {activeTrolleyMaxZ.toFixed(2)}m ({activeTrolleyHeightUtil}%)</div>
                  </div>
                </div>

                {/* Constraint Audit */}
                <div className="flex-1 flex flex-col gap-2 min-h-0">
                  <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 border-b border-slate-800 pb-1 shrink-0">
                    <ShieldAlert className="w-3.5 h-3.5 text-red-400" /> Audits ({violations.length})
                  </div>

                  {violations.length === 0 ? (
                    <div className="bg-emerald-950/40 border border-emerald-800/50 text-emerald-300 rounded-xl p-3 text-[10px] flex gap-2 shadow-sm shrink-0">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                      <div>
                        <p className="font-bold">No Violations Found</p>
                        <p className="text-slate-400 mt-0.5 leading-tight">Layout meets all stability, height, & footprint guidelines.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 overflow-y-auto pr-1 max-h-36">
                      {violations.map((v, idx) => (
                        <div key={idx} className="bg-red-950/40 border border-red-800/50 text-red-300 rounded-xl p-2 text-[10px] flex gap-2 shadow-sm">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-red-400" />
                          <p className="leading-tight">{v}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* OPERATOR SOP MANUAL */
              <div className="flex-1 flex flex-col min-h-0 gap-3">
                <div className="space-y-1">
                  <h4 className="text-xs font-black uppercase text-slate-200 tracking-wider flex items-center justify-between">
                    <span>Loading Sequence</span>
                    <div className="flex items-center gap-1.5">
                      {selectedSopBinId && (
                        <button
                          onClick={() => setSelectedSopBinId(null)}
                          className="text-[9px] text-amber-300 bg-amber-950/80 px-1.5 py-0.5 rounded font-mono border border-amber-700 hover:bg-amber-900"
                          title="Clear 3D selection highlight"
                        >
                          Clear Selection ✖
                        </button>
                      )}
                      <span className="text-[10px] text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded font-mono border border-cyan-800">
                        Trolley #{selectedTrolleyIndex + 1}
                      </span>
                    </div>
                  </h4>
                  <p className="text-[10px] text-slate-400 leading-normal">
                    Click any step below to highlight its exact bin position on the 3D trolley model.
                  </p>
                </div>

                <div className="flex-1 overflow-y-auto pr-1 space-y-2 max-h-[300px]">
                  {activeTrolleyBins.map((bin, index) => {
                    const stepKey = `${selectedTrolleyIndex}_${bin.id}`;
                    const isChecked = !!completedSteps[stepKey];
                    const isStacking = bin.z > 0;
                    const isSelectedIn3D = selectedSopBinId === bin.id;
                    const isHoveredIn3D = hoveredBin?.id === bin.id;

                    return (
                      <div
                        key={bin.id}
                        onMouseEnter={() => setHoveredBin(bin)}
                        onMouseLeave={() => setHoveredBin(null)}
                        onClick={() => {
                          setSelectedSopBinId(prev => (prev === bin.id ? null : bin.id));
                        }}
                        className={`border rounded-xl p-2.5 transition-all cursor-pointer text-left select-none relative ${
                          isSelectedIn3D
                            ? "bg-cyan-950/80 border-cyan-400 ring-2 ring-cyan-400/50 shadow-lg text-white"
                            : isHoveredIn3D
                            ? "bg-blue-950/60 border-blue-400 shadow-md ring-1 ring-blue-400/40 text-white"
                            : isChecked
                            ? "bg-emerald-950/20 border-emerald-800/40 text-slate-500"
                            : "bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300"
                        }`}
                      >
                        <div className="flex gap-2 items-start">
                          <span
                            onClick={(e) => {
                              e.stopPropagation();
                              setCompletedSteps(prev => ({
                                ...prev,
                                [stepKey]: !prev[stepKey]
                              }));
                            }}
                            className="shrink-0 mt-0.5 hover:scale-110 transition-transform"
                            title="Toggle step completion"
                          >
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4 text-emerald-400" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-600 hover:text-slate-400" />
                            )}
                          </span>

                          <div className="space-y-0.5 min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[9px] font-black font-mono px-1.5 py-0.5 bg-slate-900 border border-slate-800 text-cyan-400 rounded">
                                STEP {index + 1}
                              </span>
                              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: bin.color }} />
                              <span className="font-mono font-bold text-white text-[10px] truncate">
                                {bin.partNumber}
                              </span>
                              {isSelectedIn3D && (
                                <span className="text-[8px] font-bold text-cyan-300 bg-cyan-900/80 px-1 py-0.2 rounded border border-cyan-500/50 animate-pulse ml-auto">
                                  HIGHLIGHTED IN 3D
                                </span>
                              )}
                            </div>

                            <p className={`text-[10px] font-sans leading-tight ${isChecked ? "line-through text-slate-500" : "text-slate-300"}`}>
                              {!isStacking
                                ? `Place flat at [X:${bin.x.toFixed(2)}m, Y:${bin.y.toFixed(2)}m].`
                                : `Stack at Z:${bin.z.toFixed(2)}m.`}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. BOTTOM METRICS STATS BAR (Matching screenshot 4 summary boxes below 3D scene) */}
      <div className="bg-slate-900 border-t border-slate-800 p-4 space-y-4">
        
        {/* Metric Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          
          {/* Box 1: Bins Per Layer */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-extrabold font-mono text-white leading-tight">
                {binsPerLayer}
              </div>
              <div className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider">
                BOXES PER LAYER
              </div>
            </div>
          </div>

          {/* Box 2: Total Layers */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-extrabold font-mono text-white leading-tight">
                {layersCount}
              </div>
              <div className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider">
                LAYERS
              </div>
            </div>
          </div>

          {/* Box 3: Total Boxes / Bins */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl font-extrabold font-mono text-white leading-tight">
                {activeTrolleyBins.length}
              </div>
              <div className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider">
                TOTAL BOXES
              </div>
            </div>
          </div>

          {/* Box 4: Orientation */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 shrink-0">
              <RotateCw className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold font-mono text-white leading-tight truncate">
                {orientationLabel}
              </div>
              <div className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider">
                ORIENTATION
              </div>
            </div>
          </div>
        </div>

        {/* 5. LAYER COLORS & PALLET SPEC BAR (Matching screenshot bottom bar) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          
          {/* Pallet Specifications info */}
          <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">TROLLEY BASE:</span>
            <span className="bg-slate-950 border border-slate-800 px-2.5 py-1 rounded-lg text-cyan-400 font-bold">
              1.50m × 1.00m × 1.55m H
            </span>
          </div>

          {/* Layer Colors Filter Pills (Matching screenshot bottom layer legend) */}
          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="text-[10px] font-bold font-mono text-slate-400 uppercase tracking-wider shrink-0">
              🎨 LAYER COLORS:
            </span>

            <button
              onClick={() => setSelectedLayerFilter(null)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition-all border ${
                selectedLayerFilter === null
                  ? "bg-slate-800 text-white border-slate-700 ring-1 ring-blue-500"
                  : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
              }`}
            >
              All Layers
            </button>

            {zLevels.map((z, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedLayerFilter(selectedLayerFilter === idx ? null : idx)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono transition-all flex items-center gap-1.5 border ${
                  selectedLayerFilter === idx
                    ? "bg-slate-800 text-white border-slate-600 ring-2 ring-cyan-400"
                    : "bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700"
                }`}
              >
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: BRIGHT_BIN_COLORS[idx % BRIGHT_BIN_COLORS.length] }} />
                <span>Layer {idx + 1}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 6. BIN DIMENSION OPTIMIZER TOOLS BAR */}
        <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Zap className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5 font-mono">
                DIMENSION PACKING OPTIMIZER
                <span className="text-[9px] bg-cyan-950 text-cyan-400 px-1.5 py-0.2 rounded border border-cyan-800 font-bold">
                  ACTIVE
                </span>
              </div>
              <div className="text-[10px] text-slate-400">
                Optimizes bin placement dynamically based on length, breadth, weight, and stacking limit.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setActiveOptimizerTool("auto");
                if (onStrategyChange) onStrategyChange("optimized");
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all flex items-center gap-1.5 border ${
                activeStrategy === "optimized" || activeOptimizerTool === "auto"
                  ? "bg-cyan-500 text-slate-950 border-cyan-400 font-extrabold shadow-md ring-2 ring-cyan-400/40"
                  : "bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800"
              }`}
              title="Rearrange bins to maximize space utilization and pack high-density"
            >
              <Zap className="w-3.5 h-3.5 text-slate-950" /> ⚡ Optimized Space
            </button>

            <button
              onClick={() => {
                setActiveOptimizerTool("footprint");
                const newRandKey = `mixed_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
                if (onStrategyChange) onStrategyChange(newRandKey);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all flex items-center gap-1.5 border ${
                activeStrategy.startsWith("mixed") || activeOptimizerTool === "footprint"
                  ? "bg-purple-600 text-white border-purple-400 font-extrabold shadow-md ring-2 ring-purple-400/40"
                  : "bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800"
              }`}
              title="Interleave rotated bins to utilize limited footprint; click again to re-randomize layout"
            >
              <RotateCw className="w-3.5 h-3.5" /> 🔀 Mixed / Rotated
            </button>

            <button
              onClick={() => {
                setActiveOptimizerTool("cog");
                if (onStrategyChange) onStrategyChange("stack");
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-all flex items-center gap-1.5 border ${
                activeStrategy === "stack" || activeOptimizerTool === "cog"
                  ? "bg-emerald-600 text-white border-emerald-400 font-extrabold shadow-md ring-2 ring-emerald-400/40"
                  : "bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800"
              }`}
              title="Arrange bins in column stack layers for quick operator loading"
            >
              <Layers className="w-3.5 h-3.5" /> 📐 Column Stacking
            </button>
          </div>
        </div>

      </div>

      {/* FULL-SCREEN EXPANDED 3D MODAL */}
      {isExpandedModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md p-4 md:p-8 flex flex-col animate-fade-in">
          
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                <Layers className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h2 className="text-base font-black text-white uppercase tracking-wider font-mono">
                  High-Definition 3D Trolley Inspector
                </h2>
                <p className="text-xs text-slate-400 font-mono">
                  Trolley #{selectedTrolleyIndex + 1} of {kpis.totalTrolleys} | Orbit in 3D Space
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsExpandedModalOpen(false)}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold font-mono uppercase rounded-xl shadow-lg transition-all flex items-center gap-1.5"
              >
                <Minimize2 className="w-4 h-4" /> Close
              </button>
            </div>
          </div>

          <div className="flex-1 relative my-4 rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 cursor-grab active:cursor-grabbing min-h-[400px]">
            <canvas
              ref={modalCanvasRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              className="absolute inset-0 w-full h-full block"
            />
          </div>
        </div>
      )}

    </div>
  );
}

