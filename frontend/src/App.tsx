import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  ChevronDown,
  Columns2,
  Globe2,
  MapPin,
  Satellite,
  ShieldCheck,
} from 'lucide-react';
import {
  AOI_SCENARIOS,
  computeSegmentationMetrics,
  evaluateAssets,
  generateScenarioGrid,
} from './data/aoiScenarios';
import { apiUrl } from './lib/api';
import type {
  CustomInferenceResult,
  EvaluatedAsset,
  LayerMode,
  LivePredictResult,
  MapCameraMode,
  SensorType,
  ViewportMode,
} from './types/flood';
import { IndiaFloodMap3D } from './components/IndiaFloodMap3D';
import { FloodViewport3D } from './components/FloodViewport3D';
import { TileComparator2D } from './components/TileComparator2D';
import { LeftLayerRail } from './components/LeftLayerRail';
import { RightIntelDrawer, type RightTab } from './components/RightIntelDrawer';
import { TimelineScrubber } from './components/TimelineScrubber';

export function App() {
  const [scenarioId, setScenarioId] = useState<string>(AOI_SCENARIOS[0].id);
  const scenario = useMemo(
    () => AOI_SCENARIOS.find((s) => s.id === scenarioId) ?? AOI_SCENARIOS[0],
    [scenarioId]
  );

  const [sensor, setSensor] = useState<SensorType>(scenario.defaultSensor);
  const [viewportMode, setViewportMode] = useState<ViewportMode>('3d_map');
  const [mapCameraMode, setMapCameraMode] = useState<MapCameraMode>('india_overview');
  const [layerMode, setLayerMode] = useState<LayerMode>('unet_prob');
  const [threshold, setThreshold] = useState<number>(0.5);
  const [timelineIdx, setTimelineIdx] = useState<number>(3);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [manualWaterDeltaM, setManualWaterDeltaM] = useState<number>(0);
  const [terrainExaggeration, setTerrainExaggeration] = useState<number>(1.6);

  const [showSatellitePass, setShowSatellitePass] = useState<boolean>(true);
  const [showBuildings, setShowBuildings] = useState<boolean>(true);
  const [showRain, setShowRain] = useState<boolean>(true);

  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [focusAsset, setFocusAsset] = useState<EvaluatedAsset | null>(null);
  const [focusAssetTrigger, setFocusAssetTrigger] = useState<number>(0);

  const [rightTab, setRightTab] = useState<RightTab>('live_eo');
  const [backendOnline, setBackendOnline] = useState<boolean>(false);

  const [customResult, setCustomResult] = useState<CustomInferenceResult | null>(null);
  const [isCustomProjected, setIsCustomProjected] = useState<boolean>(false);

  const [pickMode, setPickMode] = useState<boolean>(false);
  const [pickedPoint, setPickedPoint] = useState<{ lat: number; lon: number } | null>(null);
  const [liveResult, setLiveResult] = useState<LivePredictResult | null>(null);
  const [liveLoading, setLiveLoading] = useState<boolean>(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [isLiveProjected, setIsLiveProjected] = useState<boolean>(false);

  useEffect(() => {
    fetch(apiUrl('/api/health'))
      .then((r) => {
        if (r.ok) setBackendOnline(true);
      })
      .catch(() => setBackendOnline(false));
  }, []);

  const handleScenarioChange = (id: string, zoomToRegion = true) => {
    const next = AOI_SCENARIOS.find((s) => s.id === id) ?? AOI_SCENARIOS[0];
    setScenarioId(id);
    setSensor(next.defaultSensor);
    setTimelineIdx(3);
    setManualWaterDeltaM(0);
    setSelectedAssetId(null);
    setCustomResult(null);
    setIsCustomProjected(false);
    setPickedPoint(null);
    setIsLiveProjected(false);
    if (zoomToRegion && viewportMode === '3d_map') {
      setMapCameraMode('region_3d');
    }
  };

  const handleLivePredict = async (lat?: number, lon?: number) => {
    const targetLat = lat ?? pickedPoint?.lat ?? scenario.lat;
    const targetLon = lon ?? pickedPoint?.lon ?? scenario.lon;
    setLiveLoading(true);
    setLiveError(null);
    setRightTab('live_eo');
    try {
      const resp = await fetch(apiUrl('/api/live/predict'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat: targetLat, lon: targetLon, threshold }),
      });
      if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(`HTTP ${resp.status}: ${errText}`);
      }
      const data = (await resp.json()) as LivePredictResult;
      setLiveResult(data);
      setIsLiveProjected(true);
      setIsCustomProjected(false);
    } catch (err) {
      setLiveError(err instanceof Error ? err.message : 'Live EO fetch failed');
    } finally {
      setLiveLoading(false);
    }
  };

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setTimelineIdx((prev) => (prev + 1) % scenario.timeline.length);
    }, 2300);
    return () => window.clearInterval(timer);
  }, [isPlaying, scenario.timeline.length]);

  const activeFrame = scenario.timeline[timelineIdx] ?? scenario.timeline[0];
  const effectiveWaterOffsetM = activeFrame.waterLevelOffsetM + manualWaterDeltaM;

  const grid = useMemo(
    () => generateScenarioGrid(scenario, effectiveWaterOffsetM, 64),
    [scenario, effectiveWaterOffsetM]
  );

  const overrideProbGrid =
    isLiveProjected && liveResult
      ? liveResult.probability_grid
      : isCustomProjected && customResult
        ? customResult.probability_grid
        : null;

  const metrics = useMemo(
    () => computeSegmentationMetrics(grid, threshold, overrideProbGrid),
    [grid, threshold, overrideProbGrid]
  );

  const evaluatedAssets = useMemo(
    () => evaluateAssets(scenario, grid, effectiveWaterOffsetM, activeFrame.rainfallMmHr),
    [scenario, grid, effectiveWaterOffsetM, activeFrame.rainfallMmHr]
  );

  const criticalCount = evaluatedAssets.filter((a) => a.status === 'CRITICAL').length;

  const handleFlyToAsset = (asset: EvaluatedAsset) => {
    setSelectedAssetId(asset.id);
    setFocusAsset(asset);
    setFocusAssetTrigger((c) => c + 1);
    if (viewportMode === '2d_compare') {
      setViewportMode('3d_map');
    }
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-[#0B1014] text-[#E6EDF3] overflow-hidden">
      {/* Top Mission Control Header (48px) */}
      <header className="h-[48px] shrink-0 bg-[#0D1319] border-b border-[#1F2D3B] px-3.5 flex items-center justify-between gap-3 select-none">
        {/* Brand & AOI Switcher */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 pr-3 border-r border-[#1F2D3B]">
            <div className="w-7 h-7 bg-[#142536] border border-[#2D5578] flex items-center justify-center">
              <Satellite className="w-4 h-4 text-[#38BDF8]" />
            </div>
            <div className="leading-none">
              <div className="font-display font-bold text-[13.5px] tracking-tight text-white">
                FLOODLENS <span className="text-[#38BDF8] font-mono-tech text-[11px]">EO</span>
              </div>
              <div className="text-[9px] font-mono-tech text-[#7E94A8] tracking-wider">
                INDIA FLOOD INTELLIGENCE
              </div>
            </div>
          </div>

          <div className="relative flex items-center">
            <MapPin className="w-3.5 h-3.5 text-[#38BDF8] absolute left-2.5 pointer-events-none" />
            <select
              value={scenarioId}
              onChange={(e) => handleScenarioChange(e.target.value, true)}
              className="appearance-none bg-[#0A0F14] hover:bg-[#101820] border border-[#243445] pl-8 pr-8 py-1.5 text-[12px] font-medium text-[#E6EDF3] focus:outline-none focus:border-[#38BDF8] cursor-pointer"
            >
              {AOI_SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.region})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#7E94A8] absolute right-2.5 pointer-events-none" />
          </div>
        </div>

        {/* Center Viewport Mode Switcher */}
        <div className="flex items-center bg-[#0A0F14] border border-[#243445] p-0.5">
          <button
            type="button"
            onClick={() => setViewportMode('3d_map')}
            className={`px-3 py-1 text-[11px] font-mono-tech flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewportMode === '3d_map'
                ? 'bg-[#1A8FE3] text-white font-semibold'
                : 'text-[#8EA4B8] hover:text-white'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            3D INDIA MAP
          </button>
          <button
            type="button"
            onClick={() => setViewportMode('3d_mesh')}
            className={`px-3 py-1 text-[11px] font-mono-tech flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewportMode === '3d_mesh'
                ? 'bg-[#1A8FE3] text-white font-semibold'
                : 'text-[#8EA4B8] hover:text-white'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            3D DEM MESH
          </button>
          <button
            type="button"
            onClick={() => setViewportMode('2d_compare')}
            className={`px-3 py-1 text-[11px] font-mono-tech flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewportMode === '2d_compare'
                ? 'bg-[#1A8FE3] text-white font-semibold'
                : 'text-[#8EA4B8] hover:text-white'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            2D TILE SWIPE
          </button>
        </div>

        {/* Right Telemetry Status */}
        <div className="flex items-center gap-2.5 font-mono-tech text-[10.5px]">
          {criticalCount > 0 && (
            <button
              type="button"
              onClick={() => setRightTab('risk')}
              className="px-2 py-1 bg-[#EF4444]/15 border border-[#EF4444]/50 text-[#FCA5A5] flex items-center gap-1.5 cursor-pointer hover:bg-[#EF4444]/25"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] beacon-dot" />
              {criticalCount} CRITICAL BREACH
            </button>
          )}

          <div
            className={`hidden xl:flex items-center gap-1.5 px-2 py-1 border ${
              backendOnline
                ? 'bg-[#22B573]/10 border-[#22B573]/40 text-[#86EFAC]'
                : 'bg-[#101820] border-[#243445] text-[#8EA4B8]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{backendOnline ? 'API :8000 LIVE' : 'EO CLIENT ENGINE'}</span>
          </div>
        </div>
      </header>

      {/* Main 3-Column Spatial Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <LeftLayerRail
          viewportMode={viewportMode}
          sensor={sensor}
          onSensorChange={setSensor}
          layerMode={layerMode}
          onLayerModeChange={setLayerMode}
          threshold={threshold}
          onThresholdChange={setThreshold}
          manualWaterDeltaM={manualWaterDeltaM}
          onManualWaterDeltaChange={setManualWaterDeltaM}
          terrainExaggeration={terrainExaggeration}
          onTerrainExaggerationChange={setTerrainExaggeration}
          showSatellitePass={showSatellitePass}
          onToggleSatellitePass={() => setShowSatellitePass((v) => !v)}
          showBuildings={showBuildings}
          onToggleBuildings={() => setShowBuildings((v) => !v)}
          showRain={showRain}
          onToggleRain={() => setShowRain((v) => !v)}
          mapCameraMode={mapCameraMode}
          onMapCameraModeChange={setMapCameraMode}
        />

        <main className="flex-1 min-w-0 h-full relative">
          {viewportMode === '3d_map' ? (
            <IndiaFloodMap3D
              scenario={scenario}
              onSelectScenario={(id) => handleScenarioChange(id, true)}
              assets={evaluatedAssets}
              layerMode={layerMode}
              sensor={sensor}
              threshold={threshold}
              waterLevelOffsetM={effectiveWaterOffsetM}
              terrainExaggeration={terrainExaggeration}
              showSatellitePass={showSatellitePass}
              showBuildings={showBuildings}
              cameraMode={mapCameraMode}
              onCameraModeChange={setMapCameraMode}
              focusAsset={focusAsset}
              focusAssetTrigger={focusAssetTrigger}
              selectedAssetId={selectedAssetId}
              onSelectAsset={(id) => {
                setSelectedAssetId(id);
                if (id) setRightTab('risk');
              }}
              pickMode={pickMode}
              onTogglePickMode={() => setPickMode((v) => !v)}
              pickedPoint={pickedPoint}
              onPickCoordinate={(lat, lon) => {
                setPickMode(false);
                setPickedPoint({ lat, lon });
                handleLivePredict(lat, lon);
              }}
            />
          ) : viewportMode === '3d_mesh' ? (
            <FloodViewport3D
              scenario={scenario}
              grid={grid}
              assets={evaluatedAssets}
              layerMode={layerMode}
              sensor={sensor}
              threshold={threshold}
              waterLevelOffsetM={effectiveWaterOffsetM}
              terrainExaggeration={terrainExaggeration}
              showSatellitePass={showSatellitePass}
              showBuildings={showBuildings}
              showRain={showRain}
              rainfallMmHr={activeFrame.rainfallMmHr}
              cameraPreset="orbital"
              cameraPresetTrigger={0}
              focusAsset={focusAsset}
              focusAssetTrigger={focusAssetTrigger}
              selectedAssetId={selectedAssetId}
              onSelectAsset={(id) => {
                setSelectedAssetId(id);
                if (id) setRightTab('risk');
              }}
              overrideProbGrid={overrideProbGrid}
            />
          ) : (
            <TileComparator2D
              scenario={scenario}
              grid={grid}
              assets={evaluatedAssets}
              sensor={sensor}
              threshold={threshold}
              overrideProbGrid={overrideProbGrid}
              onSelectAsset={(id) => {
                setSelectedAssetId(id);
                setRightTab('risk');
              }}
            />
          )}
        </main>

        <RightIntelDrawer
          activeTab={rightTab}
          onTabChange={setRightTab}
          scenario={scenario}
          sensor={sensor}
          threshold={threshold}
          frame={activeFrame}
          waterLevelOffsetM={manualWaterDeltaM}
          metrics={metrics}
          assets={evaluatedAssets}
          selectedAssetId={selectedAssetId}
          onFlyToAsset={handleFlyToAsset}
          customResult={customResult}
          isCustomProjected={isCustomProjected}
          onCustomInference={(res) => {
            setCustomResult(res);
            setIsCustomProjected(true);
            setLayerMode('unet_prob');
          }}
          onToggleProjectCustom={() => setIsCustomProjected((v) => !v)}
          onClearCustom={() => {
            setCustomResult(null);
            setIsCustomProjected(false);
          }}
          liveResult={liveResult}
          liveLoading={liveLoading}
          liveError={liveError}
          targetPoint={pickedPoint ?? { lat: scenario.lat, lon: scenario.lon }}
          onTriggerLivePredict={handleLivePredict}
          isLiveProjected={isLiveProjected}
          onToggleProjectLive={() => setIsLiveProjected((v) => !v)}
        />
      </div>

      {/* Bottom Hydro-Meteorological Timeline Scrubber */}
      <TimelineScrubber
        frames={scenario.timeline}
        activeIndex={timelineIdx}
        onSelectIndex={(idx) => {
          setIsPlaying(false);
          setTimelineIdx(idx);
        }}
        isPlaying={isPlaying}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        inundatedAreaKm2={metrics.inundatedAreaKm2}
      />
    </div>
  );
}

export default App;
