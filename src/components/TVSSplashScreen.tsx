import React, { useEffect, useState } from "react";

interface TVSSplashScreenProps {
  duration?: number;
  onComplete?: () => void;
}

export default function TVSSplashScreen({
  duration = 3200,
  onComplete,
}: TVSSplashScreenProps) {
  const [exit, setExit] = useState(false);

  useEffect(() => {
    const exitTimer = window.setTimeout(() => {
      setExit(true);
    }, Math.max(duration - 600, 0));

    const completeTimer = window.setTimeout(() => {
      onComplete?.();
    }, duration);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(completeTimer);
    };
  }, [duration, onComplete]);

  return (
    <>
      <style>{`
        .tvs-splash {
          position: fixed;
          inset: 0;
          z-index: 99999;

          display: flex;
          justify-content: center;
          align-items: center;

          width: 100%;
          height: 100vh;

          overflow: hidden;

          background:
            radial-gradient(
              circle at 50% 40%,
              rgba(21, 71, 158, 0.22),
              transparent 45%
            ),
            radial-gradient(
              circle at 75% 75%,
              rgba(237, 28, 36, 0.10),
              transparent 35%
            ),
            #04070d;

          transition:
            opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1),
            transform 0.6s cubic-bezier(0.16, 1, 0.3, 1),
            filter 0.6s ease;
        }

        .tvs-splash.exit {
          opacity: 0;
          transform: scale(1.04);
          filter: blur(10px);
          pointer-events: none;
        }

        /* ===============================
           BACKGROUND GRID & AMBIENT
        ================================= */
        .tvs-grid {
          position: absolute;
          inset: 0;

          background-image:
            linear-gradient(
              rgba(255, 255, 255, 0.02) 1px,
              transparent 1px
            ),
            linear-gradient(
              90deg,
              rgba(255, 255, 255, 0.02) 1px,
              transparent 1px
            );

          background-size: 48px 48px;

          mask-image:
            radial-gradient(
              circle at center,
              black 30%,
              transparent 75%
            );

          animation: gridFadeIn 1.8s ease forwards;
        }

        .tvs-light {
          position: absolute;
          width: 700px;
          height: 700px;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(26, 86, 219, 0.18) 0%,
            rgba(237, 28, 36, 0.06) 50%,
            transparent 70%
          );
          opacity: 0;
          animation: lightIn 2s ease forwards;
        }

        /* ===============================
           MAIN CONTENT CONTAINER
        ================================= */
        .tvs-content {
          position: relative;
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: center;
          width: min(92vw, 560px);
        }

        /* ===============================
           AERODYNAMIC HUD LOGO CONTAINER
        ================================= */
        .tvs-logo-container {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 240px;
          height: 240px;
        }

        /* Outer HUD Orbit Rings */
        .tvs-ring-outer {
          position: absolute;
          width: 230px;
          height: 230px;
          border-radius: 50%;
          border: 1.5px solid rgba(255, 255, 255, 0.04);
          border-top-color: rgba(30, 95, 235, 0.95);
          border-right-color: rgba(30, 95, 235, 0.35);
          opacity: 0;
          animation:
            ringAppear 0.8s 0.1s ease forwards,
            rotateRing 5s linear infinite;
        }

        .tvs-ring-inner {
          position: absolute;
          width: 195px;
          height: 195px;
          border-radius: 50%;
          border: 1px dashed rgba(255, 255, 255, 0.08);
          border-bottom-color: rgba(237, 28, 36, 0.9);
          border-left-color: rgba(237, 28, 36, 0.25);
          opacity: 0;
          animation:
            ringAppear 0.8s 0.25s ease forwards,
            rotateRingReverse 6s linear infinite;
        }

        .tvs-ring-glow {
          position: absolute;
          width: 170px;
          height: 170px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(237, 28, 36, 0.12) 0%, rgba(21, 71, 158, 0.08) 55%, transparent 70%);
          filter: blur(8px);
          opacity: 0;
          animation: glowPulse 2.5s 0.5s ease-in-out infinite alternate;
        }

        /* Laser Sweep Beam */
        .tvs-scanner {
          position: absolute;
          width: 160px;
          height: 2px;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(237, 28, 36, 0.8),
            #ffffff,
            rgba(30, 95, 235, 0.8),
            transparent
          );
          box-shadow:
            0 0 10px rgba(237, 28, 36, 0.9),
            0 0 20px rgba(30, 95, 235, 0.6);
          opacity: 0;
          animation: scan 1.3s 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }

        /* ===============================
           OFFICIAL TVS LOGO PRESENTATION
        ================================= */
        .tvs-logo-card {
          position: relative;
          z-index: 5;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 185px;
          height: auto;
          opacity: 0;
          transform: scale(0.7) translateY(8px);
          filter: blur(10px) drop-shadow(0 0 25px rgba(237, 28, 36, 0.3));
          animation: logoReveal 1.1s 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .tvs-logo-svg {
          width: 100%;
          height: auto;
          filter: drop-shadow(0 2px 10px rgba(0, 0, 0, 0.6));
        }

        /* Ambient flash on reveal */
        .tvs-logo-flash {
          position: absolute;
          width: 180px;
          height: 90px;
          border-radius: 50%;
          background: radial-gradient(circle, rgba(255, 255, 255, 0.9), rgba(237, 28, 36, 0.4), transparent 70%);
          filter: blur(35px);
          opacity: 0;
          animation: flash 0.75s 0.7s ease forwards;
        }

        /* ===============================
           TYPOGRAPHY & BRANDING
        ================================= */
        .tvs-brand-text {
          margin-top: 14px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }

        .tvs-title-row {
          display: flex;
          align-items: center;
          gap: 12px;
          opacity: 0;
          transform: translateY(12px);
          animation: textReveal 0.75s 1.1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .tvs-title-main {
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          font-size: 26px;
          font-weight: 800;
          letter-spacing: 8px;
          color: #ffffff;
          text-transform: uppercase;
          text-shadow: 0 0 20px rgba(255, 255, 255, 0.3);
        }

        .tvs-title-badge {
          display: inline-flex;
          align-items: center;
          padding: 2px 8px;
          background: rgba(237, 28, 36, 0.15);
          border: 1px solid rgba(237, 28, 36, 0.5);
          border-radius: 4px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
          color: #ff4d5a;
          text-transform: uppercase;
        }

        .tvs-subtitle {
          margin-top: 6px;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 5px;
          color: rgba(255, 255, 255, 0.5);
          text-transform: uppercase;
          opacity: 0;
          transform: translateY(8px);
          animation: textReveal 0.75s 1.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        /* ===============================
           LOADING PROGRESS ENGINE
        ================================= */
        .tvs-loader {
          position: relative;
          width: 220px;
          height: 3px;
          margin-top: 32px;
          border-radius: 2px;
          overflow: hidden;
          background: rgba(255, 255, 255, 0.08);
          opacity: 0;
          animation: fadeIn 0.5s 1.4s ease forwards;
        }

        .tvs-loader-progress {
          position: absolute;
          inset: 0;
          transform: translateX(-100%);
          background: linear-gradient(
            90deg,
            #15479e 0%,
            #2563eb 45%,
            #ed1c24 85%,
            #ffffff 100%
          );
          box-shadow:
            0 0 12px rgba(37, 99, 235, 0.9),
            0 0 20px rgba(237, 28, 36, 0.7);
          animation: loading 1.6s 1.5s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }

        .tvs-system-info {
          margin-top: 14px;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, monospace;
          font-size: 8.5px;
          font-weight: 600;
          letter-spacing: 3.5px;
          color: rgba(255, 255, 255, 0.35);
          text-transform: uppercase;
          opacity: 0;
          animation: fadeIn 0.8s 1.7s ease forwards;
        }

        /* Decorative Particles */
        .tvs-particle {
          position: absolute;
          width: 3px;
          height: 3px;
          border-radius: 50%;
          background: rgba(59, 130, 246, 0.7);
          box-shadow: 0 0 8px rgba(59, 130, 246, 0.9);
          opacity: 0;
          animation: particleFloat 3.2s infinite ease-in-out;
        }

        .tp1 { left: 18%; top: 28%; animation-delay: 0.2s; background: rgba(237, 28, 36, 0.7); box-shadow: 0 0 8px rgba(237, 28, 36, 0.9); }
        .tp2 { left: 80%; top: 22%; animation-delay: 0.8s; }
        .tp3 { left: 72%; top: 72%; animation-delay: 1.4s; background: rgba(237, 28, 36, 0.7); box-shadow: 0 0 8px rgba(237, 28, 36, 0.9); }
        .tp4 { left: 24%; top: 68%; animation-delay: 1.9s; }

        /* ===============================
           KEYFRAME ANIMATIONS
        ================================= */
        @keyframes logoReveal {
          0% {
            opacity: 0;
            transform: scale(0.6) translateY(12px);
            filter: blur(12px) drop-shadow(0 0 0 rgba(237, 28, 36, 0));
          }
          60% {
            opacity: 1;
            transform: scale(1.06) translateY(-1px);
            filter: blur(0) drop-shadow(0 0 28px rgba(237, 28, 36, 0.6));
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
            filter: blur(0) drop-shadow(0 0 16px rgba(237, 28, 36, 0.35));
          }
        }

        @keyframes ringAppear {
          from {
            opacity: 0;
            transform: scale(0.7);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes rotateRing {
          from { rotate: 0deg; }
          to { rotate: 360deg; }
        }

        @keyframes rotateRingReverse {
          from { rotate: 360deg; }
          to { rotate: 0deg; }
        }

        @keyframes glowPulse {
          0% { opacity: 0.3; transform: scale(0.9); }
          100% { opacity: 0.85; transform: scale(1.08); }
        }

        @keyframes scan {
          0% { opacity: 0; transform: translateY(-70px); }
          20% { opacity: 1; }
          80% { opacity: 1; }
          100% { opacity: 0; transform: translateY(70px); }
        }

        @keyframes flash {
          0% { opacity: 0; transform: scale(0.5); }
          40% { opacity: 0.4; }
          100% { opacity: 0; transform: scale(1.3); }
        }

        @keyframes textReveal {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes loading {
          from { transform: translateX(-100%); }
          to { transform: translateX(0%); }
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes lightIn {
          from { opacity: 0; transform: scale(0.6); }
          to { opacity: 1; transform: scale(1); }
        }

        @keyframes gridFadeIn {
          from { opacity: 0; }
          to { opacity: 0.65; }
        }

        @keyframes particleFloat {
          0% { opacity: 0; transform: translateY(10px); }
          40% { opacity: 0.8; }
          100% { opacity: 0; transform: translateY(-30px); }
        }

        /* Mobile Optimization */
        @media (max-width: 640px) {
          .tvs-logo-container {
            width: 200px;
            height: 200px;
          }
          .tvs-ring-outer {
            width: 190px;
            height: 190px;
          }
          .tvs-ring-inner {
            width: 160px;
            height: 160px;
          }
          .tvs-logo-card {
            width: 150px;
          }
          .tvs-title-main {
            font-size: 22px;
            letter-spacing: 6px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .tvs-ring-outer,
          .tvs-ring-inner,
          .tvs-logo-card,
          .tvs-scanner,
          .tvs-title-row,
          .tvs-subtitle,
          .tvs-loader,
          .tvs-loader-progress,
          .tvs-system-info,
          .tvs-light,
          .tvs-particle {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
          }
        }
      `}</style>

      <div className={`tvs-splash ${exit ? "exit" : ""}`}>
        {/* Background Grids & Ambient Aura */}
        <div className="tvs-grid" />
        <div className="tvs-light" />

        {/* Ambient Floating Particles */}
        <div className="tvs-particle tp1" />
        <div className="tvs-particle tp2" />
        <div className="tvs-particle tp3" />
        <div className="tvs-particle tp4" />

        <div className="tvs-content">
          {/* Central Aerodynamic HUD Dial */}
          <div className="tvs-logo-container">
            <div className="tvs-ring-outer" />
            <div className="tvs-ring-inner" />
            <div className="tvs-ring-glow" />

            <div className="tvs-logo-flash" />
            <div className="tvs-scanner" />

            {/* Authentic TVS Motor Company Vector Logo */}
            <div className="tvs-logo-card">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0.5 0 146.7 26.44"
                className="tvs-logo-svg"
              >
                <defs>
                  <linearGradient id="tvsWhiteChrome" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="60%" stopColor="#EDEDED" />
                    <stop offset="100%" stopColor="#D4D9E2" />
                  </linearGradient>
                  <linearGradient id="tvsRedGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FF2E3B" />
                    <stop offset="50%" stopColor="#ED1C24" />
                    <stop offset="100%" stopColor="#C90F17" />
                  </linearGradient>
                  <filter id="tvsRedGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="0" stdDeviation="1.5" floodColor="#ED1C24" floodOpacity="0.8" />
                  </filter>
                </defs>

                {/* Authentic TVS Typography */}
                <path
                  d="M5.7302 21.8458H2.84895L1.72575 25.9985H15.6925L16.7669 21.8458H13.3973L16.7669 8.02006H19.0621L18.8668 10.3162H23.7014L25.6548 3.03691H2.40944L0.504883 10.3162H5.53487L6.5604 7.9712H9.05097L5.7302 21.8458ZM42.1609 3.03691H52.9534L38.5472 25.9985H29.5127L28.243 7.18953H26.3873L27.4617 3.03691H39.4262L38.3518 7.18953H36.3008L36.2519 18.9634L43.1376 7.18953H40.8424L42.1609 3.03691ZM69.8503 9.82767C69.8503 7.53151 70.5828 5.47963 71.5107 3.3789C67.4574 2.64608 63.0622 2.35295 59.0578 3.3789C56.8114 3.96515 54.4673 5.38192 53.1976 7.38495C51.7326 9.63225 52.0744 12.5147 53.8813 14.42C54.8092 15.3482 55.9324 15.9833 57.1044 16.5207C58.0323 16.9604 59.6438 17.6444 59.888 18.7192C60.5717 21.455 56.1765 21.6993 54.4673 21.1619V19.0123H49.8768L48.1188 25.4122C52.2209 26.4381 56.5184 26.7801 60.6693 25.8519C63.1599 25.2656 65.4063 23.9954 67.0667 21.9924C68.4341 20.2825 69.2154 17.107 67.7504 15.2505C66.9202 14.2246 65.9923 13.4429 64.8691 12.8078C63.7948 12.1727 62.6227 11.7818 61.646 11.049C60.474 10.1696 60.474 8.80173 61.7437 8.02006C62.7204 7.38495 64.3319 7.67808 65.4063 7.87349L65.6016 9.77881H69.8503V9.82767Z"
                  fill="url(#tvsWhiteChrome)"
                />

                {/* Iconic Leaping Red Pegasus / Stallion Horse */}
                <path
                  d="M132.845 3.47782C130.94 2.745 129.133 2.79386 127.18 3.2824C125.275 3.77094 123.908 4.84574 122.394 6.01824C120.88 7.19075 119.269 8.36325 117.511 9.14492C115.704 9.92659 113.653 10.7571 111.699 9.97544C113.116 10.0243 114.434 9.73117 115.655 8.9495C116.583 8.36325 118.194 7.14189 118.536 6.01824H116.925C118.097 4.74803 119.562 3.77094 121.173 3.18469L120.392 2.25646C122.541 0.79083 124.885 0.106869 127.473 0.00916019C128.694 -0.0396941 129.915 0.106869 131.038 0.448849C132.259 0.790829 133.187 1.37708 134.066 2.25646L132.845 3.47782ZM101.932 8.60752C101.249 8.60752 100.663 8.65638 99.9789 8.85179C99.3441 9.04721 98.7581 9.29148 98.1232 9.53575C96.9512 10.0243 95.828 10.6594 94.7048 11.2457C94.2164 11.4899 93.6304 11.7831 93.0932 11.8808C92.5072 11.9785 91.7259 11.9785 91.1887 11.7342C90.6027 11.4411 90.1143 11.1479 89.626 10.7083C89.1376 10.2686 88.6493 9.82888 88.1609 9.4869C87.6237 9.14492 87.0866 8.90065 86.5494 8.55867C86.7936 8.55867 88.0633 8.50981 87.7214 7.97242C87.4284 7.53273 86.7447 7.33731 86.2075 7.2396C84.9867 6.99533 83.7658 6.99533 82.5449 6.99533C83.5705 6.11595 84.6937 5.67626 86.061 5.67626C87.3307 5.67626 88.3563 6.26251 89.4306 6.89762C89.9678 7.2396 90.6027 7.82585 91.1398 8.16783C91.677 8.50981 92.263 8.70523 92.8491 8.90065C93.9723 9.29148 95.3885 9.09607 96.5117 8.70523C97.4395 8.36325 98.2697 7.97242 99.2953 7.97242C100.223 7.82585 101.102 8.07012 101.932 8.60752Z"
                  fill="url(#tvsRedGradient)"
                  filter="url(#tvsRedGlow)"
                />
                <path
                  d="M92.3615 18.4234C94.3638 18.3257 96.0242 16.3716 97.1474 14.9059C98.3682 13.3426 99.1984 10.9976 101.103 10.1182C103.935 8.848 106.914 9.9228 109.503 11.2907C111.944 12.5121 115.363 12.3167 117.804 11.2419C120.49 10.0694 122.541 8.06633 124.837 6.35643C126.985 4.74424 129.769 3.62059 133.09 4.49997L134.555 2.74121L134.848 5.62362L140.024 10.851L138.999 12.0724H135.678V11.2419C134.701 10.5579 133.676 10.0694 132.455 10.2159C131.185 10.3625 129.818 10.9487 130.013 12.4632C130.16 13.4892 131.625 14.4174 132.357 14.9548C133.383 15.6388 134.457 16.2739 135.531 16.9578C137.729 18.3257 139.829 19.8402 141.88 21.4524C143.785 22.9669 145.738 24.5302 147.203 26.4356L142.71 25.5562C143.54 24.9699 142.564 24.3348 142.027 23.8951C141.343 23.3577 140.659 22.918 139.878 22.4784C138.364 21.6478 136.752 21.2081 135.092 20.8173C131.918 20.0356 127.816 19.5471 125.032 21.5501C124.934 21.599 124.837 21.6967 124.739 21.7455L123.176 20.4265C118.146 22.1364 112.53 21.6967 107.891 19.1563C105.986 20.4753 103.789 20.7685 101.591 21.0127C99.4914 21.257 97.2939 21.1104 95.1451 20.915C90.0175 25.1653 83.0341 27.6569 76.4902 25.4096L80.8854 24.286V25.2631C85.6223 25.2631 89.578 21.941 92.3615 18.4234Z"
                  fill="url(#tvsRedGradient)"
                  filter="url(#tvsRedGlow)"
                />
              </svg>
            </div>
          </div>

          {/* Official TVS MOTOR COMPANY Title */}
          <div className="tvs-brand-text">
            <div className="tvs-title-row">
              <span className="tvs-title-main">TVS</span>
              <span className="tvs-title-badge">LOGISTICS 4.0</span>
            </div>
            <div className="tvs-subtitle">
              MOTOR COMPANY
            </div>
          </div>

          {/* Loading Progress Bar */}
          <div className="tvs-loader">
            <div className="tvs-loader-progress" />
          </div>

          {/* Subtitle / Engineering Tagline */}
          <div className="tvs-system-info">
            ENGINEERING THE FUTURE &bull; SMART PACKING SYSTEM
          </div>
        </div>
      </div>
    </>
  );
}
