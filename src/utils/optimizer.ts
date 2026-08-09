import { Bin, PlacedBin, LogisticsKPIs, TrolleyDimensions, LogisticsState } from "../types";

export const TROLLEY_DIMENSIONS: TrolleyDimensions = {
  length: 1.50, // meters
  breadth: 1.00, // meters
  height: 1.55, // meters (max loading height)
};

// Default parts list based on plan.md
export const DEFAULT_BINS_DEMO: Bin[] = [
  {
    id: "part-1",
    partNumber: "PN-A101",
    partName: "Engine Cylinder Head Bin",
    length: 0.50,
    breadth: 0.40,
    height: 0.30,
    weight: 25,
    stackable: true,
    maxStackCount: 5,
    color: "#3b82f6", // Blue
  },
  {
    id: "part-2",
    partNumber: "PN-B202",
    partName: "Transmission Housing Bin",
    length: 0.60,
    breadth: 0.50,
    height: 0.40,
    weight: 45,
    stackable: true,
    maxStackCount: 3,
    color: "#10b981", // Emerald Green
  },
  {
    id: "part-3",
    partNumber: "PN-C303",
    partName: "Wiring Harness Box",
    length: 0.40,
    breadth: 0.30,
    height: 0.25,
    weight: 12,
    stackable: true,
    maxStackCount: 6,
    color: "#f59e0b", // Amber
  },
  {
    id: "part-4",
    partNumber: "PN-D404",
    partName: "Front Grille Case (Large)",
    length: 1.20,
    breadth: 0.40,
    height: 0.45,
    weight: 35,
    stackable: false,
    maxStackCount: 1,
    color: "#ec4899", // Pink
  },
  {
    id: "part-5",
    partNumber: "PN-E505",
    partName: "Battery Pack Cradle (Heavy)",
    length: 0.75,
    breadth: 0.60,
    height: 0.50,
    weight: 85,
    stackable: false,
    maxStackCount: 1,
    color: "#8b5cf6", // Purple
  }
];

export interface PackingInputItem {
  bin: Bin;
  qty: number;
}

/**
 * 3D Bin Packing Optimizer Algorithm
 * Packs bins into one or more standard trolleys (1.50m x 1.00m x 1.55m)
 * under strict orientation, stacking, stability, and overlap rules.
 */
