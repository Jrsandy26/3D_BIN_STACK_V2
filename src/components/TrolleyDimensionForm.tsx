import React, { useState, useEffect } from "react";
import { TrolleyDimensions } from "../types";
import { Sliders, RotateCw, Check, Info, Box, Scale, Ruler, Zap, ShieldAlert } from "lucide-react";

export interface TrolleyDimensionFormProps {
  dimensions: TrolleyDimensions;
  onChangeDimensions?: (newDims: TrolleyDimensions) => void;
  onChange?: (newDims: TrolleyDimensions) => void;
  onResetDefault?: () => void;
  compact?: boolean;
}

export const TROLLEY_PRESETS = [
  {
    name: "Standard Industrial",
    desc: "Default factory platform trolley (1.5m x 1.0m)",
    length: 1.50,
    breadth: 1.00,
    height: 1.55,
    maxWeightKg: 500,
    icon: "🚚"
  },
  {
    name: "Euro Pallet Size",
    desc: "Compact Euro-Kitting spec (1.2m x 0.8m)",
    length: 1.20,
    breadth: 0.80,
    height: 1.40,
    maxWeightKg: 350,
    icon: "🛒"
  },
  {
    name: "Heavy-Duty Long",
    desc: "Large assembly & chassis trolley (2.0m x 1.2m)",
    length: 2.00,
    breadth: 1.20,
    height: 1.80,
    maxWeightKg: 1000,
    icon: "🚛"
  },
  {
    name: "Compact Tugger",
    desc: "Line-feed narrow aisle tugger (1.0m x 1.0m)",
    length: 1.00,
    breadth: 1.00,
    height: 1.20,
    maxWeightKg: 300,
    icon: "📦"
  }
];

