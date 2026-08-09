import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import { Bin, PackingInputItem } from "../types";
import { 
  Process1BinRow, 
  PROCESS_1_DEFAULT_BINS, 
  deriveCalculationsForBin, 
  CalculatedBinProperties 
} from "../data/process1BinStagingData";
import { 
  FileSpreadsheet, Download, Upload, Plus, Trash2, Copy, RefreshCw, 
  Layers, Box, ShieldCheck, AlertCircle, ArrowRight, Sparkles, Check, 
  Sliders, Info, FileDown, Eye, FileText, CheckCircle2, ChevronRight,
  Calculator, TableProperties, BarChart3, HelpCircle, CheckSquare
} from "lucide-react";
import UploadAnimation from "./errors/upload_ani";

interface ExcelManagerProps {
  inputItems: PackingInputItem[];
  colorStrategy: "size" | "part" | "model" | "moving" | "picking";
  setColorStrategy: (strat: "size" | "part" | "model" | "moving" | "picking") => void;
  onRowsUpdated: (rows: any[], strategy?: "size" | "part" | "model" | "moving" | "picking") => boolean | void;
  onProceedToCockpit: () => void;
  onValidationError?: (err: { code: string; message: string }) => void;
}

export default function ExcelManager({
  inputItems,
  colorStrategy,
  setColorStrategy,
  onRowsUpdated,
  onProceedToCockpit,
  onValidationError,
}: ExcelManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterModel, setFilterModel] = useState<string>("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeViewMode, setActiveViewMode] = useState<"input" | "calculated" | "split">("split");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Convert current input items to the pure 10-column input format matching the user's Excel sheet
  const inputRows: Process1BinRow[] = inputItems.map((item, idx) => {
    const bin = item.bin;
    return {
      "S.NO": bin.sNo || idx + 1,
      "Model": bin.model || "J110",
      "Part no": bin.partNumber,
      "Description": bin.partName,
      "Bin/Trolley": bin.binTrolley || "Bin",
      "Qty": bin.packQty || 80,
      "No Bin required for one hour": item.qty || bin.noBinPerHour || 1,
      "Bin length": bin.length,
      "Bin width": bin.breadth,
      "Bin height": bin.height
    };
  });

  // Calculate derived stacking properties automatically for each row
  const calculatedRows: { row: Process1BinRow; calc: CalculatedBinProperties; qty: number }[] = inputRows.map((row, idx) => {
    const calc = deriveCalculationsForBin(row, idx);
    const qty = row["No Bin required for one hour"] || inputItems[idx]?.qty || 1;
    return { row, calc, qty };
  });

  // Calculate high-level summary KPIs for the trolley volume and weight envelope
  const totalStagedBins = calculatedRows.reduce((sum, item) => sum + item.qty, 0);
  const totalPartsStaged = calculatedRows.reduce((sum, item) => sum + (item.row["Qty"] * item.qty), 0);
  const totalVolumeM3 = calculatedRows.reduce((sum, item) => sum + (item.calc.volumeM3 * item.qty), 0);
  const totalWeightKg = calculatedRows.reduce((sum, item) => sum + (item.calc.unitWeightKg * item.qty), 0);
  const totalFloorFootprintM2 = calculatedRows.reduce((sum, item) => sum + (item.calc.baseAreaM2 * item.qty), 0);

  // Trolley capacity constraints: 1.50m (L) x 1.00m (W) x 1.55m (H) = 2.325 m3, 500kg payload limit
  const trolleyVolumeCapacity = 2.325;
  const trolleyFloorBase = 1.50;
  const trolleyWeightLimit = 500;

  const volumeUtilizationPercent = Math.min(100, (totalVolumeM3 / trolleyVolumeCapacity) * 100);
  const floorUtilizationPercent = Math.min(100, (totalFloorFootprintM2 / trolleyFloorBase) * 100);
  const weightUtilizationPercent = Math.min(100, (totalWeightKg / trolleyWeightLimit) * 100);

  // Download Process 1 Clean 10-Column Input Template (.xlsx) matching user's image
  const handleDownloadInputExcelTemplate = () => {
    try {
      const templateData = PROCESS_1_DEFAULT_BINS;
      const worksheet = XLSX.utils.json_to_sheet(templateData);
      
      // Auto-fit 10 column widths
      worksheet["!cols"] = [
        { wch: 8 },  // S.NO
        { wch: 10 }, // Model
        { wch: 16 }, // Part no
        { wch: 32 }, // Description
        { wch: 14 }, // Bin/Trolley
        { wch: 10 }, // Qty
        { wch: 26 }, // No Bin required for one hour
        { wch: 14 }, // Bin length
        { wch: 14 }, // Bin width
        { wch: 14 }, // Bin height
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Bin_Stacking_Input");
      XLSX.writeFile(workbook, "Process_1_Bin_Stacking_Input_Template.xlsx");
      showToast("Downloaded Clean 10-Column Input Template (.xlsx)");
    } catch (err) {
      console.error("Excel download failed:", err);
      showToast("Failed to generate Excel template.");
    }
  };

  // Download Clean 10-Column CSV Template (.csv)
  const handleDownloadInputCSVTemplate = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(PROCESS_1_DEFAULT_BINS);
      const csvOutput = XLSX.utils.sheet_to_csv(worksheet);
      const blob = new Blob([csvOutput], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", "Process_1_Bin_Stacking_Input_Template.csv");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast("Downloaded 10-Column CSV Template (.csv)");
    } catch (err) {
      console.error("CSV download failed:", err);
      showToast("Failed to generate CSV template.");
    }
  };

  // Export Comprehensive Report with both 10 Input Columns + All Calculated Stacking Fields (.xlsx)
  const handleExportFullCalculatedExcel = () => {
    try {
      const reportData = calculatedRows.map(({ row, calc, qty }) => ({
        // Input Fields (10 columns matching user spreadsheet)
        "S.NO": row["S.NO"],
        "Model": row["Model"],
        "Part no": row["Part no"],
        "Description": row["Description"],
        "Bin/Trolley": row["Bin/Trolley"],
        "Qty": row["Qty"],
        "No Bin required for one hour": row["No Bin required for one hour"],
        "Bin length": row["Bin length"],
        "Bin width": row["Bin width"],
        "Bin height": row["Bin height"],
        
        // Calculated / Derived Stacking Properties (Calculations Part)
        "CALCULATED UNIT VOLUME (m3)": calc.volumeM3,
        "CALCULATED BASE AREA (m2)": calc.baseAreaM2,
        "ESTIMATED UNIT WEIGHT (kg)": calc.unitWeightKg,
        "TOTAL PARTS DELIVERED/HR": row["Qty"] * qty,
        "TOTAL STAGED VOLUME (m3)": parseFloat((calc.volumeM3 * qty).toFixed(4)),
        "TOTAL STAGED WEIGHT (kg)": parseFloat((calc.unitWeightKg * qty).toFixed(1)),
        "CALCULATED MAX STACK TIER": calc.maxStackTier,
        "STACKABLE STATUS": calc.stackable ? "YES" : "NO",
        "AUTO CARRIER BIN TYPE": calc.binType,
        "HANDLING CLASS": calc.handlingPriority,
        "VOLUMETRIC TROLLEY SHARE (%)": calc.volumetricSharePercent
      }));

      const worksheet = XLSX.utils.json_to_sheet(reportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Stacking_Calculations_Report");
      XLSX.writeFile(workbook, "Process_1_Bin_Stacking_Full_Calculations_Report.xlsx");
      showToast("Exported Full Stacking Calculations Report (.xlsx)");
    } catch (err) {
      console.error("Export failed:", err);
      showToast("Failed to export calculations report.");
    }
  };

  // Process uploaded Excel / CSV file
  const processUploadedFile = (file: File) => {
    setIsUploading(true);
    setTimeout(() => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const dataUrl = e.target?.result as string;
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
            // Server-side validation failed! Clear dashboard UI state immediately.
            onRowsUpdated([], colorStrategy);
            if (onValidationError) {
              onValidationError({
                code: "VALIDATION_FAILED",
                message: validationResult.error || "Server validation failed: Invalid Excel file."
              });
            } else {
              showToast(validationResult.error || "Server validation failed: Invalid Excel file.");
            }
            return;
          }

          // 2. Since server-side validation passed, read the content and update rows
          const bstr = atob(fileBase64);
          const workbook = XLSX.read(bstr, { type: "binary" });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

          if (jsonData && jsonData.length > 0) {
            const success = onRowsUpdated(jsonData, colorStrategy);
            if (success === false) {
              onRowsUpdated([], colorStrategy); // Clear dashboard UI state immediately if processing failed
              if (onValidationError) {
                onValidationError({
                  code: "MISSING_COLUMNS",
                  message: "Uploaded file contains no valid rows (missing 'PART NO' column)."
                });
              } else {
                showToast("Uploaded file contains no valid rows (missing PART NO).");
              }
            } else {
              showToast(`Loaded parts from input file! Calculations auto-computed.`);
            }
          } else {
            onRowsUpdated([], colorStrategy); // Clear dashboard UI state immediately if empty
            if (onValidationError) {
              onValidationError({
                code: "EMPTY_FILE",
                message: "Uploaded file contains no rows."
              });
            } else {
              showToast("Uploaded file contains no rows.");
            }
          }
        } catch (err) {
          console.error("File parse/validation error:", err);
          onRowsUpdated([], colorStrategy); // Clear dashboard UI state immediately on any error
          if (onValidationError) {
            onValidationError({
              code: "PARSE_ERROR",
              message: "Error parsing or validating file. Ensure it is a valid .xlsx or .xls file."
            });
          } else {
            showToast("Error parsing or validating file. Ensure it is a valid .xlsx or .xls file.");
          }
        } finally {
          setIsUploading(false);
        }
      };
      reader.onerror = () => {
        onRowsUpdated([], colorStrategy); // Clear dashboard UI state immediately on reader error
        setIsUploading(false);
      };
      reader.readAsDataURL(file);
    }, 2000);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processUploadedFile(file);
      e.target.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processUploadedFile(file);
    }
  };

  // Update a single cell in the 8-column input table
  const handleCellChange = (rowIndex: number, field: keyof Process1BinRow, value: any) => {
    const updatedRows = [...inputRows];
    updatedRows[rowIndex] = {
      ...updatedRows[rowIndex],
      [field]: value
    };
    onRowsUpdated(updatedRows, colorStrategy);
  };

  // Update quantity of staged bins for a part
  const handleQuantityChange = (rowIndex: number, newQty: number) => {
    const clampedQty = Math.max(1, newQty);
    const updatedItems = inputItems.map((item, idx) => 
      idx === rowIndex ? { ...item, qty: clampedQty } : item
    );
    const rawRows = updatedItems.map((item) => ({
      "SL.NO": item.bin.sNo,
      "PART NO": item.bin.partNumber,
      "PART NAME": item.bin.partName,
      "MODEL": item.bin.model,
      "PACK QTY": item.bin.packQty,
      "LENGTH (m)": item.bin.length,
      "BREADTH (m)": item.bin.breadth,
      "HEIGHT (m)": item.bin.height,
      qty: item.qty
    }));
    onRowsUpdated(rawRows, colorStrategy);
  };

  // Add a new blank part row with the 10 input fields
  const handleAddRow = () => {
    const newIndex = inputRows.length + 1;
    const newRow: Process1BinRow = {
      "S.NO": newIndex,
      "Model": "J110",
      "Part no": `K${String(200000 + newIndex * 100)}`,
      "Description": "NEW ASSEMBLY COMPONENT",
      "Bin/Trolley": "Bin",
      "Qty": 50,
      "No Bin required for one hour": 2,
      "Bin length": 0.50,
      "Bin width": 0.40,
      "Bin height": 0.30
    };
    onRowsUpdated([...inputRows, newRow], colorStrategy);
    showToast(`Added Part Row #${newIndex}`);
  };

  // Duplicate a part row
  const handleDuplicateRow = (index: number) => {
    const target = inputRows[index];
    const newRow: Process1BinRow = {
      ...target,
      "S.NO": inputRows.length + 1,
      "Part no": `${target["Part no"]}-B`,
      "Description": `${target["Description"]} (Copy)`
    };
    onRowsUpdated([...inputRows, newRow], colorStrategy);
    showToast(`Duplicated ${target["Part no"]}`);
  };

  // Delete a part row
  const handleDeleteRow = (index: number) => {
    if (inputRows.length <= 1) {
      showToast("At least one part is required for bin staging.");
      return;
    }
    const updated = inputRows.filter((_, idx) => idx !== index).map((r, i) => ({
      ...r,
      "S.NO": i + 1
    }));
    onRowsUpdated(updated, colorStrategy);
    showToast(`Removed row #${index + 1}`);
  };

  // Filtered rows for search & model
  const filteredIndices = inputRows
    .map((r, idx) => ({ r, idx }))
    .filter(({ r }) => {
      const matchesSearch = 
        (r["Part no"] || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r["Description"] || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r["Model"] || "").toLowerCase().includes(searchTerm.toLowerCase());
      const matchesModel = filterModel === "all" || r["Model"] === filterModel;
      return matchesSearch && matchesModel;
    })
    .map(({ idx }) => idx);

  const availableModels = Array.from(new Set(inputRows.map(r => r["Model"]).filter(Boolean)));

  return (
    <div className="w-full space-y-6" id="excel-manager-container">
      {/* Toast notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-950 text-white border border-blue-500/60 shadow-2xl px-5 py-3 rounded-xl flex items-center gap-3 font-mono text-xs animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* PROCESS 1 ISOLATION BANNER & WORKFLOW SPECIFICATION */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border border-blue-800/60 rounded-2xl p-6 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 text-xs font-mono font-bold uppercase tracking-wider">
              <Box className="w-3.5 h-3.5 text-blue-400" />
              PROCESS 1: 8-COLUMN INPUT FILE &amp; AUTOMATIC STACKING CALCULATIONS
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white flex items-center gap-3">
              Process 1 Bin Stacking &amp; Calculation Workspace
            </h2>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              The input spreadsheet defines exactly the <strong>8 core physical fields</strong> (<code className="bg-blue-900/60 text-blue-200 px-1 py-0.5 rounded font-mono">SL.NO</code>, <code className="bg-blue-900/60 text-blue-200 px-1 py-0.5 rounded font-mono">PART NO</code>, <code className="bg-blue-900/60 text-blue-200 px-1 py-0.5 rounded font-mono">PART NAME</code>, <code className="bg-blue-900/60 text-blue-200 px-1 py-0.5 rounded font-mono">MODEL</code>, <code className="bg-blue-900/60 text-blue-200 px-1 py-0.5 rounded font-mono">PACK QTY</code>, <code className="bg-blue-900/60 text-blue-200 px-1 py-0.5 rounded font-mono">LENGTH</code>, <code className="bg-blue-900/60 text-blue-200 px-1 py-0.5 rounded font-mono">BREADTH</code>, <code className="bg-blue-900/60 text-blue-200 px-1 py-0.5 rounded font-mono">HEIGHT</code>). All remaining stacking metrics (<span className="text-emerald-300 font-semibold">Volume, Base Area, Max Stack Tier, Stackability, Est. Weight, Carrier Class, Utilization %</span>) are <strong>automatically computed in real-time</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Download Clean 8-Column Input Template (.xlsx) */}
            <button
              onClick={handleDownloadInputExcelTemplate}
              className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
              title="Download clean 8-column Input Excel Template (.xlsx)"
            >
              <FileDown className="w-4 h-4" />
              <span>Input Template (.xlsx)</span>
            </button>

            {/* Download CSV Template */}
            <button
              onClick={handleDownloadInputCSVTemplate}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
              title="Download clean 8-column CSV Template (.csv)"
            >
              <Download className="w-4 h-4 text-slate-400" />
              <span>CSV</span>
            </button>

            {/* Load Production Demo Dataset */}
            <button
              onClick={() => {
                onRowsUpdated(PROCESS_1_DEFAULT_BINS, colorStrategy);
                showToast("Loaded standard 10-part screenshot demo dataset!");
              }}
              className="bg-indigo-900/80 hover:bg-indigo-800 text-indigo-200 border border-indigo-700/60 px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
              title="Reset to exact 10 rows from the screenshot image"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
              <span>Reset Screenshot Demo</span>
            </button>
          </div>
        </div>

        {/* AUTOMATIC CALCULATIONS & TROLLEY UTILIZATION KPIS BAR */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-800/80 font-mono text-xs">
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Staged Bins Volume</span>
              <span className="text-[10px] text-emerald-400 font-bold">{volumeUtilizationPercent.toFixed(1)}% Trolley</span>
            </div>
            <span className="text-xl font-black text-emerald-400 block mt-1">{totalVolumeM3.toFixed(3)} m³</span>
            <span className="text-[10px] text-slate-500 block">Trolley Volume: {trolleyVolumeCapacity} m³</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Floor Footprint Area</span>
              <span className="text-[10px] text-blue-400 font-bold">{floorUtilizationPercent.toFixed(1)}% Base</span>
            </div>
            <span className="text-xl font-black text-blue-400 block mt-1">{totalFloorFootprintM2.toFixed(2)} m²</span>
            <span className="text-[10px] text-slate-500 block">Trolley Base: {trolleyFloorBase} m&sup2; (1.50m &times; 1.00m)</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Gross Staged Weight</span>
              <span className="text-[10px] text-amber-400 font-bold">{weightUtilizationPercent.toFixed(1)}% Payload</span>
            </div>
            <span className="text-xl font-black text-amber-400 block mt-1">{totalWeightKg.toFixed(1)} kg</span>
            <span className="text-[10px] text-slate-500 block">Max Limit: {trolleyWeightLimit} kg</span>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-bold uppercase">Total Staged Units</span>
              <span className="text-[10px] text-indigo-400 font-bold">{calculatedRows.length} Categories</span>
            </div>
            <span className="text-xl font-black text-indigo-400 block mt-1">{totalStagedBins} Bins</span>
            <span className="text-[10px] text-slate-500 block">Stack Tiers: 1 to 5 Layers</span>
          </div>
        </div>
      </div>

      {/* DROPZONE & FIELD SEPARATION GUIDE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Dropzone */}
        <div 
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`lg:col-span-2 border-2 border-dashed rounded-2xl p-6 transition-all flex flex-col items-center justify-center text-center cursor-pointer min-h-[220px] relative overflow-hidden ${
            isDragOver 
              ? "border-blue-500 bg-blue-50/80 text-blue-900 shadow-inner" 
              : "border-slate-300 hover:border-blue-400 bg-white hover:bg-slate-50/50 shadow-sm"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx, .xls, .csv"
            onChange={handleFileInputChange}
            className="hidden"
          />
          {isUploading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-white/90 z-10 backdrop-blur-sm">
              <UploadAnimation />
            </div>
          ) : (
            <>
              <div className="w-12 h-12 rounded-2xl bg-blue-100/80 border border-blue-300 text-blue-600 flex items-center justify-center mb-3">
                <Upload className="w-6 h-6 animate-pulse" />
              </div>
              <h4 className="text-sm font-bold text-slate-900">
                Upload Process 1 Bin Stacking File (8 Columns: SL.NO, PART NO, PART NAME, MODEL, PACK QTY, L, B, H)
              </h4>
              <p className="text-xs text-slate-500 mt-1 max-w-md">
                Drag &amp; drop your <code className="bg-slate-100 text-slate-700 px-1 py-0.5 rounded font-mono font-bold">.xlsx</code> or <code className="bg-slate-100 text-slate-700 px-1 py-0.5 rounded font-mono font-bold">.csv</code> file. All calculations will be automatically performed.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-3 text-[11px] font-mono text-slate-600">
                <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200 font-bold">8 Input Columns</span>
                <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200 font-bold">Automatic Volume &amp; Area Math</span>
                <span className="bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-200 font-bold">Auto Tier &amp; Stackability Logic</span>
              </div>
            </>
          )}
        </div>

        {/* Input vs Calculation Logic Guide Card */}
        <div className="bg-white border border-slate-300 rounded-2xl p-5 shadow-sm space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="font-bold text-slate-900 flex items-center gap-1.5 uppercase">
              <Calculator className="w-4 h-4 text-blue-600" />
              Calculation Breakdown
            </span>
            <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
              Auto-Derived
            </span>
          </div>

          <div className="space-y-1.5 text-[11px] text-slate-600 max-h-[140px] overflow-y-auto pr-1">
            <div><strong className="text-blue-700">8 Inputs:</strong> SL.NO, Part No, Name, Model, Pack Qty, Length, Breadth, Height</div>
            <div><strong className="text-emerald-700">Unit Volume:</strong> Length &times; Breadth &times; Height (m&sup3;)</div>
            <div><strong className="text-emerald-700">Base Footprint:</strong> Length &times; Breadth (m&sup2;)</div>
            <div><strong className="text-emerald-700">Max Stack Tier:</strong> floor(1.55m / Height) (Trolley Envelope)</div>
            <div><strong className="text-emerald-700">Stackability:</strong> YES if Height &le; 0.45m &amp; Length &le; 1.0m</div>
            <div><strong className="text-emerald-700">Carrier Class:</strong> Auto-categorized by dimensions</div>
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
            <button
              onClick={handleDownloadInputExcelTemplate}
              className="text-blue-600 hover:text-blue-800 text-[11px] font-bold underline flex items-center gap-1 cursor-pointer"
            >
              <span>Get 8-Col Template</span>
              <ChevronRight className="w-3 h-3" />
            </button>
            <button
              onClick={handleExportFullCalculatedExcel}
              className="text-slate-700 hover:text-slate-900 text-[11px] font-bold flex items-center gap-1 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3 h-3 text-slate-600" />
              <span>Export Full Report</span>
            </button>
          </div>
        </div>
      </div>

      {/* SPREADSHEET & CALCULATIONS SECTION WITH VIEW CONTROLS */}
      <div className="bg-white border border-slate-300 rounded-2xl shadow-sm overflow-hidden">
        {/* Table View Switcher & Toolbar */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-blue-600" />
              Process 1 Bin Stacking Manifest ({filteredIndices.length} Parts)
            </h3>

            {/* View Mode Pills (Input View, Calculation View, Split View) */}
            <div className="flex items-center bg-slate-200/80 p-0.5 rounded-lg text-xs font-mono">
              <button
                onClick={() => setActiveViewMode("input")}
                className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
                  activeViewMode === "input"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                8-Column Input
              </button>
              <button
                onClick={() => setActiveViewMode("split")}
                className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
                  activeViewMode === "split"
                    ? "bg-white text-blue-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Side-by-Side (Input + Calculations)
              </button>
              <button
                onClick={() => setActiveViewMode("calculated")}
                className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer ${
                  activeViewMode === "calculated"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Calculations Only
              </button>
            </div>

            {/* Model Filter */}
            <select
              value={filterModel}
              onChange={(e) => setFilterModel(e.target.value)}
              className="bg-white border border-slate-300 text-slate-700 text-xs font-mono font-semibold rounded-lg px-2.5 py-1.5 outline-none focus:border-blue-500 shadow-xs"
            >
              <option value="all">All Models ({inputRows.length})</option>
              {availableModels.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Input */}
            <input
              type="text"
              placeholder="Search part no, name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-white border border-slate-300 text-slate-800 text-xs rounded-lg px-3 py-1.5 outline-none focus:border-blue-500 shadow-xs w-44 font-mono"
            />

            {/* Add Part Button */}
            <button
              onClick={handleAddRow}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold uppercase px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Part</span>
            </button>
          </div>
        </div>

        {/* Dynamic Spreadsheet Table */}
        <div className="overflow-x-auto max-h-[520px]">
          <table className="w-full text-left text-xs font-mono border-collapse">
            <thead className="bg-slate-900 text-white uppercase text-[10px] font-bold sticky top-0 z-10">
              <tr>
                {/* 10 INPUT COLUMNS (Exact columns from user screenshot) */}
                {(activeViewMode === "input" || activeViewMode === "split") && (
                  <>
                    <th className="p-3 w-12 text-center border-r border-slate-800 bg-slate-950">S.NO</th>
                    <th className="p-3 w-20 border-r border-slate-800 bg-slate-950 text-blue-300">Model</th>
                    <th className="p-3 w-32 border-r border-slate-800 bg-slate-950 text-blue-300">Part no</th>
                    <th className="p-3 w-48 border-r border-slate-800 bg-slate-950">Description</th>
                    <th className="p-3 w-24 border-r border-slate-800 bg-slate-950 text-center">Bin/Trolley</th>
                    <th className="p-3 w-16 text-center border-r border-slate-800 bg-slate-950">Qty</th>
                    <th className="p-3 w-28 text-center border-r border-slate-800 bg-amber-950 text-amber-300 font-black">
                      No Bin / 1 hr
                    </th>
                    <th className="p-3 w-20 text-center border-r border-slate-800 bg-slate-950 text-amber-300">Bin length</th>
                    <th className="p-3 w-20 text-center border-r border-slate-800 bg-slate-950 text-amber-300">Bin width</th>
                    <th className="p-3 w-20 text-center border-r border-slate-800 bg-slate-950 text-amber-300">Bin height</th>
                  </>
                )}

                {/* CALCULATIONS & DERIVED STACKING COLUMNS (The Calculation Part) */}
                {(activeViewMode === "calculated" || activeViewMode === "split") && (
                  <>
                    <th className="p-3 w-24 text-center border-r border-slate-800 bg-emerald-950 text-emerald-300">
                      Unit Vol (m³)
                    </th>
                    <th className="p-3 w-24 text-center border-r border-slate-800 bg-emerald-950 text-emerald-300">
                      Base Area (m²)
                    </th>
                    <th className="p-3 w-24 text-center border-r border-slate-800 bg-emerald-950 text-emerald-300">
                      Total Vol (m³)
                    </th>
                    <th className="p-3 w-24 text-center border-r border-slate-800 bg-purple-950 text-purple-300">
                      Parts/hr
                    </th>
                    <th className="p-3 w-24 text-center border-r border-slate-800 bg-emerald-950 text-emerald-300">
                      Est. Wt (kg)
                    </th>
                    <th className="p-3 w-20 text-center border-r border-slate-800 bg-emerald-950 text-emerald-300">
                      Max Tier
                    </th>
                    <th className="p-3 w-20 text-center border-r border-slate-800 bg-emerald-950 text-emerald-300">
                      Stackable
                    </th>
                    <th className="p-3 w-28 border-r border-slate-800 bg-emerald-950 text-emerald-300">
                      Carrier Class
                    </th>
                    <th className="p-3 w-20 text-center border-r border-slate-800 bg-emerald-950 text-emerald-300">
                      Trolley %
                    </th>
                  </>
                )}

                <th className="p-3 w-16 text-center bg-slate-950">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800">
              {filteredIndices.map((originalIndex) => {
                const item = calculatedRows[originalIndex];
                if (!item) return null;
                const { row, calc, qty } = item;

                return (
                  <tr 
                    key={`${row["Part no"]}-${originalIndex}`}
                    className="hover:bg-blue-50/50 transition-colors"
                  >
                    {/* 10 INPUT FIELDS */}
                    {(activeViewMode === "input" || activeViewMode === "split") && (
                      <>
                        {/* 1. S.NO */}
                        <td className="p-2 text-center font-bold text-slate-500 bg-slate-50 border-r border-slate-200">
                          {row["S.NO"]}
                        </td>

                        {/* 2. Model */}
                        <td className="p-1.5 border-r border-slate-200">
                          <input
                            type="text"
                            value={row["Model"]}
                            onChange={(e) => handleCellChange(originalIndex, "Model", e.target.value)}
                            className="w-full bg-transparent font-bold text-slate-700 outline-none focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-1 text-xs"
                          />
                        </td>

                        {/* 3. Part no */}
                        <td className="p-1.5 border-r border-slate-200">
                          <input
                            type="text"
                            value={row["Part no"]}
                            onChange={(e) => handleCellChange(originalIndex, "Part no", e.target.value)}
                            className="w-full bg-transparent font-bold text-blue-700 outline-none focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-1"
                          />
                        </td>

                        {/* 4. Description */}
                        <td className="p-1.5 border-r border-slate-200">
                          <input
                            type="text"
                            value={row["Description"]}
                            onChange={(e) => handleCellChange(originalIndex, "Description", e.target.value)}
                            className="w-full bg-transparent text-slate-800 font-medium outline-none focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-1"
                          />
                        </td>

                        {/* 5. Bin/Trolley */}
                        <td className="p-1.5 text-center border-r border-slate-200">
                          <input
                            type="text"
                            value={row["Bin/Trolley"]}
                            onChange={(e) => handleCellChange(originalIndex, "Bin/Trolley", e.target.value)}
                            className="w-16 text-center bg-transparent text-slate-600 outline-none focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 py-1 text-xs"
                          />
                        </td>

                        {/* 6. Qty (Pack Qty per bin) */}
                        <td className="p-1.5 text-center border-r border-slate-200">
                          <input
                            type="number"
                            min="1"
                            max="1000"
                            value={row["Qty"]}
                            onChange={(e) => handleCellChange(originalIndex, "Qty", parseInt(e.target.value) || 1)}
                            className="w-14 text-center bg-transparent text-slate-800 font-bold outline-none focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 py-1"
                          />
                        </td>

                        {/* 7. No Bin required for one hour (QTY of Bins to pack on trolley) */}
                        <td className="p-1.5 text-center border-r border-slate-200 bg-amber-50/70">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleQuantityChange(originalIndex, qty - 1)}
                              className="w-5 h-5 rounded bg-amber-200 hover:bg-amber-300 font-bold text-amber-900 flex items-center justify-center text-xs cursor-pointer"
                              title="Decrease Staged Bins"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="1"
                              max="50"
                              value={row["No Bin required for one hour"]}
                              onChange={(e) => handleCellChange(originalIndex, "No Bin required for one hour", parseInt(e.target.value) || 1)}
                              className="w-10 text-center font-black text-amber-950 bg-white border border-amber-300 rounded px-1 py-0.5"
                            />
                            <button
                              onClick={() => handleQuantityChange(originalIndex, qty + 1)}
                              className="w-5 h-5 rounded bg-amber-200 hover:bg-amber-300 font-bold text-amber-900 flex items-center justify-center text-xs cursor-pointer"
                              title="Increase Staged Bins"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        {/* 8. Bin length (m) */}
                        <td className="p-1.5 text-center border-r border-slate-200">
                          <input
                            type="number"
                            step="0.05"
                            min="0.1"
                            max="2.0"
                            value={row["Bin length"]}
                            onChange={(e) => handleCellChange(originalIndex, "Bin length", parseFloat(e.target.value) || 0.1)}
                            className="w-14 text-center bg-transparent text-amber-800 font-bold outline-none focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 py-1"
                          />
                        </td>

                        {/* 9. Bin width (m) */}
                        <td className="p-1.5 text-center border-r border-slate-200">
                          <input
                            type="number"
                            step="0.05"
                            min="0.1"
                            max="2.0"
                            value={row["Bin width"]}
                            onChange={(e) => handleCellChange(originalIndex, "Bin width", parseFloat(e.target.value) || 0.1)}
                            className="w-14 text-center bg-transparent text-amber-800 font-bold outline-none focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 py-1"
                          />
                        </td>

                        {/* 10. Bin height (m) */}
                        <td className="p-1.5 text-center border-r border-slate-200">
                          <input
                            type="number"
                            step="0.01"
                            min="0.05"
                            max="1.55"
                            value={row["Bin height"]}
                            onChange={(e) => handleCellChange(originalIndex, "Bin height", parseFloat(e.target.value) || 0.1)}
                            className="w-14 text-center bg-transparent text-amber-800 font-bold outline-none focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 py-1"
                          />
                        </td>
                      </>
                    )}

                    {/* CALCULATED PROPERTIES (The Calculation Part) */}
                    {(activeViewMode === "calculated" || activeViewMode === "split") && (
                      <>
                        {/* Unit Volume (m³) */}
                        <td className="p-2 text-center border-r border-slate-200 bg-emerald-50/40 font-bold text-emerald-900">
                          {calc.volumeM3.toFixed(4)} m³
                        </td>

                        {/* Base Footprint (m²) */}
                        <td className="p-2 text-center border-r border-slate-200 bg-emerald-50/40 text-slate-700">
                          {calc.baseAreaM2.toFixed(3)} m²
                        </td>

                        {/* Total Staged Volume (m³) */}
                        <td className="p-2 text-center border-r border-slate-200 bg-emerald-50/40 font-bold text-emerald-950">
                          {(calc.volumeM3 * qty).toFixed(4)} m³
                        </td>

                        {/* Total Parts Delivered/hr */}
                        <td className="p-2 text-center border-r border-slate-200 bg-purple-50/40 font-black text-purple-900">
                          {(row["Qty"] * qty).toLocaleString()} pcs
                        </td>

                        {/* Estimated Unit Weight (kg) */}
                        <td className="p-2 text-center border-r border-slate-200 bg-emerald-50/40 text-amber-800 font-bold">
                          {calc.unitWeightKg.toFixed(1)} kg
                        </td>

                        {/* Max Stack Tier */}
                        <td className="p-2 text-center border-r border-slate-200 bg-emerald-50/40">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-white border border-emerald-300 font-bold text-emerald-800 text-[11px]">
                            {calc.maxStackTier} Tiers
                          </span>
                        </td>

                        {/* Stackable */}
                        <td className="p-2 text-center border-r border-slate-200 bg-emerald-50/40">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            calc.stackable 
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-300" 
                              : "bg-rose-100 text-rose-800 border border-rose-300"
                          }`}>
                            {calc.stackable ? "YES" : "NO"}
                          </span>
                        </td>

                        {/* Auto Carrier Bin Type */}
                        <td className="p-2 border-r border-slate-200 bg-emerald-50/40 text-[11px] text-slate-700">
                          <div className="flex items-center gap-1.5">
                            <div
                              className="w-3 h-3 rounded-xs shrink-0 border border-slate-400 shadow-2xs"
                              style={{ backgroundColor: calc.color }}
                              title={`Assigned Color: ${calc.color}`}
                            />
                            <span className="truncate max-w-[120px]" title={calc.binType}>{calc.binType}</span>
                          </div>
                        </td>

                        {/* Volumetric Share % */}
                        <td className="p-2 text-center border-r border-slate-200 bg-emerald-50/40 font-bold text-slate-700">
                          {((calc.volumeM3 * qty / trolleyVolumeCapacity) * 100).toFixed(1)}%
                        </td>
                      </>
                    )}

                    {/* ACTIONS */}
                    <td className="p-2 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleDuplicateRow(originalIndex)}
                          title="Duplicate Part"
                          className="p-1 text-slate-400 hover:text-blue-600 rounded transition-colors cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteRow(originalIndex)}
                          title="Delete Row"
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* TABLE FOOTER & PROCEED TO 3D COCKPIT */}
        <div className="p-4 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-300 font-mono space-y-0.5">
            <div><strong>Active Staging Status:</strong> {totalStagedBins} total physical bins configured across {inputRows.length} parts.</div>
            <div className="text-slate-400 text-[11px]">8 Input fields validated. Real-time stacking and spatial constraints computed.</div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleExportFullCalculatedExcel}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 border border-slate-700 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Full Calculations (.xlsx)</span>
            </button>

            <button
              onClick={onProceedToCockpit}
              className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
            >
              <span>Proceed to 3D Trolley Packing &amp; SOP</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