export function optimizePacking(items: PackingInputItem[], strategyMode: string = "auto", customDimensions?: TrolleyDimensions): LogisticsState {
  const dims: TrolleyDimensions = customDimensions || TROLLEY_DIMENSIONS;

  // Expand items into flat list of individual bins to pack
  const flatBinsToPack: Bin[] = [];
  items.forEach(({ bin, qty }) => {
    for (let i = 0; i < qty; i++) {
      flatBinsToPack.push({
        ...bin,
        id: `${bin.id}-item-${i + 1}`
      });
    }
  });

  if (flatBinsToPack.length === 0) {
    return {
      bins: [],
      placedBins: [],
      kpis: {
        totalTrolleys: 0,
        totalBins: 0,
        placedBinsCount: 0,
        volumeUtilization: 0,
        floorSpaceSaved: 0,
        tripsReduced: 0,
        savedTrolleysCount: 0,
        stabilityScore: 100
      },
      dimensions: dims,
      violations: []
    };
  }

  // Define sorting strategies to find the absolute most space-efficient layout
  const strategies = [
    {
      name: "Part-Grouped High-Density Column Stacking",
      sorter: (a: Bin, b: Bin) => {
        if (a.stackable !== b.stackable) return a.stackable ? -1 : 1;
        if (a.partNumber !== b.partNumber) return a.partNumber.localeCompare(b.partNumber);
        const areaA = a.length * a.breadth;
        const areaB = b.length * b.breadth;
        return areaB - areaA;
      }
    },
    {
      name: "Stackable First, Area Descending (Stack-Heavy)",
      sorter: (a: Bin, b: Bin) => {
        if (a.stackable !== b.stackable) {
          return a.stackable ? -1 : 1;
        }
        const areaA = a.length * a.breadth;
        const areaB = b.length * b.breadth;
        return areaB - areaA;
      }
    },
    {
      name: "Stackable First, Volume Descending (Stack-Heavy Vol)",
      sorter: (a: Bin, b: Bin) => {
        if (a.stackable !== b.stackable) {
          return a.stackable ? -1 : 1;
        }
        const volA = a.length * a.breadth * a.height;
        const volB = b.length * b.breadth * b.height;
        return volB - volA;
      }
    },
    {
      name: "Height Ascending (Dense Layering Base)",
      sorter: (a: Bin, b: Bin) => {
        if (a.stackable !== b.stackable) return a.stackable ? -1 : 1;
        return a.height - b.height;
      }
    },
    {
      name: "Area Descending, Mixed (Foundation-First)",
      sorter: (a: Bin, b: Bin) => {
        const areaA = a.length * a.breadth;
        const areaB = b.length * b.breadth;
        return areaB - areaA;
      }
    },
    {
      name: "Volume Descending, Mixed",
      sorter: (a: Bin, b: Bin) => {
        const volA = a.length * a.breadth * a.height;
        const volB = b.length * b.breadth * b.height;
        return volB - volA;
      }
    },
    {
      name: "Unstackable First, Volume Descending",
      sorter: (a: Bin, b: Bin) => {
        if (a.stackable !== b.stackable) {
          return a.stackable ? 1 : -1;
        }
        const volA = a.length * a.breadth * a.height;
        const volB = b.length * b.breadth * b.height;
        return volB - volA;
      }
    },
    {
      name: "Height Descending, Mixed",
      sorter: (a: Bin, b: Bin) => {
        return b.height - a.height;
      }
    }
  ];

  /**
   * 3D Bin Packer Inner Solver
   */
  function solve3D(sortedBins: Bin[], strategyName: string = ""): { placedBins: PlacedBin[]; violations: string[]; currentTrolleyIndex: number } {
    const placedBins: PlacedBin[] = [];
    const violations: string[] = [];
    let currentTrolleyIndex = 0;
    const isColumnStackingStrategy = strategyMode === "columnStacking" || strategyMode === "column" || strategyName.toLowerCase().includes("column") || strategyName.toLowerCase().includes("stack");

    for (const bin of sortedBins) {
      // Basic oversized checks
      const fitsBaseOrientation = bin.length <= dims.length && bin.breadth <= dims.breadth;
      const fitsRotatedOrientation = bin.breadth <= dims.length && bin.length <= dims.breadth;
      
      if (!fitsBaseOrientation && !fitsRotatedOrientation) {
        violations.push(`Part ${bin.partNumber} is Oversized: Bin dimensions (${bin.length.toFixed(2)}m x ${bin.breadth.toFixed(2)}m) exceed trolley dimensions (${dims.length.toFixed(2)}m x ${dims.breadth.toFixed(2)}m).`);
        continue;
      }

      if (bin.height > dims.height) {
        violations.push(`Part ${bin.partNumber} exceeds height boundary: Bin height ${bin.height.toFixed(2)}m is larger than max trolley loading height (${dims.height.toFixed(2)}m).`);
        continue;
      }

      let placed = false;
      let trolleyIdx = 0;

      while (!placed) {
        const trolleyBins = placedBins.filter(b => b.trolleyIndex === trolleyIdx);

        // Check payload weight capacity limit if configured
        if (dims.maxWeightKg && dims.maxWeightKg > 0) {
          const currentTrolleyWeight = trolleyBins.reduce((acc, pb) => {
            const w = (pb as any).weight || (pb.partNumber === "PN-E505" ? 85 : pb.partNumber === "PN-B202" ? 45 : pb.partNumber === "PN-A101" ? 25 : 12);
            return acc + w;
          }, 0);
          const candidateWeight = (bin as any).weight || (bin.partNumber === "PN-E505" ? 85 : bin.partNumber === "PN-B202" ? 45 : bin.partNumber === "PN-A101" ? 25 : 12);
          if (currentTrolleyWeight + candidateWeight > dims.maxWeightKg) {
            trolleyIdx++;
            continue;
          }
        }

        // Collect grid candidates (X, Y, Z from boundaries and all edges of currently placed bins)
        const xs = [0];
        const ys = [0];
        const zs = [0];
        for (const pb of trolleyBins) {
          xs.push(pb.x, pb.x + pb.length);
          ys.push(pb.y, pb.y + pb.breadth);
          zs.push(pb.z, pb.z + pb.height);
        }

        // Filter unique and valid coordinates
        const uniqueXs = Array.from(new Set(xs)).filter(x => x < dims.length);
        const uniqueYs = Array.from(new Set(ys)).filter(y => y < dims.breadth);
        const uniqueZs = Array.from(new Set(zs)).filter(z => z < dims.height);

        const uniqueCandidates: { x: number; y: number; z: number }[] = [];
        for (const x of uniqueXs) {
          for (const y of uniqueYs) {
            for (const z of uniqueZs) {
              uniqueCandidates.push({ x, y, z });
            }
          }
        }

        // Sort candidate points: Prioritize vertical column stacking on identical parts
        uniqueCandidates.sort((candA, candB) => {
          const getCandidateScore = (cand: { x: number; y: number; z: number }) => {
            let sitsOnSamePart = false;
            let sitsOnDifferentPart = false;
            if (cand.z > 0) {
              for (const pb of trolleyBins) {
                if (Math.abs(pb.z + pb.height - cand.z) < 0.015) {
                  const xOverlap = !(cand.x + bin.length <= pb.x + 0.005 || cand.x >= pb.x + pb.length - 0.005);
                  const yOverlap = !(cand.y + bin.breadth <= pb.y + 0.005 || cand.y >= pb.y + pb.breadth - 0.005);
                  if (xOverlap && yOverlap) {
                    if (pb.partNumber === bin.partNumber) {
                      sitsOnSamePart = true;
                    } else {
                      sitsOnDifferentPart = true;
                    }
                  }
                }
              }
            }

            if (sitsOnSamePart) return 0; // Absolute highest priority: stack directly in existing column
            if (cand.z === 0) return 1; // Open new column position on floor
            if (sitsOnDifferentPart) return isColumnStackingStrategy ? 2 : 1;
            return 3;
          };

          const scoreA = getCandidateScore(candA);
          const scoreB = getCandidateScore(candB);
          if (scoreA !== scoreB) return scoreA - scoreB;

          if (Math.abs(candA.z - candB.z) > 0.0001) return candA.z - candB.z;
          if (Math.abs(candA.x - candB.x) > 0.0001) return candA.x - candB.x;
          return candA.y - candB.y;
        });

        let bestPlacement: { x: number; y: number; z: number; rotated: boolean; stackLevel: number } | null = null;

        for (const cand of uniqueCandidates) {
          const px = cand.x;
          const py = cand.y;
          const pz = cand.z;

          const orientations = [
            { l: bin.length, b: bin.breadth, rotated: false },
            { l: bin.breadth, b: bin.length, rotated: true }
          ];

          for (const orient of orientations) {
            const l = orient.l;
            const b = orient.b;

            // Boundary check
            if (px + l > dims.length + 0.001 || 
                py + b > dims.breadth + 0.001 || 
                pz + bin.height > dims.height + 0.001) {
              continue;
            }

            // Overlap check
            let overlap = false;
            for (const pb of trolleyBins) {
              const xOverlap = !(px + l <= pb.x + 0.001 || px >= pb.x + pb.length - 0.001);
              const yOverlap = !(py + b <= pb.y + 0.001 || py >= pb.y + pb.breadth - 0.001);
              const zOverlap = !(pz + bin.height <= pb.z + 0.001 || pz >= pb.z + pb.height - 0.001);
              if (xOverlap && yOverlap && zOverlap) {
                overlap = true;
                break;
              }
            }
            if (overlap) continue;

            // Stacking validation
            let finalStackLevel = 1;
            if (pz > 0) {
              const supportBins = trolleyBins.filter(pb => 
                Math.abs(pb.z + pb.height - pz) < 0.015 &&
                !(px + l <= pb.x + 0.005 || px >= pb.x + pb.length - 0.005 ||
                  py + b <= pb.y + 0.005 || py >= pb.y + pb.breadth - 0.005)
              );

              if (supportBins.length === 0) {
                continue; // Floating bin is not allowed
              }

              const anyNonStackable = supportBins.some(sb => !sb.stackable);
              if (anyNonStackable) continue;

              // Check max stack count for supporting bins
              let stackLevelExceeded = false;
              for (const sb of supportBins) {
                const maxCount = (sb as any).maxStackCount || Math.min(12, Math.max(1, Math.floor(dims.height / (sb.height || 0.15))));
                const currentLevel = (sb as any).stackLevel || 1;
                if (currentLevel >= maxCount) {
                  stackLevelExceeded = true;
                  break;
                }
              }
              if (stackLevelExceeded) continue;

              // Check surface area support (must be >= 85% for stable column stacking)
              let supportedArea = 0;
              for (const sb of supportBins) {
                const intersectXMin = Math.max(px, sb.x);
                const intersectXMax = Math.min(px + l, sb.x + sb.length);
                const intersectYMin = Math.max(py, sb.y);
                const intersectYMax = Math.min(py + b, sb.y + sb.breadth);
                if (intersectXMax > intersectXMin && intersectYMax > intersectYMin) {
                  supportedArea += (intersectXMax - intersectXMin) * (intersectYMax - intersectYMin);
                }
              }
              const baseArea = l * b;
              const supportRatio = supportedArea / baseArea;
              if (supportRatio < 0.85) {
                continue; // Enforce strict 85% support area for straight column stacking
              }

              // Stacking level is max of support level + 1
              finalStackLevel = Math.max(...supportBins.map(sb => (sb as any).stackLevel || 1)) + 1;
              
              // Placed bin itself must not exceed its own max stack count
              const maxAllowedStack = bin.maxStackCount || Math.min(12, Math.max(1, Math.floor(dims.height / (bin.height || 0.15))));
              if (finalStackLevel > maxAllowedStack) {
                continue;
              }
            }

            bestPlacement = { x: px, y: py, z: pz, rotated: orient.rotated, stackLevel: finalStackLevel };
            break;
          }

          if (bestPlacement) break;
        }

        if (bestPlacement) {
          const actualL = bestPlacement.rotated ? bin.breadth : bin.length;
          const actualB = bestPlacement.rotated ? bin.length : bin.breadth;

          placedBins.push({
            id: bin.id,
            partNumber: bin.partNumber,
            partName: bin.partName,
            x: bestPlacement.x,
            y: bestPlacement.y,
            z: bestPlacement.z,
            length: actualL,
            breadth: actualB,
            height: bin.height,
            rotated: bestPlacement.rotated,
            color: bin.color,
            trolleyIndex: trolleyIdx,
            sNo: bin.sNo,
            model: bin.model,
            pickingTime: bin.pickingTime,
            movingClass: bin.movingClass,
            distance: bin.distance,
            stackable: bin.stackable,
            maxStackCount: bin.maxStackCount,
            stackLevel: bestPlacement.stackLevel
          } as any);

          placed = true;
          currentTrolleyIndex = Math.max(currentTrolleyIndex, trolleyIdx);
        } else {
          trolleyIdx++;
          // Stop condition to prevent infinite loops
          if (trolleyIdx > sortedBins.length) {
            break;
          }
        }
      }

      if (!placed) {
        violations.push(`Unallocated Bin: Part ${bin.partNumber} (${bin.partName}) could not be packed into any trolley due to space constraints or stability rules.`);
      }
    }

    return { placedBins, violations, currentTrolleyIndex };
  }

  // Iterate over all strategies and run the solver, then find the best layout
  // Helper PRNG for seed-based stochastic shuffling
  function seededRandom(seedStr: string) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h = Math.imul(h ^ seedStr.charCodeAt(i), 16777619);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return ((h ^= h >>> 16) >>> 0) / 4294967296;
    };
  }

  let bestResult: {
    placedBins: PlacedBin[];
    violations: string[];
    currentTrolleyIndex: number;
    unallocatedCount: number;
    volumeUtilization: number;
  } | null = null;

  if (strategyMode.startsWith("mixed")) {
    // Re-randomize bins on every mixed button click using seed or random shuffling
    const rand = seededRandom(strategyMode + "_" + Math.random());
    const shuffledBins = [...flatBinsToPack];
    for (let i = shuffledBins.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [shuffledBins[i], shuffledBins[j]] = [shuffledBins[j], shuffledBins[i]];
    }

    const { placedBins, violations, currentTrolleyIndex } = solve3D(shuffledBins, "Mixed Random Shuffle");
    const unallocated = violations.filter(v => v.startsWith("Unallocated")).length;
    const tCount = currentTrolleyIndex + 1;
    const singleTrolleyVolume = dims.length * dims.breadth * dims.height;
    const totalAvailableVolume = tCount * singleTrolleyVolume;
    let totalOccupiedVolume = 0;
    placedBins.forEach(b => { totalOccupiedVolume += b.length * b.breadth * b.height; });
    const volUtil = parseFloat(((totalOccupiedVolume / Math.max(0.001, totalAvailableVolume)) * 100).toFixed(1));

    bestResult = { placedBins, violations, currentTrolleyIndex, unallocatedCount: unallocated, volumeUtilization: volUtil };
  } else {
    for (const strat of strategies) {
      if ((strategyMode === "stack" || strategyMode === "columnStacking" || strategyMode === "column") && !strat.name.includes("Column") && !strat.name.includes("Stack")) continue;
      if (strategyMode === "layerFirst" && !strat.name.includes("Layer") && !strat.name.includes("Height")) continue;

      const sorted = [...flatBinsToPack].sort(strat.sorter);
      const { placedBins, violations, currentTrolleyIndex } = solve3D(sorted, strat.name);
      
      // Count unallocated bins
      const unallocated = violations.filter(v => v.startsWith("Unallocated")).length;
      
      // Compute volume utilization for evaluation
      const tCount = currentTrolleyIndex + 1;
      const singleTrolleyVolume = dims.length * dims.breadth * dims.height;
      const totalAvailableVolume = tCount * singleTrolleyVolume;
      let totalOccupiedVolume = 0;
      placedBins.forEach(b => {
        totalOccupiedVolume += b.length * b.breadth * b.height;
      });
      const volUtil = parseFloat(((totalOccupiedVolume / totalAvailableVolume) * 100).toFixed(1));

      if (!bestResult) {
        bestResult = { placedBins, violations, currentTrolleyIndex, unallocatedCount: unallocated, volumeUtilization: volUtil };
      } else {
        const isBetter = 
          unallocated < bestResult.unallocatedCount ||
          (unallocated === bestResult.unallocatedCount && currentTrolleyIndex < bestResult.currentTrolleyIndex) ||
          (unallocated === bestResult.unallocatedCount && currentTrolleyIndex === bestResult.currentTrolleyIndex && volUtil > bestResult.volumeUtilization);
        
        if (isBetter) {
          bestResult = { placedBins, violations, currentTrolleyIndex, unallocatedCount: unallocated, volumeUtilization: volUtil };
        }
      }
    }
  }

  // Fallback if specific strategy filter returned no result
  if (!bestResult) {
    const sorted = [...flatBinsToPack].sort(strategies[0].sorter);
    const { placedBins, violations, currentTrolleyIndex } = solve3D(sorted);
    const tCount = currentTrolleyIndex + 1;
    const singleTrolleyVolume = dims.length * dims.breadth * dims.height;
    const totalAvailableVolume = tCount * singleTrolleyVolume;
    let totalOccupiedVolume = 0;
    placedBins.forEach(b => { totalOccupiedVolume += b.length * b.breadth * b.height; });
    const volUtil = parseFloat(((totalOccupiedVolume / totalAvailableVolume) * 100).toFixed(1));
    bestResult = { placedBins, violations, currentTrolleyIndex, unallocatedCount: 0, volumeUtilization: volUtil };
  }

  // Retrieve optimal solution values
  const placedBins = bestResult!.placedBins;
  const violations = bestResult!.violations;
  const currentTrolleyIndex = bestResult!.currentTrolleyIndex;

  // Validate visibility and safety rules on the chosen best configuration
  const uniqueTrolleysCount = flatBinsToPack.length === 0 ? 0 : currentTrolleyIndex + 1;
  for (let t = 0; t < uniqueTrolleysCount; t++) {
    const trolleyBins = placedBins.filter(b => b.trolleyIndex === t);
    
    // Check height rule
    const maxZ = trolleyBins.reduce((max, b) => Math.max(max, b.z + b.height), 0);
    if (maxZ > dims.height + 0.001) {
      violations.push(`Height Violation on Trolley ${t + 1}: Stacked height of ${maxZ.toFixed(2)}m exceeds max allowable loading height of ${dims.height.toFixed(2)}m.`);
      trolleyBins.filter(b => b.z + b.height > dims.height + 0.001).forEach(b => {
        b.isViolating = true;
        b.violationReason = `Exceeds max allowable trolley height (${dims.height.toFixed(2)}m).`;
      });
    }
  }

  // Calculate KPIs
  const totalBinsCount = flatBinsToPack.length;
  const placedCount = placedBins.length;

  const singleTrolleyVolume = dims.length * dims.breadth * dims.height;
  const totalAvailableVolume = Math.max(1, uniqueTrolleysCount) * singleTrolleyVolume;
  
  let totalOccupiedVolume = 0;
  placedBins.forEach(b => {
    totalOccupiedVolume += b.length * b.breadth * b.height;
  });

  const volumeUtilization = totalBinsCount > 0 
    ? parseFloat(((totalOccupiedVolume / totalAvailableVolume) * 100).toFixed(1))
    : 0;

  let totalFlatFootprint = 0;
  flatBinsToPack.forEach(b => {
    totalFlatFootprint += b.length * b.breadth;
  });
  
  const trolleyFootprint = dims.length * dims.breadth;
  const totalTrolleyFootprint = uniqueTrolleysCount * trolleyFootprint;
  const floorSpaceSaved = totalFlatFootprint > 0
    ? parseFloat((Math.max(0, (totalFlatFootprint - totalTrolleyFootprint) / totalFlatFootprint) * 100).toFixed(1))
    : 0;

  // Baseline unstacked (1-layer flat) trolley requirement
  const usableBedArea = dims.length * dims.breadth * 0.80; // 80% usable bed area
  const unstackedTrolleysNeeded = Math.max(uniqueTrolleysCount, Math.ceil(totalFlatFootprint / Math.max(0.1, usableBedArea)));
  const savedTrolleysCount = Math.max(0, unstackedTrolleysNeeded - uniqueTrolleysCount);
  const tripsReduced = unstackedTrolleysNeeded > 0
    ? parseFloat(((savedTrolleysCount / unstackedTrolleysNeeded) * 100).toFixed(1))
    : 0;

  // Center of Gravity Z & stability calculation
  let totalWeight = 0;
  let weightedZ = 0;
  placedBins.forEach(b => {
    const w = (b as any).weight || (b.partNumber === "PN-E505" ? 85 : b.partNumber === "PN-B202" ? 45 : b.partNumber === "PN-A101" ? 25 : 12);
    totalWeight += w;
    weightedZ += (b.z + b.height / 2) * w;
  });

  const cogZ = totalWeight > 0 ? weightedZ / totalWeight : 0.5;
  const cogRatio = cogZ / dims.height;
  const cogPenalty = cogRatio > 0.5 ? Math.min(25, (cogRatio - 0.5) * 40) : 0;

  let supportPenalties = 0;
  placedBins.forEach(b => {
    if (b.z > 0 && (b as any).stackLevel > 3) {
      supportPenalties += 2;
    }
  });

  const stabilityScore = Math.max(65, Math.min(100, Math.round(100 - cogPenalty - supportPenalties)));

  // Deduplicate violation messages
  const uniqueViolations = Array.from(new Set(violations));

  const kpis: LogisticsKPIs = {
    totalTrolleys: uniqueTrolleysCount,
    totalBins: totalBinsCount,
    placedBinsCount: placedCount,
    volumeUtilization,
    floorSpaceSaved,
    tripsReduced,
    savedTrolleysCount,
    stabilityScore
  };

  return {
    bins: flatBinsToPack,
    placedBins,
    kpis,
    dimensions: dims,
    violations: uniqueViolations
  };
}
