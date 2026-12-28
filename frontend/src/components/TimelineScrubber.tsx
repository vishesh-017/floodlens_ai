import React from 'react';
import { Pause, Play, AlertTriangle, CloudRain, Waves } from 'lucide-react';
import type { TimelineFrame } from '../types/flood';

interface TimelineScrubberProps {
  frames: TimelineFrame[];
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  inundatedAreaKm2: number;
}

export const TimelineScrubber: React.FC<TimelineScrubberProps> = ({
  frames,
  activeIndex,
  onSelectIndex,
  isPlaying,
  onTogglePlay,
  inundatedAreaKm2,
}) => {
  const current = frames[activeIndex] ?? frames[0];
  const overDanger = current.riverStageM >= current.dangerStageM;

  return (
    <footer className="h-[68px] shrink-0 bg-[#0D1319] border-t border-[#1F2D3B] px-4 flex items-center justify-between gap-4 select-none">
      {/* Playback & Current Phase */}
      <div className="flex items-center gap-3 min-w-[265px]">
        <button
          type="button"
          onClick={onTogglePlay}
          className="w-8 h-8 flex items-center justify-center bg-[#142230] hover:bg-[#1B3146] border border-[#2D5578] text-[#38BDF8] cursor-pointer transition-colors"
          title={isPlaying ? 'Pause Flood Progression' : 'Play 48h Flood Progression'}
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono-tech font-semibold text-[#38BDF8]">
              {current.label}
            </span>
            <span className="text-[12px] font-medium text-[#E6EDF3] truncate">
              {current.phaseTitle}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-mono-tech text-[#7E94A8]">
            <span className="flex items-center gap-1">
              <CloudRain className="w-3 h-3 text-[#60A5FA]" />
              {current.rainfallMmHr} mm/h
            </span>
            <span className="flex items-center gap-1">
              <Waves className="w-3 h-3 text-[#38BDF8]" />
              Stage {current.riverStageM.toFixed(2)}m
            </span>
            {overDanger && (
              <span className="flex items-center gap-1 text-[#EF4444] font-semibold">
                <AlertTriangle className="w-3 h-3" />
                &gt;DANGER ({current.dangerStageM.toFixed(1)}m)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Step Nodes */}
      <div className="flex-1 max-w-[660px] flex items-center gap-1.5">
        {frames.map((f, i) => {
          const active = i === activeIndex;
          const danger = f.riverStageM >= f.dangerStageM;
          return (
            <button
              key={f.label}
              type="button"
              onClick={() => onSelectIndex(i)}
              className={`flex-1 py-1.5 px-2 border text-left transition-all cursor-pointer ${
                active
                  ? 'bg-[#16283A] border-[#38BDF8] text-white'
                  : 'bg-[#0A0F14] border-[#1F2D3B] text-[#7E94A8] hover:border-[#30455A] hover:text-[#C9D6E2]'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono-tech">
                <span className={active ? 'text-[#38BDF8] font-semibold' : ''}>{f.label}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    danger ? 'bg-[#EF4444]' : 'bg-[#22C55E]'
                  }`}
                />
              </div>
              {/* Tiny rainfall bar */}
              <div className="mt-1 h-1 w-full bg-[#16202A] overflow-hidden">
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${Math.min(100, (f.rainfallMmHr / 130) * 100)}%`,
                    backgroundColor: danger ? '#EF4444' : '#38BDF8',
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Flood Footprint Readout */}
      <div className="hidden lg:flex items-center gap-4 pl-3 border-l border-[#1F2D3B] font-mono-tech">
        <div>
          <div className="text-[9px] text-[#7E94A8] uppercase">Segmented Water</div>
          <div className="text-[14px] font-semibold text-[#38BDF8]">
            {inundatedAreaKm2.toFixed(2)} <span className="text-[10px] text-[#7E94A8]">km²</span>
          </div>
        </div>
        <div>
          <div className="text-[9px] text-[#7E94A8] uppercase">Soil Sat</div>
          <div className="text-[14px] font-semibold text-[#E6EDF3]">
            {current.soilSaturationPct}%
          </div>
        </div>
      </div>
    </footer>
  );
};
