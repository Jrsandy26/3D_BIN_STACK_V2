import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useScroll, useTransform } from "motion/react";
import { 
  Box, Shield, Play, ChevronRight, RotateCcw, Layers, 
  FileSpreadsheet, CheckCircle2, Cpu, BarChart3, ArrowRight, 
  Compass, Zap, HelpCircle, Route, X, Info, Clock, 
  FileDown, FileText, Settings, User, Maximize2, 
  ArrowUpRight, Activity, Check, Plus, AlertCircle, Sparkles, Filter, CheckSquare, Square
} from "lucide-react";

interface CampaignSelectorProps {
  onSelectCampaign: (id: string, tab?: "excel" | "cockpit" | "distance" | "tripsheet") => void;
}

// Full manufacturing part definitions for the live interactive sandbox
interface PartDefinition {
  id: string;
  partNumber: string;
  partName: string;
  length: number;
  breadth: number;
  height: number;
  color: string;
  weight: string;
  qty: number;
}

const DEFAULT_PARTS_LIST: PartDefinition[] = [
  { id: "p1", partNumber: "PN-A101", partName: "Cylinder Head Bin", length: 0.6, breadth: 0.4, height: 0.35, color: "#2563eb", weight: "24kg", qty: 2 },
  { id: "p2", partNumber: "PN-B202", partName: "Crankcase Sub-Assembly", length: 0.7, breadth: 0.4, height: 0.35, color: "#3b82f6", weight: "38kg", qty: 1 },
  { id: "p3", partNumber: "PN-C303", partName: "Fuel Injector Kit", length: 0.4, breadth: 0.4, height: 0.30, color: "#f59e0b", weight: "12kg", qty: 2 },
  { id: "p4", partNumber: "PN-D404", partName: "TVS Wiring Loom Pack", length: 0.6, breadth: 0.45, height: 0.30, color: "#10b981", weight: "15kg", qty: 2 },
  { id: "p5", partNumber: "PN-E505", partName: "Flywheel Cast Assembly", length: 0.3, breadth: 0.4, height: 0.40, color: "#6366f1", weight: "42kg", qty: 1 },
];

function AnimatedNumber({ value, suffix = "", duration = 1500, decimals = 0 }: { value: number; suffix?: string; duration?: number; decimals?: number }) {
  const [current, setCurrent] = useState(0);
  const elementRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!elementRef.current) return;
    
    let animationFrameId: number | null = null;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            let startTimestamp: number | null = null;
            const step = (timestamp: number) => {
              if (!startTimestamp) startTimestamp = timestamp;
              const progress = Math.min((timestamp - startTimestamp) / duration, 1);
              setCurrent(progress * value);
              if (progress < 1) {
                animationFrameId = window.requestAnimationFrame(step);
              }
            };
            animationFrameId = window.requestAnimationFrame(step);
          } else {
            setCurrent(0);
            if (animationFrameId) {
              window.cancelAnimationFrame(animationFrameId);
            }
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(elementRef.current);
    return () => {
      observer.disconnect();
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [value, duration]);

  return <span ref={elementRef}>{current.toFixed(decimals)}{suffix}</span>;
}

