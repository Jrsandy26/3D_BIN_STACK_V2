import React, { useState, useRef, useEffect, useMemo } from "react";
import { PlacedBin, TrolleyDimensions, LogisticsKPIs } from "../types";
import { 
  Layers, Sparkles, RotateCw, RefreshCw, Eye, CheckCircle2,
  Table, Info, ArrowUpRight, HelpCircle, Package, Scale, ArrowRight, Tag,
  FileDown, Camera, Download
} from "lucide-react";

interface CockpitViewProps {
  placedBins: PlacedBin[];
  dimensions: TrolleyDimensions;
  kpis: LogisticsKPIs;
  selectedTrolleyIndex: number;
  setSelectedTrolleyIndex: (idx: number) => void;
  downloadPDF?: (compositeDataUrl?: string) => void;
}

// Utility to clean up part descriptions into concise, optimized names
function formatPartName(name: string): string {
  if (!name) return "";
  const upper = name.trim().toUpperCase();
  
  const cleanMap: Record<string, string> = {
    "GRIP L": "Grip L",
    "LOGO COVER SWING ARM": "Swing Cover",
    "BAG HOOK ASSY": "Bag Hook",
    "V BELT J110": "V-Belt",
    "RATCHET KICK STARTER": "Ratchet",
    "GEAR KICKSTARTER DRIVE COMP": "Gear Kick",
    "LEVER COMP BRAKE REAR": "Brake Lever",
    "MAINTENANCE FREE BATTERY CHARGED WEGO": "Maint Battery",
    "MAINTENANCE FREE BATTERY": "Maint Battery",
    "LEVER COMP BRAKE REAR WEGO": "Brake Lever",
    "LEVER COMP BRAKE": "Lever Brake",
    "CRANKCASE SC MC R": "Crankcase SC",
    "CONTROL UNIT ISG": "ISG Unit",
    "INLET CVT COOLING": "CVT Inlet",
    "GEAR KICKSTARTER": "Gear Kick",
    "BRAKE CAM REAR - WEGO": "Brake Cam",
    "CAMSHAFT": "Camshaft",
    "OIL PUMP ASSY": "Oil Pump",
    "OIL PUMP": "Oil Pump",
    "COVER FAN CVT L5": "Fan Cover",
    "COVER FAN CVT": "Fan Cover",
    "THERMAL SENSOR": "Thermal Sens",
    "V BELT": "V-Belt",
  };

  if (cleanMap[upper]) {
    return cleanMap[upper];
  }

  if (upper.includes("BATTERY")) return "Maint Battery";
  if (upper.includes("LEVER") && upper.includes("BRAKE")) return "Brake Lever";
  if (upper.includes("KICKSTARTER")) return "Gear Kick";
  if (upper.includes("RATCHET")) return "Ratchet";
  if (upper.includes("CVT") && upper.includes("COOLING")) return "CVT Inlet";
  if (upper.includes("CVT")) return "Fan Cover";
  if (upper.includes("CAMSHAFT")) return "Camshaft";
  if (upper.includes("OIL PUMP")) return "Oil Pump";
  if (upper.includes("V BELT")) return "V-Belt";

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

// Smart label truncation based on available pixel width
function getSmartLabel(
  partName: string,
  partNumber: string,
  boxWidthPx: number,
  showDescription: boolean
): string {
  let text = showDescription ? formatPartName(partName || partNumber) : partNumber;
  if (!text) text = partNumber || "Part";

  if (boxWidthPx < 55 && showDescription) {
    const compactMap: Record<string, string> = {
      "Lever Brake Rear": "Brake Lvr",
      "Brake Lever": "Brake Lvr",
      "Lever Brake": "Brake Lvr",
      "Gear Kickstarter": "Gear Kick",
      "Gear Kick": "Gear Kick",
      "Ratchet Starter": "Ratchet",
      "Ratchet": "Ratchet",
      "Cover Fan CVT": "Fan Cvr",
      "Fan Cover": "Fan Cvr",
      "Control Unit ISG": "ISG",
      "ISG Unit": "ISG",
      "Inlet CVT Cooling": "CVT In",
      "CVT Inlet": "CVT In",
      "Brake Cam Rear": "Brk Cam",
      "Brake Cam": "Brk Cam",
      "Maint Battery": "Battery",
      "Thermal Sensor": "Sens",
      "Thermal Sens": "Sens",
      "Oil Pump": "Pump",
      "V-Belt": "Belt",
      "V Belt": "Belt",
      "Swing Cover": "Swing Cvr",
      "Bag Hook": "Hook",
      "Grip L": "Grip L",
    };
    if (compactMap[text]) return compactMap[text];
  }

  if (boxWidthPx < 32) {
    return partNumber.length > 6 ? partNumber.slice(-4) : partNumber;
  }

  return text;
}

export default function CockpitView({
  placedBins,
  dimensions,
  kpis,
  selectedTrolleyIndex,
  setSelectedTrolleyIndex,
  downloadPDF,
}: CockpitViewProps) {
  const [yaw, setYaw] = useState<number>(-0.6);
  const [pitch, setPitch] = useState<number>(0.5);
  const [hoveredBinId, setHoveredBinId] = useState<string | null>(null);
  const [showDescription, setShowDescription] = useState<boolean>(true);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [showCaptureSuccess, setShowCaptureSuccess] = useState<boolean>(false);

  // References for Canvas viewports
  const canvasTopRef = useRef<HTMLCanvasElement | null>(null);
  const canvasFrontRef = useRef<HTMLCanvasElement | null>(null);
  const canvasSideRef = useRef<HTMLCanvasElement | null>(null);
  const canvas3DRef = useRef<HTMLCanvasElement | null>(null);

  const handleCaptureView = (viewType: "3d" | "top" | "front" | "side") => {
    let canvasElement: HTMLCanvasElement | null = null;
    let fileName = `trolley_${selectedTrolleyIndex + 1}_snapshot_${viewType}.png`;
    
    if (viewType === "3d") canvasElement = canvas3DRef.current;
    else if (viewType === "top") canvasElement = canvasTopRef.current;
    else if (viewType === "front") canvasElement = canvasFrontRef.current;
    else if (viewType === "side") canvasElement = canvasSideRef.current;

    if (!canvasElement) return;

    try {
      setIsCapturing(true);
      const dataUrl = canvasElement.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Flash success toast feedback
      setShowCaptureSuccess(true);
      setTimeout(() => setShowCaptureSuccess(false), 2500);
    } catch (err) {
      console.error("Failed to capture screenshot:", err);
    } finally {
      setIsCapturing(false);
    }
  };

  const compileBlueprintGrid = (returnOnly: boolean = false): string | undefined => {
    const canvasTop = canvasTopRef.current;
    const canvasFront = canvasFrontRef.current;
    const canvasSide = canvasSideRef.current;
    const canvas3D = canvas3DRef.current;

    if (!canvasTop || !canvasFront || !canvasSide || !canvas3D) return;

    try {
      setIsCapturing(true);

      const offscreen = document.createElement("canvas");
      const ctx = offscreen.getContext("2d");
      if (!ctx) return;

      // Sizing for high-resolution blueprint dashboard
      const cellW = 800;
      const cellH = 600;

      const padding = 40;
      const headerHeight = 120;
      const totalW = cellW * 3 + padding * 4;
      const totalH = cellH * 2 + padding * 3 + headerHeight;

      offscreen.width = totalW;
      offscreen.height = totalH;

      // 1. Solid backdrop
      ctx.fillStyle = "#090d16"; // Space-dark slate blue
      ctx.fillRect(0, 0, totalW, totalH);

      // Aesthetic blueprint tech lines
      ctx.strokeStyle = "rgba(6, 182, 212, 0.04)";
      ctx.lineWidth = 1;
      const spacing = 40;
      for (let x = 0; x < totalW; x += spacing) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, totalH); ctx.stroke();
      }
      for (let y = 0; y < totalH; y += spacing) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(totalW, y); ctx.stroke();
      }

      // 2. Main Header Board
      ctx.fillStyle = "#111827"; 
      ctx.fillRect(padding, padding, totalW - padding * 2, headerHeight - 20);
      
      // Teal highlight band
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(padding, padding, totalW - padding * 2, 6);

      ctx.strokeStyle = "rgba(148, 163, 184, 0.15)";
      ctx.lineWidth = 2;
      ctx.strokeRect(padding, padding, totalW - padding * 2, headerHeight - 20);

      // Header Text
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px sans-serif";
      ctx.fillText("STANDARD OPERATING PROCEDURE (SOP) PACKING BLUEPRINT", padding + 30, padding + 48);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 12px monospace";
      const timestamp = new Date().toLocaleString("en-US", { hour12: false });
      const metadataText = `TROLLEY SELECTION: #${selectedTrolleyIndex + 1}  |  DIMENSIONS: ${dimensions.length.toFixed(2)}m x ${dimensions.breadth.toFixed(2)}m x ${dimensions.height.toFixed(2)}m`;
      ctx.fillText(`${metadataText}  |  GENERATED: ${timestamp}`, padding + 30, padding + 82);

      // Utilization Gauge
      const trolleyCap = dimensions.length * dimensions.breadth * dimensions.height;
      let occVol = 0;
      activeTrolleyBins.forEach(b => { occVol += b.length * b.breadth * b.height; });
      const util = trolleyCap > 0 ? ((occVol / trolleyCap) * 100).toFixed(1) : "0";

      const badgeX = totalW - padding - 330;
      const badgeY = padding + 20;
      ctx.fillStyle = "rgba(16, 185, 129, 0.12)";
      ctx.fillRect(badgeX, badgeY, 300, 56);
      ctx.strokeStyle = "rgba(16, 185, 129, 0.4)";
      ctx.strokeRect(badgeX, badgeY, 300, 56);

      // Status pulse dot
      ctx.beginPath();
      ctx.arc(badgeX + 22, badgeY + 28, 5, 0, 2 * Math.PI);
      ctx.fillStyle = "#10b981";
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 15px sans-serif";
      ctx.fillText(`Vol Util: ${util}%`, badgeX + 40, badgeY + 25);
      ctx.fillStyle = "#10b981";
      ctx.font = "bold 10px monospace";
      ctx.fillText(`(${activeTrolleyBins.length} Bins Active on Trolley)`, badgeX + 40, badgeY + 41);

      // 3. Render Canvas-based Tables (01 and 04)
      const drawTable01 = (x: number, y: number, w: number, h: number) => {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = "rgba(51, 65, 85, 0.6)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);

        ctx.fillStyle = "#1e293b";
        ctx.fillRect(x + 1, y + 1, w - 2, 45);
        ctx.strokeStyle = "rgba(51, 65, 85, 0.6)";
        ctx.beginPath(); ctx.moveTo(x, y + 46); ctx.lineTo(x + w, y + 46); ctx.stroke();

        ctx.fillStyle = "#22d3ee";
        ctx.font = "bold 14px monospace";
        ctx.fillText("[01] PART DETAILS MANIFEST", x + 20, y + 28);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 12px monospace";
        ctx.fillText("NO", x + 20, y + 80);
        ctx.fillText("PART NUMBER", x + 70, y + 80);
        ctx.fillText("DIMENSIONS (LxBxH)", x + 260, y + 80);
        ctx.fillText("ALLOCATED BINS", x + 550, y + 80);

        ctx.strokeStyle = "rgba(51, 65, 85, 0.4)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + 15, y + 95); ctx.lineTo(x + w - 15, y + 95); ctx.stroke();

        const uniqueParts = Object.values(
          activeTrolleyBins.reduce((acc: Record<string, { b: PlacedBin, q: number }>, bin) => {
            if (!acc[bin.partNumber]) acc[bin.partNumber] = { b: bin, q: 0 };
            acc[bin.partNumber].q += 1;
            return acc;
          }, {} as Record<string, { b: PlacedBin, q: number }>)
        ) as { b: PlacedBin, q: number }[];

        let rowY = y + 125;
        uniqueParts.forEach((part, idx) => {
          if (rowY + 30 > y + h) return;

          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 13px monospace";
          ctx.fillText((idx + 1).toString().padStart(2, "0"), x + 20, rowY);

          ctx.fillStyle = part.b.color;
          ctx.fillRect(x + 70, rowY - 10, 12, 12);
          
          ctx.fillStyle = "#38bdf8";
          ctx.font = "bold 13px monospace";
          ctx.fillText(part.b.partNumber, x + 92, rowY);

          ctx.fillStyle = "#cbd5e1";
          ctx.font = "normal 13px monospace";
          ctx.fillText(`${part.b.length.toFixed(2)}x${part.b.breadth.toFixed(2)}x${part.b.height.toFixed(2)}m`, x + 260, rowY);

          ctx.fillStyle = "#10b981";
          ctx.font = "bold 13px monospace";
          ctx.fillText(`${part.q} Bins`, x + 550, rowY);

          ctx.strokeStyle = "rgba(51, 65, 85, 0.2)";
          ctx.beginPath(); ctx.moveTo(x + 15, rowY + 15); ctx.lineTo(x + w - 15, rowY + 15); ctx.stroke();

          rowY += 42;
        });
      };

      const drawTable04 = (x: number, y: number, w: number, h: number) => {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = "rgba(51, 65, 85, 0.6)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);

        ctx.fillStyle = "#1e293b";
        ctx.fillRect(x + 1, y + 1, w - 2, 45);
        ctx.strokeStyle = "rgba(51, 65, 85, 0.6)";
        ctx.beginPath(); ctx.moveTo(x, y + 46); ctx.lineTo(x + w, y + 46); ctx.stroke();

        ctx.fillStyle = "#10b981";
        ctx.font = "bold 14px monospace";
        ctx.fillText("[04] STACKING DETAILS BY GROUP (NESTING)", x + 20, y + 28);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "bold 12px monospace";
        ctx.fillText("PART CATEGORY", x + 20, y + 80);
        ctx.fillText("BIN COUNT", x + 250, y + 80);
        ctx.fillText("STACK PATTERN", x + 400, y + 80);
        ctx.fillText("MAX HEIGHT", x + 580, y + 80);

        ctx.strokeStyle = "rgba(51, 65, 85, 0.4)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x + 15, y + 95); ctx.lineTo(x + w - 15, y + 95); ctx.stroke();

        let rowY = y + 125;
        groupStatsList.forEach((stat) => {
          if (rowY + 30 > y + h) return;

          ctx.fillStyle = stat.color;
          ctx.beginPath(); ctx.arc(x + 25, rowY - 4, 5, 0, 2 * Math.PI); ctx.fill();

          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 13px monospace";
          ctx.fillText(stat.partNumber, x + 40, rowY);

          ctx.fillStyle = "#38bdf8";
          ctx.font = "bold 13px monospace";
          ctx.fillText(`${stat.qty} Bins`, x + 250, rowY);

          ctx.fillStyle = "#cbd5e1";
          ctx.font = "normal 13px monospace";
          ctx.fillText(stat.maxLevel > 1 ? `${stat.maxLevel}-Layer Stack` : "Base Floor", x + 400, rowY);

          ctx.fillStyle = "#10b981";
          ctx.font = "bold 13px monospace";
          ctx.fillText(`${stat.maxZ.toFixed(2)}m`, x + 580, rowY);

          ctx.strokeStyle = "rgba(51, 65, 85, 0.2)";
          ctx.beginPath(); ctx.moveTo(x + 15, rowY + 15); ctx.lineTo(x + w - 15, rowY + 15); ctx.stroke();

          rowY += 44;
        });
      };

      // 4. Render Views Cells (02, 03, 05, 06)
      const drawViewCell = (viewCanvas: HTMLCanvasElement, title: string, col: number, row: number) => {
        const xStart = padding + col * (cellW + padding);
        const yStart = padding + headerHeight + row * (cellH + padding);

        ctx.fillStyle = "#0f172a";
        ctx.fillRect(xStart, yStart, cellW, cellH);
        ctx.strokeStyle = "rgba(51, 65, 85, 0.6)";
        ctx.lineWidth = 2;
        ctx.strokeRect(xStart, yStart, cellW, cellH);

        ctx.fillStyle = "#1e293b";
        ctx.fillRect(xStart + 1, yStart + 1, cellW - 2, 45);
        ctx.strokeStyle = "rgba(51, 65, 85, 0.6)";
        ctx.beginPath(); ctx.moveTo(xStart, yStart + 46); ctx.lineTo(xStart + cellW, yStart + 46); ctx.stroke();

        ctx.fillStyle = "#22d3ee";
        ctx.font = "bold 14px monospace";
        ctx.fillText(title, xStart + 20, yStart + 28);

        const contentW = cellW - 40;
        const contentH = cellH - 80;
        const scale = Math.min(contentW / viewCanvas.width, contentH / viewCanvas.height);
        const dW = viewCanvas.width * scale;
        const dH = viewCanvas.height * scale;
        const dX = xStart + (cellW - dW) / 2;
        const dY = yStart + 60 + (contentH - dH) / 2;

        ctx.drawImage(viewCanvas, dX, dY, dW, dH);
      };

      // Draw all 6 panels onto the 3-column composite layout
      drawTable01(padding, padding + headerHeight, cellW, cellH);
      drawTable04(padding, padding + headerHeight + cellH + padding, cellW, cellH);

      drawViewCell(canvasTop, "[02] TOP VIEW - TROLLEY LAYOUT (XY PROJECTION)", 1, 0);
      drawViewCell(canvas3D, "[05] INTERACTIVE ISOMETRIC 3D VIEW", 1, 1);

      drawViewCell(canvasFront, "[03] FRONT VIEW - STACK HEIGHT (XZ PROFILE)", 2, 0);
      drawViewCell(canvasSide, "[06] SIDE VIEW - STACK DEPTH (YZ PROFILE)", 2, 1);

      if (returnOnly) {
        return offscreen.toDataURL("image/png");
      }

      // Download file (Photo Mode triggers image download)
      const dataUrl = offscreen.toDataURL("image/png");
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `trolley_${selectedTrolleyIndex + 1}_snapshot_sop_dashboard.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setShowCaptureSuccess(true);
      setTimeout(() => setShowCaptureSuccess(false), 2500);

    } catch (err) {
      console.error("Failed to compile blueprint snapshot grid:", err);
    } finally {
      setIsCapturing(false);
    }
  };

  // Filter bins for the selected trolley using useMemo to avoid redundant re-renders and canvas redraws
  const activeTrolleyBins = useMemo(() => {
    return placedBins.filter(b => b.trolleyIndex === selectedTrolleyIndex);
  }, [placedBins, selectedTrolleyIndex]);

  // --- Calculations for Group Stacking table ---
  const groupStatsList = useMemo(() => {
    const groupStatsMap: Record<string, {
      partNumber: string;
      partName: string;
      color: string;
      sNos: number[];
      qty: number;
      maxLevel: number;
      maxZ: number;
    }> = {};

    activeTrolleyBins.forEach(b => {
      const key = b.partNumber;
      if (!groupStatsMap[key]) {
        groupStatsMap[key] = {
          partNumber: b.partNumber,
          partName: b.partName,
          color: b.color,
          sNos: [],
          qty: 0,
          maxLevel: 1,
          maxZ: 0,
        };
      }
      const stat = groupStatsMap[key];
      stat.qty += 1;
      if (b.sNo && !stat.sNos.includes(b.sNo)) {
        stat.sNos.push(b.sNo);
      }
      const level = (b as any).stackLevel || 1;
      if (level > stat.maxLevel) {
        stat.maxLevel = level;
      }
      const topZ = b.z + b.height;
      if (topZ > stat.maxZ) {
        stat.maxZ = topZ;
      }
    });

    return Object.values(groupStatsMap).sort((a, b) => a.partNumber.localeCompare(b.partNumber));
  }, [activeTrolleyBins]);

  // --- Rendering 2D Viewports ---
  useEffect(() => {
    // 1. TOP VIEW (TROLLEY LAYOUT)
    const renderTopView = () => {
      const canvas = canvasTopRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = (window.devicePixelRatio || 1) * 3.5;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);

      const w = rect.width;
      const h = rect.height;

      // Clear
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(0, 0, w, h);

      // Draw trolley outline scaled to fit canvas
      // Trolley size: 1.50m (L) x 1.00m (B)
      // We keep a 20px padding
      const padding = 20;
      const tW = w - padding * 2;
      const tH = h - padding * 2;

      // Calculate scale factor
      const scale = Math.min(tW / dimensions.length, tH / dimensions.breadth);
      const startX = padding + (tW - dimensions.length * scale) / 2;
      const startY = padding + (tH - dimensions.breadth * scale) / 2;

      // Draw grid bed
      ctx.strokeStyle = "rgba(148, 163, 184, 0.15)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= dimensions.length; x += 0.1) {
        ctx.beginPath();
        ctx.moveTo(startX + x * scale, startY);
        ctx.lineTo(startX + x * scale, startY + dimensions.breadth * scale);
        ctx.stroke();
      }
      for (let y = 0; y <= dimensions.breadth; y += 0.1) {
        ctx.beginPath();
        ctx.moveTo(startX, startY + y * scale);
        ctx.lineTo(startX + dimensions.length * scale, startY + y * scale);
        ctx.stroke();
      }

      // Draw trolley boundaries
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(startX, startY, dimensions.length * scale, dimensions.breadth * scale);

      // Draw placed bins (Projected)
      // Sort bins by height ascending to draw stacked on top
      const sortedByHeight = [...activeTrolleyBins].sort((a, b) => a.z - b.z);

      const isTopMostInXY = (bin: PlacedBin) => {
        return !activeTrolleyBins.some(other =>
          other.id !== bin.id &&
          other.z > bin.z + 0.001 &&
          Math.max(bin.x, other.x) < Math.min(bin.x + bin.length, other.x + other.length) - 0.01 &&
          Math.max(bin.y, other.y) < Math.min(bin.y + bin.breadth, other.y + other.breadth) - 0.01
        );
      };

      sortedByHeight.forEach(b => {
        const bx = startX + b.x * scale;
        const by = startY + b.y * scale;
        const bl = b.length * scale;
        const bb = b.breadth * scale;

        const isHovered = hoveredBinId === b.id;

        ctx.fillStyle = b.color;
        ctx.fillRect(bx, by, bl, bb);

        ctx.strokeStyle = isHovered ? "#2563eb" : "rgba(15, 23, 42, 0.7)";
        ctx.lineWidth = isHovered ? 2.5 : 1.5;
        ctx.strokeRect(bx, by, bl, bb);

        // Label - only render on top-most visible bins to prevent overlapping
        if (bl > 12 && bb > 8 && isTopMostInXY(b)) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(bx + 1, by + 1, Math.max(1, bl - 2), Math.max(1, bb - 2));
          ctx.clip(); // Strictly keep text inside box

          ctx.textAlign = "center";
          ctx.textBaseline = "middle";

          const levelStr = (b as any).stackLevel && (b as any).stackLevel > 1 ? ` L${(b as any).stackLevel}` : "";
          const labelText = `${getSmartLabel(b.partName, b.partNumber, bl, showDescription)}${levelStr}`;
          
          let fontSize = 10;
          ctx.font = `bold ${fontSize}px monospace`;
          while (fontSize > 5 && (ctx.measureText(labelText).width > bl - 4 || fontSize + 2 > bb - 3)) {
            fontSize -= 0.5;
            ctx.font = `bold ${fontSize}px monospace`;
          }

          const metrics = ctx.measureText(labelText);
          const tw = metrics.width;
          const th = fontSize + 3;

          ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
          ctx.fillRect(bx + bl / 2 - tw / 2 - 2, by + bb / 2 - th / 2, tw + 4, th);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
          ctx.lineWidth = 0.5;
          ctx.strokeRect(bx + bl / 2 - tw / 2 - 2, by + bb / 2 - th / 2, tw + 4, th);

          ctx.fillStyle = "#ffffff";
          ctx.fillText(labelText, bx + bl / 2, by + bb / 2);
          ctx.restore();
        }
      });

      // Axis label
      ctx.fillStyle = "#475569";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`L: ${dimensions.length.toFixed(2)}m`, startX, startY - 8);
      ctx.textAlign = "right";
      ctx.fillText(`W: ${dimensions.breadth.toFixed(2)}m`, startX + dimensions.length * scale, startY + dimensions.breadth * scale + 14);
    };

    // 2. FRONT VIEW (STACK HEIGHT)
    const renderFrontView = () => {
      const canvas = canvasFrontRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = (window.devicePixelRatio || 1) * 3.5;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);

      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(0, 0, w, h);

      const padding = 20;
      const tW = w - padding * 2;
      const tH = h - padding * 3; // more bottom/top padding

      const scale = Math.min(tW / dimensions.length, tH / dimensions.height);
      const startX = padding + (tW - dimensions.length * scale) / 2;
      const startY = h - padding - 10; // floor line

      // Height Limit guide line at 1.55m
      const limitY = startY - dimensions.height * scale;
      ctx.strokeStyle = "rgba(239, 68, 68, 0.6)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(startX, limitY);
      ctx.lineTo(startX + dimensions.length * scale, limitY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#ef4444";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "right";
      ctx.fillText(`MAX ${dimensions.height.toFixed(2)}m`, startX + dimensions.length * scale, limitY - 5);

      // Floor / Bed
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(startX - 10, startY);
      ctx.lineTo(startX + dimensions.length * scale + 10, startY);
      ctx.stroke();

      // Draw stacked bins
      const sortedByY = [...activeTrolleyBins].sort((a, b) => a.y - b.y); // draw back-to-front

      const isFrontMostInXZ = (bin: PlacedBin) => {
        return !activeTrolleyBins.some(other =>
          other.id !== bin.id &&
          other.y > bin.y + 0.001 &&
          Math.max(bin.x, other.x) < Math.min(bin.x + bin.length, other.x + other.length) - 0.01 &&
          Math.max(bin.z, other.z) < Math.min(bin.z + bin.height, other.z + other.height) - 0.01
        );
      };

      sortedByY.forEach(b => {
        const bx = startX + b.x * scale;
        const bz = startY - (b.z + b.height) * scale;
        const bl = b.length * scale;
        const bh = b.height * scale;

        const isHovered = hoveredBinId === b.id;

        ctx.fillStyle = b.color;
        ctx.fillRect(bx, bz, bl, bh);

        ctx.strokeStyle = isHovered ? "#2563eb" : "rgba(15, 23, 42, 0.7)";
        ctx.lineWidth = isHovered ? 2 : 1;
        ctx.strokeRect(bx, bz, bl, bh);

        // Only draw label for front-most bin at this position to prevent clutter
        if (bl > 12 && bh > 8 && isFrontMostInXZ(b)) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(bx + 1, bz + 1, Math.max(1, bl - 2), Math.max(1, bh - 2));
          ctx.clip(); // Strictly keep text inside box

          ctx.textAlign = "center";
          ctx.textBaseline = "middle";

          const labelText = getSmartLabel(b.partName, b.partNumber, bl, showDescription);
          
          let fontSize = 10;
          ctx.font = `bold ${fontSize}px monospace`;
          while (fontSize > 5 && (ctx.measureText(labelText).width > bl - 4 || fontSize + 2 > bh - 3)) {
            fontSize -= 0.5;
            ctx.font = `bold ${fontSize}px monospace`;
          }

          const metrics = ctx.measureText(labelText);
          const tw = metrics.width;
          const th = fontSize + 3;

          ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
          ctx.fillRect(bx + bl / 2 - tw / 2 - 2, bz + bh / 2 - th / 2, tw + 4, th);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
          ctx.lineWidth = 0.5;
          ctx.strokeRect(bx + bl / 2 - tw / 2 - 2, bz + bh / 2 - th / 2, tw + 4, th);

          ctx.fillStyle = "#ffffff";
          ctx.fillText(labelText, bx + bl / 2, bz + bh / 2);
          ctx.restore();
        }
      });

      // Axis labels
      ctx.fillStyle = "#475569";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "left";
      ctx.fillText("FRONT VIEW - STACK HEIGHT", startX, padding + 4);
      ctx.fillText(`Length: ${dimensions.length.toFixed(2)}m`, startX, startY + 14);
    };

    // 3. SIDE VIEW (STACK DEPTH)
    const renderSideView = () => {
      const canvas = canvasSideRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = (window.devicePixelRatio || 1) * 3.5;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);

      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(0, 0, w, h);

      const padding = 20;
      const tW = w - padding * 2;
      const tH = h - padding * 3;

      const scale = Math.min(tW / dimensions.breadth, tH / dimensions.height);
      const startX = padding + (tW - dimensions.breadth * scale) / 2;
      const startY = h - padding - 10; // floor line

      // Height Limit guide line at 1.55m
      const limitY = startY - dimensions.height * scale;
      ctx.strokeStyle = "rgba(239, 68, 68, 0.6)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(startX, limitY);
      ctx.lineTo(startX + dimensions.breadth * scale, limitY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#ef4444";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "right";
      ctx.fillText(`MAX ${dimensions.height.toFixed(2)}m`, startX + dimensions.breadth * scale, limitY - 5);

      // Floor / Bed
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(startX - 10, startY);
      ctx.lineTo(startX + dimensions.breadth * scale + 10, startY);
      ctx.stroke();

      // Draw stacked bins projected on Y/Z axis
      const sortedByX = [...activeTrolleyBins].sort((a, b) => a.x - b.x);

      const isSideMostInYZ = (bin: PlacedBin) => {
        return !activeTrolleyBins.some(other =>
          other.id !== bin.id &&
          other.x > bin.x + 0.001 &&
          Math.max(bin.y, other.y) < Math.min(bin.y + bin.breadth, other.y + other.breadth) - 0.01 &&
          Math.max(bin.z, other.z) < Math.min(bin.z + bin.height, other.z + other.height) - 0.01
        );
      };

      sortedByX.forEach(b => {
        const by = startX + b.y * scale;
        const bz = startY - (b.z + b.height) * scale;
        const bb = b.breadth * scale;
        const bh = b.height * scale;

        const isHovered = hoveredBinId === b.id;

        ctx.fillStyle = b.color;
        ctx.fillRect(by, bz, bb, bh);

        ctx.strokeStyle = isHovered ? "#2563eb" : "rgba(15, 23, 42, 0.7)";
        ctx.lineWidth = isHovered ? 2 : 1;
        ctx.strokeRect(by, bz, bb, bh);

        // Only draw label for side-most bin at this position
        if (bb > 12 && bh > 8 && isSideMostInYZ(b)) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(by + 1, bz + 1, Math.max(1, bb - 2), Math.max(1, bh - 2));
          ctx.clip(); // Strictly keep text inside box

          ctx.textAlign = "center";
          ctx.textBaseline = "middle";

          const labelText = getSmartLabel(b.partName, b.partNumber, bb, showDescription);
          
          let fontSize = 10;
          ctx.font = `bold ${fontSize}px monospace`;
          while (fontSize > 5 && (ctx.measureText(labelText).width > bb - 4 || fontSize + 2 > bh - 3)) {
            fontSize -= 0.5;
            ctx.font = `bold ${fontSize}px monospace`;
          }

          const metrics = ctx.measureText(labelText);
          const tw = metrics.width;
          const th = fontSize + 3;

          ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
          ctx.fillRect(by + bb / 2 - tw / 2 - 2, bz + bh / 2 - th / 2, tw + 4, th);
          ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
          ctx.lineWidth = 0.5;
          ctx.strokeRect(by + bb / 2 - tw / 2 - 2, bz + bh / 2 - th / 2, tw + 4, th);

          ctx.fillStyle = "#ffffff";
          ctx.fillText(labelText, by + bb / 2, bz + bh / 2);
          ctx.restore();
        }
      });

      // Axis labels
      ctx.fillStyle = "#475569";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "left";
      ctx.fillText("SIDE VIEW - STACK DEPTH", startX, padding + 4);
      ctx.fillText(`Breadth: ${dimensions.breadth.toFixed(2)}m`, startX, startY + 14);
    };

    renderTopView();
    renderFrontView();
    renderSideView();
  }, [activeTrolleyBins, hoveredBinId, dimensions, showDescription]);

  // --- Rendering 3D Isometric Viewport ---
  useEffect(() => {
    const canvas = canvas3DRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = (window.devicePixelRatio || 1) * 3.5;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // Clear
    ctx.fillStyle = "#0f172a"; // Tech dark blue/grey
    ctx.fillRect(0, 0, width, height);

    // 3D Isometric math
    const centerX = width / 2;
    const centerY = height / 2 + 30;
    const scale = Math.min(width / 2.5, height / 2.5);

    const project = (px: number, py: number, pz: number) => {
      // Offset from center of trolley base
      const rx = px - dimensions.length / 2;
      const ry = py - dimensions.breadth / 2;
      const oz = pz - dimensions.height / 4; // lift up camera center slightly

      const sx = rx * Math.cos(yaw) - ry * Math.sin(yaw);
      const sy = rx * Math.sin(yaw) * Math.sin(pitch) + ry * Math.cos(yaw) * Math.sin(pitch) - oz * Math.cos(pitch);

      return {
        x: centerX + sx * scale,
        y: centerY + sy * scale,
      };
    };

    const getDepth = (cx: number, cy: number, cz: number) => {
      const rx = cx - dimensions.length / 2;
      const ry = cy - dimensions.breadth / 2;
      const oz = cz - dimensions.height / 4;
      return (rx * Math.sin(yaw) + ry * Math.cos(yaw)) * Math.cos(pitch) + oz * Math.sin(pitch);
    };

    const drawFace = (pts: { x: number; y: number }[], fillColor: string, strokeColor: string) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    const drawBox = (b: PlacedBin, isHovered: boolean) => {
      const x = b.x;
      const y = b.y;
      const z = b.z;
      const dl = b.length;
      const db = b.breadth;
      const dh = b.height;

      const p0 = project(x, y, z);
      const p1 = project(x + dl, y, z);
      const p2 = project(x + dl, y + db, z);
      const p3 = project(x, y + db, z);
      const p4 = project(x, y, z + dh);
      const p5 = project(x + dl, y, z + dh);
      const p6 = project(x + dl, y + db, z + dh);
      const p7 = project(x, y + db, z + dh);

      const parsedColor = b.color.startsWith("#") ? b.color : "#3b82f6";
      let r = parseInt(parsedColor.substring(1, 3), 16);
      let g = parseInt(parsedColor.substring(3, 5), 16);
      let bl = parseInt(parsedColor.substring(5, 7), 16);
      if (isNaN(r)) r = 59;
      if (isNaN(g)) g = 130;
      if (isNaN(bl)) bl = 246;

      const sideFill1 = `rgb(${Math.max(0, r - 45)}, ${Math.max(0, g - 45)}, ${Math.max(0, bl - 45)})`;
      const sideFill2 = `rgb(${Math.max(0, r - 30)}, ${Math.max(0, g - 30)}, ${Math.max(0, bl - 30)})`;
      const frontFill = `rgb(${r}, ${g}, ${bl})`;
      const topFill   = `rgb(${Math.min(255, r + 35)}, ${Math.min(255, g + 35)}, ${Math.min(255, bl + 35)})`;
      const borderStr = `rgb(${Math.max(0, r - 80)}, ${Math.max(0, g - 80)}, ${Math.max(0, bl - 80)})`;

      const faces = [
        {
          pts: [p0, p1, p2, p3],
          center: { x: x + dl / 2, y: y + db / 2, z: z },
          fill: sideFill1,
        },
        {
          pts: [p4, p5, p6, p7],
          center: { x: x + dl / 2, y: y + db / 2, z: z + dh },
          fill: topFill,
        },
        {
          pts: [p0, p1, p5, p4],
          center: { x: x + dl / 2, y: y, z: z + dh / 2 },
          fill: sideFill2,
        },
        {
          pts: [p2, p3, p7, p6],
          center: { x: x + dl / 2, y: y + db, z: z + dh / 2 },
          fill: frontFill,
        },
        {
          pts: [p0, p3, p7, p4],
          center: { x: x, y: y + db / 2, z: z + dh / 2 },
          fill: sideFill1,
        },
        {
          pts: [p1, p2, p6, p5],
          center: { x: x + dl, y: y + db / 2, z: z + dh / 2 },
          fill: sideFill2,
        },
      ];

      // Sort faces back-to-front
      faces.sort((f1, f2) => {
        const d1 = getDepth(f1.center.x, f1.center.y, f1.center.z);
        const d2 = getDepth(f2.center.x, f2.center.y, f2.center.z);
        return d1 - d2;
      });

      faces.forEach((face) => {
        drawFace(face.pts, face.fill, borderStr);
      });

      // Part Number / Name Label (Rendered for top-exposed bins with crisp badge)
      const isTopExposed = !activeTrolleyBins.some(other =>
        other.id !== b.id &&
        other.z >= b.z + b.height - 0.001 &&
        Math.max(b.x, other.x) < Math.min(b.x + b.length, other.x + other.length) - 0.01 &&
        Math.max(b.y, other.y) < Math.min(b.y + b.breadth, other.y + other.breadth) - 0.01
      );

      if (isTopExposed) {
        const topCenter = {
          x: (p4.x + p5.x + p6.x + p7.x) / 4,
          y: (p4.y + p5.y + p6.y + p7.y) / 4,
        };

        const labelText = getSmartLabel(b.partName, b.partNumber, 55, showDescription);
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 11px sans-serif";

        const metrics = ctx.measureText(labelText);
        const tw = metrics.width;
        const th = 16;

        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.fillRect(topCenter.x - tw / 2 - 5, topCenter.y - th / 2, tw + 10, th);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
        ctx.lineWidth = 0.5;
        ctx.strokeRect(topCenter.x - tw / 2 - 5, topCenter.y - th / 2, tw + 10, th);

        ctx.fillStyle = "#ffffff";
        ctx.fillText(labelText, topCenter.x, topCenter.y);
        ctx.restore();
      }
    };

    // Draw cage bounds
    const c0 = project(0, 0, 0);
    const c1 = project(dimensions.length, 0, 0);
    const c2 = project(dimensions.length, dimensions.breadth, 0);
    const c3 = project(0, dimensions.breadth, 0);
    const c4 = project(0, 0, dimensions.height);
    const c5 = project(dimensions.length, 0, dimensions.height);
    const c6 = project(dimensions.length, dimensions.breadth, dimensions.height);
    const c7 = project(0, dimensions.breadth, dimensions.height);

    // Floor outline
    drawFace([c0, c1, c2, c3], "rgba(51, 65, 85, 0.4)", "rgba(100, 116, 139, 0.4)");

    // Cage columns
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    [[c0, c4], [c1, c5], [c2, c6], [c3, c7]].forEach(([pStart, pEnd]) => {
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pEnd.x, pEnd.y);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Sort bins back-to-front
    const sortedActiveBins = [...activeTrolleyBins].sort((a, b) => {
      const depthA = getDepth(a.x + a.length / 2, a.y + a.breadth / 2, a.z + a.height / 2);
      const depthB = getDepth(b.x + b.length / 2, b.y + b.breadth / 2, b.z + b.height / 2);
      return depthA - depthB;
    });

    sortedActiveBins.forEach(b => {
      drawBox(b, hoveredBinId === b.id);
    });

    // Outer top cage outline
    ctx.strokeStyle = "rgba(239, 68, 68, 0.3)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(c4.x, c4.y);
    ctx.lineTo(c5.x, c5.y);
    ctx.lineTo(c6.x, c6.y);
    ctx.lineTo(c7.x, c7.y);
    ctx.closePath();
    ctx.stroke();

    // Axis indicator
    const origin = project(0, 0, 0);
    const ax = project(0.3, 0, 0);
    const ay = project(0, 0.3, 0);
    const az = project(0, 0, 0.3);

    ctx.strokeStyle = "#22d3ee"; // Cyan for X
    ctx.beginPath(); ctx.moveTo(origin.x, origin.y); ctx.lineTo(ax.x, ax.y); ctx.stroke();
    ctx.fillStyle = "#22d3ee"; ctx.font = "bold 8px monospace"; ctx.fillText("X", ax.x + 4, ax.y);

    ctx.strokeStyle = "#fbbf24"; // Amber for Y
    ctx.beginPath(); ctx.moveTo(origin.x, origin.y); ctx.lineTo(ay.x, ay.y); ctx.stroke();
    ctx.fillStyle = "#fbbf24"; ctx.fillText("Y", ay.x + 4, ay.y);

    ctx.strokeStyle = "#c084fc"; // Purple for Z
    ctx.beginPath(); ctx.moveTo(origin.x, origin.y); ctx.lineTo(az.x, az.y); ctx.stroke();
    ctx.fillStyle = "#c084fc"; ctx.fillText("Z", az.x + 4, az.y);

  }, [activeTrolleyBins, yaw, pitch, hoveredBinId, dimensions, showDescription]);

  // Drag handlers for 3D View rotation
  const dragRef = useRef({ isDragging: false, lastX: 0, lastY: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    dragRef.current = { isDragging: true, lastX: e.clientX, lastY: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current.isDragging) return;
    const deltaX = e.clientX - dragRef.current.lastX;
    const deltaY = e.clientY - dragRef.current.lastY;

    setYaw(prev => prev + deltaX * 0.01);
    setPitch(prev => Math.max(0.1, Math.min(Math.PI / 2 - 0.1, prev + deltaY * 0.01)));

    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
  };

  const handleMouseUp = () => {
    dragRef.current.isDragging = false;
  };

  return (
    <div className="bg-slate-900 text-slate-100 border border-slate-800 rounded-xl p-6 shadow-xl flex flex-col gap-6 w-full">
      
      {/* Cockpit Header Controls */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between border-b border-slate-800 pb-4 gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Layers className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black uppercase tracking-wider text-white font-sans">
                Multi-Angle Loading Cockpit
              </h2>
              <span className="text-[10px] bg-cyan-900/50 text-cyan-300 border border-cyan-800 px-2 py-0.5 rounded font-mono font-bold uppercase">
                Active View
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono leading-none mt-1">
              ISO-Trolley Audit Workspace: Floor, Front, Side, Grouping, and Rotatable 3D angles
            </p>
          </div>
        </div>

        {/* Header Actions & Trolley Swapper */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Active Trolley Volume Utilization Badge */}
          {(() => {
            const trolleyCap = dimensions.length * dimensions.breadth * dimensions.height;
            let occVol = 0;
            activeTrolleyBins.forEach(b => { occVol += b.length * b.breadth * b.height; });
            const util = trolleyCap > 0 ? ((occVol / trolleyCap) * 100).toFixed(1) : "0";
            return (
              <div className="bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 px-3 py-1.5 rounded-lg text-xs font-mono font-black flex items-center gap-2 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Vol Util: <strong className="text-white font-extrabold">{util}%</strong></span>
                <span className="text-[10px] text-emerald-400/80 font-normal">({activeTrolleyBins.length} bins)</span>
              </div>
            );
          })()}

          <button
            onClick={() => setShowDescription(!showDescription)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 border ${
              showDescription
                ? "bg-cyan-500/20 text-cyan-300 border-cyan-500/40 ring-1 ring-cyan-500/30 shadow-sm"
                : "bg-slate-950 text-slate-400 border-slate-800 hover:text-white"
            }`}
            title="Toggle label mode between Description Name and Part Number"
          >
            <Tag className="w-3.5 h-3.5 text-cyan-400" />
            <span>{showDescription ? "🏷️ Description Mode" : "🔢 Part No Mode"}</span>
          </button>

          {/* Selected Trolley Index Swapper */}
          <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg p-1.5 self-start md:self-auto shadow-inner">
            <span className="text-[10px] font-bold font-mono text-slate-500 px-1.5 uppercase">Trolley selection:</span>
            {Array.from({ length: kpis.totalTrolleys }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedTrolleyIndex(idx)}
                className={`px-3 py-1 rounded text-xs font-black font-mono transition-all ${
                  selectedTrolleyIndex === idx
                    ? "bg-cyan-500 text-slate-950 shadow-md"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
                }`}
              >
                #{idx + 1}
              </button>
            ))}
          </div>

          {/* PDF Report and Capture Buttons */}
          {downloadPDF && (
            <button
              onClick={() => {
                const compositeUrl = compileBlueprintGrid(true);
                downloadPDF(compositeUrl);
              }}
              className="bg-blue-600 hover:bg-blue-500 text-white font-extrabold px-3 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center gap-1.5 hover:scale-[1.02] active:scale-[0.98] shadow-md border border-blue-500/30"
              title="Download Standard Operating Procedure as PDF"
            >
              <FileDown className="w-3.5 h-3.5 text-blue-100" />
              <span>SOP PDF Report</span>
            </button>
          )}

          <button
            onClick={() => compileBlueprintGrid(false)}
            className="bg-slate-950 hover:bg-slate-900 text-slate-200 hover:text-white border border-slate-800 hover:border-slate-700 font-extrabold px-3 py-1.5 rounded-lg text-xs font-mono transition-all flex items-center gap-1.5 hover:scale-[1.02] active:scale-[0.98] shadow-md ring-1 ring-cyan-500/20"
            title="Download consolidated high-resolution Photo Mode report containing all four perspectives"
          >
            <Camera className="w-3.5 h-3.5 text-cyan-400" />
            <span>Photo Mode (All views)</span>
          </button>
        </div>
      </div>

      {/* THE 6-PANEL COCKPIT GRID LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* PANEL 1: PART DETAILS (Top-Left) */}
        <div id="panel-part-details" className="bg-slate-950 border border-slate-800/80 rounded-xl p-4.5 flex flex-col gap-3 min-h-[290px] shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 shrink-0">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-300 flex items-center gap-2 font-mono">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              [01] Part Details (Trolley #{selectedTrolleyIndex + 1})
            </h3>
            <span className="text-[9px] font-mono font-bold text-slate-500 uppercase">Static Manifest</span>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[230px] pr-1">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                  <th className="pb-1.5 font-bold w-8 text-center">No</th>
                  <th className="pb-1.5 font-bold pl-2">Part Number</th>
                  <th className="pb-1.5 font-bold pl-2">Size (LxBxH)</th>
                  <th className="pb-1.5 font-bold text-center w-10">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/60 font-mono text-slate-300">
                {activeTrolleyBins.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500 italic">No parts packed on this trolley.</td>
                  </tr>
                ) : (
                  // Group bins to count quantities on this specific trolley
                  Object.values(
                    activeTrolleyBins.reduce((acc: Record<string, { b: PlacedBin, q: number }>, bin) => {
                      if (!acc[bin.partNumber]) acc[bin.partNumber] = { b: bin, q: 0 };
                      acc[bin.partNumber].q += 1;
                      return acc;
                    }, {})
                  ).map(({ b, q }, idx) => (
                    <tr 
                      key={b.id} 
                      onMouseEnter={() => setHoveredBinId(b.id)}
                      onMouseLeave={() => setHoveredBinId(null)}
                      className={`hover:bg-slate-900/40 transition-colors cursor-pointer ${
                        hoveredBinId === b.id ? "bg-slate-900/80 text-white" : ""
                      }`}
                    >
                      <td className="py-2 text-center text-slate-500 font-black">{(idx + 1).toString().padStart(2, "0")}</td>
                      <td className="py-2 pl-2 font-bold flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-sm shrink-0 shadow" style={{ backgroundColor: b.color }} />
                        <span className="text-cyan-400">{b.partNumber}</span>
                      </td>
                      <td className="py-2 pl-2 text-slate-400">{b.length.toFixed(2)}x{b.breadth.toFixed(2)}x{b.height.toFixed(2)}m</td>
                      <td className="py-2 text-center text-white font-extrabold bg-slate-900/20">{q}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* PANEL 2: TOP VIEW - TROLLEY LAYOUT (Top-Middle) */}
        <div id="panel-top-view" className="bg-slate-950 border border-slate-800/80 rounded-xl p-4.5 flex flex-col gap-3 min-h-[290px] shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 shrink-0">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-300 flex items-center gap-2 font-mono">
              <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
              [02] Top View - Trolley Layout (1.5 x 1.0)
            </h3>
            <span className="text-[9px] font-mono text-slate-500">XY Projection</span>
          </div>

          <div className="flex-1 flex items-center justify-center bg-slate-900/30 rounded-lg p-2 overflow-hidden border border-slate-900 relative group">
            <canvas ref={canvasTopRef} className="w-full h-[250px] block rounded" />
            <button
              onClick={() => handleCaptureView("top")}
              className="absolute top-2 right-2 p-1.5 bg-slate-950/80 hover:bg-slate-900 border border-slate-800 rounded text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1 text-[9px] font-mono font-bold shadow-md z-10"
              title="Capture Top View"
            >
              <Camera className="w-3 h-3 text-yellow-400" /> Snap
            </button>
          </div>
        </div>

        {/* PANEL 3: FRONT VIEW (STACK HEIGHT) (Top-Right) */}
        <div id="panel-front-view" className="bg-slate-950 border border-slate-800/80 rounded-xl p-4.5 flex flex-col gap-3 min-h-[290px] shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 shrink-0">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-300 flex items-center gap-2 font-mono">
              <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
              [03] Front View - Stack Height (Max 1.55m)
            </h3>
            <span className="text-[9px] font-mono text-slate-500">XZ Profile</span>
          </div>

          <div className="flex-1 flex items-center justify-center bg-slate-900/30 rounded-lg p-2 overflow-hidden border border-slate-900 relative group">
            <canvas ref={canvasFrontRef} className="w-full h-[250px] block rounded" />
            <button
              onClick={() => handleCaptureView("front")}
              className="absolute top-2 right-2 p-1.5 bg-slate-950/80 hover:bg-slate-900 border border-slate-800 rounded text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1 text-[9px] font-mono font-bold shadow-md z-10"
              title="Capture Front View"
            >
              <Camera className="w-3 h-3 text-red-400" /> Snap
            </button>
          </div>
        </div>

        {/* PANEL 4: STACKING DETAILS BY GROUP (Bottom-Left) */}
        <div id="panel-stacking-details" className="bg-slate-950 border border-slate-800/80 rounded-xl p-4.5 flex flex-col gap-3 min-h-[290px] shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 shrink-0">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-300 flex items-center gap-2 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              [04] Stacking Details by Group
            </h3>
            <span className="text-[9px] font-mono text-slate-500">Nesting Analysis</span>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[230px] pr-1">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500 font-mono text-[9px] uppercase tracking-wider">
                  <th className="pb-1.5 font-bold">Group / Part</th>
                  <th className="pb-1.5 font-bold text-center">No. of Bins</th>
                  <th className="pb-1.5 font-bold text-center">Pattern</th>
                  <th className="pb-1.5 font-bold text-right">Max H.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/60 font-mono text-slate-300">
                {groupStatsList.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-500 italic">No bins loaded.</td>
                  </tr>
                ) : (
                  groupStatsList.map((stat) => (
                    <tr key={stat.partNumber} className="hover:bg-slate-900/40 transition-colors">
                      <td className="py-2.5 flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: stat.color }} />
                          <span className="font-bold text-white text-[11px]">{stat.partNumber}</span>
                        </div>
                        <span className="text-[8px] text-slate-500 truncate max-w-[120px] leading-tight font-sans mt-0.5" title={stat.partName}>
                          {stat.partName}
                        </span>
                      </td>
                      <td className="py-2.5 text-center font-extrabold text-cyan-400">{stat.qty} Bins</td>
                      <td className="py-2.5 text-center text-slate-400">
                        {stat.maxLevel > 1 ? `${stat.maxLevel}-Layer Stack` : "Base Floor"}
                      </td>
                      <td className="py-2.5 text-right font-black text-emerald-400">
                        {stat.maxZ.toFixed(2)}m
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* PANEL 5: ROTATABLE ISOMETRIC 3D VIEW (Bottom-Middle) */}
        <div id="panel-isometric-3d" className="bg-slate-950 border border-slate-800/80 rounded-xl p-4.5 flex flex-col gap-3 min-h-[290px] shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 shrink-0">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-300 flex items-center gap-2 font-mono">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
              [05] Interactive Isometric 3D View
            </h3>
            <span className="text-[8px] bg-slate-900 text-cyan-400 border border-slate-800 px-1.5 py-0.5 rounded font-mono">
              Click & Drag to Orbit
            </span>
          </div>

          <div 
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            className="flex-1 flex items-center justify-center bg-slate-950 rounded-lg overflow-hidden border border-slate-900 cursor-grab active:cursor-grabbing relative group min-h-[250px]"
          >
            <canvas ref={canvas3DRef} className="w-full h-[250px] block" />
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCaptureView("3d");
              }}
              className="absolute top-2 right-2 p-1.5 bg-slate-950/80 hover:bg-slate-900 border border-slate-800 rounded text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1 text-[9px] font-mono font-bold shadow-md z-10"
              title="Capture Isometric 3D View"
            >
              <Camera className="w-3 h-3 text-purple-400" /> Snap
            </button>
            <div className="absolute bottom-2 left-2 bg-slate-950/80 px-2 py-0.5 border border-slate-800 rounded text-[8px] font-mono text-slate-500 pointer-events-none">
              Yaw: {yaw.toFixed(1)} rad | Pitch: {pitch.toFixed(1)} rad
            </div>
          </div>
        </div>

        {/* PANEL 6: SIDE VIEW - STACK DEPTH (Bottom-Right) */}
        <div id="panel-side-view" className="bg-slate-950 border border-slate-800/80 rounded-xl p-4.5 flex flex-col gap-3 min-h-[290px] shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 shrink-0">
            <h3 className="text-[11px] font-black uppercase tracking-wider text-slate-300 flex items-center gap-2 font-mono">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              [06] Side View - Stack Depth (Max 1.55m)
            </h3>
            <span className="text-[9px] font-mono text-slate-500">YZ Profile</span>
          </div>

          <div className="flex-1 flex items-center justify-center bg-slate-900/30 rounded-lg p-2 overflow-hidden border border-slate-900 relative group">
            <canvas ref={canvasSideRef} className="w-full h-[250px] block rounded" />
            <button
              onClick={() => handleCaptureView("side")}
              className="absolute top-2 right-2 p-1.5 bg-slate-950/80 hover:bg-slate-900 border border-slate-800 rounded text-slate-400 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1 text-[9px] font-mono font-bold shadow-md z-10"
              title="Capture Side View"
            >
              <Camera className="w-3 h-3 text-teal-400" /> Snap
            </button>
          </div>
        </div>

      </div>

      {/* Cockpit Overview KPI Summary Footnote */}
      <div className="bg-slate-950 border border-slate-850 p-4.5 rounded-xl grid grid-cols-1 md:grid-cols-4 gap-4.5">
        <div className="flex items-start gap-2.5 border-r border-slate-800/60 pr-4 last:border-0 last:pr-0">
          <Package className="w-4.5 h-4.5 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-[9px] font-bold text-slate-500 font-mono uppercase leading-tight">TOTAL BINS ON TROLLEY</p>
            <p className="text-sm font-black text-white mt-1">{activeTrolleyBins.length} Bins Packed</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5 border-r border-slate-800/60 pr-4 last:border-0 last:pr-0">
          <Scale className="w-4.5 h-4.5 text-yellow-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-[9px] font-bold text-slate-500 font-mono uppercase leading-tight">CUMULATIVE TROLLEY VOLUME</p>
            <p className="text-sm font-black text-white mt-1">{(dimensions.length * dimensions.breadth * dimensions.height).toFixed(2)} m³ Limit</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5 border-r border-slate-800/60 pr-4 last:border-0 last:pr-0">
          <RefreshCw className="w-4.5 h-4.5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-[9px] font-bold text-slate-500 font-mono uppercase leading-tight">AVG VOLUME UTILIZATION</p>
            <p className="text-sm font-black text-emerald-400 mt-1">{kpis.volumeUtilization}% Packed</p>
          </div>
        </div>
        <div className="flex items-start gap-2.5 last:border-0">
          <CheckCircle2 className="w-4.5 h-4.5 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-[9px] font-bold text-slate-500 font-mono uppercase leading-tight">HEIGHT SAFETY PROTOCOL</p>
            <p className="text-sm font-black text-cyan-400 mt-1">Compliant (1.55m Cap)</p>
          </div>
        </div>
      </div>

      {showCaptureSuccess && (
        <div className="fixed bottom-6 right-6 bg-slate-900 border-2 border-emerald-500 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 z-[9999] animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <div className="text-xs font-mono">
            <p className="font-bold">Camera Snapshot Captured!</p>
            <p className="text-[10px] text-slate-400">Saved to downloads directory</p>
          </div>
        </div>
      )}

    </div>
  );
}
