import React from 'react';
import {
  Building2,
  CloudRain,
  Globe2,
  Layers,
  Mountain,
  Navigation,
  Orbit,
  Radio,
  Sliders,
} from 'lucide-react';
import type {
  LayerMode,
  MapCameraMode,
  SensorType,
  ViewportMode,
} from '../types/flood';

interface LeftLayerRailProps {
  viewportMode: ViewportMode;
  sensor: SensorType;
  onSensorChange: (s: SensorType) => void;
  layerMode: LayerMode;
  onLayerModeChange: (m: LayerMode) => void;
  threshold: number;
  onThresholdChange: (t: number) => void;
  manualWaterDeltaM: number;
  onManualWaterDeltaChange: (d: number) => void;
  terrainExaggeration: number;
  onTerrainExaggerationChange: (v: number) => void;
  showSatellitePass: boolean;
  onToggleSatellitePass: () => void;
  showBuildings: boolean;
  onToggleBuildings: () => void;
  showRain: boolean;
  onToggleRain: () => void;
  mapCameraMode: MapCameraMode;
  onMapCameraModeChange: (m: MapCameraMode) => void;
}

const LAYER_OPTIONS: { id: LayerMode; label: string; sub: string; swatch: string }[] = [
  { id: 'unet_prob', label: 'U-Net Water Probability', sub: 'Continuous P(water) ∈ [0,1]', swatch: '#38BDF8' },
  { id: 'binary_mask', label: 'Binary Flood Mask', sub: 'Thresholded inundation extent', swatch: '#1A8FE3' },
  { id: 'contingency', label: 'Contingency Map', sub: 'TP / FP / FN vs Copernicus GT', swatch: '#F6B968' },
  { id: 'sar_s1', label: 'Sentinel-1 SAR (VV+VH)', sub: 'C-band specular backscatter', swatch: '#94A3B8' },
  { id: 'optical_s2', label: 'Sentinel-2 Multispectral', sub: 'L2A true-color + turbidity', swatch: '#22B573' },
  { id: 'dem_elevation', label: 'DEM Hypsometric Relief', sub: '10m terrain slope & contours', swatch: '#D97706' },
];

