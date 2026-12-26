import React, { useEffect, useRef, useState } from 'react';
import type {
  AoiScenario,
  EvaluatedAsset,
  GeneratedGrid,
  SensorType,
} from '../types/flood';
import { MoveHorizontal, Crosshair } from 'lucide-react';

interface TileComparator2DProps {
  scenario: AoiScenario;
  grid: GeneratedGrid;
  assets: EvaluatedAsset[];
  sensor: SensorType;
  threshold: number;
  overrideProbGrid?: number[][] | null;
  onSelectAsset: (assetId: string) => void;
}

type RightOverlay = 'unet_prob' | 'binary_mask' | 'contingency';

export const TileComparator2D: React.FC<TileComparator2DProps> = ({
  scenario,
  grid,
  assets,
  sensor,
  threshold,
  overrideProbGrid,
  onSelectAsset,
}) => {
  const leftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [splitPct, setSplitPct] = useState<number>(52);
  const [dragging, setDragging] = useState<boolean>(false);
  const [rightOverlay, setRightOverlay] = useState<RightOverlay>('contingency');
  const [pixelHover, setPixelHover] = useState<{
    row: number;
    col: number;
    prob: number;
    sarDb: number;
    elevM: number;
    gt: number;
    pred: number;
  } | null>(null);

  // Render crisp pixel canvases
  useEffect(() => {
    const size = grid.size;
    const leftCanvas = leftCanvasRef.current;
    const rightCanvas = rightCanvasRef.current;
    if (!leftCanvas || !rightCanvas) return;

    leftCanvas.width = size;
    leftCanvas.height = size;
    rightCanvas.width = size;
    rightCanvas.height = size;

    const lCtx = leftCanvas.getContext('2d');
    const rCtx = rightCanvas.getContext('2d');
    if (!lCtx || !rCtx) return;

    const lImg = lCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        const p4 = idx * 4;

        // Left: Raw Sensor Imagery
        if (sensor === 'sentinel1') {
          const g = Math.round(grid.s1Backscatter[idx] * 255);
          lImg.data[p4] = g;
          lImg.data[p4 + 1] = g;
          lImg.data[p4 + 2] = g;
          lImg.data[p4 + 3] = 255;
        } else {
          lImg.data[p4] = grid.s2Rgb[idx * 3];
          lImg.data[p4 + 1] = grid.s2Rgb[idx * 3 + 1];
          lImg.data[p4 + 2] = grid.s2Rgb[idx * 3 + 2];
          lImg.data[p4 + 3] = 255;
        }

        // Right: U-Net Output
        const prob = overrideProbGrid?.[r]?.[c] ?? grid.baseProb[idx];
        const pred = prob >= threshold ? 1 : 0;
        const gt = grid.groundTruth[idx];

        if (rightOverlay === 'unet_prob') {
          rImg.data[p4] = Math.round(14 + 34 * prob);
          rImg.data[p4 + 1] = Math.round(24 + 168 * Math.pow(prob, 1.1));
          rImg.data[p4 + 2] = Math.round(32 + 216 * Math.pow(prob, 0.85));
        } else if (rightOverlay === 'binary_mask') {
          if (pred === 1) {
            rImg.data[p4] = 26;
            rImg.data[p4 + 1] = 135;
            rImg.data[p4 + 2] = 212;
          } else {
            rImg.data[p4] = 24;
            rImg.data[p4 + 1] = 32;
            rImg.data[p4 + 2] = 40;
          }
        } else {
          // FloodLens contingency palette
          if (pred === 1 && gt === 1) {
            rImg.data[p4] = 26; rImg.data[p4 + 1] = 115; rImg.data[p4 + 2] = 175;
          } else if (pred === 1 && gt === 0) {
            rImg.data[p4] = 195; rImg.data[p4 + 1] = 28; rImg.data[p4 + 2] = 74;
          } else if (pred === 0 && gt === 1) {
            rImg.data[p4] = 246; rImg.data[p4 + 1] = 185; rImg.data[p4 + 2] = 104;
          } else {
            rImg.data[p4] = 24; rImg.data[p4 + 1] = 32; rImg.data[p4 + 2] = 40;
          }
        }
        rImg.data[p4 + 3] = 255;
      }
    }

    lCtx.putImageData(lImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
  }, [grid, sensor, threshold, rightOverlay, overrideProbGrid]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return;
    const relX = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
    const relY = Math.max(0, Math.min(1, (e.clientY - box.top) / box.height));

    if (dragging) {
      setSplitPct(Math.round(relX * 1000) / 10);
    }

    const col = Math.min(grid.size - 1, Math.max(0, Math.floor(relX * grid.size)));
    const row = Math.min(grid.size - 1, Math.max(0, Math.floor(relY * grid.size)));
    const idx = row * grid.size + col;
    const prob = overrideProbGrid?.[row]?.[col] ?? grid.baseProb[idx];

    setPixelHover({
      row,
      col,
      prob,
      sarDb: -21 + grid.s1Backscatter[idx] * 14,
      elevM: grid.dem[idx],
      gt: grid.groundTruth[idx],
      pred: prob >= threshold ? 1 : 0,
    });
  };

  return (
    <div className="relative w-full h-full bg-[#090E13] flex flex-col items-center justify-center p-4 select-none">
      {/* Mode bar */}
      <div className="w-full max-w-[680px] flex items-center justify-between mb-2.5 text-[11px] font-mono-tech">
        <div className="flex items-center gap-2 text-[#9FB3C6]">
          <span className="px-2 py-1 bg-[#121C25] border border-[#243445] text-[#E6EDF3]">
            INPUT: {sensor === 'sentinel1' ? 'S1 SAR VV+VH' : 'S2 RGB-L2A'}
          </span>
          <span className="text-[#4B6175]">vs</span>
          <span className="text-[#38BDF8]">FLOODLENS U-NET OUTPUT</span>
        </div>

        <div className="flex items-center bg-[#101820] border border-[#243445]">
          {(
            [
              ['contingency', 'CONTINGENCY (TP/FP/FN)'],
              ['unet_prob', 'PROBABILITY'],
              ['binary_mask', 'BINARY MASK'],
            ] as [RightOverlay, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRightOverlay(id)}
              className={`px-2.5 py-1 text-[10px] transition-colors cursor-pointer ${
                rightOverlay === id
                  ? 'bg-[#1A8FE3] text-white font-semibold'
                  : 'text-[#8EA4B8] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Square Tile Split Frame */}
      <div
        ref={containerRef}
        onPointerDown={(e) => {
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => {
          setDragging(false);
          setPixelHover(null);
        }}
        className="relative w-full max-w-[620px] aspect-square border border-[#2B3E50] bg-[#0D141B] overflow-hidden cursor-ew-resize"
      >
        {/* Right full layer */}
        <canvas
          ref={rightCanvasRef}
          className="absolute inset-0 w-full h-full"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Left clipped layer */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
        >
          <canvas
            ref={leftCanvasRef}
            className="w-full h-full"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        {/* Asset Pins Overlay */}
        {assets.map((a) => {
          const leftPct = ((a.nx + 1) / 2) * 100;
          const topPct = ((a.nz + 1) / 2) * 100;
          const color =
            a.status === 'CRITICAL'
              ? '#EF4444'
              : a.status === 'WARNING'
                ? '#F59E0B'
                : '#22C55E';
          return (
            <button
              key={a.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectAsset(a.id);
              }}
              style={{ left: `${leftPct}%`, top: `${topPct}%`, borderColor: color }}
              className="absolute -translate-x-1/2 -translate-y-1/2 group z-10 flex items-center gap-1 bg-[#0B1014]/90 border px-1.5 py-0.5 text-[10px] font-mono-tech text-white hover:scale-105 transition-transform cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
              <span className="hidden sm:inline">{a.name.split(' ')[0]}</span>
            </button>
          );
        })}

        {/* Vertical Split Divider */}
        <div
          className="absolute top-0 bottom-0 w-[2px] bg-[#38BDF8] pointer-events-none z-20"
          style={{ left: `${splitPct}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 bg-[#0B1014] border border-[#38BDF8] flex items-center justify-center text-[#38BDF8]">
            <MoveHorizontal className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Corner Labels */}
        <div className="pointer-events-none absolute top-2 left-2 bg-[#0B1014]/85 border border-[#243445] px-2 py-0.5 text-[10px] font-mono-tech text-[#C9D6E2]">
          {sensor === 'sentinel1' ? 'S1 SAR BACKSCATTER' : 'S2 TRUE-COLOR'}
        </div>
        <div className="pointer-events-none absolute top-2 right-2 bg-[#0B1014]/85 border border-[#243445] px-2 py-0.5 text-[10px] font-mono-tech text-[#38BDF8]">
          {rightOverlay.toUpperCase()} · τ={threshold.toFixed(2)}
        </div>
      </div>

      {/* Bottom Pixel Inspector Strip */}
      <div className="w-full max-w-[620px] mt-2.5 flex items-center justify-between bg-[#0D141B] border border-[#243445] px-3 py-1.5 text-[11px] font-mono-tech">
        {pixelHover ? (
          <div className="flex items-center gap-4 text-[#C9D6E2]">
            <span className="flex items-center gap-1.5 text-[#38BDF8]">
              <Crosshair className="w-3.5 h-3.5" />
              PX [{pixelHover.col}, {pixelHover.row}]
            </span>
            <span>DEM {pixelHover.elevM.toFixed(2)}m</span>
            <span>σ⁰ {pixelHover.sarDb.toFixed(1)} dB</span>
            <span>
              P(W) <strong className="text-[#38BDF8]">{(pixelHover.prob * 100).toFixed(1)}%</strong>
            </span>
            <span>
              CLASS{' '}
              <strong className={pixelHover.pred === 1 ? 'text-[#38BDF8]' : 'text-[#8EA4B8]'}>
                {pixelHover.pred === 1 ? 'FLOODED' : 'DRY'}
              </strong>
            </span>
            <span className="text-[#7E94A8]">
              EMS GT: {pixelHover.gt === 1 ? 'WATER' : 'LAND'}
            </span>
          </div>
        ) : (
          <span className="text-[#7E94A8]">
            Drag split bar to compare {scenario.tileId} input vs U-Net flood mask · Hover pixel for values
          </span>
        )}
      </div>
    </div>
  );
};
