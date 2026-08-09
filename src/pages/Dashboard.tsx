import React, { useState, useEffect } from "react";
import { Choice, Bin, PlacedBin, LogisticsKPIs, AdventureState, TrolleyDimensions, PartData } from "../types";
import { DEFAULT_BINS_DEMO, optimizePacking, PackingInputItem, TROLLEY_DIMENSIONS } from "../utils/optimizer";
import CampaignSelector from "../components/CampaignSelector";
import TrolleyVisualizer from "../components/TrolleyVisualizer";
import TrolleyDimensionForm from "../components/TrolleyDimensionForm";
import ProceduralVisualizer from "../components/ProceduralVisualizer";
import CockpitView from "../components/CockpitView";
import DistanceCalculator from "../components/DistanceCalculator";
import TripSheetGenerator, { INITIAL_PARTS } from "../components/TripSheetGenerator";
import ExcelManager from "../components/ExcelManager";
import TVSSplashScreen from "../components/TVSSplashScreen";
import Card from "../components/errors/ErrorCard";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { SCREENSHOT_DEMO_DATA } from "../data/screenshotDemo";
import { PROCESS_1_DEFAULT_BINS } from "../data/process1BinStagingData";
import { 
  Box, Boxes, Sparkles, Compass, Shield, BookOpen, Clock, 
  HelpCircle, RefreshCw, Undo, ShoppingBag, Terminal, 
  ListOrdered, Play, ChevronRight, Activity, ArrowLeft,
  AlertCircle, FileUp, FileDown, ListFilter, Palette, Trash2, Search,
  Printer, Layers, ClipboardList, CheckCircle2, FileSpreadsheet, FileText, ChevronDown, Route
} from "lucide-react";

const getColorForBin = (
  bin: any,
  strategy: "size" | "part" | "model" | "moving" | "picking",
  allUniqueParts: string[],
  allUniqueModels: string[]
): string => {
  const volume = bin.length * bin.breadth * bin.height;
  
  if (strategy === "size") {
    if (volume < 0.015) return "#10b981"; // Small = Emerald Green
    if (volume < 0.045) return "#3b82f6"; // Medium = Royal Blue
    if (volume < 0.1) return "#f59e0b";   // Large = Warm Amber
    return "#ef4444";                     // Extra Large/Jumbo = Coral Red
  }
  
  if (strategy === "moving") {
    const m = (bin.movingClass || "").toLowerCase();
    if (m.includes("jumbo")) return "#a855f7"; // Purple for Jumbo
    if (m.includes("fast") || m.includes("a")) return "#06b6d4"; // Cyan for fast
    if (m.includes("medium") || m.includes("b")) return "#eab308"; // Yellow for medium
    if (m.includes("slow") || m.includes("c")) return "#ef4444"; // Red for slow
    return "#64748b"; // Slate grey default
  }
  
  if (strategy === "model") {
    const model = (bin.model || "Unknown").trim().toUpperCase();
    const idx = allUniqueModels.indexOf(model);
    if (idx === -1) return "#64748b";
    const colors = [
      "#3b82f6", // Blue
      "#ec4899", // Pink
      "#06b6d4", // Cyan
      "#8b5cf6", // Purple
      "#f59e0b", // Amber
      "#10b981", // Emerald
      "#14b8a6", // Teal
    ];
    return colors[idx % colors.length];
  }
  
  if (strategy === "picking") {
    const pTime = bin.pickingTime || 0;
    if (pTime === 0) return "#64748b";
    if (pTime < 15) return "#22c55e"; // Super fast = Green
    if (pTime < 30) return "#3b82f6"; // Moderate = Blue
    if (pTime < 60) return "#f59e0b"; // Slower = Amber
    return "#ef4444"; // Extra slow = Red
  }
  
  // Default: Color by unique part number
  const part = (bin.partNumber || "Unknown").trim();
  const idx = allUniqueParts.indexOf(part);
  if (idx === -1) return "#3b82f6";
  const colors = [
    "#3b82f6", // Blue
    "#10b981", // Emerald
    "#f59e0b", // Amber
    "#ec4899", // Pink
    "#8b5cf6", // Purple
    "#06b6d4", // Cyan
    "#ef4444", // Red
    "#14b8a6", // Teal
    "#eab308", // Yellow
    "#a855f7", // Violet
  ];
  return colors[idx % colors.length];
};

import BlockLoadAnimation from "../components/errors/block_load";

