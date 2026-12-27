import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type ExpressionSpecification,
  type GeoJSONSource,
  type LayerSpecification,
  type MapMouseEvent,
  type StyleSpecification,
} from 'maplibre-gl';

setWorkerUrl('/maplibre-gl-worker.mjs');
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Compass,
  Crosshair,
  Globe2,
  Layers,
  MapPin,
  Mountain,
  Navigation,
  Satellite,
} from 'lucide-react';
import { AOI_SCENARIOS, buildFloodGeoJson } from '../data/aoiScenarios';
import type {
  AoiScenario,
  BasemapStyle,
  EvaluatedAsset,
  LayerMode,
  MapCameraMode,
  SensorType,
} from '../types/flood';

interface IndiaFloodMap3DProps {
  scenario: AoiScenario;
  onSelectScenario: (id: string) => void;
  assets: EvaluatedAsset[];
  layerMode: LayerMode;
  sensor: SensorType;
  threshold: number;
  waterLevelOffsetM: number;
  terrainExaggeration: number;
  showSatellitePass: boolean;
  showBuildings: boolean;
  cameraMode: MapCameraMode;
  onCameraModeChange: (m: MapCameraMode) => void;
  focusAsset: EvaluatedAsset | null;
  focusAssetTrigger: number;
  selectedAssetId: string | null;
  onSelectAsset: (assetId: string | null) => void;
  pickMode: boolean;
  onTogglePickMode: () => void;
  onPickCoordinate: (lat: number, lon: number) => void;
  pickedPoint: { lat: number; lon: number } | null;
}

const INDIA_OVERVIEW_VIEW = {
  center: [81.0, 21.5] as [number, number],
  zoom: 3.35,
  pitch: 20,
  bearing: 0,
};

function buildMapStyle(basemap: BasemapStyle): StyleSpecification {
  const sources: StyleSpecification['sources'] = {
    'esri-dark-base': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      attribution: '© Esri, HERE, Garmin, OpenStreetMap',
    },
    'esri-dark-ref': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
    },
    'esri-sat': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      attribution: '© Esri World Imagery',
    },
    'esri-places': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
    },
    'osm-standard': {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
    'terrarium-dem': {
      type: 'raster-dem',
      tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
      encoding: 'terrarium',
      tileSize: 256,
      maxzoom: 15,
    },
  };

  const layers: LayerSpecification[] = [];
  if (basemap === 'hybrid_satellite') {
    layers.push({ id: 'base-sat', type: 'raster', source: 'esri-sat', paint: { 'raster-brightness-max': 0.88, 'raster-contrast': 0.08 } });
    layers.push({ id: 'base-labels', type: 'raster', source: 'esri-places', paint: { 'raster-opacity': 0.92 } });
  } else if (basemap === 'dark_topo') {
    layers.push({ id: 'base-dark', type: 'raster', source: 'esri-dark-base' });
    layers.push({ id: 'base-dark-ref', type: 'raster', source: 'esri-dark-ref', paint: { 'raster-opacity': 0.85 } });
  } else {
    layers.push({ id: 'base-osm', type: 'raster', source: 'osm-standard', paint: { 'raster-saturation': -0.1, 'raster-brightness-max': 0.94 } });
  }

  return {
    version: 8,
    sources,
    layers,
    terrain: { source: 'terrarium-dem', exaggeration: 1.5 },
  };
}

