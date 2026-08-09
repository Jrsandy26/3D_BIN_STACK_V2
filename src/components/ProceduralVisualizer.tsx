import React, { useRef, useEffect } from "react";
import { Sparkles, Compass, ShieldAlert, Cpu } from "lucide-react";

interface ProceduralVisualizerProps {
  campaignId: string;
  imagePrompt: string;
}

export default function ProceduralVisualizer({ campaignId, imagePrompt }: ProceduralVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;
    let frames = 0;

    // Handle high density displays
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // Seed some stars/particles
    const particlesCount = campaignId === "scifi" ? 80 : 40;
    const particles = Array.from({ length: particlesCount }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height,
      z: Math.random() * width, // depth for starfield
      size: Math.random() * 2 + 1,
      speed: Math.random() * 0.8 + 0.2,
      color: campaignId === "scifi" 
        ? (Math.random() > 0.5 ? "rgba(34, 211, 238, 0.8)" : "rgba(251, 191, 36, 0.8)") // cyan or amber
        : `hsla(${270 + Math.random() * 60}, 80%, 75%, ${Math.random() * 0.5 + 0.3})`, // purple/violet glow
    }));

    const render = () => {
      frames++;
      ctx.fillStyle = campaignId === "scifi" ? "#020617" : "#0f051d"; // Dark sci-fi space or dark gothic dungeon
      ctx.fillRect(0, 0, width, height);

      if (campaignId === "scifi") {
        // --- Retrofuturistic Sci-Fi HUD & Starfield ---
        
        // 1. Perspective Grid
        ctx.strokeStyle = "rgba(6, 182, 212, 0.08)";
        ctx.lineWidth = 1;
        const gridLines = 16;
        const horizon = height * 0.55;
        
        // Horizontal lines tapering towards horizon
        for (let i = 0; i < gridLines; i++) {
          const ratio = i / gridLines;
          const y = horizon + (height - horizon) * Math.pow(ratio, 2);
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        
        // Vanishing lines
        for (let i = -10; i <= 26; i++) {
          const xStart = (width / 16) * i;
          ctx.beginPath();
          ctx.moveTo(width / 2, horizon);
          ctx.lineTo(xStart, height);
          ctx.stroke();
        }

        // 2. Warping Starfield
        particles.forEach((p) => {
          // Move stars towards screen
          p.z -= p.speed * 4;
          if (p.z <= 0) {
            p.z = width;
            p.x = Math.random() * width;
            p.y = Math.random() * height;
          }

          const k = 120 / p.z;
          const px = (p.x - width / 2) * k + width / 2;
          const py = (p.y - height / 2) * k + height / 2;
          const s = p.size * k * 1.5;

          if (px >= 0 && px <= width && py >= 0 && py <= height) {
            ctx.beginPath();
            ctx.arc(px, py, Math.max(0.5, s), 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
            
            // Draw speed streak
            if (p.speed > 0.6) {
              ctx.strokeStyle = "rgba(6, 182, 212, 0.15)";
              ctx.lineWidth = 0.5;
              ctx.beginPath();
              ctx.moveTo(px, py);
              ctx.lineTo(px - (p.x - width / 2) * k * p.speed * 0.1, py - (p.y - height / 2) * k * p.speed * 0.1);
              ctx.stroke();
            }
          }
        });

        // 3. Cyber HUD interface elements
        ctx.strokeStyle = "rgba(6, 182, 212, 0.35)";
        ctx.lineWidth = 1.5;

        // Crosshair ring in center
        const cx = width / 2;
        const cy = height * 0.45;
        const r = 70 + Math.sin(frames * 0.02) * 5;

        ctx.beginPath();
        ctx.arc(cx, cy, r, -Math.PI / 4, Math.PI / 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 1.25);
        ctx.stroke();

        // Inner lock mark
        ctx.strokeStyle = "rgba(245, 158, 11, 0.5)"; // amber lock
        ctx.beginPath();
        ctx.arc(cx, cy, 15, 0, Math.PI * 2);
        ctx.stroke();

        // Telemetry Text Overlays
        ctx.fillStyle = "rgba(6, 182, 212, 0.7)";
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "left";
        ctx.fillText("SYS.STATUS: ORBITAL_WARNING", 25, 40);
        ctx.fillText(`COORDS: X.${(frames * 1.3).toFixed(1)} Y.${(frames * 0.75).toFixed(1)} Z.409.2`, 25, 55);
        ctx.fillText(`REACTOR_TEMP: ${(850 + Math.sin(frames * 0.05) * 45).toFixed(1)}K`, 25, 70);

        // Grid scanlines
        ctx.fillStyle = "rgba(6, 182, 212, 0.03)";
        for (let i = 0; i < height; i += 4) {
          ctx.fillRect(0, i, width, 1.5);
        }

      } else {
        // --- Gothic / Magical Fantasy runes ---

        // 1. Soft glowing background nebula particles
        particles.forEach((p) => {
          p.y -= p.speed * 0.3;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 + Math.sin(frames * 0.01 + p.x) * 0.5), 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.shadowBlur = 0; // Reset
        });

        // 2. Mystic Circular Runic Circles in center
        const cx = width / 2;
        const cy = height / 2;
        ctx.strokeStyle = "rgba(167, 139, 250, 0.25)"; // Soft violet
        ctx.lineWidth = 1.5;

        // Outer Ring with notches
        const outerR = 110;
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = "rgba(196, 181, 253, 0.35)";
        ctx.setLineDash([10, 25]);
        ctx.beginPath();
        ctx.arc(cx, cy, outerR, frames * 0.003, frames * 0.003 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Middle Runic Ring (glowing)
        const midR = 85;
        ctx.shadowColor = "rgba(167, 139, 250, 0.5)";
        ctx.shadowBlur = 12;
        ctx.strokeStyle = "rgba(167, 139, 250, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, midR, -frames * 0.005, -frames * 0.005 + Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Inscribed Triangle
        ctx.strokeStyle = "rgba(139, 92, 246, 0.2)";
        ctx.beginPath();
        const startAng = frames * 0.001;
        ctx.moveTo(cx + Math.cos(startAng) * midR, cy + Math.sin(startAng) * midR);
        ctx.lineTo(cx + Math.cos(startAng + (Math.PI * 2) / 3) * midR, cy + Math.sin(startAng + (Math.PI * 2) / 3) * midR);
        ctx.lineTo(cx + Math.cos(startAng + (Math.PI * 4) / 3) * midR, cy + Math.sin(startAng + (Math.PI * 4) / 3) * midR);
        ctx.closePath();
        ctx.stroke();

        // Inner glowing core
        const coreR = 30 + Math.sin(frames * 0.04) * 4;
        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, coreR);
        grad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
        grad.addColorStop(0.3, "rgba(196, 181, 253, 0.6)");
        grad.addColorStop(1, "rgba(139, 92, 246, 0)");
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
        ctx.fill();

        // Overlay mystic vignettes
        const vignette = ctx.createRadialGradient(cx, cy, width * 0.2, cx, cy, width * 0.6);
        vignette.addColorStop(0, "rgba(0,0,0,0)");
        vignette.addColorStop(1, "rgba(15, 5, 29, 0.75)");
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, width, height);
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    // Resize cleanup
    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [campaignId, imagePrompt]);

  return (
    <div className="relative bg-slate-950 border border-slate-300 rounded-xl overflow-hidden h-[300px] flex flex-col justify-end shadow-sm">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
      
      {/* Absolute overlay display info */}
      <div className="absolute inset-0 flex flex-col justify-between p-4 pointer-events-none select-none z-10 bg-gradient-to-t from-slate-950 via-transparent to-transparent">
        
        {/* Top bar indicators */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 bg-slate-900/90 backdrop-blur border border-slate-700 rounded px-2 py-0.5 text-[10px] font-bold text-blue-400">
            {campaignId === "scifi" ? (
              <>
                <Cpu className="w-3.5 h-3.5 animate-pulse text-cyan-400" />
                <span>TERMINAL RECON</span>
              </>
            ) : (
              <>
                <Compass className="w-3.5 h-3.5 animate-spin-slow text-purple-400" />
                <span>MAGICAL SIGHT</span>
              </>
            )}
          </div>
          <div className="text-[9px] font-mono text-slate-500">
            SEC_SYS_ONLINE // 2026-07-21
          </div>
        </div>

        {/* Visual prompt metadata at bottom */}
        <div className="space-y-1 bg-slate-950/90 backdrop-blur border border-slate-900 rounded-lg p-2.5">
          <div className="text-[9px] font-bold text-slate-400 tracking-wider flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-yellow-400" />
            VISUAL METADATA
          </div>
          <p className="text-[10px] text-slate-300 italic leading-snug">
            "{imagePrompt}"
          </p>
        </div>
      </div>
    </div>
  );
}