export default function TrolleyDimensionForm({
  dimensions,
  onChangeDimensions,
  onChange,
  onResetDefault,
  compact = false,
}: TrolleyDimensionFormProps) {
  const emitChange = onChange || onChangeDimensions || (() => {});
  const [localLength, setLocalLength] = useState<number>(dimensions.length);
  const [localBreadth, setLocalBreadth] = useState<number>(dimensions.breadth);
  const [localHeight, setLocalHeight] = useState<number>(dimensions.height);
  const [localWeight, setLocalWeight] = useState<number>(dimensions.maxWeightKg || 500);

  // Sync state if external dimensions prop changes
  useEffect(() => {
    setLocalLength(dimensions.length);
    setLocalBreadth(dimensions.breadth);
    setLocalHeight(dimensions.height);
    setLocalWeight(dimensions.maxWeightKg || 500);
  }, [dimensions]);

  // Emit updates when any numeric input changes
  const handleUpdate = (l: number, b: number, h: number, w: number) => {
    const validL = Math.max(0.4, Math.min(5.0, Number(l) || 1.5));
    const validB = Math.max(0.4, Math.min(3.0, Number(b) || 1.0));
    const validH = Math.max(0.4, Math.min(3.0, Number(h) || 1.55));
    const validW = Math.max(50, Math.min(5000, Number(w) || 500));

    setLocalLength(validL);
    setLocalBreadth(validB);
    setLocalHeight(validH);
    setLocalWeight(validW);

    emitChange({
      length: validL,
      breadth: validB,
      height: validH,
      maxWeightKg: validW
    });
  };

  const handleApplyPreset = (preset: typeof TROLLEY_PRESETS[0]) => {
    setLocalLength(preset.length);
    setLocalBreadth(preset.breadth);
    setLocalHeight(preset.height);
    setLocalWeight(preset.maxWeightKg);

    emitChange({
      length: preset.length,
      breadth: preset.breadth,
      height: preset.height,
      maxWeightKg: preset.maxWeightKg
    });
  };

  const floorArea = (localLength * localBreadth).toFixed(2);
  const totalVolume = (localLength * localBreadth * localHeight).toFixed(3);

  if (compact) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3 text-white text-xs">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="font-bold font-mono text-blue-400 flex items-center gap-1.5 text-xs">
            <Sliders className="w-4 h-4 text-blue-400" /> Custom Trolley Specification
          </span>
          {onResetDefault && (
            <button
              onClick={onResetDefault}
              className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 transition-colors font-mono"
            >
              <RotateCw className="w-3 h-3" /> Reset 1.5x1.0m
            </button>
          )}
        </div>

        {/* Quick Presets row */}
        <div className="grid grid-cols-2 gap-1.5">
          {TROLLEY_PRESETS.map((p) => {
            const isMatch =
              dimensions.length === p.length &&
              dimensions.breadth === p.breadth &&
              dimensions.height === p.height;
            return (
              <button
                key={p.name}
                onClick={() => handleApplyPreset(p)}
                className={`p-1.5 rounded-lg border text-[10px] text-left font-mono transition-all flex items-center gap-1.5 ${
                  isMatch
                    ? "bg-blue-600/20 border-blue-500 text-blue-300 font-bold"
                    : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
                }`}
              >
                <span>{p.icon}</span>
                <span className="truncate">{p.name}</span>
              </button>
            );
          })}
        </div>

        {/* Numeric inputs */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-1">
              Length (m):
            </label>
            <input
              type="number"
              step="0.05"
              min="0.4"
              max="5.0"
              value={localLength}
              onChange={(e) =>
                handleUpdate(parseFloat(e.target.value), localBreadth, localHeight, localWeight)
              }
              className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs font-mono text-blue-300 font-bold focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-1">
              Width / Breadth (m):
            </label>
            <input
              type="number"
              step="0.05"
              min="0.4"
              max="3.0"
              value={localBreadth}
              onChange={(e) =>
                handleUpdate(localLength, parseFloat(e.target.value), localHeight, localWeight)
              }
              className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs font-mono text-blue-300 font-bold focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-1">
              Max Height (m):
            </label>
            <input
              type="number"
              step="0.05"
              min="0.4"
              max="3.0"
              value={localHeight}
              onChange={(e) =>
                handleUpdate(localLength, localBreadth, parseFloat(e.target.value), localWeight)
              }
              className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs font-mono text-amber-300 font-bold focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-1">
              Weight Limit (kg):
            </label>
            <input
              type="number"
              step="25"
              min="50"
              max="5000"
              value={localWeight}
              onChange={(e) =>
                handleUpdate(localLength, localBreadth, localHeight, parseFloat(e.target.value))
              }
              className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs font-mono text-emerald-300 font-bold focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="bg-slate-950 p-2 rounded border border-slate-800 text-[10px] font-mono flex items-center justify-between text-slate-400">
          <span>Bed: <strong className="text-white">{floorArea} m²</strong></span>
          <span>Vol: <strong className="text-white">{totalVolume} m³</strong></span>
          <span>Max Load: <strong className="text-emerald-400">{localWeight} kg</strong></span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-blue-50 border border-blue-200 rounded-xl text-blue-600">
            <Ruler className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide flex items-center gap-2">
              <span>Trolley Dimension Customization Area</span>
              <span className="bg-blue-100 text-blue-800 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold">
                Dynamic Spec
              </span>
            </h3>
            <p className="text-xs text-slate-500">
              Customize trolley bed size & load height limits to automatically recalculate bin packing & stack optimization.
            </p>
          </div>
        </div>

        {onResetDefault && (
          <button
            onClick={onResetDefault}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 text-xs font-bold font-mono rounded-lg transition-all flex items-center gap-1.5"
          >
            <RotateCw className="w-3.5 h-3.5 text-slate-500" />
            Reset Standard Spec (1.50×1.00m)
          </button>
        )}
      </div>

      {/* Preset Quick Selectors */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-600 font-mono uppercase tracking-wider flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 text-amber-500" /> Standard Fleet Presets
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {TROLLEY_PRESETS.map((preset) => {
            const isMatch =
              dimensions.length === preset.length &&
              dimensions.breadth === preset.breadth &&
              dimensions.height === preset.height;

            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between relative ${
                  isMatch
                    ? "bg-blue-50/90 border-blue-500 text-blue-900 shadow-sm ring-2 ring-blue-500/20"
                    : "bg-slate-50 hover:bg-slate-100/80 border-slate-200 text-slate-700"
                }`}
              >
                {isMatch && (
                  <span className="absolute top-2 right-2 bg-blue-600 text-white p-0.5 rounded-full">
                    <Check className="w-3 h-3" />
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <span className="text-base">{preset.icon}</span>
                  <span className="font-bold text-xs truncate">{preset.name}</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">{preset.desc}</p>
                <div className="mt-2 text-[11px] font-mono font-bold text-slate-700 bg-white/80 p-1 rounded border border-slate-200 text-center">
                  {preset.length.toFixed(2)}m × {preset.breadth.toFixed(2)}m × {preset.height.toFixed(2)}m
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Form Numeric Inputs & Specs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
        {/* Length Input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
            <span>Trolley Length (L):</span>
            <span className="text-[10px] font-mono text-slate-400">meters</span>
          </label>
          <div className="relative">
            <input
              type="number"
              step="0.05"
              min="0.4"
              max="5.0"
              value={localLength}
              onChange={(e) =>
                handleUpdate(parseFloat(e.target.value), localBreadth, localHeight, localWeight)
              }
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
            />
            <span className="absolute right-3 top-2.5 text-xs font-mono text-slate-400 font-bold">
              {(localLength * 39.3701).toFixed(0)}"
            </span>
          </div>
        </div>

        {/* Width / Breadth Input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
            <span>Trolley Width (B):</span>
            <span className="text-[10px] font-mono text-slate-400">meters</span>
          </label>
          <div className="relative">
            <input
              type="number"
              step="0.05"
              min="0.4"
              max="3.0"
              value={localBreadth}
              onChange={(e) =>
                handleUpdate(localLength, parseFloat(e.target.value), localHeight, localWeight)
              }
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 shadow-sm"
            />
            <span className="absolute right-3 top-2.5 text-xs font-mono text-slate-400 font-bold">
              {(localBreadth * 39.3701).toFixed(0)}"
            </span>
          </div>
        </div>

        {/* Height Input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
            <span>Max Loading Height (H):</span>
            <span className="text-[10px] font-mono text-slate-400">meters</span>
          </label>
          <div className="relative">
            <input
              type="number"
              step="0.05"
              min="0.4"
              max="3.0"
              value={localHeight}
              onChange={(e) =>
                handleUpdate(localLength, localBreadth, parseFloat(e.target.value), localWeight)
              }
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 shadow-sm"
            />
            <span className="absolute right-3 top-2.5 text-xs font-mono text-slate-400 font-bold">
              {(localHeight * 39.3701).toFixed(0)}"
            </span>
          </div>
        </div>

        {/* Weight Limit Input */}
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
            <span>Payload Limit:</span>
            <span className="text-[10px] font-mono text-slate-400">kg / trolley</span>
          </label>
          <div className="relative">
            <input
              type="number"
              step="25"
              min="50"
              max="5000"
              value={localWeight}
              onChange={(e) =>
                handleUpdate(localLength, localBreadth, localHeight, parseFloat(e.target.value))
              }
              className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono font-bold text-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 shadow-sm"
            />
            <span className="absolute right-3 top-2.5 text-xs font-mono text-emerald-600 font-bold">
              kg
            </span>
          </div>
        </div>
      </div>

      {/* Calculated Spec Summary Card */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-900 text-white p-3 rounded-xl font-mono text-xs shadow-inner">
        <div className="flex items-center gap-2">
          <Box className="w-4 h-4 text-blue-400 shrink-0" />
          <div>
            <span className="text-[9px] text-slate-400 block uppercase">Bed Platform Area</span>
            <strong className="text-blue-300 text-xs">{floorArea} m²</strong>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Ruler className="w-4 h-4 text-amber-400 shrink-0" />
          <div>
            <span className="text-[9px] text-slate-400 block uppercase">Max Loading Volume</span>
            <strong className="text-amber-300 text-xs">{totalVolume} m³ ({Math.round(Number(totalVolume) * 1000)} L)</strong>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-emerald-400 shrink-0" />
          <div>
            <span className="text-[9px] text-slate-400 block uppercase">Max Payload Weight</span>
            <strong className="text-emerald-300 text-xs">{localWeight} kg Capacity</strong>
          </div>
        </div>

        <div className="flex items-center gap-2 justify-end">
          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1">
            <Check className="w-3 h-3 text-emerald-400" /> Active Trolley Spec
          </span>
        </div>
      </div>
    </div>
  );
}