export const IndiaFloodMap3D: React.FC<IndiaFloodMap3DProps> = ({
  scenario,
  onSelectScenario,
  assets,
  layerMode,
  sensor,
  threshold,
  waterLevelOffsetM,
  terrainExaggeration,
  showSatellitePass,
  showBuildings,
  cameraMode,
  onCameraModeChange,
  focusAsset,
  focusAssetTrigger,
  selectedAssetId,
  onSelectAsset,
  pickMode,
  onTogglePickMode,
  onPickCoordinate,
  pickedPoint,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const indiaMarkersRef = useRef<Marker[]>([]);
  const assetMarkersRef = useRef<Marker[]>([]);
  const pickedMarkerRef = useRef<Marker | null>(null);
  const pickModeRef = useRef<boolean>(pickMode);
  pickModeRef.current = pickMode;
  const onPickRef = useRef(onPickCoordinate);
  onPickRef.current = onPickCoordinate;

  const [basemap, setBasemap] = useState<BasemapStyle>('hybrid_satellite');
  const [mapReady, setMapReady] = useState<boolean>(false);
  const [currentZoom, setCurrentZoom] = useState<number>(INDIA_OVERVIEW_VIEW.zoom);
  const [cursorCoords, setCursorCoords] = useState<{ lon: number; lat: number } | null>(null);
  const [swathProgress, setSwathProgress] = useState<number>(0);

  const floodGeoJson = useMemo(
    () => buildFloodGeoJson(scenario, waterLevelOffsetM, threshold),
    [scenario, waterLevelOffsetM, threshold]
  );

  // Build FloodLens 128x128 tile bounding box + river centerline GeoJSON
  const tileBoxGeoJson = useMemo(() => {
    const dLon = 0.095;
    const dLat = 0.075;
    const minX = scenario.lon - dLon;
    const maxX = scenario.lon + dLon;
    const minY = scenario.lat - dLat;
    const maxY = scenario.lat + dLat;

    return {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          properties: { kind: 'tile-box' },
          geometry: {
            type: 'Polygon' as const,
            coordinates: [
              [
                [minX, minY],
                [maxX, minY],
                [maxX, maxY],
                [minX, maxY],
                [minX, minY],
              ],
            ],
          },
        },
      ],
    };
  }, [scenario]);

  const riverGeoJson = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          properties: { name: scenario.name },
          geometry: {
            type: 'LineString' as const,
            coordinates: scenario.riverPath,
          },
        },
      ],
    }),
    [scenario]
  );

  // Initialize MapLibre 3D Map starting at Full India Overview
  useEffect(() => {
    if (!containerRef.current) return;

    const initialView =
      cameraMode === 'india_overview'
        ? INDIA_OVERVIEW_VIEW
        : {
            center: [scenario.lon, scenario.lat] as [number, number],
            zoom: scenario.defaultZoom,
            pitch: cameraMode === 'region_3d' ? 58 : 0,
            bearing: cameraMode === 'region_3d' ? scenario.bearing : 0,
          };

    const map = new MapLibreMap({
      container: containerRef.current,
      style: buildMapStyle(basemap),
      center: initialView.center,
      zoom: initialView.zoom,
      pitch: initialView.pitch,
      bearing: initialView.bearing,
      maxPitch: 75,
    });

    map.addControl(new NavigationControl({ visualizePitch: true }), 'bottom-right');

    map.on('load', () => {
      try {
        map.setTerrain({ source: 'terrarium-dem', exaggeration: terrainExaggeration });
      } catch {
        // Ignore if terrain tiles blocked
      }

      // Add Flood GeoJSON & Tile Overlay Sources/Layers
      map.addSource('flood-zones', { type: 'geojson', data: floodGeoJson });
      map.addSource('river-axis', { type: 'geojson', data: riverGeoJson });
      map.addSource('tile-bbox', { type: 'geojson', data: tileBoxGeoJson });
      map.addSource('sar-swath', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      // Flood outer/mid/core fills
      map.addLayer({
        id: 'flood-fill',
        type: 'fill',
        source: 'flood-zones',
        paint: {
          'fill-color': [
            'match',
            ['get', 'tier'],
            'core', '#0EA5E9',
            'mid', '#38BDF8',
            '#7DD3FC',
          ],
          'fill-opacity': [
            'match',
            ['get', 'tier'],
            'core', 0.62,
            'mid', 0.42,
            0.25,
          ],
        },
      });

      // 3D Extruded flood surge volume
      map.addLayer({
        id: 'flood-3d-extrude',
        type: 'fill-extrusion',
        source: 'flood-zones',
        paint: {
          'fill-extrusion-color': [
            'match',
            ['get', 'tier'],
            'core', '#0284C7',
            'mid', '#38BDF8',
            '#7DD3FC',
          ],
          'fill-extrusion-height': ['*', ['get', 'heightM'], 0.22],
          'fill-extrusion-base': 0,
          'fill-extrusion-opacity': 0.36,
        },
      });

      // Crisp shoreline contour outline
      map.addLayer({
        id: 'flood-outline',
        type: 'line',
        source: 'flood-zones',
        paint: {
          'line-color': '#7DD3FC',
          'line-width': 1.5,
          'line-opacity': 0.85,
        },
      });

      // River centerline
      map.addLayer({
        id: 'river-line',
        type: 'line',
        source: 'river-axis',
        paint: {
          'line-color': '#BAE6FD',
          'line-width': 2.5,
          'line-dasharray': [2, 1.5],
          'line-opacity': 0.85,
        },
      });

      // FloodLens 128x128 tile footprint
      map.addLayer({
        id: 'tile-bbox-line',
        type: 'line',
        source: 'tile-bbox',
        paint: {
          'line-color': '#38BDF8',
          'line-width': 2,
          'line-dasharray': [4, 3],
          'line-opacity': 0.9,
        },
      });

      // Animated SAR Swath Scanning Beam
      map.addLayer({
        id: 'sar-swath-fill',
        type: 'fill',
        source: 'sar-swath',
        paint: {
          'fill-color': '#38BDF8',
          'fill-opacity': 0.22,
        },
      });
      map.addLayer({
        id: 'sar-swath-edge',
        type: 'line',
        source: 'sar-swath',
        paint: {
          'line-color': '#7DD3FC',
          'line-width': 2.5,
          'line-opacity': 0.95,
        },
      });

      setMapReady(true);
    });

    map.on('zoom', () => {
      setCurrentZoom(map.getZoom());
    });

    map.on('mousemove', (e: MapMouseEvent) => {
      setCursorCoords({ lon: e.lngLat.lng, lat: e.lngLat.lat });
    });

    map.on('click', (e: MapMouseEvent) => {
      if (pickModeRef.current) {
        onPickRef.current(
          Number(e.lngLat.lat.toFixed(4)),
          Number(e.lngLat.lng.toFixed(4))
        );
      }
    });

    mapRef.current = map;

    return () => {
      indiaMarkersRef.current.forEach((m) => m.remove());
      assetMarkersRef.current.forEach((m) => m.remove());
      pickedMarkerRef.current?.remove();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [basemap]);

  // Render picked live-predict coordinate marker on map
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    pickedMarkerRef.current?.remove();
    pickedMarkerRef.current = null;
    if (!pickedPoint) return;

    const el = document.createElement('div');
    el.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <div style="background:rgba(11,16,20,0.94);border:1px solid #22B573;padding:2px 6px;font-family:'IBM Plex Mono',monospace;font-size:10px;color:#86EFAC;white-space:nowrap;">
          LIVE EO TARGET · ${pickedPoint.lat.toFixed(3)}°, ${pickedPoint.lon.toFixed(3)}°
        </div>
        <div style="width:12px;height:12px;margin-top:3px;border-radius:9999px;background:#22B573;border:2px solid #0B1014;box-shadow:0 0 12px #22B573;"></div>
      </div>
    `;
    pickedMarkerRef.current = new Marker({ element: el, anchor: 'bottom' })
      .setLngLat([pickedPoint.lon, pickedPoint.lat])
      .addTo(map);
  }, [mapReady, pickedPoint]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.getCanvas().style.cursor = pickMode ? 'crosshair' : '';
  }, [pickMode]);

  // Update GeoJSON layers whenever scenario, threshold, or water level changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const floodSrc = map.getSource('flood-zones') as GeoJSONSource | undefined;
    const riverSrc = map.getSource('river-axis') as GeoJSONSource | undefined;
    const tileSrc = map.getSource('tile-bbox') as GeoJSONSource | undefined;

    floodSrc?.setData(floodGeoJson);
    riverSrc?.setData(riverGeoJson);
    tileSrc?.setData(tileBoxGeoJson);

    // Adjust flood fill color by active LayerMode
    if (map.getLayer('flood-fill')) {
      const colorExpr =
        layerMode === 'contingency'
          ? ['match', ['get', 'tier'], 'core', '#1A5780', 'mid', '#38BDF8', '#F6B968']
          : layerMode === 'sar_s1'
            ? ['match', ['get', 'tier'], 'core', '#0F172A', 'mid', '#1E293B', '#334155']
            : layerMode === 'dem_elevation'
              ? ['match', ['get', 'tier'], 'core', '#0EA5E9', 'mid', '#E59A2B', '#F59E0B']
              : ['match', ['get', 'tier'], 'core', '#0284C7', 'mid', '#38BDF8', '#7DD3FC'];
      map.setPaintProperty('flood-fill', 'fill-color', colorExpr as ExpressionSpecification);
    }

    try {
      map.setTerrain({ source: 'terrarium-dem', exaggeration: terrainExaggeration });
    } catch {
      // ignore
    }
  }, [mapReady, floodGeoJson, riverGeoJson, tileBoxGeoJson, layerMode, terrainExaggeration]);

  // Animated Sentinel-1 / Sentinel-2 SAR Swath Scan moving across active AOI tile
  useEffect(() => {
    if (!showSatellitePass) return;
    const id = window.setInterval(() => {
      setSwathProgress((p) => (p + 0.025) % 1);
    }, 55);
    return () => window.clearInterval(id);
  }, [showSatellitePass]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const swathSrc = map.getSource('sar-swath') as GeoJSONSource | undefined;
    if (!swathSrc) return;

    if (!showSatellitePass) {
      swathSrc.setData({ type: 'FeatureCollection', features: [] });
      return;
    }

    const dLon = 0.095;
    const dLat = 0.075;
    const minX = scenario.lon - dLon;
    const maxX = scenario.lon + dLon;
    const bandCenterY = scenario.lat - dLat + swathProgress * (2 * dLat);
    const bandHalf = 0.014;

    swathSrc.setData({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'Polygon',
            coordinates: [
              [
                [minX, bandCenterY - bandHalf],
                [maxX, bandCenterY - bandHalf],
                [maxX, bandCenterY + bandHalf],
                [minX, bandCenterY + bandHalf],
                [minX, bandCenterY - bandHalf],
              ],
            ],
          },
        },
      ],
    });
  }, [mapReady, showSatellitePass, swathProgress, scenario]);

  // Render India-wide AOI Pinpoints (visible prominently at national zoom, and clickable anytime!)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    indiaMarkersRef.current.forEach((m) => m.remove());
    indiaMarkersRef.current = [];

    AOI_SCENARIOS.forEach((aoi) => {
      const isActive = aoi.id === scenario.id;
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'group relative flex items-center gap-1.5 cursor-pointer focus:outline-none';

      const color =
        aoi.severity === 'CRITICAL'
          ? '#EF4444'
          : aoi.severity === 'HIGH'
            ? '#F59E0B'
            : '#38BDF8';

      el.innerHTML = `
        <span style="position:relative;display:flex;align-items:center;justify-content:center;width:18px;height:18px;">
          <span style="position:absolute;width:24px;height:24px;border-radius:9999px;border:1.5px solid ${color};opacity:${isActive ? '0.9' : '0.55'};animation:pulse-beacon 2s infinite;"></span>
          <span style="width:10px;height:10px;border-radius:9999px;background:${color};border:2px solid #0B1014;box-shadow:0 0 10px ${color};"></span>
        </span>
        <span style="background:rgba(11,16,20,0.92);border:1px solid ${isActive ? '#38BDF8' : '#2A3B4D'};padding:2px 6px;font-family:'IBM Plex Mono',monospace;font-size:10px;color:${isActive ? '#FFFFFF' : '#CBD5E1'};white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.5);">
          <strong style="color:${color};margin-right:4px;">●</strong>${aoi.shortName}
        </span>
      `;

      el.onclick = (ev) => {
        ev.stopPropagation();
        onSelectScenario(aoi.id);
        onCameraModeChange('region_3d');
      };

      const marker = new Marker({ element: el, anchor: 'left' })
        .setLngLat([aoi.lon, aoi.lat])
        .addTo(map);
      indiaMarkersRef.current.push(marker);
    });
  }, [mapReady, scenario.id, onSelectScenario, onCameraModeChange]);

  // Render Regional Infrastructure Asset Pins when zoomed in
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    assetMarkersRef.current.forEach((m) => m.remove());
    assetMarkersRef.current = [];

    if (!showBuildings || currentZoom < 8.5) return;

    assets.forEach((asset) => {
      const isSelected = asset.id === selectedAssetId;
      const color =
        asset.status === 'CRITICAL'
          ? '#EF4444'
          : asset.status === 'WARNING'
            ? '#F59E0B'
            : '#22C55E';

      const catTag =
        asset.category === 'hospital'
          ? 'HOSP'
          : asset.category === 'substation'
            ? 'GRID'
            : asset.category === 'bridge'
              ? 'BRDG'
              : asset.category === 'shelter'
                ? 'CAMP'
                : 'WARD';

      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'flex flex-col items-center cursor-pointer focus:outline-none';
      el.innerHTML = `
        <div style="background:${isSelected ? '#162C40' : 'rgba(11,16,20,0.92)'};border:1px solid ${isSelected ? '#38BDF8' : color};padding:2px 6px;font-family:'IBM Plex Mono',monospace;font-size:10px;color:#F8FAFC;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.55);">
          <span style="color:${color};font-weight:700;margin-right:4px;">[${catTag}]</span>
          <span>${asset.name.split(' ').slice(0, 2).join(' ')}</span>
          <span style="color:#7DD3FC;margin-left:5px;">${asset.waterDepthM.toFixed(1)}m</span>
        </div>
        <div style="width:2px;height:14px;background:${color};"></div>
        <div style="width:8px;height:8px;border-radius:9999px;background:${color};border:1.5px solid #0B1014;"></div>
      `;

      el.onclick = (ev) => {
        ev.stopPropagation();
        onSelectAsset(asset.id);
        map.flyTo({
          center: [asset.lon, asset.lat],
          zoom: 13.8,
          pitch: 62,
          duration: 1400,
          essential: true,
        });
      };

      const marker = new Marker({ element: el, anchor: 'bottom' })
        .setLngLat([asset.lon, asset.lat])
        .addTo(map);
      assetMarkersRef.current.push(marker);
    });
  }, [mapReady, assets, showBuildings, currentZoom, selectedAssetId, onSelectAsset]);

  // Smooth Fly-To transitions between India Overview and Regional 3D / Nadir
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    if (cameraMode === 'india_overview') {
      map.flyTo({
        center: INDIA_OVERVIEW_VIEW.center,
        zoom: INDIA_OVERVIEW_VIEW.zoom,
        pitch: INDIA_OVERVIEW_VIEW.pitch,
        bearing: INDIA_OVERVIEW_VIEW.bearing,
        duration: 1800,
        essential: true,
      });
    } else if (cameraMode === 'region_3d') {
      map.flyTo({
        center: [scenario.lon, scenario.lat],
        zoom: scenario.defaultZoom,
        pitch: 58,
        bearing: scenario.bearing,
        duration: 2100,
        essential: true,
      });
    } else if (cameraMode === 'region_nadir') {
      map.flyTo({
        center: [scenario.lon, scenario.lat],
        zoom: scenario.defaultZoom + 0.3,
        pitch: 0,
        bearing: 0,
        duration: 1400,
        essential: true,
      });
    }
  }, [mapReady, cameraMode, scenario]);

  // Fly directly to a specific clicked asset from the Right Risk Panel
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !focusAsset || focusAssetTrigger === 0) return;
    map.flyTo({
      center: [focusAsset.lon, focusAsset.lat],
      zoom: 14.1,
      pitch: 64,
      bearing: scenario.bearing + 15,
      duration: 1500,
      essential: true,
    });
  }, [mapReady, focusAsset, focusAssetTrigger, scenario.bearing]);

  return (
    <div className="relative w-full h-full bg-[#090E13] overflow-hidden select-none">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-Left India Quick-Pin & View Controls */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 max-w-[440px]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onCameraModeChange('india_overview')}
            className={`px-2.5 py-1.5 text-[11px] font-mono-tech border flex items-center gap-1.5 cursor-pointer transition-colors shadow-lg ${
              cameraMode === 'india_overview'
                ? 'bg-[#1A8FE3] border-[#38BDF8] text-white font-semibold'
                : 'bg-[#0D141B]/95 border-[#2A3B4D] text-[#E6EDF3] hover:bg-[#16222E]'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            INDIA OVERVIEW (6 BASINS)
          </button>

          <button
            type="button"
            onClick={() => onCameraModeChange('region_3d')}
            className={`px-2.5 py-1.5 text-[11px] font-mono-tech border flex items-center gap-1.5 cursor-pointer transition-colors shadow-lg ${
              cameraMode === 'region_3d'
                ? 'bg-[#1A8FE3] border-[#38BDF8] text-white font-semibold'
                : 'bg-[#0D141B]/95 border-[#2A3B4D] text-[#E6EDF3] hover:bg-[#16222E]'
            }`}
          >
            <Mountain className="w-3.5 h-3.5" />
            3D REGION ZOOM
          </button>

          <button
            type="button"
            onClick={() => onCameraModeChange('region_nadir')}
            className={`px-2.5 py-1.5 text-[11px] font-mono-tech border flex items-center gap-1.5 cursor-pointer transition-colors shadow-lg ${
              cameraMode === 'region_nadir'
                ? 'bg-[#1A8FE3] border-[#38BDF8] text-white font-semibold'
                : 'bg-[#0D141B]/95 border-[#2A3B4D] text-[#E6EDF3] hover:bg-[#16222E]'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            2D TOP-DOWN
          </button>

          <button
            type="button"
            onClick={onTogglePickMode}
            className={`px-2.5 py-1.5 text-[11px] font-mono-tech border flex items-center gap-1.5 cursor-pointer transition-colors shadow-lg ${
              pickMode
                ? 'bg-[#22B573] border-[#4ADE80] text-[#06130D] font-semibold'
                : 'bg-[#0D141B]/95 border-[#2A3B4D] text-[#86EFAC] hover:bg-[#12261D]'
            }`}
            title="Click anywhere on the India map to pull live Sentinel-2 + Weather + GloFAS river discharge and predict flood extent"
          >
            <Crosshair className="w-3.5 h-3.5" />
            {pickMode ? 'CLICK MAP NOW...' : 'CLICK MAP TO PREDICT LIVE'}
          </button>
        </div>

        {/* Clickable India Basin Jump Bar */}
        <div className="flex flex-wrap items-center gap-1 bg-[#0B1014]/90 border border-[#243445] p-1 shadow-lg">
          <span className="px-1.5 text-[9.5px] font-mono-tech text-[#7E94A8] flex items-center gap-1">
            <MapPin className="w-3 h-3 text-[#38BDF8]" /> PINPOINTS:
          </span>
          {AOI_SCENARIOS.map((s) => {
            const active = s.id === scenario.id && cameraMode !== 'india_overview';
            const dotColor =
              s.severity === 'CRITICAL'
                ? '#EF4444'
                : s.severity === 'HIGH'
                  ? '#F59E0B'
                  : '#38BDF8';
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onSelectScenario(s.id);
                  onCameraModeChange('region_3d');
                }}
                className={`px-2 py-0.5 text-[10px] font-mono-tech border transition-colors cursor-pointer flex items-center gap-1 ${
                  active
                    ? 'bg-[#16283A] border-[#38BDF8] text-white font-semibold'
                    : 'bg-[#101820] border-[#1F2D3B] text-[#9FB3C6] hover:text-white hover:border-[#344A5E]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dotColor }} />
                {s.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top-Right Basemap Layer Switcher */}
      <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-1.5">
        <div className="flex items-center bg-[#0D141B]/95 border border-[#243445] shadow-lg">
          <span className="px-2 py-1.5 text-[10px] font-mono-tech text-[#7E94A8] border-r border-[#1F2D3B] flex items-center gap-1">
            <Layers className="w-3 h-3 text-[#38BDF8]" /> MAP
          </span>
          {(
            [
              ['hybrid_satellite', 'SATELLITE'],
              ['dark_topo', 'DARK OPS'],
              ['osm_streets', 'STREETS'],
            ] as [BasemapStyle, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setBasemap(id)}
              className={`px-2.5 py-1.5 text-[10px] font-mono-tech transition-colors cursor-pointer ${
                basemap === id
                  ? 'bg-[#1A8FE3] text-white font-semibold'
                  : 'text-[#9FB3C6] hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {showSatellitePass && (
          <div className="bg-[#0D141B]/92 border border-[#243445] px-2.5 py-1 text-[10px] font-mono-tech text-[#9FB3C6] flex items-center gap-1.5">
            <Satellite className="w-3 h-3 text-[#38BDF8]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] beacon-dot" />
            <span>
              {sensor === 'sentinel1' ? 'SENTINEL-1A SAR SWATH' : 'SENTINEL-2B MSI PASS'} · SCANNING {scenario.shortName.toUpperCase()}
            </span>
          </div>
        )}
      </div>

      {/* Bottom-Left Live Coordinate & Map Scale Readout */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 bg-[#0D141B]/92 border border-[#243445] px-3 py-1.5 text-[11px] font-mono-tech text-[#C9D6E2] flex items-center gap-3 shadow-lg">
        <Compass className="w-3.5 h-3.5 text-[#38BDF8]" />
        <span>
          {cursorCoords
            ? `${cursorCoords.lat.toFixed(4)}°N, ${cursorCoords.lon.toFixed(4)}°E`
            : `${scenario.lat.toFixed(4)}°N, ${scenario.lon.toFixed(4)}°E`}
        </span>
        <span className="text-[#4B6175]">|</span>
        <span className="text-[#8EA4B8]">ZOOM {currentZoom.toFixed(1)}</span>
        <span className="text-[#4B6175]">|</span>
        <span className="text-[#38BDF8]">
          {cameraMode === 'india_overview'
            ? 'CLICK ANY INDIA PIN TO ZOOM IN'
            : 'RIGHT-DRAG TO ROTATE/TILT 3D · SCROLL TO ZOOM'}
        </span>
      </div>
    </div>
  );
};
