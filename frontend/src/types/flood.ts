export type SensorType = 'sentinel1' | 'sentinel2';

export type LayerMode =
  | 'unet_prob'
  | 'binary_mask'
  | 'contingency'
  | 'sar_s1'
  | 'optical_s2'
  | 'dem_elevation';

export type BasemapStyle = 'hybrid_satellite' | 'dark_topo' | 'osm_streets';

export type ViewportMode = '3d_map' | '3d_mesh' | '2d_compare';

export type MapCameraMode = 'india_overview' | 'region_3d' | 'region_nadir';

export type CameraPresetId = 'orbital' | 'corridor' | 'nadir' | 'low_oblique';

export type AssetCategory = 'hospital' | 'substation' | 'bridge' | 'shelter' | 'residential';

export type AssetRiskLevel = 'CRITICAL' | 'WARNING' | 'NOMINAL';

export interface InfrastructureAsset {
  id: string;
  name: string;
  category: AssetCategory;
  /** Real geographic coordinates [lon, lat] */
  lon: number;
  lat: number;
  /** Normalized grid coordinates [-1, 1] for 2D tile & DEM lookup */
  nx: number;
  nz: number;
  criticalDepthM: number;
  populationServed: number;
  notes: string;
}

export interface EvaluatedAsset extends InfrastructureAsset {
  terrainElevationM: number;
  waterDepthM: number;
  unetProb: number;
  riskScore: number;
  status: AssetRiskLevel;
}

export interface TimelineFrame {
  label: string;
  offsetHours: number;
  phaseTitle: string;
  rainfallMmHr: number;
  riverStageM: number;
  dangerStageM: number;
  soilSaturationPct: number;
  cloudCoverPct: number;
  windKmh: number;
  waterLevelOffsetM: number;
}

export interface AoiScenario {
  id: string;
  name: string;
  shortName: string;
  region: string;
  country: string;
  lat: number;
  lon: number;
  defaultZoom: number;
  bearing: number;
  defaultSensor: SensorType;
  tileId: string;
  severity: 'CRITICAL' | 'HIGH' | 'ELEVATED';
  eventSummary: string;
  seed: number;
  riverBendFreq: number;
  riverWidth: number;
  baseSlope: number;
  dangerStageM: number;
  populationInTile: number;
  /** Real river centerline [lon, lat][] inside the AOI */
  riverPath: [number, number][];
  assets: InfrastructureAsset[];
  timeline: TimelineFrame[];
}

export interface SegmentationMetrics {
  f1: number;
  iou: number;
  precision: number;
  recall: number;
  tp: number;
  tn: number;
  fp: number;
  fn: number;
  waterPixels: number;
  totalPixels: number;
  waterPct: number;
  inundatedAreaKm2: number;
  histogram: number[];
}

export interface GeneratedGrid {
  size: number;
  dem: Float32Array;
  s1Backscatter: Float32Array;
  s2Rgb: Uint8Array;
  baseProb: Float32Array;
  groundTruth: Uint8Array;
}

export interface CustomInferenceResult {
  filename: string;
  sensor: SensorType;
  model: string;
  bands_info: string;
  threshold: number;
  inference_ms: number;
  water_pixels: number;
  total_pixels: number;
  water_percentage: number;
  inundated_area_km2: number;
  mean_confidence: number;
  histogram: number[];
  input_preview: string;
  probability_preview: string;
  mask_preview: string;
  probability_grid: number[][];
}

export interface LivePredictResult {
  lat: number;
  lon: number;
  threshold: number;
  processing_ms: number;
  sentinel2_scene: {
    scene_id: string;
    datetime: string;
    cloud_cover_pct: number;
    platform: string;
    mgrs_tile: string;
    thumbnail_url?: string;
  };
  sentinel1_latest?: {
    scene_id: string;
    datetime: string;
    orbit_state?: string;
    platform?: string;
  } | null;
  hydro_met: {
    source: string;
    observed_at?: string;
    precipitation_mm_hr: number;
    rain_mm_hr: number;
    cloud_cover_pct: number;
    wind_speed_kmh: number;
    soil_moisture_pct: number;
    hourly_precip_24h: number[];
    glofas_dates: string[];
    glofas_discharge_m3s: number[];
    latest_discharge_m3s: number;
    mean_discharge_m3s: number;
    discharge_anomaly_ratio: number;
  };
  water_pixels: number;
  total_pixels: number;
  water_percentage: number;
  inundated_area_km2: number;
  mean_ndwi: number;
  mean_mndwi: number;
  live_risk_score: number;
  live_risk_level: 'CRITICAL' | 'ELEVATED' | 'NOMINAL';
  histogram: number[];
  rgb_preview: string;
  false_color_preview: string;
  probability_preview: string;
  mask_preview: string;
  probability_grid: number[][];
}

export interface PipelineStageResult {
  id: string;
  service: string;
  resource: string;
  status: string;
  latency_ms: number;
  detail: string;
}

export interface PipelineRunResponse {
  execution_id: string;
  aoi_id: string;
  started_at: string;
  stages: PipelineStageResult[];
  sns_payload: {
    MessageId: string;
    TopicArn: string;
    Severity: string;
    Sensor: string;
    Threshold: number;
    SurgeStageMeters: number;
    ActionRequired: string;
  };
}