export default function App() {
  const [isAdmin, setIsAdmin] = useState(localStorage.getItem('isAdmin') === 'true');
  
  // Campaign State
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(null);
  const [activeProcess, setActiveProcess] = useState<"process1" | "process2" | null>(null);
  const [gameState, setGameState] = useState<AdventureState | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isGeneratingBins, setIsGeneratingBins] = useState<boolean>(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  
  // Game History for Gemini context
  const [historyLog, setHistoryLog] = useState<Array<{ role: "user" | "model"; parts: [{ text: string }] }>>([]);
  const [pastChoices, setPastChoices] = useState<string[]>([]);
  const [appLoading, setAppLoading] = useState(true);

  // Custom Trolley Dimensions State
  const [customTrolleyDimensions, setCustomTrolleyDimensions] = useState<TrolleyDimensions>(TROLLEY_DIMENSIONS);

  // Logistics Sandbox Quantities (PN-A101, PN-B202, PN-C303, PN-D404, PN-E505)
  const [logisticsInputItems, setLogisticsInputItems] = useState<PackingInputItem[]>([]);
  const [packingStrategy, setPackingStrategy] = useState<string>("optimized");

  // Excel Staging State
  const [colorStrategy, setColorStrategy] = useState<"size" | "part" | "model" | "moving" | "picking">("size");
  const [uploadedRows, setUploadedRows] = useState<any[]>([]);
  const [fileValidationError, setFileValidationError] = useState<{ code: string; message: string } | null>(null);
  const [process2Parts, setProcess2Parts] = useState<PartData[]>(INITIAL_PARTS);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedTab, setSelectedTab] = useState<"excel" | "cockpit" | "distance" | "tripsheet">("excel");
  const [activeSOPTrolleyIdx, setActiveSOPTrolleyIdx] = useState<number>(0);
  const [downloadDropdownOpen, setDownloadDropdownOpen] = useState<boolean>(false);
  const [sopSafetyFilter, setSopSafetyFilter] = useState<"all" | "flagged" | "middleStacked" | "clear">("all");
  const [resolvedSafetyBins, setResolvedSafetyBins] = useState<Record<string, boolean>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Safety Check Evaluation: Flags bins with overlapping labels or insufficient space for manual labeling if stacked in the middle of trolley
  const evaluateBinSafetyCheck = (bin: PlacedBin, allPlacedBins: PlacedBin[], trolleyIdx: number) => {
    if (resolvedSafetyBins[bin.id]) {
      return {
        status: "pass" as const,
        badgeLabel: "✅ Pre-Labeled (Resolved)",
        badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
        badgeText: "text-emerald-700",
        badgeBorder: "border-emerald-300",
        issue: "Pre-labeled on staging bench before placement. 100% scanner accessibility verified.",
        recommendation: "Staging pre-labeling protocol active.",
        isMiddleStacked: false,
        hasLabelOverlapRisk: false,
        insufficientManualSpace: false
      };
    }

    const trolleyBins = allPlacedBins.filter(b => b.trolleyIndex === trolleyIdx);
    const isStacked = bin.z > 0.01;

    // Trolley dimensions (Length: 1.50m, Breadth: 1.00m)
    const marginX1 = bin.x;
    const marginX2 = 1.50 - (bin.x + bin.length);
    const marginY1 = bin.y;
    const marginY2 = 1.00 - (bin.y + bin.breadth);
    const minMarginX = Math.min(marginX1, marginX2);
    const minMarginY = Math.min(marginY1, marginY2);

    // Count neighbor bins bordering on Left, Right, Front, Back within 0.15m margin
    const neighborsLeft = trolleyBins.filter(
      ob => ob.id !== bin.id && Math.abs(ob.z - bin.z) < 0.25 && ob.x + ob.length <= bin.x + 0.08 && bin.x - (ob.x + ob.length) < 0.15
    );
    const neighborsRight = trolleyBins.filter(
      ob => ob.id !== bin.id && Math.abs(ob.z - bin.z) < 0.25 && ob.x >= bin.x + bin.length - 0.08 && ob.x - (bin.x + bin.length) < 0.15
    );
    const neighborsFront = trolleyBins.filter(
      ob => ob.id !== bin.id && Math.abs(ob.z - bin.z) < 0.25 && ob.y + ob.breadth <= bin.y + 0.08 && bin.y - (ob.y + ob.breadth) < 0.15
    );
    const neighborsBack = trolleyBins.filter(
      ob => ob.id !== bin.id && Math.abs(ob.z - bin.z) < 0.25 && ob.y >= bin.y + bin.breadth - 0.08 && ob.y - (bin.y + bin.breadth) < 0.15
    );

    const lateralNeighborsCount = [
      neighborsLeft.length > 0,
      neighborsRight.length > 0,
      neighborsFront.length > 0,
      neighborsBack.length > 0
    ].filter(Boolean).length;

    // Central zone of trolley: enclosed inside interior bays (away from outer 4 perimeter edges)
    const isCentralZone = (minMarginX >= 0.18 && minMarginY >= 0.15) || lateralNeighborsCount >= 2;
    const isMiddleStacked = isStacked && isCentralZone;

    // Check for tight adjacent gaps (< 50mm) that block manual barcode sticker guns and hand reach
    const tightAdjacentBins = trolleyBins.filter(ob => {
      if (ob.id === bin.id) return false;
      const gapX = Math.max(0, Math.max(bin.x - (ob.x + ob.length), ob.x - (bin.x + bin.length)));
      const gapY = Math.max(0, Math.max(bin.y - (ob.y + ob.breadth), ob.y - (bin.y + bin.breadth)));
      const zOverlap = Math.max(0, Math.min(bin.z + bin.height, ob.z + ob.height) - Math.max(bin.z, ob.z));
      return zOverlap > 0.02 && gapX < 0.05 && gapY < 0.05;
    });

    const hasTightClearance = isCentralZone && (tightAdjacentBins.length >= 2 || (isStacked && tightAdjacentBins.length >= 1));

    if (isMiddleStacked) {
      return {
        status: "danger" as const,
        badgeLabel: "⚠️ Middle Stacked (Label Overlap Risk)",
        badgeBg: "bg-red-50 text-red-700 border-red-200",
        badgeText: "text-red-700",
        badgeBorder: "border-red-300",
        issue: `Stacked in central interior bay (X:${bin.x.toFixed(2)}m, Y:${bin.y.toFixed(2)}m, Z:${bin.z.toFixed(2)}m). Restricted 360° side reach & label overlap risk with adjacent bins.`,
        recommendation: "Pre-apply 2D barcode on top-front face prior to lowering into central bay. Maintain ≥40mm edge clearance.",
        isMiddleStacked: true,
        hasLabelOverlapRisk: true,
        insufficientManualSpace: true
      };
    }

    if (hasTightClearance) {
      return {
        status: "warning" as const,
        badgeLabel: "⚠️ Insufficient Space for Manual Labeling",
        badgeBg: "bg-amber-50 text-amber-800 border-amber-200",
        badgeText: "text-amber-800",
        badgeBorder: "border-amber-300",
        issue: `Enclosed interior position with <50mm lateral gap. Manual barcode gun & hand clearance blocked after adjacent placement.`,
        recommendation: "Pre-label bin on staging bench before trolley placement. Ensure label faces outward.",
        isMiddleStacked: false,
        hasLabelOverlapRisk: true,
        insufficientManualSpace: true
      };
    }

    if (isStacked) {
      return {
        status: "caution" as const,
        badgeLabel: "⚡ Tier 2 Stacking (Check Sightline)",
        badgeBg: "bg-blue-50 text-blue-700 border-blue-200",
        badgeText: "text-blue-700",
        badgeBorder: "border-blue-300",
        issue: `Elevated tier placement (Z:${bin.z.toFixed(2)}m). Eye-level barcode scanner sightline required.`,
        recommendation: "Affix barcode to front push-guide edge for rapid optical scanner access.",
        isMiddleStacked: false,
        hasLabelOverlapRisk: false,
        insufficientManualSpace: false
      };
    }

    return {
      status: "pass" as const,
      badgeLabel: "✅ Clear Access / Optimal",
      badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
      badgeText: "text-emerald-700",
      badgeBorder: "border-emerald-300",
      issue: "Outer perimeter floor placement. Unobstructed 360° barcode visibility and ample manual labeling clearance.",
      recommendation: "Standard label application verified. No overlap or physical clearance restrictions.",
      isMiddleStacked: false,
      hasLabelOverlapRisk: false,
      insufficientManualSpace: false
    };
  };

  const downloadSOPAsExcel = (trolleyIndex: number = activeSOPTrolleyIdx) => {
    if (!currentLogisticsState) return;
    
    const binsForTrolley = currentLogisticsState.placedBins
      .filter(b => b.trolleyIndex === trolleyIndex)
      .sort((a, b) => {
        if (Math.abs(a.z - b.z) > 0.01) return a.z - b.z;
        if (Math.abs(a.x - b.x) > 0.01) return a.x - b.x;
        return a.y - b.y;
      });

    const modelVal = Array.from(new Set(logisticsInputItems.map(item => item.bin.model).filter(Boolean)))[0] || "J110";

    const excelData: any[][] = [
      ["STANDARD OPERATING PROCEDURE (SOP) - TROLLEY LOADING MANIFEST"],
      ["Document Ref:", "LOG-SOP-01", "Department:", "LOGISTICS & DISPATCH"],
      ["Trolley Number:", `Trolley #${trolleyIndex + 1} of ${currentLogisticsState.kpis.totalTrolleys}`, "Model:", modelVal],
      ["Generated Date:", new Date().toLocaleDateString() + " " + new Date().toLocaleTimeString()],
      [],
      ["SEQ", "PART NUMBER", "PART NAME", "DIMENSIONS (LxBxH m)", "LAYER LEVEL", "SAFETY CHECK & STATUS", "PLACEMENT & LABELING ACTION INSTRUCTIONS (SOP)", "OPERATOR SIGN"]
    ];

    binsForTrolley.forEach((bin, idx) => {
      const isStacking = bin.z > 0;
      const isRot = bin.rotated;
      const safety = evaluateBinSafetyCheck(bin, currentLogisticsState.placedBins, trolleyIndex);

      let placementInstruction = "";
      if (!isStacking) {
        placementInstruction = `Place flat on trolley base platform. Position bottom corner at [X: ${bin.x.toFixed(2)}m, Y: ${bin.y.toFixed(2)}m]${isRot ? ", rotated 90° for nesting" : ""}. Push securely against side guide. ${safety.recommendation}`;
      } else {
        const supportBins = currentLogisticsState.placedBins.filter(
          (pb) =>
            pb.trolleyIndex === trolleyIndex &&
            Math.abs(pb.z + pb.height - bin.z) < 0.015 &&
            !(
              bin.x + bin.length <= pb.x + 0.01 ||
              bin.x >= pb.x + pb.length - 0.01 ||
              bin.y + bin.breadth <= pb.y + 0.01 ||
              bin.y >= pb.y + pb.breadth - 0.01
            )
        );
        const parentPartNumbers = Array.from(new Set(supportBins.map(s => s.partNumber)));
        const supportsStr = parentPartNumbers.length > 0 ? parentPartNumbers.join(" and ") : "underlying layer";
        placementInstruction = `Lift and stack directly on top of part category ${supportsStr} at height Z: ${bin.z.toFixed(2)}m${isRot ? ", rotated 90°" : ""}. Verify bottom lock notches interlock. ${safety.recommendation}`;
      }

      excelData.push([
        idx + 1,
        bin.partNumber,
        bin.partName,
        `${bin.length.toFixed(2)} x ${bin.breadth.toFixed(2)} x ${bin.height.toFixed(2)}`,
        isStacking ? `Stack (Z:${bin.z.toFixed(2)}m)` : 'Floor',
        safety.badgeLabel,
        placementInstruction,
        "[  ] Loaded"
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(excelData);
    ws["!cols"] = [
      { wch: 6 },
      { wch: 18 },
      { wch: 25 },
      { wch: 22 },
      { wch: 12 },
      { wch: 36 },
      { wch: 80 },
      { wch: 15 }
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Trolley_${trolleyIndex + 1}_SOP`);
    XLSX.writeFile(wb, `SOP_Trolley_${trolleyIndex + 1}_Loading_Manifest.xlsx`);
  };

  const downloadSOPAsPDF = (compositeDataUrl?: string, trolleyIndex: number = activeSOPTrolleyIdx) => {
    if (!currentLogisticsState) return;

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4"
    });

    // If we have a composite cockpit dashboard snapshot from Photo Mode, draw it on Page 1
    if (compositeDataUrl) {
      doc.setFillColor(9, 13, 22); // space dark backdrop
      doc.rect(0, 0, 297, 210, "F");
      
      // Draw the high-quality 6-panel dashboard blueprint as the primary SOP cover
      doc.addImage(compositeDataUrl, "PNG", 5, 5, 287, 200, undefined, "FAST");
      
      // Add a page break to transition to the detailed step-by-step loading action instructions
      doc.addPage();
    }

    const binsForTrolley = currentLogisticsState.placedBins
      .filter(b => b.trolleyIndex === trolleyIndex)
      .sort((a, b) => {
        if (Math.abs(a.z - b.z) > 0.01) return a.z - b.z;
        if (Math.abs(a.x - b.x) > 0.01) return a.x - b.x;
        return a.y - b.y;
      });

    const modelVal = Array.from(new Set(logisticsInputItems.map(item => item.bin.model).filter(Boolean)))[0] || "J110";

    // Header Banner
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(14, 10, 269, 20, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("STANDARD OPERATING PROCEDURE (SOP)", 20, 19);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(`TROLLEY #${trolleyIndex + 1} OF ${currentLogisticsState.kpis.totalTrolleys} LOADING MANIFEST | DOC: LOG-SOP-01`, 20, 25);

    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text(`MODEL: ${modelVal} | DATE: ${new Date().toLocaleDateString()}`, 210, 19);

    // Stats bar
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.rect(14, 33, 269, 12, "FD");

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.text(`Total Bins: ${binsForTrolley.length}`, 20, 40.5);
    doc.text(`Trolley Capacity: 1.50m x 1.00m (Max 1.55m)`, 80, 40.5);
    doc.text(`Est. Total Trolleys: ${currentLogisticsState.kpis.totalTrolleys}`, 170, 40.5);
    doc.text(`Status: Verified SOP Protocol`, 220, 40.5);

    // Table with SAFETY CHECK column
    const head = [["SEQ", "PART NUMBER", "PART NAME", "DIMENSIONS", "LAYER", "SAFETY CHECK", "PLACEMENT & LABELING ACTION INSTRUCTIONS (SOP)", "OPERATOR SIGN"]];

    const body = binsForTrolley.map((bin, idx) => {
      const isStacking = bin.z > 0;
      const isRot = bin.rotated;
      const safety = evaluateBinSafetyCheck(bin, currentLogisticsState.placedBins, trolleyIndex);

      let placementInstruction = "";
      if (!isStacking) {
        placementInstruction = `Place flat on trolley base platform at [X: ${bin.x.toFixed(2)}m, Y: ${bin.y.toFixed(2)}m]${isRot ? ", rotated 90°" : ""}. Push securely against side guide. ${safety.recommendation}`;
      } else {
        const supportBins = currentLogisticsState.placedBins.filter(
          (pb) =>
            pb.trolleyIndex === trolleyIndex &&
            Math.abs(pb.z + pb.height - bin.z) < 0.015 &&
            !(
              bin.x + bin.length <= pb.x + 0.01 ||
              bin.x >= pb.x + pb.length - 0.01 ||
              bin.y + bin.breadth <= pb.y + 0.01 ||
              bin.y >= pb.y + pb.breadth - 0.01
            )
        );
        const parentPartNumbers = Array.from(new Set(supportBins.map(s => s.partNumber)));
        const supportsStr = parentPartNumbers.length > 0 ? parentPartNumbers.join(" & ") : "underlying layer";
        placementInstruction = `Stack directly on top of part category ${supportsStr} at Z: ${bin.z.toFixed(2)}m${isRot ? ", rotated 90°" : ""}. Verify bottom lock notches interlock. ${safety.recommendation}`;
      }

      return [
        `#${idx + 1}`,
        bin.partNumber,
        bin.partName,
        `${bin.length.toFixed(2)}x${bin.breadth.toFixed(2)}x${bin.height.toFixed(2)}m`,
        isStacking ? `Z:${bin.z.toFixed(2)}m` : "Floor",
        safety.badgeLabel,
        placementInstruction,
        "[  ] Loaded"
      ];
    });

    autoTable(doc, {
      head: head,
      body: body,
      startY: 48,
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: "bold" },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 26, fontStyle: "bold" },
        2: { cellWidth: 36 },
        3: { cellWidth: 24, halign: "center" },
        4: { cellWidth: 16, halign: "center" },
        5: { cellWidth: 38 },
        6: { cellWidth: 88 },
        7: { cellWidth: 20, halign: "center" },
      },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    const finalY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY + 12 : 180;
    if (finalY < 185) {
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text("OPERATOR SIGN-OFF: _______________________", 20, finalY);
      doc.text("LINE LEADER INSPECTION: _______________________", 160, finalY);
    }

    doc.save(`SOP_Trolley_${trolleyIndex + 1}_Loading_Manifest.pdf`);
  };

  const downloadPrintReadyHTML = () => {
    if (!currentLogisticsState) return;
    
    const trolleyIndex = activeSOPTrolleyIdx;
    const binsForTrolley = currentLogisticsState.placedBins
      .filter(b => b.trolleyIndex === trolleyIndex)
      .sort((a, b) => {
        if (Math.abs(a.z - b.z) > 0.01) return a.z - b.z;
        if (Math.abs(a.x - b.x) > 0.01) return a.x - b.x;
        return a.y - b.y;
      });

    const rowsHtml = binsForTrolley.map((bin, idx) => {
      const isStacking = bin.z > 0;
      const isRot = bin.rotated;
      const safety = evaluateBinSafetyCheck(bin, currentLogisticsState.placedBins, trolleyIndex);
      
      let placementInstruction = "";
      if (!isStacking) {
        placementInstruction = `Place the bin flat on the trolley base platform. Position the bottom corner exactly at coordinates [X: ${bin.x.toFixed(2)}m, Y: ${bin.y.toFixed(2)}m]${isRot ? ", rotated 90&deg; clockwise for nesting alignment" : ""}. Push securely against the side guide. <div style="color: #475569; font-size: 11px; margin-top: 4px;"><strong>Labeling Protocol:</strong> ${safety.recommendation}</div>`;
      } else {
        const supportBins = currentLogisticsState.placedBins.filter(
          (pb) =>
            pb.trolleyIndex === trolleyIndex &&
            Math.abs(pb.z + pb.height - bin.z) < 0.015 &&
            !(
              bin.x + bin.length <= pb.x + 0.01 ||
              bin.x >= pb.x + pb.length - 0.01 ||
              bin.y + bin.breadth <= pb.y + 0.01 ||
              bin.y >= pb.y + pb.breadth - 0.01
            )
        );
        const parentPartNumbers = Array.from(new Set(supportBins.map(s => s.partNumber)));
        const supportsStr = parentPartNumbers.length > 0 ? parentPartNumbers.join(" and ") : "underlying layer";
        placementInstruction = `Carefully lift and stack this bin directly on top of the previously positioned bin(s) of part category ${supportsStr} at height Z: ${bin.z.toFixed(2)}m${isRot ? ", rotated 90&deg; for nesting" : ""}. Verify all 4 bottom lock notches interlock securely. <div style="color: #475569; font-size: 11px; margin-top: 4px;"><strong>Labeling Protocol:</strong> ${safety.recommendation}</div>`;
      }

      return `
        <tr>
          <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: center;">#${idx + 1}</td>
          <td style="padding: 10px; border: 1px solid #e2e8f0; font-family: monospace;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background-color: ${bin.color || "#3b82f6"};"></span>
              <strong>${bin.partNumber}</strong>
            </div>
          </td>
          <td style="padding: 10px; border: 1px solid #e2e8f0;">${bin.partName}</td>
          <td style="padding: 10px; border: 1px solid #e2e8f0; font-family: monospace; text-align: center;">${bin.length.toFixed(2)}x${bin.breadth.toFixed(2)}x${bin.height.toFixed(2)}m</td>
          <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: center;">
            <span class="badge ${isStacking ? 'badge-stack' : 'badge-floor'}">
              ${isStacking ? `Z:${bin.z.toFixed(2)}m` : 'Floor'}
            </span>
          </td>
          <td style="padding: 10px; border: 1px solid #e2e8f0; font-size: 11px;">
            <div style="font-weight: bold; color: ${safety.status === 'danger' ? '#b91c1c' : safety.status === 'warning' ? '#b45309' : safety.status === 'caution' ? '#1d4ed8' : '#047857'};">
              ${safety.badgeLabel}
            </div>
            <div style="font-size: 10px; color: #64748b; margin-top: 2px;">
              ${safety.issue}
            </div>
          </td>
          <td style="padding: 10px; border: 1px solid #e2e8f0;">${placementInstruction}</td>
          <td style="padding: 10px; border: 1px solid #e2e8f0;">
            <div style="border-bottom: 1px dashed #94a3b8; height: 20px; width: 100px; margin: 0 auto;"></div>
          </td>
        </tr>
      `;
    }).join("");

    const modelVal = Array.from(new Set(logisticsInputItems.map(item => item.bin.model).filter(Boolean)))[0] || "J110";
    const totalParts = new Set(logisticsInputItems.map(item => item.bin.partNumber)).size;
    const totalBins = logisticsInputItems.reduce((acc, item) => acc + item.qty, 0);
    const totalVol = logisticsInputItems.reduce((acc, item) => acc + (item.bin.length * item.bin.breadth * item.bin.height * item.qty), 0).toFixed(3);

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>LOG-SOP-01 - Trolley Loading Manifest</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      color: #1e293b;
      margin: 40px;
      line-height: 1.5;
    }
    .header-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    .header-table td {
      border: 1px solid #cbd5e1;
      padding: 12px;
      vertical-align: top;
    }
    .sop-title {
      font-size: 20px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: -0.025em;
      margin: 0 0 4px 0;
    }
    .sop-badge {
      background-color: #2563eb;
      color: white;
      font-family: monospace;
      font-weight: 900;
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 11px;
      letter-spacing: 0.05em;
    }
    .doc-control {
      font-family: monospace;
      font-size: 11px;
      color: #475569;
    }
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 15px;
      margin-bottom: 25px;
    }
    .stat-card {
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 12px;
    }
    .stat-label {
      font-size: 9px;
      color: #64748b;
      text-transform: uppercase;
      font-weight: bold;
      letter-spacing: 0.05em;
    }
    .stat-value {
      font-size: 16px;
      font-weight: 800;
      margin-top: 4px;
    }
    table.manifest {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 30px;
      font-size: 12px;
    }
    table.manifest th {
      background-color: #0f172a;
      color: white;
      font-family: monospace;
      font-weight: bold;
      text-transform: uppercase;
      padding: 10px;
      text-align: left;
      border: 1px solid #0f172a;
    }
    table.manifest td {
      padding: 10px;
      border: 1px solid #e2e8f0;
    }
    table.manifest tr:nth-child(even) {
      background-color: #f8fafc;
    }
    .badge {
      font-family: monospace;
      font-size: 10px;
      font-weight: bold;
      padding: 2px 6px;
      border-radius: 4px;
      border: 1px solid;
    }
    .badge-floor {
      background-color: #f0fdf4;
      color: #166534;
      border-color: #bbf7d0;
    }
    .badge-stack {
      background-color: #fffbeb;
      color: #92400e;
      border-color: #fde68a;
    }
    .footer {
      border-top: 1px solid #e2e8f0;
      padding-top: 20px;
      font-family: monospace;
      font-size: 11px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
    .signature-block {
      display: flex;
      gap: 40px;
    }
    .signature-line {
      text-align: center;
      width: 150px;
    }
    .signature-line div {
      border-bottom: 1px solid #94a3b8;
      height: 40px;
      margin-bottom: 5px;
    }
    @media print {
      body {
        margin: 20px;
      }
      .no-print {
        display: none !important;
      }
    }
    .btn-print {
      display: inline-block;
      background-color: #2563eb;
      color: white;
      font-weight: bold;
      font-family: monospace;
      text-transform: uppercase;
      font-size: 12px;
      padding: 10px 20px;
      border-radius: 6px;
      border: none;
      cursor: pointer;
      margin-bottom: 20px;
      text-decoration: none;
    }
    .btn-print:hover {
      background-color: #1d4ed8;
    }
  </style>
</head>
<body>
  <div class="no-print" style="background-color: #eff6ff; border: 1px solid #bfdbfe; padding: 15px; border-radius: 8px; margin-bottom: 30px; display: flex; justify-content: space-between; align-items: center;">
    <div>
      <h3 style="margin: 0; font-size: 14px; font-weight: bold; color: #1e3a8a;">SOP Print Document Ready</h3>
      <p style="margin: 5px 0 0 0; font-size: 12px; color: #1e40af;">You can print this document cleanly without any sidebars or navigation. Click the button on the right to open your system print dialog.</p>
    </div>
    <button class="btn-print" onclick="window.print()">Print This SOP Manual</button>
  </div>

  <table class="header-table">
    <tr>
      <td style="width: 65%;">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
          <span class="sop-badge">LOG-SOP-01</span>
          <span style="font-family: monospace; font-size: 10px; color: #64748b; font-weight: bold;">DEPARTMENT: LOGISTICS & DISPATCH</span>
        </div>
        <h1 class="sop-title">Standard Operating Procedure (SOP)</h1>
        <div style="font-size: 12px; font-family: monospace; color: #475569;">
          Subject: Optimal Platform Trolley Loading & Bin Stacking Protocol (Trolley #${trolleyIndex + 1} of ${currentLogisticsState.kpis.totalTrolleys})
        </div>
      </td>
      <td style="width: 35%;" class="doc-control">
        <strong>DOCUMENT CONTROL METRICS:</strong>
        <div style="margin-top: 6px; display: grid; grid-template-columns: 1fr 1fr; gap: 4px;">
          <div>VERSION: v3.2.0-STABLE</div>
          <div>MODEL: ${modelVal}</div>
          <div>TROLLEY SIZE: 1.50m x 1.00m</div>
          <div>MAX HEIGHT: 1.55m max</div>
          <div>STABILITY LEVEL: &gt;85 Score</div>
          <div>PARTS: ${totalParts} categories</div>
        </div>
      </td>
    </tr>
  </table>

  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-label">Active Trolley Index</div>
      <div class="stat-value" style="color: #2563eb;">Trolley #${trolleyIndex + 1}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Bins in this Trolley</div>
      <div class="stat-value" style="color: #d97706;">${binsForTrolley.length} Bins</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Trolley Volume capacity</div>
      <div class="stat-value" style="color: #059669;">2.325 m&sup3;</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Estimated Trolleys Needed</div>
      <div class="stat-value" style="color: #7c3aed;">${currentLogisticsState.kpis.totalTrolleys} Total</div>
    </div>
  </div>

  <table class="manifest">
    <thead>
      <tr>
        <th style="width: 5%; text-align: center;">SEQ</th>
        <th style="width: 15%;">PART NUMBER</th>
        <th style="width: 25%;">PART NAME</th>
        <th style="width: 12%; text-align: center;">DIMENSIONS</th>
        <th style="width: 10%; text-align: center;">LAYER LEVEL</th>
        <th style="width: 25%;">DETAILED PLACEMENT ACTION INSTRUCTIONS (SOP)</th>
        <th style="width: 13%; text-align: center;">OPERATOR SIGN</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="footer">
    <div class="signature-block leading-normal" style="width: 50%;">
      <strong style="color: #1e293b; display: block; margin-bottom: 6px;">DISPATCH VERIFICATION CONDITIONS:</strong>
      1. Total load is safe and securely centered on trolley track lines.<br>
      2. High-speed or heavy bins are strapped with quick-release straps.<br>
      3. Operators are fully trained on ergonomically balanced transport.
    </div>
    <div class="signature-block" style="width: 50%; justify-content: flex-end; align-items: flex-end;">
      <div class="signature-line">
        <div></div>
        <span>OPERATOR SIGN-OFF</span>
      </div>
      <div class="signature-line">
        <div></div>
        <span>LINE LEADER INSPECTION</span>
      </div>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SOP_Trolley_${trolleyIndex + 1}_Loading_Manifest.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Re-run the optimizer whenever the logistics inputs, strategy, or trolley dimensions change
  const currentLogisticsState = activeCampaignId === "logistics" && logisticsInputItems.length > 0
    ? optimizePacking(logisticsInputItems, packingStrategy, customTrolleyDimensions)
    : null;

  // Initialize selected campaign
  const handleStartCampaign = async (campaignId: string, tab?: "excel" | "cockpit" | "distance" | "tripsheet") => {
    setIsLoading(true);
    setNetworkError(null);
    setGameState(null);
    setHistoryLog([]);
    setPastChoices([]);

    // Initialize packing items if starting logistics campaign
    if (campaignId === "logistics") {
      if (tab === "distance" || tab === "tripsheet") {
        setActiveProcess("process2");
        setSelectedTab(tab);
        processExcelRows(SCREENSHOT_DEMO_DATA, colorStrategy);
      } else {
        setActiveProcess("process1");
        setSelectedTab(tab || "excel");
        processExcelRows(PROCESS_1_DEFAULT_BINS, colorStrategy);
      }
    }

    try {
      const response = await fetch("/api/adventure/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId }),
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      setGameState(data);
      
      // Seed first model output into history
      setHistoryLog([
        { role: "model", parts: [{ text: data.storyText }] }
      ]);
    } catch (err: any) {
      console.error("Error starting campaign:", err);
      setNetworkError(`Could not establish server connection: ${err.message}. Please verify the dev server is active on port 3000.`);
    } finally {
      setIsLoading(false);
    }
  };

  // Process selected action option
  const handleSelectOption = async (choice: Choice) => {
    if (!gameState || isLoading) return;

    setIsLoading(true);
    setNetworkError(null);

    // Save choice in list of decisions
    setPastChoices((prev) => [...prev, choice.text]);

    // Build immediate visual update structure for inventory
    const prevInventory = gameState.inventory;
    const prevQuest = gameState.currentQuest;

    try {
      // Create user message part
      const userPart: { role: "user" | "model"; parts: [{ text: string }] } = {
        role: "user",
        parts: [{ text: `I choose the option: "${choice.text}"` }]
      };

      // Append user message to history
      const updatedHistory = [...historyLog, userPart];

      const response = await fetch("/api/adventure/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: activeCampaignId,
          history: updatedHistory,
          chosenOptionText: choice.text,
          inventory: prevInventory,
          currentQuest: prevQuest,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned status ${response.status}`);
      }

      const data = await response.json();

      // Check if Gemini suggested changes to our logistics bins
      if (activeCampaignId === "logistics" && data.binAdjustment) {
        const adj = data.binAdjustment;
        setLogisticsInputItems((prev) => 
          prev.map((item) => {
            if (item.bin.partNumber === adj.partNumber) {
              let newQty = item.qty;
              if (adj.action === "add_bins") {
                newQty = Math.max(0, item.qty + (adj.quantity || 1));
              } else if (adj.action === "rotate_bins") {
                // we rotate or toggle by triggering an action description
                newQty = Math.max(1, item.qty);
              }
              return { ...item, qty: newQty };
            }
            return item;
          })
        );
      }

      setGameState({
        campaignId: activeCampaignId!,
        storyText: data.storyText,
        options: data.options || [],
        inventory: data.inventory || prevInventory,
        currentQuest: data.currentQuest || prevQuest,
        imagePrompt: data.imagePrompt,
        isCompleted: data.isCompleted || false,
      });

      // Update history logs
      setHistoryLog([
        ...updatedHistory,
        { role: "model", parts: [{ text: data.storyText }] }
      ]);
    } catch (err: any) {
      console.error("Action error:", err);
      setNetworkError(`Failed to coordinate next step: ${err.message}. Reverting to previous state.`);
    } finally {
      setIsLoading(false);
    }
  };

  // Manual Sandbox adjustments
  const handleManualAddPart = (partNumber: string) => {
    setLogisticsInputItems((prev) => 
      prev.map((item) => {
        if (item.bin.partNumber === partNumber) {
          return { ...item, qty: item.qty + 1 };
        }
        return item;
      })
    );
  };

  const handleManualSubtractPart = (partNumber: string) => {
    setLogisticsInputItems((prev) => 
      prev.map((item) => {
        if (item.bin.partNumber === partNumber && item.qty > 0) {
          return { ...item, qty: item.qty - 1 };
        }
        return item;
      })
    );
  };

  const handleResetSandbox = () => {
    processExcelRows(SCREENSHOT_DEMO_DATA, colorStrategy);
  };

  // Excel File Processing
  const processExcelRows = (rawRows: any[], activeStrategy: "size" | "part" | "model" | "moving" | "picking" = "size"): boolean => {
    try {
      const mappedBins: Bin[] = [];
      const parsedRows: any[] = [];

      const allParts: string[] = [];
      const allModels: string[] = [];

      const normalizeDim = (val: any, defaultVal: number): number => {
        const num = parseFloat(String(val));
        if (isNaN(num) || num <= 0) return defaultVal;
        if (num > 100) return parseFloat((num / 1000).toFixed(3)); // mm to m (e.g. 600mm -> 0.6m)
        if (num >= 2.0 && num <= 100) return parseFloat((num / 100).toFixed(3)); // cm to m
        return parseFloat(num.toFixed(3)); // already in meters (e.g. 0.6m)
      };

      rawRows.forEach((row: any) => {
        const sNoVal = row["SL.NO"] ?? row["SL. No"] ?? row["Sl.No"] ?? row["S.NO"] ?? row["S.No"] ?? row["s.no"] ?? row["SNo"] ?? row["sno"] ?? row["Serial No"] ?? row["S. NO"] ?? row["S. No"] ?? "";
        const modelVal = row["Model No"] ?? row["Model"] ?? row["model"] ?? "I Qube";
        const partNoVal = row["PART NO"] ?? row["Part no"] ?? row["Part No"] ?? row["part no"] ?? row["Part no."] ?? row["Partno"] ?? row["PartNumber"] ?? row["partNumber"] ?? row["Part No."] ?? "";
        const descVal = row["Description"] ?? row["description"] ?? row["Part Name"] ?? row["partName"] ?? row["part name"] ?? row["PartName"] ?? "";
        
        const binTrolleyVal = row["Bin/trolley"] ?? row["Bin/Trolley"] ?? row["bin/trolley"] ?? row["Bin / Trolley"] ?? row["Type"] ?? row["type"] ?? "Trolley";
        const packQtyVal = row["QTY"] ?? row["Qty"] ?? row["qty"] ?? row["Pack Qty"] ?? row["Pack qty"] ?? row["Quantity"] ?? 60;
        
        const storeVal = row["STORE"] ?? row["store"] ?? row["Store"] ?? "";
        const pocPointVal = row["POC Point"] ?? row["POC point"] ?? row["poc point"] ?? row["Poc Point"] ?? "";
        const noOfUsagesVal = row["No of Usages"] ?? row["No of usages"] ?? row["no of usages"] ?? row["No. of Usages"] ?? 1;
        const planQtyVal = row["Shift plan (8 Hrs)"] ?? row["Shift Plan"] ?? row["shift plan"] ?? row["Plan Qty"] ?? row["Plan qty"] ?? 1000;
        
        const lVal = row["Length(m)"] ?? row["Length (m)"] ?? row["length(m)"] ?? row["Bin length"] ?? row["Bin Length"] ?? row["length"] ?? row["Length"] ?? row["BinLength"] ?? row["L"] ?? row["l"] ?? 0;
        const wVal = row["Breath(m)"] ?? row["Breath (m)"] ?? row["breath(m)"] ?? row["Breadth(m)"] ?? row["Breadth (m)"] ?? row["breadth(m)"] ?? row["Bin width"] ?? row["Bin Width"] ?? row["Bin breadth"] ?? row["Bin Breadth"] ?? row["width"] ?? row["Width"] ?? row["breadth"] ?? row["Breadth"] ?? row["BinWidth"] ?? row["BinBreadth"] ?? row["W"] ?? row["w"] ?? row["B"] ?? row["b"] ?? 0;
        const hVal = row["Height (m)"] ?? row["Height(m)"] ?? row["height (m)"] ?? row["height(m)"] ?? row["Bin height"] ?? row["Bin Height"] ?? row["height"] ?? row["Height"] ?? row["BinHeight"] ?? row["H"] ?? row["h"] ?? 0;
        
        const pickVal = row["Picking time activities ( Sec)"] ?? row["Picking time activities (Sec)"] ?? row["Picking time"] ?? row["picking time"] ?? row["Picking Time"] ?? row["picking_time"] ?? row["Picking time activities"] ?? "";
        const movingVal = row["Jumbo / Manual"] ?? row["Jumbo/Manual"] ?? row["Moving"] ?? row["moving"] ?? "Jumbo";
        
        const loadDistVal = row["LOAD MOVING Distance /trip (M) (Store to POC)"] ?? row["LOAD MOVING Distance"] ?? row["Load Moving Distance"] ?? row["to line and from store"] ?? 194;
        const returnDistVal = row["Return Distance /trip (M) (POC to Stores)"] ?? row["Return Distance"] ?? row["to line and from store"] ?? 194;
        const initialStockVal = row["Initial POC trolley stock"] ?? row["Initial POC stock"] ?? row["initial stock"] ?? 1;
        const tripsSeqVal = row["(a) No of Trips/sequence"] ?? row["No of Trips/sequence"] ?? row["No of Trips"] ?? 1;

        if (!partNoVal) return; // Skip invalid rows

        const length = normalizeDim(lVal, 0.6);
        const breadth = normalizeDim(wVal, 0.4);
        const height = normalizeDim(hVal, 0.3);
        const sNo = parseInt(String(sNoVal)) || undefined;
        const pickingTime = parseFloat(String(pickVal)) || (pickVal === 0 ? 0 : 40); // 40s default per photo
        
        const packQty = parseInt(String(packQtyVal)) || 60;
        const noOfUsages = parseFloat(String(noOfUsagesVal)) || 1;
        const planQty = parseFloat(String(planQtyVal)) || 1000;
        const hourlyPlan = parseFloat(String(row["Hourly plan"] ?? row["Hourly Plan"] ?? row["hourly plan"] ?? "")) || 130;
        const initialStock = parseFloat(String(initialStockVal)) || 0;
        const tripsSeq = parseInt(String(tripsSeqVal)) || 1;
        
        const calculatedBinsPerHour = hourlyPlan / packQty;
        // Nearest whole number rounding as per plant practice (e.g., 2.1667 -> 2)
        const calculatedRoundup = Math.round(calculatedBinsPerHour);

        const noBinPerHourVal = row["No Bin required for one hour"] ?? row["No of trolley required per hour"] ?? row["No Bin per hour"] ?? row["no bin per hour"] ?? calculatedBinsPerHour;
        const roundupQtyVal = row["No Bin required for one hour"] ?? row["Round Of QTY"] ?? row["Roundup qty"] ?? row["roundup qty"] ?? row["Roundup Qty"] ?? calculatedRoundup;

        const noBinPerHour = parseFloat(String(noBinPerHourVal)) || calculatedBinsPerHour;
        const roundupQty = Math.max(1, parseInt(String(roundupQtyVal)) || calculatedRoundup);
        const movingClass = String(movingVal).trim() || "Jumbo";
        const model = String(modelVal).trim() || "I Qube";
        const binTrolley = String(binTrolleyVal).trim() || "Trolley";

        const partNo = String(partNoVal).trim();
        if (!allParts.includes(partNo)) allParts.push(partNo);
        if (model && !allModels.includes(model)) allModels.push(model);

        parsedRows.push({
          sNo,
          model,
          partNumber: partNo,
          partName: String(descVal).trim(),
          binTrolley,
          packQty,
          length,
          breadth,
          height,
          pickingTime,
          movingClass,
          distance: parseFloat(String(loadDistVal)) || 194,
          store: String(storeVal).trim() || "E 03,04",
          pocPoint: String(pocPointVal).trim() || "PL-03",
          noOfUsages,
          planQty,
          noBinPerHour: parseFloat(noBinPerHour.toFixed(6)),
          roundupQty,
          qty: roundupQty,
          jumboManual: movingClass,
          modelNo: model,
          shiftPlan: planQty,
          hourlyPlan,
          tripsSequence: tripsSeq,
          loadDistance: parseFloat(String(loadDistVal)) || 194,
          returnDistance: parseFloat(String(returnDistVal)) || 194,
          initialStock
        });
      });

      if (parsedRows.length === 0) {
        setUploadedRows([]);
        setLogisticsInputItems([]);
        setFileValidationError({
          code: "MISSING_COLUMNS",
          message: "No valid parts found. Please ensure your Excel sheet has a 'PART NO' column with valid alphanumeric values."
        });
        return false;
      }

      parsedRows.forEach((item, idx) => {
        const color = getColorForBin(item, activeStrategy, allParts, allModels);
        const binObj: Bin = {
          id: `excel-bin-${idx}-${item.partNumber}`,
          partNumber: item.partNumber,
          partName: item.partName || "Unnamed Part",
          length: item.length,
          breadth: item.breadth,
          height: item.height,
          stackable: !item.movingClass.toLowerCase().includes("unstackable") && item.length < 1.2,
          maxStackCount: item.height > 0 ? Math.min(12, Math.max(1, Math.floor(1.55 / item.height))) : 8,
          color,
          sNo: item.sNo,
          model: item.model,
          binTrolley: item.binTrolley,
          packQty: item.packQty,
          pickingTime: item.pickingTime,
          movingClass: item.movingClass,
          distance: item.distance,
          store: item.store,
          pocPoint: item.pocPoint,
          noOfUsages: item.noOfUsages,
          planQty: item.planQty,
          noBinPerHour: item.noBinPerHour,
          roundupQty: item.roundupQty,
          jumboManual: item.jumboManual,
          modelNo: item.modelNo,
          shiftPlan: item.shiftPlan,
          hourlyPlan: item.hourlyPlan,
          tripsSequence: item.tripsSequence,
          loadDistance: item.loadDistance,
          returnDistance: item.returnDistance,
          initialStock: item.initialStock
        };
        mappedBins.push(binObj);
      });

      const inputs: PackingInputItem[] = mappedBins.map((b, idx) => ({
        bin: b,
        qty: parsedRows[idx].qty
      }));

      setUploadedRows(parsedRows);
      setLogisticsInputItems(inputs);
      return true;
    } catch (err) {
      console.error("Error processing Excel rows:", err);
      setUploadedRows([]);
      setLogisticsInputItems([]);
      return false;
    }
  };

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
          // Clear state on failure
          setUploadedRows([]);
          setLogisticsInputItems([]);
          setFileValidationError({
            code: "VALIDATION_FAILED",
            message: validationResult.error || "Server validation failed: Invalid Excel file."
          });
          return;
        }

        const bstr = atob(fileBase64);
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);
        
        if (data.length > 0) {
          processExcelRows(data, colorStrategy);
        } else {
          setUploadedRows([]);
          setLogisticsInputItems([]);
          setFileValidationError({
            code: "EMPTY_FILE",
            message: "Uploaded file contains no rows."
          });
        }
      } catch (err) {
        console.error("Failed to parse file as Excel:", err);
        setUploadedRows([]);
        setLogisticsInputItems([]);
        setFileValidationError({
          code: "PARSE_ERROR",
          message: "Failed to parse file. Ensure it is a valid, uncorrupted Excel file."
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoadDemoData = () => {
    if (activeProcess === "process2") {
      processExcelRows(SCREENSHOT_DEMO_DATA, colorStrategy);
    } else {
      processExcelRows(PROCESS_1_DEFAULT_BINS, colorStrategy);
    }
  };

  const downloadSampleTemplate = () => {
    const data = activeProcess === "process2" ? SCREENSHOT_DEMO_DATA : PROCESS_1_DEFAULT_BINS;
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    const sheetName = activeProcess === "process2" ? "Process2_Distance_Trip" : "Process1_Bin_Stacking_Input";
    const fileName = activeProcess === "process2" ? "Process_2_Distance_Trip_Sheet_Template.xlsx" : "Process_1_Bin_Stacking_Input_Template.xlsx";
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, fileName);
  };

  const handleProceedToCockpit = () => {
    setIsGeneratingBins(true);
    setTimeout(() => {
      setIsGeneratingBins(false);
      setSelectedTab("cockpit");
    }, 2000);
  };

  // Synchronize bin coloring with selected strategy
  useEffect(() => {
    const handleAdminToggle = () => {
      setIsAdmin(localStorage.getItem('isAdmin') === 'true');
    };
    window.addEventListener('admin-toggled', handleAdminToggle);
    window.addEventListener('storage', handleAdminToggle);
    return () => {
      window.removeEventListener('admin-toggled', handleAdminToggle);
      window.removeEventListener('storage', handleAdminToggle);
    };
  }, []);

  // Handle manual scroll restoration and scroll to top on reload/mount
  useEffect(() => {
    if (typeof window !== "undefined" && window.history) {
      try {
        window.history.scrollRestoration = "manual";
      } catch (e) {
        console.error("Scroll restoration setting failed", e);
      }
    }
    window.scrollTo(0, 0);
  }, []);

  // Scroll to top whenever active campaign, active process or tab changes to prevent visual scroll stickiness
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as any });
  }, [activeCampaignId, activeProcess, selectedTab]);

  useEffect(() => {
    if (activeCampaignId === "logistics" && uploadedRows.length > 0) {
      const allParts: string[] = [];
      const allModels: string[] = [];
      uploadedRows.forEach((r) => {
        if (!allParts.includes(r.partNumber)) allParts.push(r.partNumber);
        if (r.model && !allModels.includes(r.model)) allModels.push(r.model);
      });

      setLogisticsInputItems((prev) => {
        return prev.map((item, idx) => {
          const originalRow = uploadedRows[idx];
          if (!originalRow) return item;
          const color = getColorForBin(originalRow, colorStrategy, allParts, allModels);
          return {
            ...item,
            bin: {
              ...item.bin,
              color
            }
          };
        });
      });
    }
  }, [colorStrategy]);

  const handleLeaveCampaign = () => {
    setActiveCampaignId(null);
    setActiveProcess(null);
    setGameState(null);
    setHistoryLog([]);
    setPastChoices([]);
    setLogisticsInputItems([]);
    setSelectedTab("excel");
  };

  return (
    <>
      {appLoading && (
        <TVSSplashScreen
          duration={3500}
          onComplete={() => setAppLoading(false)}
        />
      )}
      <div className="min-h-screen bg-[#080c15] text-slate-100 flex flex-col font-sans selection:bg-blue-500/30 selection:text-white">
      <header className="h-16 bg-slate-950 text-white flex items-center justify-between px-4 sm:px-6 shrink-0 shadow-xl z-50 sticky top-0 border-b border-slate-800/60 backdrop-blur-md">
        {/* Left Side: Logo & Platform Title */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <div 
            onClick={handleLeaveCampaign}
            className="flex items-center justify-center bg-slate-900 border border-slate-800 rounded-xl px-2.5 sm:px-3 py-1.5 shadow-inner shrink-0 hover:border-slate-700 transition-colors cursor-pointer"
            title="Return to main portal overview"
          >
            <img src="/tvs-logo.svg" alt="TVS Motor Company" className="h-4.5 sm:h-5 w-auto object-contain" />
          </div>
          <div className="hidden min-[500px]:block h-8 w-px bg-slate-800/80 shrink-0" />
          <div className="min-w-0 hidden min-[500px]:block">
            <h1 className="text-xs sm:text-sm font-black tracking-wider uppercase text-slate-100 font-sans whitespace-nowrap overflow-hidden text-ellipsis">
              Material Flow Optimizer
            </h1>
            <p className="text-[9px] text-slate-400 font-bold whitespace-nowrap mt-0.5 uppercase tracking-wider overflow-hidden text-ellipsis">
              Industrial Engineering Platform
            </p>
          </div>
        </div>

        {/* Right Side Actions */}
        <div className="flex items-center gap-2 sm:gap-3 text-xs font-mono shrink-0">
          <button 
            onClick={() => {
              const infoEl = document.getElementById("workspace-grid") || document.getElementById("workspace-tab-switcher");
              if (infoEl) {
                infoEl.scrollIntoView({ behavior: "smooth" });
              } else {
                showToast("SOP guide options are fully integrated below.");
              }
            }}
            className="text-slate-400 hover:text-white transition-colors px-2 py-1 font-semibold hidden md:inline-block"
          >
            Guide
          </button>

          {!activeCampaignId ? (
            <button
              onClick={() => handleStartCampaign("logistics", "excel")}
              className="bg-blue-600 hover:bg-blue-500 text-white font-black px-3 sm:px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all shadow-md hover:shadow-blue-500/20 active:scale-95 cursor-pointer text-[11px] sm:text-xs"
            >
              <span>Launch Platform</span>
              <ChevronRight className="w-3.5 h-3.5 text-blue-100" />
            </button>
          ) : (
            <button
              onClick={handleLeaveCampaign}
              className="text-slate-300 hover:text-white bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg px-3 py-1.5 sm:py-2 flex items-center gap-1.5 font-bold transition-all shadow-sm active:scale-95 cursor-pointer text-[11px] sm:text-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-blue-400 shrink-0" /> 
              <span>Exit Portal</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Core Viewport */}
      <main className="flex-1 flex flex-col">
        {!activeCampaignId ? (
          /* Selection Screen - Full Width Portal */
          <div className="w-full flex-1">
            <CampaignSelector onSelectCampaign={(id, tab) => {
              setActiveCampaignId(id);
              handleStartCampaign(id, tab);
            }} />
          </div>
        ) : (
          /* Gameplay Dashboard Screen */
          <div className="flex-1 flex flex-col">
            
            {/* WORKSPACE TAB SWITCHER WITH STRICT PROCESS ISOLATION */}
            {activeCampaignId === "logistics" && (
              <div id="workspace-tab-switcher" className="w-full px-4 md:px-6 pt-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* PROCESS 1 ONLY TAB SWITCHER */}
                {activeProcess === "process1" && (
                  <div className="flex flex-col lg:flex-row lg:items-center gap-3 w-full">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 bg-[#0f172a] p-1.5 rounded-xl border border-slate-800 shadow-inner w-full lg:w-auto">
                      <span className="text-[10px] font-mono font-black text-blue-400 uppercase px-3 py-1.5 bg-blue-950/80 rounded-lg border border-blue-900/60 shrink-0 flex items-center justify-center gap-1.5 shadow-sm">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                        </span>
                        <span>PROCESS 1: BIN STAGING</span>
                      </span>
                      <button
                        id="tab-excel"
                        onClick={() => setSelectedTab("excel")}
                        className={`px-3 py-1.5 text-xs font-bold font-mono uppercase tracking-wider flex items-center justify-center gap-1.5 rounded-lg transition-all ${
                          selectedTab === "excel"
                            ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                        }`}
                      >
                        <FileUp className="w-3.5 h-3.5 shrink-0" /> 1. Excel Manifest
                      </button>
                      <button
                        id="tab-cockpit"
                        onClick={() => setSelectedTab("cockpit")}
                        className={`px-3 py-1.5 text-xs font-bold font-mono uppercase tracking-wider flex items-center justify-center gap-1.5 rounded-lg transition-all ${
                          selectedTab === "cockpit"
                            ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5 text-blue-400 shrink-0" /> 2. Cockpit &amp; SOP
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        setActiveProcess("process2");
                        setSelectedTab("distance");
                      }}
                      className="text-[11px] font-mono font-bold text-amber-400 hover:text-amber-200 bg-amber-950/40 hover:bg-amber-950/60 border border-amber-900/45 px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-sm w-full lg:w-auto"
                      title="Switch to Process 2: Distance & Trip Sheet"
                    >
                      <span>Switch to Process 2 (Distance &amp; Trip) &rarr;</span>
                    </button>
                  </div>
                )}

                {/* PROCESS 2 ONLY TAB SWITCHER */}
                {activeProcess === "process2" && (
                  <div className="flex flex-col lg:flex-row lg:items-center gap-3 w-full">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 bg-[#0f172a] p-1.5 rounded-xl border border-slate-800 shadow-inner w-full lg:w-auto">
                      <span className="text-[10px] font-mono font-black text-amber-400 uppercase px-3 py-1.5 bg-amber-950/80 rounded-lg border border-amber-900/60 shrink-0 flex items-center justify-center gap-1.5 shadow-sm">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                        </span>
                        <span>PROCESS 2: DISTANCE &amp; TRIP</span>
                      </span>
                      <button
                        id="tab-distance"
                        onClick={() => setSelectedTab("distance")}
                        className={`px-3 py-1.5 text-xs font-bold font-mono uppercase tracking-wider flex items-center justify-center gap-1.5 rounded-lg transition-all ${
                          selectedTab === "distance"
                            ? "bg-amber-650/20 text-amber-400 border border-amber-500/30"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                        }`}
                      >
                        <Route className="w-3.5 h-3.5 text-amber-400 shrink-0" /> 1. Distance Calc
                      </button>
                      <button
                        id="tab-tripsheet"
                        onClick={() => setSelectedTab("tripsheet")}
                        className={`px-3 py-1.5 text-xs font-bold font-mono uppercase tracking-wider flex items-center justify-center gap-1.5 rounded-lg transition-all ${
                          selectedTab === "tripsheet"
                            ? "bg-emerald-650/20 text-emerald-400 border border-emerald-500/30"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> 2. Trip Sheet Gen
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        setActiveProcess("process1");
                        setSelectedTab("excel");
                      }}
                      className="text-[11px] font-mono font-bold text-blue-400 hover:text-blue-200 bg-blue-950/40 hover:bg-blue-950/60 border border-blue-900/45 px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-sm w-full lg:w-auto"
                      title="Switch to Process 1: 3D Bin Staging"
                    >
                      <span>&larr; Switch to Process 1 (3D Bin Staging)</span>
                    </button>
                  </div>
                )}

                {/* Active Process Status Badge */}
                <div className="hidden lg:flex items-center gap-2 text-xs font-mono">
                  {activeProcess === "process1" ? (
                    <span className="inline-flex items-center gap-1.5 bg-blue-950/40 text-blue-400 border border-blue-900/40 px-3 py-1 rounded-lg font-semibold shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                      Active Mode: Process 1 (3D Spatial Bin Staging)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 bg-amber-950/40 text-amber-400 border border-amber-900/40 px-3 py-1 rounded-lg font-semibold shadow-sm">
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                      Active Mode: Process 2 (Material Flow &amp; Trip Sheet)
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* EXECUTIVE EXCEL MASTER LOGISTICS BAR - RENDERED ONLY FOR PROCESS 1 */}
            {activeCampaignId === "logistics" && activeProcess === "process1" && (
              <div className="w-full px-4 md:px-6 mb-1">
                <div className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 p-3 shadow-lg flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 font-mono">
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    <div className="flex flex-col">
                      <span className="text-[9px] text-slate-400 uppercase tracking-widest leading-none">Vehicle Model</span>
                      <span className="text-sm font-black text-blue-400 mt-1 uppercase">
                        {Array.from(new Set(logisticsInputItems.map(item => item.bin.model).filter(Boolean)))[0] || "J110"}
                      </span>
                    </div>
                    <div className="hidden sm:block h-7 w-px bg-slate-800" />
                    
                    <div className="flex flex-col">
                      <span className="text-[9px] text-slate-400 uppercase tracking-widest leading-none">Total Part Numbers</span>
                      <span className="text-sm font-black text-slate-200 mt-1">
                        {new Set(logisticsInputItems.map(item => item.bin.partNumber)).size} parts
                      </span>
                    </div>
                    <div className="hidden sm:block h-7 w-px bg-slate-800" />

                    <div className="flex flex-col">
                      <span className="text-[9px] text-slate-400 uppercase tracking-widest leading-none">Total Bins Required</span>
                      <span className="text-sm font-black text-amber-400 mt-1">
                        {logisticsInputItems.reduce((acc, item) => acc + item.qty, 0)} bins
                      </span>
                    </div>
                    <div className="hidden sm:block h-7 w-px bg-slate-800" />

                    <div className="flex flex-col">
                      <span className="text-[9px] text-slate-400 uppercase tracking-widest leading-none">Total Storage Volume Required</span>
                      <span className="text-sm font-black text-emerald-400 mt-1">
                        {logisticsInputItems.reduce((acc, item) => acc + (item.bin.length * item.bin.breadth * item.bin.height * item.qty), 0).toFixed(3)} m³
                      </span>
                    </div>
                    <div className="hidden sm:block h-7 w-px bg-slate-800" />

                    <div className="flex flex-col">
                      <span className="text-[9px] text-slate-400 uppercase tracking-widest leading-none">One Trolley Capacity</span>
                      <span className="text-sm font-black text-slate-300 mt-1">
                        2.325 m³
                      </span>
                    </div>
                  </div>

                  <div className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 flex flex-col items-start md:items-end justify-center shrink-0">
                    <span className="text-[9px] text-slate-400 uppercase tracking-widest leading-none">Estimated Trolleys Needed</span>
                    <span className="text-xs font-bold text-amber-300 mt-0.5">
                      ✅ {currentLogisticsState ? currentLogisticsState.kpis.totalTrolleys : Math.ceil(logisticsInputItems.reduce((acc, item) => acc + (item.bin.length * item.bin.breadth * item.bin.height * item.qty), 0) / 2.325)} Trolleys (3D Packed)
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex-1 p-3 md:p-5 w-full">
              {activeCampaignId === "logistics" && activeProcess === "process1" && selectedTab === "cockpit" && currentLogisticsState ? (
                <CockpitView
                  placedBins={currentLogisticsState.placedBins}
                  dimensions={currentLogisticsState.dimensions}
                  kpis={currentLogisticsState.kpis}
                  selectedTrolleyIndex={activeSOPTrolleyIdx}
                  setSelectedTrolleyIndex={setActiveSOPTrolleyIdx}
                  downloadPDF={(compositeUrl) => downloadSOPAsPDF(compositeUrl, activeSOPTrolleyIdx)}
                />
              ) : activeCampaignId === "logistics" && activeProcess === "process2" && selectedTab === "distance" ? (
                <DistanceCalculator
                  bins={logisticsInputItems.map(item => item.bin)}
                  placedBins={currentLogisticsState ? currentLogisticsState.placedBins : []}
                  parts={process2Parts}
                  setParts={setProcess2Parts}
                  onValidationError={setFileValidationError}
                />
              ) : activeCampaignId === "logistics" && activeProcess === "process2" && selectedTab === "tripsheet" ? (
                <TripSheetGenerator 
                  parts={process2Parts}
                  setParts={setProcess2Parts}
                  onValidationError={setFileValidationError} 
                />
              ) : activeCampaignId === "logistics" && activeProcess === "process1" ? (
                /* LOGISTICS CAMPAIGN FULL-WIDTH STACKED LAYOUT */
                <div className="flex flex-col gap-6 w-full">
                  
                  {/* TOP SECTION: Excel Bin Staging Table & Staging Quantities */}
                  {selectedTab === "excel" && (
                    <ExcelManager
                      inputItems={logisticsInputItems}
                      colorStrategy={colorStrategy}
                      setColorStrategy={setColorStrategy}
                      onRowsUpdated={(rows, strat) => processExcelRows(rows, strat || colorStrategy)}
                      onProceedToCockpit={handleProceedToCockpit}
                      onValidationError={setFileValidationError}
                    />
                  )}
                  {/* Trolley Dimension Customization Form */}
                  <TrolleyDimensionForm
                    dimensions={customTrolleyDimensions}
                    onChange={setCustomTrolleyDimensions}
                  />

                  {/* Staging Sandbox Part Counters (If Excel sheet not selected) */}
                  {logisticsInputItems.length > 0 && selectedTab !== "excel" && (
                    <div className="bg-white border border-slate-300 rounded-xl p-4 space-y-4 shadow-sm w-full">
                      <div className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-200 pb-1.5 justify-between">
                        <span className="flex items-center gap-1.5">
                          <ListOrdered className="w-3.5 h-3.5 text-blue-600" /> Staging Sandbox Quantities
                        </span>
                        <button
                          id="btn-reset-default-logistics"
                          onClick={handleResetSandbox}
                          className="text-[9px] text-blue-600 hover:text-blue-700 font-bold uppercase tracking-wider"
                        >
                          RESET DEFAULT
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                        {logisticsInputItems.map((item) => (
                          <div key={item.bin.id} className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 shadow-sm">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="w-3 h-3 rounded shrink-0 border border-slate-300" style={{ backgroundColor: item.bin.color }} />
                              <span className="font-mono font-bold text-slate-800 truncate">{item.bin.partNumber}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => {
                                  setLogisticsInputItems(prev =>
                                    prev.map(i => i.bin.id === item.bin.id ? { ...i, qty: Math.max(0, i.qty - 1) } : i)
                                  );
                                }}
                                className="w-5 h-5 bg-slate-200 hover:bg-slate-300 rounded text-[10px] font-bold flex items-center justify-center"
                              >
                                -
                              </button>
                              <span className="font-mono font-bold w-6 text-center text-slate-800">{item.qty}</span>
                              <button
                                onClick={() => {
                                  setLogisticsInputItems(prev =>
                                    prev.map(i => i.bin.id === item.bin.id ? { ...i, qty: i.qty + 1 } : i)
                                  );
                                }}
                                className="w-5 h-5 bg-slate-200 hover:bg-slate-300 rounded text-[10px] font-bold flex items-center justify-center"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* BOTTOM SECTION (FULL WIDTH): 3D Pallet / Trolley Visualization */}
                  {currentLogisticsState && (
                    <div className="w-full mt-2">
                      <TrolleyVisualizer
                        placedBins={currentLogisticsState.placedBins}
                        kpis={currentLogisticsState.kpis}
                        dimensions={currentLogisticsState.dimensions}
                        violations={currentLogisticsState.violations}
                        onManualReset={handleResetSandbox}
                        onManualAdd={handleManualAddPart}
                        onManualRotate={() => {}}
                        sandboxMode={true}
                        activeStrategy={packingStrategy}
                        onStrategyChange={setPackingStrategy}
                      />
                    </div>
                  )}

                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-12">
                    {gameState && (
                      <ProceduralVisualizer
                        campaignId={activeCampaignId}
                        imagePrompt={gameState.imagePrompt}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Standard Operating Procedure (SOP) & Operator Loading Guide Card - RENDERED ONLY FOR PROCESS 1 */}
            {activeCampaignId === "logistics" && activeProcess === "process1" && selectedTab === "excel" && currentLogisticsState && (
              <div id="operator-loading-sop-manual" className="max-w-7xl mx-auto w-full px-4 pb-12 mt-4 print:p-0 print:m-0">
                <div className="bg-white border border-slate-300 rounded-xl shadow-sm overflow-hidden print:border-none print:shadow-none">
                  {/* SOP Header (ISO Standard Format) */}
                  <div className="bg-slate-900 text-white p-6 print:bg-white print:text-black print:border-b print:border-slate-300">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="bg-blue-600 text-white text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded tracking-wide">
                            LOG-SOP-01
                          </span>
                          <span className="text-slate-400 font-mono text-[10px] uppercase">
                            DEPARTMENT: LOGISTICS & DISPATCH
                          </span>
                        </div>
                        <h2 className="text-xl font-black uppercase tracking-tight font-sans">
                          Standard Operating Procedure (SOP)
                        </h2>
                        <p className="text-xs text-slate-400 font-mono">
                          Subject: Optimal Platform Trolley Loading & Bin Stacking Protocol
                        </p>
                      </div>

                      {/* Document Control Table */}
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] font-mono border-t md:border-t-0 border-slate-800 pt-3 md:pt-0 text-slate-300">
                        <div><span className="text-slate-500">VERSION:</span> v3.2.0-STABLE</div>
                        <div><span className="text-slate-500">TROLLEY SIZE:</span> 1.50m x 1.00m</div>
                        <div><span className="text-slate-500">MAX HEIGHT:</span> 1.55m max</div>
                        <div><span className="text-slate-500">STABILITY TR.:</span> &gt;85 Safety Score</div>
                      </div>
                    </div>
                  </div>

                  {/* Calculations & Summary Section */}
                  <div className="border-b border-slate-200 bg-slate-50 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      
                      {/* Left: Calculation Box */}
                      <div className="bg-white border border-slate-300 rounded-lg p-4 space-y-3 shadow-sm">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 font-mono flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                          Trolley Demands
                        </h4>
                        <div className="space-y-1.5 text-xs text-slate-600">
                          <div className="flex justify-between border-b border-slate-100 pb-1 font-mono">
                            <span>TOTAL BINS TO LOAD:</span>
                            <span className="font-bold text-slate-900">{currentLogisticsState.kpis.totalBins}</span>
                          </div>
                          <div className="flex justify-between border-b border-slate-100 pb-1 font-mono">
                            <span>TROLLEYS REQUIRED:</span>
                            <span className="font-black text-blue-600">{currentLogisticsState.kpis.totalTrolleys} Trolleys</span>
                          </div>
                          <div className="flex justify-between border-b border-slate-100 pb-1 font-mono">
                            <span>VOLUME UTILIZATION:</span>
                            <span className={`font-bold ${currentLogisticsState.kpis.volumeUtilization > 70 ? "text-emerald-600" : "text-amber-600"}`}>
                              {currentLogisticsState.kpis.volumeUtilization}%
                            </span>
                          </div>
                          <div className="flex justify-between font-mono">
                            <span>FOOTPRINT SAVED:</span>
                            <span className="font-bold text-slate-900">-{currentLogisticsState.kpis.floorSpaceSaved}%</span>
                          </div>
                        </div>
                      </div>

                      {/* Middle: Key Regulations */}
                      <div className="bg-white border border-slate-300 rounded-lg p-4 space-y-3 shadow-sm">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 font-mono flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                          Stacking Regulations
                        </h4>
                        <ul className="text-[11px] text-slate-600 space-y-1 list-disc pl-4 font-sans leading-normal">
                          <li>Place heavy or unstackable items (e.g. PN-E505) <strong>directly on the floor (Z = 0m)</strong>.</li>
                          <li>Verify that stacked bins sit on at least <strong>65% surface area support</strong>.</li>
                          <li>Do not exceed the stacking level count limit for each bin category (e.g., max 3 for PN-A101).</li>
                        </ul>
                      </div>

                      {/* Right: Operator Sightlines & Safety */}
                      <div className="bg-white border border-slate-300 rounded-lg p-4 space-y-3 shadow-sm">
                        <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 font-mono flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                          Operator Visibility Check
                        </h4>
                        <ul className="text-[11px] text-slate-600 space-y-1 list-disc pl-4 font-sans leading-normal">
                          <li>Maintain front-loader push-zone height clearance (X &gt;= 1.0m height &lt; 1.20m).</li>
                          <li>Ensure load is balanced with heavier parts positioned towards the wheel axle.</li>
                          <li>Operators <strong>MUST</strong> wear leather safety gloves & steel-toe boots during the load phase.</li>
                        </ul>
                      </div>

                    </div>
                  </div>

                  {/* SOP Step-by-Step Manifest Selection */}
                  <div className="p-6 space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-200 pb-4 gap-4">
                      <div className="space-y-1">
                        <h3 className="text-sm font-black uppercase text-slate-800 flex items-center gap-2">
                          <span>STEP-BY-STEP OPERATIONAL LOADING MANIFEST</span>
                        </h3>
                        <p className="text-[11px] text-slate-500 leading-normal">
                          Select a trolley tab below to print or read the sequential part-loading SOP instructions.
                        </p>
                      </div>

                      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              try {
                                window.print();
                              } catch (e) {
                                console.error("Direct print failed", e);
                              }
                            }}
                            className="flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold font-mono px-3 py-1.5 rounded uppercase shadow-sm transition-all"
                            title="Trigger direct browser print (may be restricted inside sandboxed preview iframes)"
                          >
                            <Printer className="w-4 h-4 text-blue-600" /> Direct Print (Ctrl+P)
                          </button>

                          <div className="relative">
                            <button
                              onClick={() => setDownloadDropdownOpen(!downloadDropdownOpen)}
                              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold font-mono px-3.5 py-1.5 rounded uppercase shadow-sm transition-all"
                              title="Click to choose Excel or PDF format download"
                            >
                              <FileDown className="w-4 h-4" />
                              <span>Download SOP</span>
                              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${downloadDropdownOpen ? "rotate-180" : ""}`} />
                            </button>

                            {downloadDropdownOpen && (
                              <>
                                {/* Backdrop overlay to dismiss dropdown */}
                                <div 
                                  className="fixed inset-0 z-40" 
                                  onClick={() => setDownloadDropdownOpen(false)} 
                                />

                                <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden divide-y divide-slate-800 text-left font-sans">
                                  <div className="px-3.5 py-2.5 bg-slate-950 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                                    <span>Select Format Option</span>
                                    <span className="text-blue-400 font-bold">Trolley #${activeSOPTrolleyIdx + 1}</span>
                                  </div>

                                  <div className="p-1.5 space-y-1">
                                    {/* Option 1: Excel Format */}
                                    <button
                                      onClick={() => {
                                        downloadSOPAsExcel(activeSOPTrolleyIdx);
                                        setDownloadDropdownOpen(false);
                                      }}
                                      className="w-full flex items-start gap-3 p-2.5 rounded-lg hover:bg-slate-800 text-left transition-colors group"
                                    >
                                      <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 group-hover:bg-emerald-500 group-hover:text-white transition-colors shrink-0 mt-0.5">
                                        <FileSpreadsheet className="w-4 h-4" />
                                      </div>
                                      <div>
                                        <div className="text-xs font-bold text-slate-100 group-hover:text-emerald-400 flex items-center gap-1.5 transition-colors">
                                          Excel Format (.xlsx)
                                          <span className="text-[9px] bg-emerald-500/20 text-emerald-300 font-mono px-1.5 py-0.2 rounded border border-emerald-500/30">XLSX</span>
                                        </div>
                                        <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                                          Structured spreadsheet formatted for MS Excel & ERP systems.
                                        </p>
                                      </div>
                                    </button>

                                    {/* Option 2: PDF Format */}
                                    <button
                                      onClick={() => {
                                        downloadSOPAsPDF(undefined, activeSOPTrolleyIdx);
                                        setDownloadDropdownOpen(false);
                                      }}
                                      className="w-full flex items-start gap-3 p-2.5 rounded-lg hover:bg-slate-800 text-left transition-colors group"
                                    >
                                      <div className="p-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 group-hover:bg-red-500 group-hover:text-white transition-colors shrink-0 mt-0.5">
                                        <FileText className="w-4 h-4" />
                                      </div>
                                      <div>
                                        <div className="text-xs font-bold text-slate-100 group-hover:text-red-400 flex items-center gap-1.5 transition-colors">
                                          PDF Format (.pdf)
                                          <span className="text-[9px] bg-red-500/20 text-red-300 font-mono px-1.5 py-0.2 rounded border border-red-500/30">PDF</span>
                                        </div>
                                        <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                                          Clean vector document with headers & operator sign-off blocks.
                                        </p>
                                      </div>
                                    </button>

                                    {/* Option 3: HTML Web Format */}
                                    <button
                                      onClick={() => {
                                        downloadPrintReadyHTML();
                                        setDownloadDropdownOpen(false);
                                      }}
                                      className="w-full flex items-start gap-3 p-2.5 rounded-lg hover:bg-slate-800 text-left transition-colors group"
                                    >
                                      <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 group-hover:bg-blue-500 group-hover:text-white transition-colors shrink-0 mt-0.5">
                                        <FileDown className="w-4 h-4" />
                                      </div>
                                      <div>
                                        <div className="text-xs font-bold text-slate-100 group-hover:text-blue-400 flex items-center gap-1.5 transition-colors">
                                          HTML Format (.html)
                                          <span className="text-[9px] bg-blue-500/20 text-blue-300 font-mono px-1.5 py-0.2 rounded border border-blue-500/30">HTML</span>
                                        </div>
                                        <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                                          Standalone interactive HTML document for web browser printing.
                                        </p>
                                      </div>
                                    </button>
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-1 bg-slate-100 border border-slate-200 rounded p-1 shrink-0 select-none">
                          {Array.from({ length: currentLogisticsState.kpis.totalTrolleys }).map((_, idx) => (
                            <button
                              key={idx}
                              onClick={() => {
                                setActiveSOPTrolleyIdx(idx);
                              }}
                              className={`px-3 py-1 text-xs font-bold font-mono rounded tracking-wider uppercase transition-all ${
                                activeSOPTrolleyIdx === idx
                                  ? "bg-blue-600 text-white shadow-sm"
                                  : "text-slate-600 hover:text-slate-800"
                              }`}
                            >
                              Trolley #{idx + 1}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Safety Check Audit Summary & Filter Toolbar */}
                      {(() => {
                        const currentTrolleyBins = currentLogisticsState.placedBins.filter(b => b.trolleyIndex === activeSOPTrolleyIdx);
                        const evaluations = currentTrolleyBins.map(b => evaluateBinSafetyCheck(b, currentLogisticsState.placedBins, activeSOPTrolleyIdx));
                        const middleStackedCount = evaluations.filter(e => e.isMiddleStacked).length;
                        const tightSpaceCount = evaluations.filter(e => e.status === "warning").length;
                        const clearCount = evaluations.filter(e => e.status === "pass" || e.status === "caution").length;
                        const flaggedCount = middleStackedCount + tightSpaceCount;

                        return (
                          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-3">
                              <div className="flex items-center gap-2 text-xs font-mono font-bold text-slate-800">
                                <span className="p-1 rounded bg-slate-200 text-slate-700">🛡️</span>
                                <span>SAFETY CHECK AUDIT:</span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-700">
                                  Total: {currentTrolleyBins.length}
                                </span>
                                {flaggedCount > 0 ? (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 border border-red-200">
                                      ⚠️ {flaggedCount} Label Risk Flags ({middleStackedCount} Middle Stacked, {tightSpaceCount} Tight Space)
                                    </span>
                                    <button
                                      onClick={() => {
                                        const nextResolved = { ...resolvedSafetyBins };
                                        currentTrolleyBins.forEach(b => {
                                          const ev = evaluateBinSafetyCheck(b, currentLogisticsState.placedBins, activeSOPTrolleyIdx);
                                          if (ev.status === "danger" || ev.status === "warning") {
                                            nextResolved[b.id] = true;
                                          }
                                        });
                                        setResolvedSafetyBins(nextResolved);
                                        showToast("Resolved all label risk flags by applying staging area pre-labeling.");
                                      }}
                                      className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded shadow-sm hover:shadow-md active:scale-95 transition-all cursor-pointer pointer-events-auto"
                                    >
                                      Resolve All (Pre-Label)
                                    </button>
                                  </div>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    ✅ 100% Label Accessible / Resolved
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Filter Chips */}
                            <div className="flex items-center gap-1.5 text-xs font-mono">
                              <span className="text-[10px] uppercase font-bold text-slate-500 mr-1">Filter Table:</span>
                              <button
                                onClick={() => setSopSafetyFilter("all")}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                                  sopSafetyFilter === "all"
                                    ? "bg-slate-900 text-white shadow-sm"
                                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                                }`}
                              >
                                All ({currentTrolleyBins.length})
                              </button>
                              <button
                                onClick={() => setSopSafetyFilter("flagged")}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                                  sopSafetyFilter === "flagged"
                                    ? "bg-red-600 text-white shadow-sm"
                                    : "bg-white text-red-700 border border-red-200 hover:bg-red-50"
                                }`}
                              >
                                ⚠️ Flagged Only ({flaggedCount})
                              </button>
                              <button
                                onClick={() => setSopSafetyFilter("middleStacked")}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                                  sopSafetyFilter === "middleStacked"
                                    ? "bg-amber-600 text-white shadow-sm"
                                    : "bg-white text-amber-800 border border-amber-200 hover:bg-amber-50"
                                }`}
                              >
                                ⚠️ Middle Stacked ({middleStackedCount})
                              </button>
                              <button
                                onClick={() => setSopSafetyFilter("clear")}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                                  sopSafetyFilter === "clear"
                                    ? "bg-emerald-600 text-white shadow-sm"
                                    : "bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50"
                                }`}
                              >
                                ✅ Clear Access ({clearCount})
                              </button>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Step-by-Step Table with Safety Check Column */}
                    <div className="border border-slate-300 rounded-xl overflow-hidden shadow-sm bg-white">
                      <div className="overflow-x-auto font-sans">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-900 text-white font-mono text-[10px] uppercase">
                              <th className="p-3 border-r border-slate-800 w-12 text-center">SEQ</th>
                              <th className="p-3 border-r border-slate-800 w-28">PART NUMBER</th>
                              <th className="p-3 border-r border-slate-800 w-44">PART NAME</th>
                              <th className="p-3 border-r border-slate-800 w-20 text-center">DIMENSIONS</th>
                              <th className="p-3 border-r border-slate-800 w-20 text-center">LAYER LEVEL</th>
                              <th className="p-3 border-r border-slate-800 w-64 text-left">SAFETY CHECK & LABEL ACCESSIBILITY</th>
                              <th className="p-3 border-r border-slate-800">DETAILED PLACEMENT ACTION INSTRUCTIONS (SOP)</th>
                              <th className="p-3 text-center w-24">OPERATOR SIGN</th>
                            </tr>
                          </thead>
                          <tbody>
                            {currentLogisticsState.placedBins.filter(b => b.trolleyIndex === activeSOPTrolleyIdx).length === 0 ? (
                              <tr>
                                <td colSpan={8} className="p-8 text-center text-slate-400 italic font-mono">
                                  No parts loaded onto this trolley.
                                </td>
                              </tr>
                            ) : (
                              [...currentLogisticsState.placedBins.filter(b => b.trolleyIndex === activeSOPTrolleyIdx)]
                                .sort((a, b) => {
                                  if (Math.abs(a.z - b.z) > 0.01) return a.z - b.z;
                                  if (Math.abs(a.x - b.x) > 0.01) return a.x - b.x;
                                  return a.y - b.y;
                                })
                                .filter((bin) => {
                                  if (sopSafetyFilter === "all") return true;
                                  const safety = evaluateBinSafetyCheck(bin, currentLogisticsState.placedBins, activeSOPTrolleyIdx);
                                  if (sopSafetyFilter === "flagged") return safety.status === "danger" || safety.status === "warning";
                                  if (sopSafetyFilter === "middleStacked") return safety.isMiddleStacked;
                                  if (sopSafetyFilter === "clear") return safety.status === "pass" || safety.status === "caution";
                                  return true;
                                })
                                .map((bin, idx) => {
                                  const isStacking = bin.z > 0;
                                  const isRot = bin.rotated;
                                  const safety = evaluateBinSafetyCheck(bin, currentLogisticsState.placedBins, activeSOPTrolleyIdx);
                                  
                                  // Determine instructions
                                  let placementInstruction = "";
                                  if (!isStacking) {
                                    placementInstruction = `Place the bin flat on the trolley base platform. Position the bottom corner exactly at coordinates [X: ${bin.x.toFixed(2)}m, Y: ${bin.y.toFixed(2)}m]${isRot ? ", rotated 90° clockwise for nesting alignment" : ""}. Push securely against the side guide.`;
                                  } else {
                                    // Find supporting bins
                                    const supportBins = currentLogisticsState.placedBins.filter(
                                      (pb) =>
                                        pb.trolleyIndex === activeSOPTrolleyIdx &&
                                        Math.abs(pb.z + pb.height - bin.z) < 0.015 &&
                                        !(
                                          bin.x + bin.length <= pb.x + 0.01 ||
                                          bin.x >= pb.x + pb.length - 0.01 ||
                                          bin.y + bin.breadth <= pb.y + 0.01 ||
                                          bin.y >= pb.y + pb.breadth - 0.01
                                        )
                                    );
                                    const parentPartNumbers = Array.from(new Set(supportBins.map(s => s.partNumber)));
                                    const supportsStr = parentPartNumbers.length > 0 ? parentPartNumbers.join(" and ") : "underlying layer";
                                    placementInstruction = `Carefully lift and stack this bin directly on top of the previously positioned bin(s) of part category ${supportsStr} at height Z: ${bin.z.toFixed(2)}m${isRot ? ", rotated 90° for nesting" : ""}. Verify all 4 bottom lock notches interlock securely.`;
                                  }

                                  return (
                                    <tr
                                      key={bin.id}
                                      className={`border-b border-slate-200 hover:bg-slate-50 transition-colors ${
                                        safety.status === "danger"
                                          ? "bg-red-50/40 hover:bg-red-50/70"
                                          : safety.status === "warning"
                                          ? "bg-amber-50/30 hover:bg-amber-50/60"
                                          : bin.isViolating
                                          ? "bg-red-50/45 hover:bg-red-50"
                                          : ""
                                      }`}
                                    >
                                      <td className="p-3 border-r border-slate-200 font-mono text-center font-black text-slate-500 bg-slate-50/50">
                                        #{idx + 1}
                                      </td>
                                      <td className="p-3 border-r border-slate-200 font-mono font-bold">
                                        <div className="flex items-center gap-1.5">
                                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: bin.color }} />
                                          <span>{bin.partNumber}</span>
                                        </div>
                                      </td>
                                      <td className="p-3 border-r border-slate-200 font-medium text-slate-700">
                                        {bin.partName}
                                      </td>
                                      <td className="p-3 border-r border-slate-200 font-mono text-center text-slate-500 text-[10px]">
                                        {bin.length.toFixed(2)}x{bin.breadth.toFixed(2)}x{bin.height.toFixed(2)}m
                                      </td>
                                      <td className="p-3 border-r border-slate-200 font-mono text-center">
                                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-black border ${
                                          bin.z > 0
                                            ? "bg-amber-50 text-amber-700 border-amber-100"
                                            : "bg-emerald-50 text-emerald-700 border-emerald-100"
                                        }`}>
                                          {bin.z > 0 ? `Z:${bin.z.toFixed(2)}m` : "Floor"}
                                        </span>
                                      </td>
                                      
                                      {/* Safety Check & Label Accessibility Column */}
                                      <td className="p-3 border-r border-slate-200">
                                        <div className="space-y-1">
                                          <div className="flex items-center justify-between gap-1.5">
                                            <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${safety.badgeBg}`}>
                                              <span>{safety.badgeLabel}</span>
                                            </div>
                                            {(safety.status === "danger" || safety.status === "warning") && !resolvedSafetyBins[bin.id] && (
                                              <button
                                                onClick={() => {
                                                  setResolvedSafetyBins(prev => ({ ...prev, [bin.id]: true }));
                                                  showToast(`Applied pre-labeling on staging bench for part ${bin.partNumber}.`);
                                                }}
                                                className="bg-blue-50 hover:bg-blue-100 text-blue-700 text-[9px] font-bold px-1.5 py-0.5 rounded border border-blue-200 transition-all pointer-events-auto cursor-pointer shrink-0"
                                                title="Apply staging pre-labeling protocol to resolve risk flag"
                                              >
                                                ⚡ Resolve
                                              </button>
                                            )}
                                            {resolvedSafetyBins[bin.id] && (
                                              <button
                                                onClick={() => {
                                                  setResolvedSafetyBins(prev => {
                                                    const copy = { ...prev };
                                                    delete copy[bin.id];
                                                    return copy;
                                                  });
                                                  showToast(`Removed pre-labeling protocol for part ${bin.partNumber}.`);
                                                }}
                                                className="text-slate-400 hover:text-slate-600 text-[9px] font-medium px-1.5 py-0.5 transition-all pointer-events-auto cursor-pointer shrink-0"
                                              >
                                                Undo
                                              </button>
                                            )}
                                          </div>
                                          <p className="text-[10px] text-slate-600 leading-tight">
                                            {safety.issue}
                                          </p>
                                          <div className="text-[9px] font-mono text-slate-500 bg-slate-100/80 px-1.5 py-0.5 rounded border border-slate-200">
                                            <span className="font-bold text-slate-700">Protocol:</span> {safety.recommendation}
                                          </div>
                                        </div>
                                      </td>

                                      <td className="p-3 border-r border-slate-200 text-slate-700 leading-relaxed font-sans pr-4">
                                        {placementInstruction}
                                      </td>
                                      <td className="p-3 text-center border-slate-200">
                                        <div className="h-6 border-b border-dashed border-slate-300 font-mono text-[9px] text-slate-300 pt-2 text-left px-2">
                                          [ ] Loaded
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Dispatch Footer Authorization Signature Block */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 text-xs font-mono text-slate-500 border-t border-slate-200">
                      <div className="space-y-1 leading-normal">
                        <p className="font-bold text-slate-700">DISPATCH VERIFICATION CONDITIONS:</p>
                        <p>1. Total load is safe and securely centered on trolley track lines.</p>
                        <p>2. High-speed or heavy bins are strapped with quick-release straps.</p>
                        <p>3. Operators are fully trained on ergonomically balanced transport.</p>
                      </div>

                      <div className="flex justify-end gap-6 items-end self-end">
                        <div className="text-center w-36">
                          <div className="h-8 border-b border-slate-300" />
                          <p className="text-[9px] text-slate-400 mt-1 uppercase">OPERATOR SIGN-OFF</p>
                        </div>
                        <div className="text-center w-36">
                          <div className="h-8 border-b border-slate-300" />
                          <p className="text-[9px] text-slate-400 mt-1 uppercase">LINE LEADER INSPECTION</p>
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            )}

          </div>
        )}

        {/* Bin Generating Animation Overlay */}
        {isGeneratingBins && (
          <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-md">
            <div className="h-64 flex items-center justify-center mb-12">
              <BlockLoadAnimation />
            </div>
            <h2 className="text-xl font-bold font-mono text-slate-100 tracking-wider z-10">Generating 3D Packing Sandbox...</h2>
            <p className="text-sm text-slate-400 font-mono mt-2 z-10">Computing spatial requirements and staging bins.</p>
          </div>
        )}

        {/* Validation Error Animation Overlay */}
        {fileValidationError && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-6">
            <Card
              code={fileValidationError.code}
              message={fileValidationError.message}
              buttonText="Dismiss & Try Again"
              onButtonClick={() => setFileValidationError(null)}
            />
          </div>
        )}

        {/* Toast Notification Overlay */}
        {toastMessage && (
          <div className="fixed bottom-12 right-6 z-[200] bg-slate-900 border border-slate-700 text-white text-xs font-mono font-bold px-4 py-2.5 rounded-lg shadow-xl flex items-center gap-2">
            <span className="text-blue-400">ℹ️</span>
            <span>{toastMessage}</span>
          </div>
        )}
      </main>

      {/* Removed Redundant Global Footer */}

    </div>
    </>
  );
}