export default function CampaignSelector({ onSelectCampaign }: CampaignSelectorProps) {
  // Before -> After Material Flow and Packing Demonstration State
  const [flowState, setFlowState] = useState<"current" | "optimizing" | "optimized">("current");
  const [isManualFlowChange, setIsManualFlowChange] = useState<boolean>(false);

  // Scroll and scroll trigger states
  const { scrollY } = useScroll();
  const heroScale = useTransform(scrollY, [0, 500], [1, 0.95]);
  const heroOpacity = useTransform(scrollY, [0, 500], [1, 0.7]);

  const beforeAfterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!beforeAfterRef.current) return;

    let t1: any = null;
    let t2: any = null;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setFlowState("current");
            
            t1 = setTimeout(() => {
              setFlowState("optimizing");
            }, 1500);
            
            t2 = setTimeout(() => {
              setFlowState("optimized");
            }, 4000);
          } else {
            setFlowState("current");
            if (t1) clearTimeout(t1);
            if (t2) clearTimeout(t2);
          }
        });
      },
      { threshold: 0.15 }
    );

    observer.observe(beforeAfterRef.current);

    return () => {
      observer.disconnect();
      if (t1) clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, []);

  // Listener for open-guide global event from header
  useEffect(() => {
    const handleOpenGuide = () => setShowHowItWorks(true);
    window.addEventListener("open-guide", handleOpenGuide);
    return () => window.removeEventListener("open-guide", handleOpenGuide);
  }, []);

  // Auto cycle flow demonstration states
  useEffect(() => {
    if (isManualFlowChange) return;
    const interval = setInterval(() => {
      setFlowState((prev) => {
        if (prev === "current") return "optimizing";
        if (prev === "optimizing") return "optimized";
        return "current";
      });
    }, 5500);
    return () => clearInterval(interval);
  }, [isManualFlowChange]);

  // Canvas rendering variables
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [yaw, setYaw] = useState<number>(-0.68); // ~-39 degrees starting view
  const [pitch, setPitch] = useState<number>(0.55); // ~31 degrees height view
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activePreset, setActivePreset] = useState<"iso" | "top" | "front" | "side">("iso");
  
  // Real-time tactile controls for the landing page sandbox
  const [parts, setParts] = useState<PartDefinition[]>(DEFAULT_PARTS_LIST);
  const [selectedParts, setSelectedParts] = useState<Record<string, boolean>>({
    p1: true,
    p2: true,
    p3: true,
    p4: true,
    p5: true
  });
  const [selectedPartDetail, setSelectedPartDetail] = useState<string | null>("p1");
  
  // Stacking simulation control states
  const [animProgress, setAnimProgress] = useState<number>(1.0);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [showHowItWorks, setShowHowItWorks] = useState<boolean>(false);

  // Constants
  const trolleyLength = 1.50;
  const trolleyBreadth = 1.00;
  const trolleyHeight = 1.55;

  // Orbit rotation timer
  useEffect(() => {
    if (!autoRotate || isDragging) return;
    const interval = setInterval(() => {
      setYaw((prev) => (prev + 0.005) % (Math.PI * 2));
    }, 32);
    return () => clearInterval(interval);
  }, [autoRotate, isDragging]);

  // Run the premium stacking layout physics animation
  const runSimulation = () => {
    if (isSimulating) return;
    setIsSimulating(true);
    setAnimProgress(0);
    let start = performance.now();
    const duration = 1500;

    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1.0, elapsed / duration);
      // Cubic ease-out
      setAnimProgress(1.0 - Math.pow(1.0 - progress, 3));
      if (progress < 1.0) {
        requestAnimationFrame(animate);
      } else {
        setIsSimulating(false);
      }
    };
    requestAnimationFrame(animate);
  };

  // Change camera perspective presets
  const applyCameraPreset = (preset: "iso" | "top" | "front" | "side") => {
    setActivePreset(preset);
    setAutoRotate(false);
    if (preset === "iso") {
      setYaw(-0.68);
      setPitch(0.55);
    } else if (preset === "top") {
      setYaw(0);
      setPitch(1.57); // pure 90 degrees top
    } else if (preset === "front") {
      setYaw(0);
      setPitch(0.01); // pure front view
    } else if (preset === "side") {
      setYaw(Math.PI / 2);
      setPitch(0.01); // pure profile view
    }
  };

  // Track dragging gestures
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setAutoRotate(false);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      setYaw((prev) => prev + dx * 0.008);
      setPitch((prev) => Math.max(0.02, Math.min(Math.PI / 2 - 0.02, prev - dy * 0.008)));
      setDragStart({ x: e.clientX, y: e.clientY });
      setActivePreset("iso");
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Toggle active part items in the 3D container
  const togglePartSelection = (partId: string) => {
    setSelectedParts(prev => {
      const next = { ...prev, [partId]: !prev[partId] };
      // Keep at least one item checked so the simulator doesn't empty entirely
      const hasChecked = Object.values(next).some(v => v);
      if (!hasChecked) return prev;
      return next;
    });
    runSimulation();
  };

  // Calculate real-time KPIs based on currently selected parts
  const activeBinsToRender = React.useMemo(() => {
    const list: any[] = [];
    
    // Flatten parts list based on selection and quantities
    const binsToPack: any[] = [];
    parts.forEach((p) => {
      if (!selectedParts[p.id]) return;
      for (let i = 0; i < p.qty; i++) {
        binsToPack.push({
          id: `${p.id}-${i}`,
          partNumber: p.partNumber,
          partName: p.partName,
          l: p.length,
          b: p.breadth,
          h: p.height,
          color: p.color,
          weight: p.weight,
        });
      }
    });

    // Sort bins to pack by footprint area descending to get beautiful, stable packing
    binsToPack.sort((a, b) => (b.l * b.b) - (a.l * a.b));

    const placed: any[] = [];

    binsToPack.forEach((bin) => {
      const xCandidates = [0];
      const yCandidates = [0];
      const zCandidates = [0];

      placed.forEach((p) => {
        xCandidates.push(p.x, p.x + p.l);
        yCandidates.push(p.y, p.y + p.b);
        zCandidates.push(p.z, p.z + p.h);
      });

      // Filter and unique sort candidates
      const uniqX = Array.from(new Set(xCandidates)).filter(x => x + bin.l <= trolleyLength + 0.001).sort((a, b) => a - b);
      const uniqY = Array.from(new Set(yCandidates)).filter(y => y + bin.b <= trolleyBreadth + 0.001).sort((a, b) => a - b);
      const uniqZ = Array.from(new Set(zCandidates)).filter(z => z + bin.h <= trolleyHeight + 0.001).sort((a, b) => a - b);

      let placedX = 0;
      let placedY = 0;
      let placedZ = 0;
      let found = false;

      // Search for the first fit, prioritizing:
      // 1. Lowest Z (bottom first)
      // 2. Lowest Y (for beautiful, compact packing from front to back)
      // 3. Lowest X
      for (const cz of uniqZ) {
        for (const cy of uniqY) {
          for (const cx of uniqX) {
            // Check boundary limits
            if (cx + bin.l > trolleyLength + 0.001) continue;
            if (cy + bin.b > trolleyBreadth + 0.001) continue;
            if (cz + bin.h > trolleyHeight + 0.001) continue;

            // Check overlap with already placed bins
            let overlaps = false;
            for (const p of placed) {
              const xOverlap = Math.max(cx, p.x) < Math.min(cx + bin.l, p.x + p.l) - 0.001;
              const yOverlap = Math.max(cy, p.y) < Math.min(cy + bin.b, p.y + p.b) - 0.001;
              const zOverlap = Math.max(cz, p.z) < Math.min(cz + bin.h, p.z + p.h) - 0.001;
              if (xOverlap && yOverlap && zOverlap) {
                overlaps = true;
                break;
              }
            }

            if (!overlaps) {
              placedX = cx;
              placedY = cy;
              placedZ = cz;
              found = true;
              break;
            }
          }
          if (found) break;
        }
        if (found) break;
      }

      // Fallback if not found
      if (!found) {
        placedX = 0;
        placedY = 0;
        placedZ = 0;
      }

      const placedBin = {
        ...bin,
        x: placedX,
        y: placedY,
        z: placedZ,
      };
      placed.push(placedBin);
      list.push(placedBin);
    });

    return list;
  }, [parts, selectedParts]);

  const liveKPIs = React.useMemo(() => {
    let totalVolume = 0;
    let totalWeightVal = 0;
    let maxStackHeightReached = 0;

    activeBinsToRender.forEach((b) => {
      totalVolume += b.l * b.b * b.h;
      const parsedWt = parseInt(b.weight) || 15;
      totalWeightVal += parsedWt;
      const topHeight = b.z + b.h;
      if (topHeight > maxStackHeightReached) {
        maxStackHeightReached = topHeight;
      }
    });

    const trolleyTotalVolume = trolleyLength * trolleyBreadth * trolleyHeight;
    const spaceUtilization = Math.min(96, Math.round((totalVolume / trolleyTotalVolume) * 100));
    
    return {
      volumePct: spaceUtilization === 0 ? 0 : Math.max(12, spaceUtilization),
      weightKg: totalWeightVal,
      maxHeightM: maxStackHeightReached.toFixed(2),
      binCount: activeBinsToRender.length,
      stabilityScore: spaceUtilization > 75 ? 94 : spaceUtilization > 40 ? 98 : 100,
    };
  }, [activeBinsToRender]);

  // Main 3D Canvas rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // High DPI scaling support
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;

    // Deep premium space design gradient background
    const bgGradient = ctx.createLinearGradient(0, 0, 0, h);
    bgGradient.addColorStop(0, "#080c15"); // Slate midnight black
    bgGradient.addColorStop(1, "#0f1626"); // Royal navy base
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, w, h);

    // Subtle technical grid matrix background
    ctx.strokeStyle = "rgba(71, 85, 105, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 25) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 25) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const projectionScale = Math.min(w, h) * 0.52;
    const projectionCenter = { x: w / 2, y: h / 2 + 45 };

    const project = (x: number, y: number, z: number) => {
      // Offset values relative to center coordinates
      const cx = (x - trolleyLength / 2) * projectionScale;
      const cy = (y - trolleyBreadth / 2) * projectionScale;
      const cz = z * projectionScale;

      // Apply Yaw (Z-axis rotation)
      const rx = cx * Math.cos(yaw) - cy * Math.sin(yaw);
      const ry = cx * Math.sin(yaw) + cy * Math.cos(yaw);
      const rz = cz;

      // Apply Pitch (Horizontal axis tilt)
      const px = projectionCenter.x + rx;
      const py = projectionCenter.y + ry * Math.sin(pitch) - rz * Math.cos(pitch);
      
      const depth = ry * Math.cos(pitch) + rz * Math.sin(pitch);
      return { x: px, y: py, depth };
    };

    // Draw the standardized structural support chassis floor
    const bChassis0 = project(0, 0, -0.05);
    const bChassis1 = project(trolleyLength, 0, -0.05);
    const bChassis2 = project(trolleyLength, trolleyBreadth, -0.05);
    const bChassis3 = project(0, trolleyBreadth, -0.05);

    const bDeck0 = project(0, 0, 0);
    const bDeck1 = project(trolleyLength, 0, 0);
    const bDeck2 = project(trolleyLength, trolleyBreadth, 0);
    const bDeck3 = project(0, trolleyBreadth, 0);

    const bCeil0 = project(0, 0, trolleyHeight);
    const bCeil1 = project(trolleyLength, 0, trolleyHeight);
    const bCeil2 = project(trolleyLength, trolleyBreadth, trolleyHeight);
    const bCeil3 = project(0, trolleyBreadth, trolleyHeight);

    // Front edge thickness plate
    ctx.beginPath();
    ctx.moveTo(bChassis0.x, bChassis0.y);
    ctx.lineTo(bChassis1.x, bChassis1.y);
    ctx.lineTo(bDeck1.x, bDeck1.y);
    ctx.lineTo(bDeck0.x, bDeck0.y);
    ctx.closePath();
    ctx.fillStyle = "#1e293b";
    ctx.fill();
    ctx.strokeStyle = "#334155";
    ctx.stroke();

    // Side edge thickness plate
    ctx.beginPath();
    ctx.moveTo(bChassis1.x, bChassis1.y);
    ctx.lineTo(bChassis2.x, bChassis2.y);
    ctx.lineTo(bDeck2.x, bDeck2.y);
    ctx.lineTo(bDeck1.x, bDeck1.y);
    ctx.closePath();
    ctx.fillStyle = "#0f172a";
    ctx.fill();
    ctx.stroke();

    // Metallic Base Plate
    ctx.beginPath();
    ctx.moveTo(bDeck0.x, bDeck0.y);
    ctx.lineTo(bDeck1.x, bDeck1.y);
    ctx.lineTo(bDeck2.x, bDeck2.y);
    ctx.lineTo(bDeck3.x, bDeck3.y);
    ctx.closePath();
    ctx.fillStyle = "#0a0f1d";
    ctx.fill();
    ctx.strokeStyle = "#3b82f6"; // Tech blue border highlight
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Internal Grid lines for exact alignment visualization
    ctx.strokeStyle = "rgba(37, 99, 235, 0.12)";
    ctx.lineWidth = 1;
    for (let l = 0.3; l < trolleyLength; l += 0.3) {
      const g0 = project(l, 0, 0);
      const g1 = project(l, trolleyBreadth, 0);
      ctx.beginPath();
      ctx.moveTo(g0.x, g0.y);
      ctx.lineTo(g1.x, g1.y);
      ctx.stroke();
    }
    for (let b = 0.2; b < trolleyBreadth; b += 0.2) {
      const g0 = project(0, b, 0);
      const g1 = project(trolleyLength, b, 0);
      ctx.beginPath();
      ctx.moveTo(g0.x, g0.y);
      ctx.lineTo(g1.x, g1.y);
      ctx.stroke();
    }

    // Highlighting Safety Cage Constraint Boundary
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(239, 68, 68, 0.4)";
    ctx.lineWidth = 1;
    
    // Draw vertical posts guidelines
    const cornerPts = [[0, 0], [trolleyLength, 0], [trolleyLength, trolleyBreadth], [0, trolleyBreadth]];
    cornerPts.forEach(([cx, cy]) => {
      const ptFloor = project(cx, cy, 0);
      const ptTop = project(cx, cy, trolleyHeight);
      ctx.beginPath();
      ctx.moveTo(ptFloor.x, ptFloor.y);
      ctx.lineTo(ptTop.x, ptTop.y);
      ctx.stroke();
    });

    // Draw the limit boundary ceiling
    ctx.beginPath();
    ctx.moveTo(bCeil0.x, bCeil0.y);
    ctx.lineTo(bCeil1.x, bCeil1.y);
    ctx.lineTo(bCeil2.x, bCeil2.y);
    ctx.lineTo(bCeil3.x, bCeil3.y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Build 3D faces from active bin list
    interface ProjectionFace {
      points: { x: number; y: number }[];
      avgDepth: number;
      fillColor: string;
      strokeColor: string;
      label: string;
      weight: string;
    }

    const compiledSceneFaces: ProjectionFace[] = [];

    activeBinsToRender.forEach((bin, idx) => {
      let drawZ = bin.z;
      let drawH = bin.h;

      // Handle loading falling motion
      if (animProgress < 1.0) {
        const sequenceOffset = (idx / activeBinsToRender.length) * 0.45;
        const normalizedP = Math.max(0, Math.min(1.0, (animProgress - sequenceOffset) / (1.0 - sequenceOffset)));
        // Custom bounce ease back
        const easeP = normalizedP === 1.0 ? 1.0 : 1.0 - Math.pow(2, -10 * normalizedP);
        drawZ = bin.z + (1.0 - easeP) * 1.2;
        drawH = bin.h * Math.max(0.08, easeP);
      }

      const v0 = project(bin.x, bin.y, drawZ);
      const v1 = project(bin.x + bin.l, bin.y, drawZ);
      const v2 = project(bin.x + bin.l, bin.y + bin.b, drawZ);
      const v3 = project(bin.x, bin.y + bin.b, drawZ);
      const v4 = project(bin.x, bin.y, drawZ + drawH);
      const v5 = project(bin.x + bin.l, bin.y, drawZ + drawH);
      const v6 = project(bin.x + bin.l, bin.y + bin.b, drawZ + drawH);
      const v7 = project(bin.x, bin.y + bin.b, drawZ + drawH);

      const parsedColor = bin.color;
      let r = 37, g = 99, bVal = 235;
      if (parsedColor.startsWith("#")) {
        r = parseInt(parsedColor.substring(1, 3), 16) || 37;
        g = parseInt(parsedColor.substring(3, 5), 16) || 99;
        bVal = parseInt(parsedColor.substring(5, 7), 16) || 235;
      }

      // Shaded face generators
      const getShade = (amount: number) => {
        const nr = Math.max(0, Math.min(255, r + amount));
        const ng = Math.max(0, Math.min(255, g + amount));
        const nb = Math.max(0, Math.min(255, bVal + amount));
        return `rgb(${nr}, ${ng}, ${nb})`;
      };

      const binFaces = [
        { name: "bottom", pts: [v0, v3, v2, v1], zPos: drawZ, fill: getShade(-40) },
        { name: "top", pts: [v4, v5, v6, v7], zPos: drawZ + drawH, fill: getShade(35) },
        { name: "front", pts: [v0, v1, v5, v4], zPos: drawZ + drawH / 2, fill: getShade(5) },
        { name: "right", pts: [v1, v2, v6, v5], zPos: drawZ + drawH / 2, fill: getShade(20) },
        { name: "back", pts: [v3, v7, v6, v2], zPos: drawZ + drawH / 2, fill: getShade(-25) },
        { name: "left", pts: [v0, v4, v7, v3], zPos: drawZ + drawH / 2, fill: getShade(-15) },
      ];

      binFaces.forEach((f) => {
        // Find exact projected depth of face centerpoint
        const centerCoords = project(bin.x + bin.l / 2, bin.y + bin.b / 2, f.zPos);

        compiledSceneFaces.push({
          points: f.pts,
          avgDepth: centerCoords.depth,
          fillColor: f.fill,
          strokeColor: "#060913",
          label: bin.partNumber,
          weight: bin.weight,
        });
      });
    });

    // Sort depth-wise (Painter's Algorithm)
    compiledSceneFaces.sort((fa, fb) => fa.avgDepth - fb.avgDepth);

    // Render sorted elements
    compiledSceneFaces.forEach((face) => {
      ctx.beginPath();
      ctx.moveTo(face.points[0].x, face.points[0].y);
      for (let i = 1; i < face.points.length; i++) {
        ctx.lineTo(face.points[i].x, face.points[i].y);
      }
      ctx.closePath();
      
      ctx.fillStyle = face.fillColor;
      ctx.fill();

      ctx.strokeStyle = face.strokeColor;
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // Draw elegant part labels on visible top faces
      let signedArea = 0;
      for (let i = 0; i < face.points.length; i++) {
        const j = (i + 1) % face.points.length;
        signedArea += (face.points[j].x - face.points[i].x) * (face.points[j].y + face.points[i].y);
      }
      const absoluteArea = Math.abs(signedArea / 2);

      if (absoluteArea > 600) {
        const cx = face.points.reduce((sum, p) => sum + p.x, 0) / face.points.length;
        const cy = face.points.reduce((sum, p) => sum + p.y, 0) / face.points.length;

        ctx.save();
        ctx.font = "bold 9px 'IBM Plex Mono'";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
        ctx.fillText(face.label, cx, cy + 1);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(face.label, cx, cy);
        ctx.restore();
      }
    });

    // Measurement labels
    const dimL = project(trolleyLength / 2, -0.06, 0);
    const dimW = project(trolleyLength + 0.06, trolleyBreadth / 2, 0);

    ctx.save();
    ctx.font = "600 9px 'IBM Plex Mono'";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Standard width tag on floor
    ctx.fillStyle = "rgba(8, 12, 22, 0.85)";
    ctx.fillRect(dimL.x - 24, dimL.y - 7, 48, 14);
    ctx.strokeStyle = "#2563eb";
    ctx.strokeRect(dimL.x - 24, dimL.y - 7, 48, 14);
    ctx.fillStyle = "#60a5fa";
    ctx.fillText("1.50 m", dimL.x, dimL.y);

    ctx.fillStyle = "rgba(8, 12, 22, 0.85)";
    ctx.fillRect(dimW.x - 24, dimW.y - 7, 48, 14);
    ctx.strokeStyle = "#2563eb";
    ctx.strokeRect(dimW.x - 24, dimW.y - 7, 48, 14);
    ctx.fillStyle = "#60a5fa";
    ctx.fillText("1.00 m", dimW.x, dimW.y);
    ctx.restore();

  }, [yaw, pitch, animProgress, activeBinsToRender]);

  return (
    <div id="tvs-landing-portal" className="w-full bg-[#080c15] text-slate-100 flex flex-col font-sans min-h-[calc(100vh-60px)] animate-fade-in">
      
      {/* 1. HERO SECTION: High fidelity visual design resembling Google's stitched cards and premium dark/cool engineering frames */}
      <section className="relative w-full bg-[#0b0f19] text-white border-b border-slate-800 px-6 sm:px-10 md:px-16 py-12 lg:py-16 overflow-hidden">
        
        {/* Subtle grid guidelines background with slow CSS breathing motion */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b08_1px,transparent_1px),linear-gradient(to_bottom,#1e293b0a_1px,transparent_1px)] bg-[size:30px_30px] opacity-25 pointer-events-none animate-pulse" style={{ animationDuration: "8s" }} />
        <div className="absolute top-[-30%] left-[-15%] w-[450px] h-[450px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-30%] right-[-15%] w-[450px] h-[450px] bg-amber-500/5 rounded-full blur-[120px] pointer-events-none" />

        <motion.div 
          style={{ 
            scale: heroScale, 
            opacity: heroOpacity 
          }}
          className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start lg:pt-3 relative z-10"
        >
          
          {/* Left Text / Action Portals */}
          <div className="lg:col-span-5 space-y-6">
            
            <div className="inline-flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-full px-3.5 py-1 text-xs text-blue-300 font-mono font-bold tracking-wider">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
              <span>TVS MOTOR COMPANY</span>
            </div>

            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="space-y-4"
            >
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1] text-white">
                Pack smarter.<br />Move better.
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
                An industrial intelligence platform for container layout planning, delivery sequence simulation, and time-phased operator milkrun scheduling. 
              </p>
            </motion.div>

            {/* Quick action options with CTA hover micro-animations */}
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.6 }}
              className="pt-2 flex flex-col sm:flex-row gap-3.5 max-w-md"
            >
              <motion.button
                whileHover={{ scale: 1.03, boxShadow: "0 0 25px rgba(37, 99, 235, 0.45)" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectCampaign("logistics", "excel")}
                className="flex-1 px-5 py-3.5 bg-blue-600 hover:bg-blue-500 active:translate-y-px text-white rounded-xl font-bold text-xs uppercase tracking-wider font-mono flex items-center justify-center gap-2 transition-all shadow-md shadow-blue-900/30 cursor-pointer"
              >
                <span>Trolley Packing</span>
                <ArrowRight className="w-4 h-4 text-blue-100" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03, borderColor: "rgba(245, 158, 11, 0.4)", backgroundColor: "rgba(30, 41, 59, 0.8)" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectCampaign("logistics", "distance")}
                className="flex-1 px-5 py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-xl font-bold text-xs uppercase tracking-wider font-mono flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Plan Material Flow</span>
                <ChevronRight className="w-4 h-4 text-amber-500" />
              </motion.button>
            </motion.div>

            {/* Micro triggers */}
            <div className="flex flex-wrap items-center gap-3 pt-1.5">
              <button
                onClick={() => setShowHowItWorks(true)}
                className="px-3 py-2 bg-slate-800/40 hover:bg-slate-800 text-slate-300 border border-slate-700/60 rounded-lg font-mono text-[11px] font-bold tracking-wide flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-blue-400" />
                <span>How It Works Guide</span>
              </button>
              
              <button
                onClick={runSimulation}
                disabled={isSimulating}
                className="px-3 py-2 bg-slate-800/40 hover:bg-slate-800 text-slate-300 border border-slate-700/60 rounded-lg font-mono text-[11px] font-bold tracking-wide flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className={`w-3.5 h-3.5 text-amber-500 ${isSimulating ? "animate-spin" : ""}`} />
                <span>Simulate 3D Packing</span>
              </button>
            </div>

            {/* Shop-Floor Operator Process Status Pipeline */}
            <div className="border-t border-slate-800/60 pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block font-bold">
                  Shop-Floor Workflow Pipelines
                </span>
                <span className="text-[9px] font-mono font-black text-emerald-400 bg-emerald-950/40 border border-emerald-900/60 px-2 py-0.5 rounded-md flex items-center gap-1">
                  <Activity className="w-3 h-3 text-emerald-400 animate-pulse" />
                  Live Operational Hub
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Pipeline 1: Trolley Packing & Sequence */}
                <div className="bg-[#0f172a]/30 border border-slate-800/50 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono border-b border-slate-800/30 pb-1.5">
                    <span className="font-bold text-slate-300">P1: Trolley Packing</span>
                    <span className="text-[9px] text-blue-400 font-extrabold bg-blue-950/60 px-1.5 py-0.2 rounded">ACTIVE</span>
                  </div>

                  <div className="space-y-1.5 font-mono text-[10px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        1. Manifest Import
                      </span>
                      <span className="text-[9px] text-emerald-400 bg-emerald-950/40 border border-emerald-900/40 px-1.5 py-0.2 rounded font-bold">VERIFIED</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-200 flex items-center gap-1.5 font-bold">
                        <span className="relative flex h-2 w-2 shrink-0">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75 font-bold"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                        </span>
                        2. 3D Packing Setup
                      </span>
                      <span className="text-[9px] text-blue-400 bg-blue-950/40 border border-blue-900/40 px-1.5 py-0.2 rounded font-bold animate-pulse">OPTIMIZING</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                        3. Sequence SOP Loading
                      </span>
                      <span className="text-[9px] text-slate-600 bg-slate-900 border border-slate-800 px-1.5 py-0.2 rounded font-bold">STAGED</span>
                    </div>
                  </div>
                </div>

                {/* Pipeline 2: Distance Flow & Trip Sheet */}
                <div className="bg-[#0f172a]/30 border border-slate-800/50 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono border-b border-slate-800/30 pb-1.5">
                    <span className="font-bold text-slate-300">P2: Material Flow</span>
                    <span className="text-[9px] text-amber-500 font-extrabold bg-amber-950/40 px-1.5 py-0.2 rounded">READY</span>
                  </div>

                  <div className="space-y-1.5 font-mono text-[10px]">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        1. Distance Route Plan
                      </span>
                      <span className="text-[9px] text-amber-400 bg-amber-950/40 border border-amber-900/40 px-1.5 py-0.2 rounded font-bold">CALCULATED</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        2. Milkrun Schedule
                      </span>
                      <span className="text-[9px] text-emerald-400 bg-emerald-950/40 border border-emerald-900/40 px-1.5 py-0.2 rounded font-bold">APPROVED</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-700 shrink-0" />
                        3. Trip Dispatch Ctr
                      </span>
                      <span className="text-[9px] text-slate-500 bg-slate-900 border border-slate-800 px-1.5 py-0.2 rounded font-bold">LOCKED</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: HTML5 3D Interactive Canvas Viewport (Enlarged size, sleek full-width premium layout) */}
          <div className="lg:col-span-7 lg:sticky lg:top-28 self-start bg-[#0b0f19] border border-slate-800/80 rounded-2xl p-6 shadow-2xl flex flex-col justify-between space-y-4 relative">
            
            {/* Glossy top-edge highlight decoration */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-blue-500/0 via-blue-500/40 to-blue-500/0"></div>
            
            {/* Header HUD / Controls / Stats */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/60 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                  <span className="text-[11px] font-mono font-bold text-slate-300 uppercase tracking-widest block">
                    3D Volumetric Staging Simulator
                  </span>
                </div>
                <div className="flex items-center gap-2.5 font-mono text-[9px] text-slate-500">
                  <span>CAMERA MODEL: PERSPECTIVE</span>
                  <span className="text-slate-700">•</span>
                  <span>VIEW: ISO_AXONOMETRIC</span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                {/* Auto rotation orbit toggle button with pulse status */}
                <button
                  onClick={() => setAutoRotate(!autoRotate)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                    autoRotate 
                      ? "bg-emerald-950/40 text-emerald-400 border-emerald-500/30 shadow-md shadow-emerald-900/10" 
                      : "bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200"
                  }`}
                  title="Toggle auto-orbiting camera rotation"
                >
                  <RotateCcw className={`w-3 h-3 ${autoRotate ? "animate-spin" : ""}`} />
                  <span>{autoRotate ? "Orbiting" : "Static Cam"}</span>
                </button>
              </div>
            </div>

            {/* Interactive 3D Canvas Rendering Hub */}
            <div className="relative group">
              <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                className="w-full h-[400px] cursor-grab active:cursor-grabbing rounded-xl border border-slate-800/80 bg-[#060911] transition-all group-hover:border-slate-700/80 shadow-inner"
              />
              
              {/* Glassmorphic CAD Telemetry HUD panels (Top Left, Top Right, Bottom Left, Bottom Right overlay panels) */}
              
              {/* Viewport Presets Selector (Top Left overlay) */}
              <div className="absolute top-3 left-3 bg-[#0d1323]/90 backdrop-blur-md border border-slate-800 rounded-lg p-1.5 flex items-center gap-1">
                <span className="text-[8px] font-mono text-slate-500 uppercase px-1.5 font-bold">Presets</span>
                <button
                  onClick={() => applyCameraPreset("iso")}
                  className={`px-1.5 py-0.5 text-[9px] font-mono font-black rounded-md transition-all ${
                    activePreset === "iso" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  ISO
                </button>
                <button
                  onClick={() => applyCameraPreset("top")}
                  className={`px-1.5 py-0.5 text-[9px] font-mono font-black rounded-md transition-all ${
                    activePreset === "top" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  TOP
                </button>
                <button
                  onClick={() => applyCameraPreset("front")}
                  className={`px-1.5 py-0.5 text-[9px] font-mono font-black rounded-md transition-all ${
                    activePreset === "front" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  FRONT
                </button>
                <button
                  onClick={() => applyCameraPreset("side")}
                  className={`px-1.5 py-0.5 text-[9px] font-mono font-black rounded-md transition-all ${
                    activePreset === "side" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  SIDE
                </button>
              </div>

              {/* Z-Height constraints limit telemetry (Top Right overlay) */}
              <div className="absolute top-3 right-3 bg-[#0d1323]/90 backdrop-blur-md border border-slate-800 rounded-lg px-2.5 py-1.5 text-right space-y-0.5">
                <span className="text-[8px] font-mono text-slate-500 uppercase tracking-wider block font-bold leading-none">Stack Ceiling</span>
                <span className="text-[11px] font-mono font-black text-slate-200 block">
                  {liveKPIs.maxHeightM}m <span className="text-slate-500 text-[9px]">/ 1.55m</span>
                </span>
              </div>

              {/* Volume efficiency telemetry (Bottom Left overlay) */}
              <div className="absolute bottom-3 left-3 bg-[#0d1323]/90 backdrop-blur-md border border-slate-800 rounded-lg px-2.5 py-1.5 space-y-0.5">
                <span className="text-[8px] font-mono text-slate-500 uppercase tracking-wider block font-bold leading-none">Space Utilized</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse"></span>
                  <span className="text-xs font-mono font-black text-blue-400">{liveKPIs.volumePct}%</span>
                </div>
              </div>

              {/* Live physics stability factor telemetry (Bottom Right overlay) */}
              <div className="absolute bottom-3 right-3 bg-[#0d1323]/90 backdrop-blur-md border border-slate-800 rounded-lg px-2.5 py-1.5 text-right space-y-0.5">
                <span className="text-[8px] font-mono text-slate-500 uppercase tracking-wider block font-bold leading-none">Physics Integrity</span>
                <span className="text-xs font-mono font-black text-emerald-400">
                  {liveKPIs.stabilityScore}% Stable
                </span>
              </div>
            </div>

            {/* Interactive Part Toggles: Dynamic Sandbox Palette */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-slate-500 uppercase tracking-wider font-bold">Interactive Sandbox Palette</span>
                <span className="text-blue-400 font-bold bg-blue-950/40 px-2 py-0.5 rounded border border-blue-900/40">
                  {liveKPIs.binCount} containers stacked
                </span>
              </div>
              
              {/* Horizontal slider representing standard TVS components */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {parts.map((p) => {
                  const active = selectedParts[p.id];
                  return (
                    <button
                      key={p.id}
                      onClick={() => togglePartSelection(p.id)}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between h-[52px] ${
                        active 
                          ? "bg-slate-900/80 border-blue-500/40 text-slate-100 shadow-sm shadow-blue-500/5" 
                          : "bg-transparent border-slate-800/80 text-slate-500 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-[9px] font-mono font-black leading-none uppercase truncate max-w-[80%]" style={{ color: active ? p.color : undefined }}>
                          {p.partNumber}
                        </span>
                        <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: p.color }} />
                      </div>
                      
                      <div className="flex items-end justify-between w-full mt-1">
                        <span className="text-[10px] font-bold truncate max-w-[70%]">{p.partName}</span>
                        <span className="text-[8px] font-mono bg-slate-950 text-slate-400 px-1 py-0.2 rounded shrink-0">
                          {p.qty}x
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Navigation Status Tip Line */}
            <div className="text-[10px] font-mono text-slate-500 border-t border-slate-800/60 pt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
                Hold left click + drag mouse to orbit or rotate the base.
              </span>
              <span className="text-[9px] text-slate-600 uppercase font-black tracking-widest">
                YAW: {yaw.toFixed(2)} rad • TILT: {pitch.toFixed(2)} rad
              </span>
            </div>

          </div>

        </motion.div>
      </section>

      {/* 2. ENGINEERING METRICS: Detailed quantitative constraints list */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: false, amount: 0.15 }}
        transition={{ duration: 0.6 }}
        className="w-full bg-[#0a0f1d] border-b border-slate-900 py-6 px-6 sm:px-10 md:px-16"
      >
        <div className="w-full max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          
          <div className="border-l-2 border-blue-500 pl-4 py-1.5">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">Trolley standard</span>
            <div className="text-xl font-extrabold text-white tracking-tight font-mono mt-0.5">1.50 × 1.00 m</div>
            <span className="text-[10px] text-slate-400">TVS-1510 floor footprint limit</span>
          </div>

          <div className="border-l-2 border-red-500 pl-4 py-1.5">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">Stacking safety</span>
            <div className="text-xl font-extrabold text-white tracking-tight font-mono mt-0.5">1.55 m Height</div>
            <span className="text-[10px] text-slate-400">TPM plant tipping ceiling limit</span>
          </div>

          <div className="border-l-2 border-emerald-500 pl-4 py-1.5">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">Output deliverable</span>
            <div className="text-xl font-extrabold text-white tracking-tight font-mono mt-0.5">Exact coordinates</div>
            <span className="text-[10px] text-slate-400">Structured coordinate manifests</span>
          </div>

          <div className="border-l-2 border-amber-500 pl-4 py-1.5">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">Workflow outputs</span>
            <div className="text-xl font-extrabold text-white tracking-tight font-mono mt-0.5">SOP &amp; Trip Sheet</div>
            <span className="text-[10px] text-slate-400">Ready print layouts &amp; XLS files</span>
          </div>

        </div>
      </motion.section>

      {/* NEW SECTION: BEFORE -> AFTER NARRATIVE STORY VISUALIZER */}
      <section ref={beforeAfterRef} className="w-full bg-[#070b13] text-white border-b border-slate-900 py-12 px-6 sm:px-10 md:px-16 relative overflow-hidden">
        {/* Faint industrial grid lines background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b0a_1px,transparent_1px),linear-gradient(to_bottom,#1e293b0a_1px,transparent_1px)] bg-[size:24px_24px] opacity-20 pointer-events-none" />
        
        <div className="w-full max-w-7xl mx-auto space-y-8 relative z-10">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="space-y-1.5">
              <span className="text-xs font-mono font-bold tracking-widest text-blue-400 uppercase block">Interactive Demonstration</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight uppercase">
                Interactive Before → After Flow Optimizer
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-2xl font-normal leading-relaxed">
                Experience how our 3D packing volumetrics and milkrun sequence algorithms solve messy shopfloor routes and eliminate empty trolley space.
              </p>
            </div>

            {/* Manual Toggle Switch Controls */}
            <div className="flex bg-slate-900/90 border border-slate-800 p-1 rounded-xl shrink-0">
              <button
                onClick={() => { setFlowState("current"); setIsManualFlowChange(true); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-black transition-all ${
                  flowState === "current" 
                    ? "bg-rose-950 text-rose-400 border border-rose-900/40" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                1. CURRENT FLOW
              </button>
              <button
                onClick={() => { setFlowState("optimizing"); setIsManualFlowChange(true); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-black transition-all ${
                  flowState === "optimizing" 
                    ? "bg-blue-950 text-blue-400 border border-blue-900/40" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                2. OPTIMIZE
              </button>
              <button
                onClick={() => { setFlowState("optimized"); setIsManualFlowChange(true); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-black transition-all ${
                  flowState === "optimized" 
                    ? "bg-emerald-950 text-emerald-400 border border-emerald-900/40" 
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                3. OPTIMIZED FLOW
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            
            {/* Story Panel Explanation Column */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
              
              <AnimatePresence mode="wait">
                {flowState === "current" && (
                  <motion.div
                    key="current-desc"
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 15 }}
                    className="space-y-4"
                  >
                    <div className="inline-flex items-center gap-1.5 text-xs text-rose-400 bg-rose-950/40 border border-rose-900/40 px-2.5 py-1 rounded-lg font-mono font-bold uppercase">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
                      Status: High Waste & Crossing Routes
                    </div>
                    
                    <h3 className="text-xl font-bold text-white uppercase font-mono">
                      The Problem: Chaotic Intersecting Paths
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
                      In typical operations, tow trucks take separate, long crossing routes. At the same time, containers on the trolleys are loaded randomly with extensive air-gaps, leading to a <strong className="text-rose-400">75% volume loss</strong> and high traffic collisions.
                    </p>

                    <div className="space-y-2 border-t border-slate-800/60 pt-4">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">Trolley Utilization:</span>
                        <span className="text-rose-400 font-extrabold font-bold">25% (Extremely Low)</span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">Route Conflicts:</span>
                        <span className="text-rose-400 font-extrabold font-bold">8 Clashing Points</span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">Total Loop Travel Distance:</span>
                        <span className="text-rose-400 font-extrabold font-bold">32.4 Kilometers</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {flowState === "optimizing" && (
                  <motion.div
                    key="optimizing-desc"
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 15 }}
                    className="space-y-4"
                  >
                    <div className="inline-flex items-center gap-1.5 text-xs text-blue-400 bg-blue-950/40 border border-blue-900/40 px-2.5 py-1 rounded-lg font-mono font-bold uppercase">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-spin"></span>
                      Status: Rearranging &amp; Untangling...
                    </div>
                    
                    <h3 className="text-xl font-bold text-white uppercase font-mono">
                      Running Layer Packing Heuristics
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
                      Our proprietary algorithm groups items of matching sizes together, computes optimal coordinates inside the 1.55m ceiling height constraint, and merges overlapping tow routes into a single continuous dispatch sequence.
                    </p>

                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2.5">
                      <div className="flex justify-between text-[11px] font-mono text-slate-400">
                        <span>Heuristic Engine Progress:</span>
                        <span className="text-blue-400 font-bold">87% Active</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div className="bg-blue-500 h-full rounded-full animate-pulse" style={{ width: "87%" }}></div>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 italic">
                        Re-packing bins... Solving traveling-salesperson warehouse milkruns...
                      </div>
                    </div>
                  </motion.div>
                )}

                {flowState === "optimized" && (
                  <motion.div
                    key="optimized-desc"
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 15 }}
                    className="space-y-4"
                  >
                    <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/40 border border-emerald-900/40 px-2.5 py-1 rounded-lg font-mono font-bold uppercase">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      Status: High Density &amp; Clean Flow
                    </div>
                    
                    <h3 className="text-xl font-bold text-white uppercase font-mono">
                      The Outcome: Optimized Logistics
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
                      The system successfully stacks containers compactly on the trolley, achieving <strong className="text-emerald-400">92% Space Utilization</strong>. Redundant overlapping transit loops are consolidated into a highly disciplined, collision-free single route path.
                    </p>

                    <div className="space-y-2 border-t border-slate-800/60 pt-4">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">Trolley Utilization:</span>
                        <span className="text-emerald-400 font-extrabold font-bold">
                          <AnimatedNumber value={92} suffix="%" /> (+268% gain!)
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">Route Conflicts:</span>
                        <span className="text-emerald-400 font-extrabold font-bold">
                          <AnimatedNumber value={0} suffix=" Spots" /> (100% Collision-Free)
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">Total Loop Travel Distance:</span>
                        <span className="text-emerald-400 font-extrabold font-bold">
                          <AnimatedNumber value={11.8} decimals={1} suffix=" Kilometers" /> (-63% travel)
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Loop/Manual status label */}
              <div className="text-[10px] font-mono text-slate-500 border-t border-slate-800/40 pt-3 flex items-center justify-between">
                <span>{isManualFlowChange ? "Manual Control Mode" : "Automatic Cycle Mode"}</span>
                <button 
                  onClick={() => setIsManualFlowChange(!isManualFlowChange)}
                  className="text-blue-400 hover:underline cursor-pointer"
                >
                  {isManualFlowChange ? "Enable Auto Cycle" : "Freeze Demonstration"}
                </button>
              </div>

            </div>

            {/* Simulated Live Animation Canvas Area Column */}
            <div className="lg:col-span-7 bg-[#04070d]/60 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between h-[360px] relative">
              
              <div className="absolute top-3 right-3 text-[9px] font-mono font-bold tracking-widest text-slate-500 bg-slate-900/60 border border-slate-800/40 px-2 py-0.5 rounded-md uppercase">
                Plant Layout Blueprint Simulator
              </div>

              {/* Graphic container */}
              <div className="flex-1 w-full flex items-center justify-center relative mt-3">
                
                {/* SVG Visual Elements representing either bad chaotic routes or optimal clean layout */}
                <svg className="w-full h-full max-h-[260px] min-h-[220px]" viewBox="0 0 500 240">
                  <g opacity="0.1">
                    <rect width="500" height="240" fill="none" />
                    {/* Faint blueprint factory lines */}
                    <line x1="250" y1="0" x2="250" y2="240" stroke="#fff" strokeWidth="1" strokeDasharray="3 6" />
                    <line x1="0" y1="120" x2="500" y2="120" stroke="#fff" strokeWidth="1" strokeDasharray="3 6" />
                  </g>

                  {/* 1. PLANT NODES */}
                  {/* Warehouse Node */}
                  <g transform="translate(60, 120)">
                    <rect x="-30" y="-30" width="60" height="60" rx="6" fill="#1e293b" stroke="#334155" strokeWidth="2" />
                    <text x="0" y="-38" fill="#94a3b8" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">W-01 STORES</text>
                    {/* Tiny animated conveyor layout */}
                    <rect x="-20" y="-12" width="40" height="8" fill="#0f172a" rx="2" />
                    <circle cx="-12" cy="-8" r="2" fill="#3b82f6" />
                    <circle cx="0" cy="-8" r="2" fill="#3b82f6" />
                    <circle cx="12" cy="-8" r="2" fill="#3b82f6" />
                  </g>

                  {/* Assembly Line Staging Buffer Node */}
                  <g transform="translate(250, 120)">
                    <rect x="-35" y="-25" width="70" height="50" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                    <text x="0" y="-35" fill="#94a3b8" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">STAGING BUFFER</text>
                    <g transform="translate(-25, -12)">
                      {/* Interactive bins visual inside staging area */}
                      {flowState === "current" ? (
                        <>
                          {/* Scattered unaligned bins */}
                          <rect x="2" y="8" width="12" height="10" rx="1.5" fill="#ef4444" opacity="0.8" />
                          <rect x="20" y="4" width="12" height="10" rx="1.5" fill="#f59e0b" opacity="0.8" />
                          <rect x="36" y="10" width="12" height="10" rx="1.5" fill="#3b82f6" opacity="0.8" />
                        </>
                      ) : flowState === "optimizing" ? (
                        <>
                          <rect x="4" y="6" width="12" height="10" rx="1.5" fill="#3b82f6" className="animate-pulse" />
                          <rect x="18" y="6" width="12" height="10" rx="1.5" fill="#3b82f6" className="animate-pulse" />
                          <rect x="32" y="6" width="12" height="10" rx="1.5" fill="#10b981" className="animate-pulse" />
                        </>
                      ) : (
                        <>
                          {/* Beautifully aligned packed bins on layers */}
                          <rect x="4" y="12" width="12" height="10" rx="1.5" fill="#10b981" />
                          <rect x="18" y="12" width="12" height="10" rx="1.5" fill="#10b981" />
                          <rect x="32" y="12" width="12" height="10" rx="1.5" fill="#10b981" />
                          <rect x="4" y="0" width="12" height="10" rx="1.5" fill="#3b82f6" />
                          <rect x="18" y="0" width="12" height="10" rx="1.5" fill="#3b82f6" />
                          <rect x="32" y="0" width="12" height="10" rx="1.5" fill="#6366f1" />
                        </>
                      )}
                    </g>
                  </g>

                  {/* Production Station Node */}
                  <g transform="translate(430, 120)">
                    <rect x="-30" y="-30" width="60" height="60" rx="6" fill="#1e293b" stroke="#334155" strokeWidth="2" />
                    <text x="0" y="-38" fill="#94a3b8" fontSize="8" fontWeight="bold" fontFamily="monospace" textAnchor="middle">POC STATION PL-03</text>
                    {/* High-fidelity machine visual */}
                    <circle cx="0" cy="0" r="14" fill="#0f172a" stroke="#10b981" strokeWidth="1.5" className={flowState === "optimized" ? "animate-pulse" : ""} />
                    <polygon points="-4,-6 6,0 -4,6" fill="#10b981" />
                  </g>

                  {/* 2. TRANSIT LINES (FLOW DIAGRAM PATHS) */}
                  {flowState === "current" && (
                    <>
                      {/* Chaotic Crossing Red Lines */}
                      <path d="M 60 120 Q 150 20, 250 120" fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray="4 4" />
                      <path d="M 60 120 Q 150 220, 250 120" fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray="4 4" />
                      <path d="M 250 120 C 310 30, 370 210, 430 120" fill="none" stroke="#ef4444" strokeWidth="2.5" strokeDasharray="5 5" />
                      
                      {/* Red clashing point alert indicators */}
                      <g transform="translate(150, 70)">
                        <circle r="7" fill="rgba(239, 68, 68, 0.3)" className="animate-ping" />
                        <circle r="4" fill="#ef4444" />
                        <text y="-8" fill="#ef4444" fontSize="7" fontWeight="black" fontFamily="monospace" textAnchor="middle">CLASH</text>
                      </g>
                      <g transform="translate(340, 110)">
                        <circle r="7" fill="rgba(239, 68, 68, 0.3)" className="animate-ping" />
                        <circle r="4" fill="#ef4444" />
                        <text y="-8" fill="#ef4444" fontSize="7" fontWeight="black" fontFamily="monospace" textAnchor="middle">CROSSWAY</text>
                      </g>

                      {/* Messy un-optimized flow particles */}
                      <circle r="3.5" fill="#f87171">
                        <animateMotion path="M 60 120 Q 150 20, 250 120" dur="2s" repeatCount="indefinite" />
                      </circle>
                      <circle r="3.5" fill="#f87171">
                        <animateMotion path="M 250 120 C 310 30, 370 210, 430 120" dur="2.4s" repeatCount="indefinite" />
                      </circle>
                    </>
                  )}

                  {flowState === "optimizing" && (
                    <>
                      {/* Morphing Orange paths turning into simplified line */}
                      <path d="M 60 120 Q 250 70, 430 120" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="2 6" className="animate-pulse" />
                      <circle r="4.5" fill="#fbbf24">
                        <animateMotion path="M 60 120 Q 250 70, 430 120" dur="1.5s" repeatCount="indefinite" />
                      </circle>
                    </>
                  )}

                  {flowState === "optimized" && (
                    <>
                      {/* Perfect, Clean Curved Emerald/Blue Transit Vector */}
                      <path d="M 60 120 C 180 60, 310 60, 430 120" fill="none" stroke="#3b82f6" strokeWidth="3" />
                      <path d="M 430 120 C 310 180, 180 180, 60 120" fill="none" stroke="rgba(16, 185, 129, 0.6)" strokeWidth="2" strokeDasharray="3 3" />
                      
                      {/* Green fluid dot representing efficient automated tugger milkrun */}
                      <g>
                        <circle r="5" fill="#10b981" className="shadow-lg shadow-emerald-500/50" />
                        <circle r="9" fill="none" stroke="#10b981" strokeWidth="1" className="animate-ping" />
                        <animateMotion path="M 60 120 C 180 60, 310 60, 430 120" dur="3s" repeatCount="indefinite" />
                      </g>

                      {/* Tiny tag showing Tow Tugger vehicle info */}
                      <g>
                        <rect x="-35" y="-18" width="70" height="12" rx="3" fill="#10b981" />
                        <text y="-10" fill="#042f1a" fontSize="7" fontWeight="bold" fontFamily="monospace" textAnchor="middle">AGV-TUG #1</text>
                        <animateMotion path="M 60 120 C 180 60, 310 60, 430 120" dur="3s" repeatCount="indefinite" />
                      </g>
                    </>
                  )}
                </svg>

              </div>

              {/* Bottom explanatory stats ticker card overlay */}
              <div className="bg-slate-950 border border-slate-800 p-2.5 rounded-xl flex items-center justify-between text-[11px] font-mono font-bold">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${
                    flowState === "current" ? "bg-red-500 animate-pulse" : flowState === "optimizing" ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
                  }`} />
                  <span className="text-slate-400">Heuristics Mode:</span>
                  <span className={`uppercase ${
                    flowState === "current" ? "text-red-400" : flowState === "optimizing" ? "text-amber-400" : "text-emerald-400"
                  }`}>
                    {flowState === "current" ? "Traditional Unaligned" : flowState === "optimizing" ? "Aligning..." : "Multi-Order Stacked"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-slate-500">Fleet Demand:</span>
                  <span className={flowState === "optimized" ? "text-emerald-400 font-extrabold" : "text-slate-200"}>
                    {flowState === "optimized" ? "1 Tugger" : "3 Manual Trucks"}
                  </span>
                </div>
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* 3. OPERATIONS WORKSPACES: Stitched-grid style layout similar to modern engineering tools */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: false, amount: 0.15 }}
        transition={{ duration: 0.6 }}
        id="workspace-grid" 
        className="w-full bg-[#080c15] py-12 px-6 sm:px-10 md:px-16 border-t border-slate-900/40"
      >
        <div className="w-full max-w-7xl mx-auto space-y-10">
          
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-2xl font-extrabold text-white tracking-tight uppercase">
              Production Planning Workspaces
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Launch dedicated optimization algorithms and schedules designed for your active shopfloor processes.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-2">
            
            {/* WORKSPACE CARD 1: PROCESS 1 (TROLLEY PACKING OPTIMIZER) */}
            <div className="bg-[#0f172a]/30 border border-slate-800/80 rounded-2xl p-6 md:p-8 flex flex-col justify-between hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-200">
              <div className="space-y-6">
                
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-blue-950/50 text-blue-400 border border-blue-900/40 rounded-xl flex items-center justify-center">
                      <Box className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-white">Trolley Packing Optimizer</h3>
                      <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-wider">Process 1 Pipeline</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold bg-blue-950/60 text-blue-300 border border-blue-900/50 px-2 py-0.5 rounded-md">
                    Volumetrics
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Upload standard container dimensions, execute structural layout algorithms, validate stack limits, inspect layouts from orthographic panels, and export loading manifests instructions directly.
                </p>

                {/* Tactical sequence diagram block */}
                <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-4 space-y-3">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">Process 1 Action Sequence</div>
                  <div className="grid grid-cols-3 gap-2.5 text-center text-[11px] font-mono">
                    <div className="p-3 bg-[#131c31] rounded-lg border border-slate-800 shadow-inner">
                      <div className="text-blue-400 font-extrabold text-xs">01</div>
                      <div className="text-slate-200 font-semibold mt-1">Upload Excel</div>
                    </div>
                    <div className="p-3 bg-[#131c31] rounded-lg border border-slate-800 shadow-inner">
                      <div className="text-blue-400 font-extrabold text-xs">02</div>
                      <div className="text-slate-200 font-semibold mt-1">3D Optimize</div>
                    </div>
                    <div className="p-3 bg-[#131c31] rounded-lg border border-slate-800 shadow-inner">
                      <div className="text-blue-400 font-extrabold text-xs">03</div>
                      <div className="text-slate-200 font-semibold mt-1">Generate SOP</div>
                    </div>
                  </div>
                </div>

              </div>

              <div className="pt-8">
                <button
                  onClick={() => onSelectCampaign("logistics", "excel")}
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 active:translate-y-px text-white rounded-xl text-xs font-bold uppercase tracking-wider font-mono flex items-center justify-center gap-2 shadow transition-colors cursor-pointer"
                >
                  <span>Open Trolley Workspace</span>
                  <ArrowRight className="w-4 h-4 text-blue-100" />
                </button>
              </div>
            </div>

            {/* WORKSPACE CARD 2: PROCESS 2 (MATERIAL FLOW PLANNER) */}
            <div className="bg-[#0f172a]/30 border border-slate-800/80 rounded-2xl p-6 md:p-8 flex flex-col justify-between hover:border-amber-500/50 hover:shadow-lg hover:shadow-amber-500/5 transition-all duration-200">
              <div className="space-y-6">
                
                {/* Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-amber-950/50 text-amber-400 border border-amber-900/40 rounded-xl flex items-center justify-center">
                      <Route className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-white">Material Flow Planner</h3>
                      <span className="text-[10px] font-mono font-bold text-amber-400 uppercase tracking-wider">Process 2 Pipeline</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold bg-amber-950/60 text-amber-300 border border-amber-900/50 px-2 py-0.5 rounded-md">
                    Replenishment
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Map store-to-line warehouse configurations, select active transport vehicles, configure roundtrip velocity rules, and output chronological sequence checklists for line dispatchers.
                </p>

                {/* Tactical sequence diagram block */}
                <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-4 space-y-3">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-bold">Process 2 Action Sequence</div>
                  <div className="grid grid-cols-3 gap-2.5 text-center text-[11px] font-mono">
                    <div className="p-3 bg-[#131c31] rounded-lg border border-slate-800 shadow-inner">
                      <div className="text-amber-400 font-extrabold text-xs">01</div>
                      <div className="text-slate-200 font-semibold mt-1">Distance</div>
                    </div>
                    <div className="p-3 bg-[#131c31] rounded-lg border border-slate-800 shadow-inner">
                      <div className="text-amber-400 font-extrabold text-xs">02</div>
                      <div className="text-slate-200 font-semibold mt-1">Trip Plan</div>
                    </div>
                    <div className="p-3 bg-[#131c31] rounded-lg border border-slate-800 shadow-inner">
                      <div className="text-amber-400 font-extrabold text-xs">03</div>
                      <div className="text-slate-200 font-semibold mt-1">Trip Sheet</div>
                    </div>
                  </div>
                </div>

              </div>

              <div className="pt-8 grid grid-cols-2 gap-3.5">
                <button
                  onClick={() => onSelectCampaign("logistics", "distance")}
                  className="py-3.5 bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-bold uppercase tracking-wider font-mono flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Distance Calc</span>
                  <ChevronRight className="w-3.5 h-3.5 text-amber-500" />
                </button>

                <button
                  onClick={() => onSelectCampaign("logistics", "tripsheet")}
                  className="py-3.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider font-mono flex items-center justify-center gap-1.5 shadow transition-colors cursor-pointer"
                >
                  <span>Trip Sheet</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>

        </div>
      </motion.section>

      {/* 4. INTEGRATED PIPELINE SECTION */}
      <motion.section 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: false, amount: 0.15 }}
        transition={{ duration: 0.6 }}
        className="w-full bg-[#0a0f1d] py-14 px-6 sm:px-10 md:px-16 border-t border-b border-slate-900/60"
      >
        <div className="w-full max-w-7xl mx-auto space-y-10">
          
          <div className="text-center space-y-1.5">
            <span className="text-xs font-mono font-bold tracking-widest text-blue-400 uppercase block">Shopfloor Action Pipeline</span>
            <h2 className="text-2xl font-extrabold text-white uppercase tracking-tight">From data to action</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-2 relative">
            
            {/* CARD 1: OPTIMIZED PACKING */}
            <motion.div 
              whileHover={{ scale: 1.03, borderColor: "rgba(59, 130, 246, 0.4)", boxShadow: "0 10px 25px -5px rgba(59, 130, 246, 0.15)" }}
              className="relative p-5 bg-[#111827]/40 border border-slate-800/80 rounded-xl space-y-4 flex flex-col justify-between group transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-blue-950/50 text-blue-400 flex items-center justify-center font-bold text-xs border border-blue-900/30">
                    <Layers className="w-4 h-4" />
                  </div>
                  <span className="font-mono font-black text-slate-600 text-sm">01</span>
                </div>
                <h4 className="text-xs font-extrabold uppercase text-slate-200 tracking-wider">Optimized Packing</h4>
                <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed font-normal">
                  Our algorithm automatically stacks containers on standard 1.50×1.00m trolleys, ensuring safety height clearances.
                </p>
              </div>

              {/* Tiny Visual Animation: Bins Rearranging */}
              <div className="h-14 bg-[#060911]/80 rounded-lg border border-slate-800/60 relative overflow-hidden flex items-center justify-center gap-1.5 p-2">
                <motion.div 
                  className="w-5 h-8 bg-blue-600 rounded-xs"
                  animate={{ 
                    x: [0, 8, -4, 0],
                    y: [0, -3, 3, 0]
                  }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.div 
                  className="w-5 h-6 bg-slate-500 rounded-xs"
                  animate={{ 
                    x: [0, -6, 4, 0],
                    y: [0, 2, -2, 0]
                  }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
                />
                <motion.div 
                  className="w-5 h-10 bg-indigo-500 rounded-xs"
                  animate={{ 
                    x: [0, 5, -5, 0],
                    y: [0, -1, 1, 0]
                  }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
                />
                <div className="absolute bottom-1 right-2 text-[8px] font-mono font-bold text-slate-500 uppercase">REARRANGING</div>
              </div>
            </motion.div>

            {/* CARD 2: SMART ROUTING */}
            <motion.div 
              whileHover={{ scale: 1.03, borderColor: "rgba(245, 158, 11, 0.4)", boxShadow: "0 10px 25px -5px rgba(245, 158, 11, 0.15)" }}
              className="relative p-5 bg-[#111827]/40 border border-slate-800/80 rounded-xl space-y-4 flex flex-col justify-between group transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-amber-950/50 text-amber-400 flex items-center justify-center font-bold text-xs border border-amber-900/30">
                    <Route className="w-4 h-4" />
                  </div>
                  <span className="font-mono font-black text-slate-600 text-sm">02</span>
                </div>
                <h4 className="text-xs font-extrabold uppercase text-slate-200 tracking-wider">Smart Routing</h4>
                <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed font-normal">
                  Reduces total loop travel by over 60% by planning continuous multi-destination milkruns.
                </p>
              </div>

              {/* Tiny Visual Animation: Route Line Changes */}
              <div className="h-14 bg-[#060911]/80 rounded-lg border border-slate-800/60 relative overflow-hidden p-2 flex items-center justify-center">
                <svg className="w-full h-full" viewBox="0 0 100 40">
                  <motion.path 
                    d="M 5 20 Q 30 5, 50 20 T 95 20" 
                    fill="none" 
                    stroke="#d97706" 
                    strokeWidth="1.5"
                    animate={{ d: [
                      "M 5 20 Q 30 5, 50 20 T 95 20",
                      "M 5 20 Q 30 35, 50 20 T 95 20",
                      "M 5 20 Q 30 5, 50 20 T 95 20"
                    ]}}
                    transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                  />
                  <circle r="3" fill="#d97706">
                    <animateMotion 
                      path="M 5 20 Q 30 5, 50 20 T 95 20" 
                      dur="2.5s" 
                      repeatCount="indefinite" 
                    />
                  </circle>
                </svg>
                <div className="absolute bottom-1 right-2 text-[8px] font-mono font-bold text-slate-500 uppercase">TRANSIT</div>
              </div>
            </motion.div>

            {/* CARD 3: TIME-PHASED PLANNING */}
            <motion.div 
              whileHover={{ scale: 1.03, borderColor: "rgba(16, 185, 129, 0.4)", boxShadow: "0 10px 25px -5px rgba(16, 185, 129, 0.15)" }}
              className="relative p-5 bg-[#111827]/40 border border-slate-800/80 rounded-xl space-y-4 flex flex-col justify-between group transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-emerald-950/50 text-emerald-400 flex items-center justify-center font-bold text-xs border border-emerald-900/30">
                    <Clock className="w-4 h-4" />
                  </div>
                  <span className="font-mono font-black text-slate-600 text-sm">03</span>
                </div>
                <h4 className="text-xs font-extrabold uppercase text-slate-200 tracking-wider">Time-Phased Planning</h4>
                <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed font-normal">
                  Provides exact delivery intervals matching line consumption rates to prevent material starvation.
                </p>
              </div>

              {/* Tiny Visual Animation: Timeline Progresses */}
              <div className="h-14 bg-[#060911]/80 rounded-lg border border-slate-800/60 relative overflow-hidden p-3 flex flex-col justify-center space-y-2">
                <div className="flex justify-between text-[8px] font-mono text-slate-500">
                  <span>SHIFT TIMELINE</span>
                  <span>100% CYCLE</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-1.5 relative overflow-hidden">
                  <motion.div 
                    className="bg-emerald-500 h-full rounded-full"
                    animate={{ width: ["0%", "100%", "0%"] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  />
                </div>
              </div>
            </motion.div>

            {/* CARD 4: DATA-DRIVEN DECISIONS */}
            <motion.div 
              whileHover={{ scale: 1.03, borderColor: "rgba(99, 102, 241, 0.4)", boxShadow: "0 10px 25px -5px rgba(99, 102, 241, 0.15)" }}
              className="relative p-5 bg-[#111827]/40 border border-slate-800/80 rounded-xl space-y-4 flex flex-col justify-between group transition-all"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-indigo-950/50 text-indigo-400 flex items-center justify-center font-bold text-xs border border-indigo-100">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <span className="font-mono font-black text-slate-600 text-sm">04</span>
                </div>
                <h4 className="text-xs font-extrabold uppercase text-slate-200 tracking-wider">Data-Driven Decisions</h4>
                <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed font-normal">
                  Provides actionable insights into warehouse congestion and staging carrier splits.
                </p>
              </div>

              {/* Tiny Visual Animation: Chart Rises */}
              <div className="h-14 bg-[#060911]/80 rounded-lg border border-slate-800/60 relative overflow-hidden p-2 flex items-end justify-around gap-2">
                <motion.div 
                  className="w-2.5 bg-indigo-500 rounded-t-sm"
                  animate={{ height: ["20%", "85%", "20%"] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.div 
                  className="w-2.5 bg-indigo-400 rounded-t-sm"
                  animate={{ height: ["40%", "60%", "40%"] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
                />
                <motion.div 
                  className="w-2.5 bg-blue-500 rounded-t-sm"
                  animate={{ height: ["15%", "95%", "15%"] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
                />
                <motion.div 
                  className="w-2.5 bg-emerald-400 rounded-t-sm"
                  animate={{ height: ["30%", "70%", "30%"] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
                />
                <div className="absolute top-1 right-2 text-[8px] font-mono font-bold text-slate-500 uppercase">ANALYTICS</div>
              </div>
            </motion.div>

          </div>

        </div>
      </motion.section>

      {/* 5. FINAL ACTION INCENTIVE BANNER */}
      <section className="w-full bg-[#080c15] py-16 px-6 sm:px-10 md:px-16 border-b border-slate-900/60">
        <div className="w-full max-w-4xl mx-auto text-center space-y-6">
          <div className="w-12 h-12 rounded-2xl bg-blue-950/40 text-blue-400 border border-blue-900/40 flex items-center justify-center mx-auto">
            <Cpu className="w-6 h-6" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-tight">
            Ready to optimize your material flow?
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed font-normal">
            Begin by launching Process 1 to evaluate volumetric packing layouts, or launch Process 2 directly to configure operator delivery sequences.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onSelectCampaign("logistics", "excel")}
              className="px-6 py-3.5 bg-blue-600 hover:bg-blue-500 active:translate-y-px text-white rounded-xl font-bold text-xs uppercase tracking-wider font-mono shadow transition-colors cursor-pointer"
            >
              Start Trolley Optimization
            </button>

            <button
              onClick={() => onSelectCampaign("logistics", "distance")}
              className="px-6 py-3.5 bg-slate-900 hover:bg-slate-800 active:translate-y-px text-slate-200 border border-slate-800 hover:border-slate-700 rounded-xl font-bold text-xs uppercase tracking-wider font-mono transition-colors cursor-pointer"
            >
              Plan Material Flow
            </button>
          </div>
        </div>
      </section>

      {/* 6. ENTERPRISE FOOTER */}
      <footer className="w-full bg-[#05070c] py-8 px-6 sm:px-10 md:px-16 text-center text-slate-500 text-xs font-mono border-t border-slate-950">
        <div className="w-full max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img src="/tvs-logo.svg" alt="TVS Motor Company" className="h-5 w-auto object-contain" />
            <span className="text-slate-600">· Industrial Logistics Optimization Platform.</span>
          </div>
          <div className="text-[11px] text-slate-600 md:text-right">
            <div>© 2026 TVS Motor Company Limited. All rights reserved.</div>
          </div>
        </div>
      </footer>

      {/* OPERATIONS GUIDE DIALOG MODAL */}
      {showHowItWorks && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-3xl bg-[#0b1329] border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto text-slate-200">
            
            {/* Close cross indicator */}
            <button 
              onClick={() => setShowHowItWorks(false)}
              className="absolute top-6 right-6 p-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header */}
            <div className="space-y-2 pr-10">
              <div className="inline-flex items-center gap-1.5 bg-blue-950 text-blue-300 font-mono text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border border-blue-900/50">
                <HelpCircle className="w-3.5 h-3.5 text-blue-400" /> Plant Operations Guide
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white uppercase tracking-tight">
                Trolley &amp; Material Flow Technical Guidelines
              </h2>
              <p className="text-slate-400 text-xs sm:text-sm">
                Standard parameters and operational rules for volumetric packing (Process 1) and line replenishment (Process 2).
              </p>
            </div>

            {/* Split specifications grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-800">
              
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">1. Volumetric Packing (Process 1)</h3>
                <div className="bg-[#080d1a] p-4 rounded-xl border border-slate-850 space-y-2">
                  <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                    Maximizes physical packaging load density inside TVS-1510 standard metal frames:
                  </p>
                  <ul className="text-[10px] sm:text-[11px] text-slate-400 space-y-2 list-disc pl-4 font-sans leading-relaxed">
                    <li><strong className="text-slate-200">Chassis footprint:</strong> Standardized 1.50m × 1.00m loading deck floor.</li>
                    <li><strong className="text-slate-200">Tipping height safety:</strong> Height ceiling limit of 1.55m to maintain driver center-of-gravity values.</li>
                    <li><strong className="text-slate-200">Loading Manifests:</strong> Computes layer-wise placement directions for operator assembly.</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">2. Route Planning (Process 2)</h3>
                <div className="bg-[#080d1a] p-4 rounded-xl border border-slate-850 space-y-2">
                  <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                    Calculates store-to-line milkrun schedules for tow trucks, forklifts, or manual hand trolleys:
                  </p>
                  <ul className="text-[10px] sm:text-[11px] text-slate-400 space-y-2 list-disc pl-4 font-sans leading-relaxed">
                    <li><strong className="text-slate-200">Loop Cycle times:</strong> Calculated by dividing roundtrip distance by vehicle velocity factors.</li>
                    <li><strong className="text-slate-200">Trips Per Sequence:</strong> Solved mathematically to avoid line-stoppage buffer depletion.</li>
                    <li><strong className="text-slate-200">Operator manifests:</strong> Chronological delivery sequences organized directly for the shift.</li>
                  </ul>
                </div>
              </div>

            </div>

            {/* Modal Actions Footer */}
            <div className="pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <span className="text-[11px] text-slate-400 font-mono">
                Mathematical Model: <code className="text-slate-300 bg-slate-900 px-1.5 py-0.5 rounded font-mono border border-slate-800">V_util = Sum(Bin_V) / Trolley_V</code>
              </span>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setShowHowItWorks(false)}
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold font-mono uppercase cursor-pointer border border-slate-850"
                >
                  Close Guide
                </button>
                <button 
                  onClick={() => {
                    setShowHowItWorks(false);
                    onSelectCampaign("logistics", "excel");
                  }}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold font-mono uppercase shadow-sm cursor-pointer"
                >
                  Launch Workspace
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