export const LeftLayerRail: React.FC<LeftLayerRailProps> = ({
  viewportMode,
  sensor,
  onSensorChange,
  layerMode,
  onLayerModeChange,
  threshold,
  onThresholdChange,
  manualWaterDeltaM,
  onManualWaterDeltaChange,
  terrainExaggeration,
  onTerrainExaggerationChange,
  showSatellitePass,
  onToggleSatellitePass,
  showBuildings,
  onToggleBuildings,
  showRain,
  onToggleRain,
  mapCameraMode,
  onMapCameraModeChange,
}) => {
  return (
    <aside className="w-[264px] shrink-0 bg-[#0D1319] border-r border-[#1F2D3B] flex flex-col h-full overflow-y-auto select-none">
      {/* Map Zoom Scope */}
      {viewportMode === '3d_map' && (
        <div className="p-3 border-b border-[#1F2D3B]">
          <div className="text-[10px] font-mono-tech tracking-wider text-[#7E94A8] uppercase mb-2">
            Geographic Scope
          </div>
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => onMapCameraModeChange('india_overview')}
              className={`py-1.5 px-1 text-[10px] font-mono-tech border flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                mapCameraMode === 'india_overview'
                  ? 'bg-[#1A8FE3]/25 border-[#38BDF8] text-white font-semibold'
                  : 'bg-[#0A0F14] border-[#1F2D3B] text-[#8EA4B8] hover:text-white'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5 text-[#38BDF8]" />
              INDIA
            </button>
            <button
              type="button"
              onClick={() => onMapCameraModeChange('region_3d')}
              className={`py-1.5 px-1 text-[10px] font-mono-tech border flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                mapCameraMode === 'region_3d'
                  ? 'bg-[#1A8FE3]/25 border-[#38BDF8] text-white font-semibold'
                  : 'bg-[#0A0F14] border-[#1F2D3B] text-[#8EA4B8] hover:text-white'
              }`}
            >
              <Mountain className="w-3.5 h-3.5 text-[#38BDF8]" />
              3D AOI
            </button>
            <button
              type="button"
              onClick={() => onMapCameraModeChange('region_nadir')}
              className={`py-1.5 px-1 text-[10px] font-mono-tech border flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                mapCameraMode === 'region_nadir'
                  ? 'bg-[#1A8FE3]/25 border-[#38BDF8] text-white font-semibold'
                  : 'bg-[#0A0F14] border-[#1F2D3B] text-[#8EA4B8] hover:text-white'
              }`}
            >
              <Navigation className="w-3.5 h-3.5 text-[#38BDF8]" />
              2D MAP
            </button>
          </div>
        </div>
      )}

      {/* Sensor Acquisition Mode */}
      <div className="p-3 border-b border-[#1F2D3B]">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] font-mono-tech tracking-wider text-[#7E94A8] uppercase flex items-center gap-1.5">
            <Radio className="w-3 h-3 text-[#38BDF8]" />
            FloodLens Model
          </span>
          <span className="text-[10px] font-mono-tech text-[#38BDF8]">10m/px</span>
        </div>

        <div className="grid grid-cols-2 border border-[#243445] bg-[#0A0F14]">
          <button
            type="button"
            onClick={() => onSensorChange('sentinel1')}
            className={`px-2 py-1.5 text-left transition-colors cursor-pointer ${
              sensor === 'sentinel1'
                ? 'bg-[#162738] text-white border-r border-[#2B4358]'
                : 'text-[#7E94A8] hover:text-[#C9D6E2] border-r border-[#1F2D3B]'
            }`}
          >
            <div className="text-[11px] font-semibold font-mono-tech">S1 SAR</div>
            <div className="text-[9px] text-[#7E94A8]">6-Blk · VV+VH</div>
          </button>
          <button
            type="button"
            onClick={() => onSensorChange('sentinel2')}
            className={`px-2 py-1.5 text-left transition-colors cursor-pointer ${
              sensor === 'sentinel2'
                ? 'bg-[#162738] text-white'
                : 'text-[#7E94A8] hover:text-[#C9D6E2]'
            }`}
          >
            <div className="text-[11px] font-semibold font-mono-tech">S2 MSI</div>
            <div className="text-[9px] text-[#7E94A8]">5-Blk · 9 Band</div>
          </button>
        </div>
      </div>

      {/* Raster / Surface Visualization Layer */}
      <div className="p-3 border-b border-[#1F2D3B]">
        <div className="flex items-center gap-1.5 mb-2 text-[10px] font-mono-tech tracking-wider text-[#7E94A8] uppercase">
          <Layers className="w-3 h-3 text-[#38BDF8]" />
          Flood Overlay Layer
        </div>
        <div className="flex flex-col gap-1">
          {LAYER_OPTIONS.map((opt) => {
            const active = layerMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onLayerModeChange(opt.id)}
                className={`flex items-start gap-2.5 px-2 py-1.5 text-left border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#142230] border-[#2D5578] text-white'
                    : 'bg-transparent border-transparent hover:bg-[#111A23] text-[#A4B6C7]'
                }`}
              >
                <span
                  className="w-2 h-2 mt-1.5 shrink-0"
                  style={{ backgroundColor: opt.swatch }}
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-medium leading-tight">{opt.label}</div>
                  <div className="text-[9.5px] text-[#6D8397] truncate">{opt.sub}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inference & Hydraulic Controls */}
      <div className="p-3 border-b border-[#1F2D3B] flex flex-col gap-3">
        <div className="flex items-center gap-1.5 text-[10px] font-mono-tech tracking-wider text-[#7E94A8] uppercase">
          <Sliders className="w-3 h-3 text-[#38BDF8]" />
          Model &amp; Surge Controls
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-[#B5C6D6]">Threshold (τ)</span>
            <span className="font-mono-tech text-[#38BDF8] font-semibold">{threshold.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.15}
            max={0.85}
            step={0.01}
            value={threshold}
            onChange={(e) => onThresholdChange(parseFloat(e.target.value))}
            className="eo-slider"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-[#B5C6D6]">Water Surge Delta</span>
            <span className="font-mono-tech text-[#E59A2B] font-semibold">
              {manualWaterDeltaM >= 0 ? `+${manualWaterDeltaM.toFixed(2)}m` : `${manualWaterDeltaM.toFixed(2)}m`}
            </span>
          </div>
          <input
            type="range"
            min={-1.5}
            max={2.5}
            step={0.05}
            value={manualWaterDeltaM}
            onChange={(e) => onManualWaterDeltaChange(parseFloat(e.target.value))}
            className="eo-slider"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-[#B5C6D6]">3D Terrain Relief</span>
            <span className="font-mono-tech text-[#C9D6E2]">{terrainExaggeration.toFixed(1)}×</span>
          </div>
          <input
            type="range"
            min={0.8}
            max={3.2}
            step={0.1}
            value={terrainExaggeration}
            onChange={(e) => onTerrainExaggerationChange(parseFloat(e.target.value))}
            className="eo-slider"
          />
        </div>
      </div>

      {/* Overlay Toggles */}
      <div className="p-3 flex flex-col gap-1.5 text-[11px]">
        <button
          type="button"
          onClick={onToggleSatellitePass}
          className={`flex items-center justify-between px-2.5 py-1.5 border cursor-pointer transition-colors ${
            showSatellitePass
              ? 'bg-[#13212E] border-[#2C4F70] text-white'
              : 'bg-[#0A0F14] border-[#1F2D3B] text-[#7E94A8]'
          }`}
        >
          <span className="flex items-center gap-2">
            <Orbit className="w-3.5 h-3.5 text-[#38BDF8]" />
            SAR Swath Scan
          </span>
          <span className="font-mono-tech text-[10px]">{showSatellitePass ? 'ON' : 'OFF'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleBuildings}
          className={`flex items-center justify-between px-2.5 py-1.5 border cursor-pointer transition-colors ${
            showBuildings
              ? 'bg-[#13212E] border-[#2C4F70] text-white'
              : 'bg-[#0A0F14] border-[#1F2D3B] text-[#7E94A8]'
          }`}
        >
          <span className="flex items-center gap-2">
            <Building2 className="w-3.5 h-3.5 text-[#E59A2B]" />
            Infrastructure Pins
          </span>
          <span className="font-mono-tech text-[10px]">{showBuildings ? 'ON' : 'OFF'}</span>
        </button>

        {viewportMode === '3d_mesh' && (
          <button
            type="button"
            onClick={onToggleRain}
            className={`flex items-center justify-between px-2.5 py-1.5 border cursor-pointer transition-colors ${
              showRain
                ? 'bg-[#13212E] border-[#2C4F70] text-white'
                : 'bg-[#0A0F14] border-[#1F2D3B] text-[#7E94A8]'
            }`}
          >
            <span className="flex items-center gap-2">
              <CloudRain className="w-3.5 h-3.5 text-[#60A5FA]" />
              3D Rain Field
            </span>
            <span className="font-mono-tech text-[10px]">{showRain ? 'ON' : 'OFF'}</span>
          </button>
        )}
      </div>
    </aside>
  );
};
