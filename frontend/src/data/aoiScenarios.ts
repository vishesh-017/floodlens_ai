import type {
  AoiScenario,
  EvaluatedAsset,
  GeneratedGrid,
  SegmentationMetrics,
} from '../types/flood';

export const FLOODLENS_MODELS = {
  sentinel1: {
    name: 'FloodLens S1-UNet-6B',
    sensor: 'Sentinel-1 IW GRD (C-Band SAR)',
    inputShape: '128 × 128 × 2 (VV, VH)',
    blocks: 6,
    resolution: '10 m / px',
    architecture: '6-Block U-Net (SAR)',
  },
  sentinel2: {
    name: 'FloodLens S2-UNet-5B',
    sensor: 'Sentinel-2 L2A Multispectral',
    inputShape: '128 × 128 × 9 (B2–B12)',
    blocks: 5,
    resolution: '10 m / px',
    architecture: '5-Block U-Net (MSI)',
  },
} as const;

export const AOI_SCENARIOS: AoiScenario[] = [
  {
    id: 'assam-brahmaputra',
    name: 'Brahmaputra Corridor · Kaziranga–Bokakhat',
    shortName: 'Assam · Brahmaputra',
    region: 'Assam Valley',
    country: 'India',
    lat: 26.645,
    lon: 93.455,
    defaultZoom: 12.1,
    bearing: -18,
    defaultSensor: 'sentinel1',
    tileId: 'S1A_IW_GRDH_ASSAM_T1184.tif',
    severity: 'CRITICAL',
    eventSummary:
      'Severe SW monsoon braided-channel overflow across Kaziranga & Bokakhat alluvial plains; 94% cloud cover requires C-band SAR penetration.',
    seed: 17.3,
    riverBendFreq: 1.55,
    riverWidth: 0.24,
    baseSlope: 0.42,
    dangerStageM: 2.1,
    populationInTile: 48200,
    riverPath: [
      [93.36, 26.695],
      [93.405, 26.678],
      [93.455, 26.658],
      [93.505, 26.665],
      [93.555, 26.648],
    ],
    assets: [
      {
        id: 'asm-hosp-1',
        name: 'Kohora Civil Hospital',
        category: 'hospital',
        lon: 93.412,
        lat: 26.588,
        nx: -0.44,
        nz: -0.26,
        criticalDepthM: 0.65,
        populationServed: 18500,
        notes: 'Primary trauma & maternal ward; backup generator on ground floor.',
      },
      {
        id: 'asm-sub-1',
        name: 'Bokakhat 132kV Grid Substation',
        category: 'substation',
        lon: 93.492,
        lat: 26.632,
        nx: 0.26,
        nz: 0.14,
        criticalDepthM: 0.45,
        populationServed: 31000,
        notes: 'Feeds rural feeder lines & dewatering pump stations.',
      },
      {
        id: 'asm-brg-1',
        name: 'NH-715 Difaloo Bridge',
        category: 'bridge',
        lon: 93.452,
        lat: 26.656,
        nx: -0.04,
        nz: 0.02,
        criticalDepthM: 1.15,
        populationServed: 42000,
        notes: 'Sole east-west highway arterial for NDRF relief convoys.',
      },
      {
        id: 'asm-shl-1',
        name: 'Karbi Highland Relief Camp',
        category: 'shelter',
        lon: 93.532,
        lat: 26.578,
        nx: 0.68,
        nz: -0.58,
        criticalDepthM: 2.5,
        populationServed: 6400,
        notes: 'Elevated foothill terrace staging site; nominal above 6.8m datum.',
      },
      {
        id: 'asm-res-1',
        name: 'Numaligarh Riverbank Ward 4',
        category: 'residential',
        lon: 93.474,
        lat: 26.648,
        nx: -0.22,
        nz: 0.34,
        criticalDepthM: 0.35,
        populationServed: 9800,
        notes: 'Dense housing along southern embankment toe.',
      },
    ],
    timeline: [
      { label: 'T-24h', offsetHours: -24, phaseTitle: 'Pre-Surge Baseline', rainfallMmHr: 14, riverStageM: 1.15, dangerStageM: 2.1, soilSaturationPct: 68, cloudCoverPct: 82, windKmh: 24, waterLevelOffsetM: -1.1 },
      { label: 'T-06h', offsetHours: -6, phaseTitle: 'Upstream Tributary Swell', rainfallMmHr: 52, riverStageM: 1.92, dangerStageM: 2.1, soilSaturationPct: 88, cloudCoverPct: 91, windKmh: 38, waterLevelOffsetM: -0.35 },
      { label: 'T+00h', offsetHours: 0, phaseTitle: 'Embankment Overtopping', rainfallMmHr: 78, riverStageM: 2.74, dangerStageM: 2.1, soilSaturationPct: 97, cloudCoverPct: 96, windKmh: 46, waterLevelOffsetM: 0.45 },
      { label: 'T+12h', offsetHours: 12, phaseTitle: 'Sentinel-1A SAR Pass (Peak)', rainfallMmHr: 41, riverStageM: 3.18, dangerStageM: 2.1, soilSaturationPct: 99, cloudCoverPct: 94, windKmh: 31, waterLevelOffsetM: 0.92 },
      { label: 'T+24h', offsetHours: 24, phaseTitle: 'Slow Alluvial Drainage', rainfallMmHr: 16, riverStageM: 2.55, dangerStageM: 2.1, soilSaturationPct: 94, cloudCoverPct: 74, windKmh: 19, waterLevelOffsetM: 0.28 },
    ],
  },
  {
    id: 'chennai-adyar',
    name: 'Adyar & Velachery Basin · Chennai',
    shortName: 'Chennai · Adyar',
    region: 'Tamil Nadu Coast',
    country: 'India',
    lat: 13.0068,
    lon: 80.2206,
    defaultZoom: 12.6,
    bearing: 16,
    defaultSensor: 'sentinel1',
    tileId: 'S1B_IW_GRDH_CHENNAI_T0492.tif',
    severity: 'CRITICAL',
    eventSummary:
      'NE monsoon cyclonic cloudburst saturating Adyar river & Pallikaranai marshlands; high-density urban substation & hospital exposure.',
    seed: 42.9,
    riverBendFreq: 2.1,
    riverWidth: 0.19,
    baseSlope: 0.28,
    dangerStageM: 1.85,
    populationInTile: 124500,
    riverPath: [
      [80.158, 13.012],
      [80.192, 13.018],
      [80.221, 13.011],
      [80.252, 13.016],
      [80.278, 13.014],
    ],
    assets: [
      {
        id: 'chn-hosp-1',
        name: 'Saidapet Metro Medical Center',
        category: 'hospital',
        lon: 80.222,
        lat: 13.021,
        nx: -0.32,
        nz: -0.18,
        criticalDepthM: 0.55,
        populationServed: 54000,
        notes: 'ICU telemetry & oxygen manifold vulnerable to basement ingress.',
      },
      {
        id: 'chn-sub-1',
        name: 'Velachery 110kV GIS Substation',
        category: 'substation',
        lon: 80.219,
        lat: 12.982,
        nx: 0.18,
        nz: -0.12,
        criticalDepthM: 0.4,
        populationServed: 68000,
        notes: 'Critical urban switchgear; pre-emptive isolation recommended.',
      },
      {
        id: 'chn-brg-1',
        name: 'Maraimalai Adigal Causeway',
        category: 'bridge',
        lon: 80.224,
        lat: 13.013,
        nx: 0.02,
        nz: 0.08,
        criticalDepthM: 0.95,
        populationServed: 85000,
        notes: 'Major arterial crossing over Adyar channel.',
      },
      {
        id: 'chn-shl-1',
        name: 'IIT-M Elevated Shelter Hub',
        category: 'shelter',
        lon: 80.236,
        lat: 12.991,
        nx: 0.64,
        nz: 0.55,
        criticalDepthM: 2.4,
        populationServed: 14000,
        notes: 'High-ground campus shelter with ambulance staging apron.',
      },
      {
        id: 'chn-res-1',
        name: 'Pallikaranai Marsh Fringe',
        category: 'residential',
        lon: 80.208,
        lat: 12.968,
        nx: -0.15,
        nz: 0.32,
        criticalDepthM: 0.3,
        populationServed: 29400,
        notes: 'Low-lying wetland basin experiencing rapid sheet inundation.',
      },
    ],
    timeline: [
      { label: 'T-24h', offsetHours: -24, phaseTitle: 'Depression Landfall Watch', rainfallMmHr: 22, riverStageM: 0.9, dangerStageM: 1.85, soilSaturationPct: 72, cloudCoverPct: 86, windKmh: 48, waterLevelOffsetM: -0.95 },
      { label: 'T-06h', offsetHours: -6, phaseTitle: 'Extreme Urban Cloudburst', rainfallMmHr: 96, riverStageM: 1.75, dangerStageM: 1.85, soilSaturationPct: 95, cloudCoverPct: 98, windKmh: 74, waterLevelOffsetM: -0.1 },
      { label: 'T+00h', offsetHours: 0, phaseTitle: 'Chembarambakkam Release Surge', rainfallMmHr: 84, riverStageM: 2.62, dangerStageM: 1.85, soilSaturationPct: 100, cloudCoverPct: 95, windKmh: 62, waterLevelOffsetM: 0.72 },
      { label: 'T+12h', offsetHours: 12, phaseTitle: 'Peak Tidal Backwater Lock', rainfallMmHr: 38, riverStageM: 2.88, dangerStageM: 1.85, soilSaturationPct: 99, cloudCoverPct: 89, windKmh: 36, waterLevelOffsetM: 0.98 },
      { label: 'T+24h', offsetHours: 24, phaseTitle: 'Storm Drain Recession', rainfallMmHr: 9, riverStageM: 2.02, dangerStageM: 1.85, soilSaturationPct: 91, cloudCoverPct: 52, windKmh: 22, waterLevelOffsetM: 0.16 },
    ],
  },
  {
    id: 'wayanad-kerala',
    name: 'Chaliyar Gorge · Wayanad–Nilambur',
    shortName: 'Kerala · Wayanad',
    region: 'Western Ghats',
    country: 'India',
    lat: 11.482,
    lon: 76.192,
    defaultZoom: 12.2,
    bearing: 28,
    defaultSensor: 'sentinel1',
    tileId: 'S1A_IW_GRDH_KERALA_T0819.tif',
    severity: 'HIGH',
    eventSummary:
      'Steep Western Ghats valley flash flooding with debris-laden flow constriction; terrain slope drives rapid velocity surges.',
    seed: 91.4,
    riverBendFreq: 2.65,
    riverWidth: 0.16,
    baseSlope: 0.85,
    dangerStageM: 2.4,
    populationInTile: 27800,
    riverPath: [
      [76.142, 11.525],
      [76.168, 11.502],
      [76.194, 11.481],
      [76.224, 11.454],
      [76.256, 11.425],
    ],
    assets: [
      {
        id: 'ker-hosp-1',
        name: 'Meppadi Community Trauma Unit',
        category: 'hospital',
        lon: 76.136,
        lat: 11.552,
        nx: -0.52,
        nz: -0.44,
        criticalDepthM: 1.2,
        populationServed: 14500,
        notes: 'Ridge-side clinic; access road vulnerable to valley cutoffs.',
      },
      {
        id: 'ker-sub-1',
        name: 'Nilambur Valley 66kV Switchyard',
        category: 'substation',
        lon: 76.228,
        lat: 11.448,
        nx: 0.16,
        nz: 0.11,
        criticalDepthM: 0.5,
        populationServed: 19200,
        notes: 'Valley-floor transformer bay exposed to flash stage rise.',
      },
      {
        id: 'ker-brg-1',
        name: 'Chooralmala Steel Span Bridge',
        category: 'bridge',
        lon: 76.171,
        lat: 11.498,
        nx: -0.05,
        nz: -0.02,
        criticalDepthM: 0.9,
        populationServed: 22000,
        notes: 'High-scour abutment risk during peak discharge.',
      },
      {
        id: 'ker-shl-1',
        name: 'Kalpetta Ridge School Camp',
        category: 'shelter',
        lon: 76.104,
        lat: 11.608,
        nx: 0.72,
        nz: -0.62,
        criticalDepthM: 3.0,
        populationServed: 4800,
        notes: 'High-elevation masonry structure; helipad-adjacent.',
      },
      {
        id: 'ker-res-1',
        name: 'Mundakkai Bend Settlement',
        category: 'residential',
        lon: 76.185,
        lat: 11.488,
        nx: 0.11,
        nz: -0.21,
        criticalDepthM: 0.4,
        populationServed: 5400,
        notes: 'Alluvial fan cluster inside meander bend.',
      },
    ],
    timeline: [
      { label: 'T-24h', offsetHours: -24, phaseTitle: 'Orographic Moisture Buildup', rainfallMmHr: 28, riverStageM: 1.1, dangerStageM: 2.4, soilSaturationPct: 81, cloudCoverPct: 92, windKmh: 34, waterLevelOffsetM: -1.15 },
      { label: 'T-06h', offsetHours: -6, phaseTitle: 'Extreme Ghat Deluge', rainfallMmHr: 112, riverStageM: 2.35, dangerStageM: 2.4, soilSaturationPct: 98, cloudCoverPct: 99, windKmh: 58, waterLevelOffsetM: -0.08 },
      { label: 'T+00h', offsetHours: 0, phaseTitle: 'Flash Surge Wave', rainfallMmHr: 94, riverStageM: 3.42, dangerStageM: 2.4, soilSaturationPct: 100, cloudCoverPct: 97, windKmh: 49, waterLevelOffsetM: 0.88 },
      { label: 'T+12h', offsetHours: 12, phaseTitle: 'Sentinel-1 SAR Verification', rainfallMmHr: 42, riverStageM: 2.95, dangerStageM: 2.4, soilSaturationPct: 96, cloudCoverPct: 93, windKmh: 28, waterLevelOffsetM: 0.48 },
      { label: 'T+24h', offsetHours: 24, phaseTitle: 'Gorge Recessional Flow', rainfallMmHr: 12, riverStageM: 2.1, dangerStageM: 2.4, soilSaturationPct: 89, cloudCoverPct: 68, windKmh: 16, waterLevelOffsetM: -0.22 },
    ],
  },
  {
    id: 'patna-kosi-ganga',
    name: 'Ganga–Gandak Confluence · Patna–Hajipur',
    shortName: 'Bihar · Patna',
    region: 'Middle Gangetic Plain',
    country: 'India',
    lat: 25.635,
    lon: 85.182,
    defaultZoom: 12.1,
    bearing: -12,
    defaultSensor: 'sentinel1',
    tileId: 'S1A_IW_GRDH_BIHAR_T2107.tif',
    severity: 'CRITICAL',
    eventSummary:
      'Dual-river flood wave at the Ganga–Gandak confluence threatening diara riverine settlements and Mahatma Gandhi Setu approach corridors.',
    seed: 31.8,
    riverBendFreq: 1.35,
    riverWidth: 0.27,
    baseSlope: 0.24,
    dangerStageM: 2.2,
    populationInTile: 94000,
    riverPath: [
      [85.08, 25.642],
      [85.13, 25.636],
      [85.182, 25.634],
      [85.235, 25.622],
      [85.285, 25.608],
    ],
    assets: [
      {
        id: 'pat-hosp-1',
        name: 'PMCH Riverfront Emergency Wing',
        category: 'hospital',
        lon: 85.161,
        lat: 25.621,
        nx: -0.35,
        nz: 0.19,
        criticalDepthM: 0.7,
        populationServed: 62000,
        notes: 'Major tertiary care along Ashok Rajpath embankment.',
      },
      {
        id: 'pat-sub-1',
        name: 'Hajipur 132kV Diara Grid',
        category: 'substation',
        lon: 85.206,
        lat: 25.662,
        nx: 0.22,
        nz: -0.18,
        criticalDepthM: 0.45,
        populationServed: 41000,
        notes: 'Cross-river feeder yard exposed to Gandak backwater.',
      },
      {
        id: 'pat-brg-1',
        name: 'Mahatma Gandhi Setu Span',
        category: 'bridge',
        lon: 85.209,
        lat: 25.629,
        nx: 0.04,
        nz: 0.02,
        criticalDepthM: 1.3,
        populationServed: 90000,
        notes: 'Primary north-south lifeline linking Patna to North Bihar.',
      },
      {
        id: 'pat-shl-1',
        name: 'Kankarbagh High-Plinth Shelter',
        category: 'shelter',
        lon: 85.158,
        lat: 25.595,
        nx: -0.62,
        nz: 0.56,
        criticalDepthM: 2.3,
        populationServed: 12000,
        notes: 'Protected inland civic relief hub.',
      },
      {
        id: 'pat-res-1',
        name: 'Raghopur Diara Island Cluster',
        category: 'residential',
        lon: 85.242,
        lat: 25.616,
        nx: 0.16,
        nz: 0.28,
        criticalDepthM: 0.35,
        populationServed: 24500,
        notes: 'Mid-channel alluvial settlement cut off during peak surge.',
      },
    ],
    timeline: [
      { label: 'T-24h', offsetHours: -24, phaseTitle: 'Nepal Catchment Discharge', rainfallMmHr: 19, riverStageM: 1.4, dangerStageM: 2.2, soilSaturationPct: 76, cloudCoverPct: 78, windKmh: 22, waterLevelOffsetM: -0.95 },
      { label: 'T-06h', offsetHours: -6, phaseTitle: 'Gandak Tributary Confluence', rainfallMmHr: 58, riverStageM: 2.18, dangerStageM: 2.2, soilSaturationPct: 92, cloudCoverPct: 88, windKmh: 31, waterLevelOffsetM: -0.1 },
      { label: 'T+00h', offsetHours: 0, phaseTitle: 'Diara Plain Submergence', rainfallMmHr: 64, riverStageM: 2.94, dangerStageM: 2.2, soilSaturationPct: 98, cloudCoverPct: 91, windKmh: 29, waterLevelOffsetM: 0.65 },
      { label: 'T+12h', offsetHours: 12, phaseTitle: 'Sentinel-1 Peak Extent', rainfallMmHr: 29, riverStageM: 3.12, dangerStageM: 2.2, soilSaturationPct: 99, cloudCoverPct: 84, windKmh: 21, waterLevelOffsetM: 0.85 },
      { label: 'T+24h', offsetHours: 24, phaseTitle: 'Sustained High Water', rainfallMmHr: 12, riverStageM: 2.71, dangerStageM: 2.2, soilSaturationPct: 95, cloudCoverPct: 60, windKmh: 15, waterLevelOffsetM: 0.42 },
    ],
  },
  {
    id: 'mumbai-mithi',
    name: 'Mithi River & Kurla Basin · Mumbai',
    shortName: 'Mumbai · Mithi',
    region: 'Konkan Coast',
    country: 'India',
    lat: 19.072,
    lon: 72.878,
    defaultZoom: 12.8,
    bearing: -22,
    defaultSensor: 'sentinel1',
    tileId: 'S1B_IW_GRDH_MUMBAI_T0331.tif',
    severity: 'HIGH',
    eventSummary:
      'High-tide spring lock coinciding with extreme Konkan rainfall (>100 mm/h) across Mithi canal, BKC, and Kurla low-lying rail corridors.',
    seed: 55.2,
    riverBendFreq: 1.9,
    riverWidth: 0.18,
    baseSlope: 0.31,
    dangerStageM: 1.9,
    populationInTile: 162000,
    riverPath: [
      [72.898, 19.108],
      [72.885, 19.088],
      [72.876, 19.071],
      [72.862, 19.056],
      [72.846, 19.044],
    ],
    assets: [
      {
        id: 'bom-hosp-1',
        name: 'Sion LTMG Trauma Hospital',
        category: 'hospital',
        lon: 72.860,
        lat: 19.042,
        nx: -0.34,
        nz: 0.28,
        criticalDepthM: 0.55,
        populationServed: 74000,
        notes: 'Emergency casualty ward near Mahim creek outfall.',
      },
      {
        id: 'bom-sub-1',
        name: 'Kurla West 110kV Traction Sub',
        category: 'substation',
        lon: 72.878,
        lat: 19.072,
        nx: 0.14,
        nz: -0.1,
        criticalDepthM: 0.4,
        populationServed: 82000,
        notes: 'Powers Central Railway suburban track signaling.',
      },
      {
        id: 'bom-brg-1',
        name: 'BKC Vakola Mithi Crossing',
        category: 'bridge',
        lon: 72.869,
        lat: 19.064,
        nx: -0.04,
        nz: 0.04,
        criticalDepthM: 0.9,
        populationServed: 96000,
        notes: 'Critical east-west express link across Mithi estuary.',
      },
      {
        id: 'bom-shl-1',
        name: 'Powai Highland Relief Center',
        category: 'shelter',
        lon: 72.909,
        lat: 19.118,
        nx: 0.65,
        nz: -0.56,
        criticalDepthM: 2.8,
        populationServed: 18000,
        notes: 'Elevated upland staging site near Vihar ridge.',
      },
      {
        id: 'bom-res-1',
        name: 'Bail Bazar Kurla Basin',
        category: 'residential',
        lon: 72.884,
        lat: 19.081,
        nx: 0.18,
        nz: 0.24,
        criticalDepthM: 0.3,
        populationServed: 41000,
        notes: 'High-density urban basin adjacent to airport culvert.',
      },
    ],
    timeline: [
      { label: 'T-24h', offsetHours: -24, phaseTitle: 'Active Monsoon Trough', rainfallMmHr: 32, riverStageM: 1.0, dangerStageM: 1.9, soilSaturationPct: 78, cloudCoverPct: 89, windKmh: 42, waterLevelOffsetM: -0.9 },
      { label: 'T-06h', offsetHours: -6, phaseTitle: 'Red Alert Cloudburst', rainfallMmHr: 108, riverStageM: 1.85, dangerStageM: 1.9, soilSaturationPct: 97, cloudCoverPct: 99, windKmh: 64, waterLevelOffsetM: -0.05 },
      { label: 'T+00h', offsetHours: 0, phaseTitle: '4.8m High-Tide Outfall Lock', rainfallMmHr: 92, riverStageM: 2.75, dangerStageM: 1.9, soilSaturationPct: 100, cloudCoverPct: 96, windKmh: 55, waterLevelOffsetM: 0.82 },
      { label: 'T+12h', offsetHours: 12, phaseTitle: 'SAR Flood Extent Capture', rainfallMmHr: 36, riverStageM: 2.42, dangerStageM: 1.9, soilSaturationPct: 96, cloudCoverPct: 88, windKmh: 33, waterLevelOffsetM: 0.48 },
      { label: 'T+24h', offsetHours: 24, phaseTitle: 'Ebb Tide Drainage', rainfallMmHr: 14, riverStageM: 1.68, dangerStageM: 1.9, soilSaturationPct: 88, cloudCoverPct: 62, windKmh: 20, waterLevelOffsetM: -0.25 },
    ],
  },
  {
    id: 'srinagar-jhelum',
    name: 'Jhelum Floodplain · Srinagar',
    shortName: 'J&K · Srinagar',
    region: 'Kashmir Valley',
    country: 'India',
    lat: 34.078,
    lon: 74.812,
    defaultZoom: 12.2,
    bearing: 12,
    defaultSensor: 'sentinel2',
    tileId: 'S2A_MSIL2A_JHELUM_T43SDT.tif',
    severity: 'ELEVATED',
    eventSummary:
      'Glacial-monsoon Jhelum channel swell monitored with Sentinel-2 9-band L2A multispectral U-Net model during clear post-storm window.',
    seed: 78.5,
    riverBendFreq: 2.3,
    riverWidth: 0.2,
    baseSlope: 0.55,
    dangerStageM: 2.3,
    populationInTile: 52000,
    riverPath: [
      [74.848, 34.042],
      [74.828, 34.062],
      [74.811, 34.078],
      [74.792, 34.095],
      [74.768, 34.112],
    ],
    assets: [
      {
        id: 'srg-hosp-1',
        name: 'SMHS Valley Referral Hospital',
        category: 'hospital',
        lon: 74.798,
        lat: 34.084,
        nx: -0.36,
        nz: -0.22,
        criticalDepthM: 0.75,
        populationServed: 36000,
        notes: 'Critical regional hospital near Karan Nagar.',
      },
      {
        id: 'srg-sub-1',
        name: 'Rajbagh 66kV Receiving Station',
        category: 'substation',
        lon: 74.818,
        lat: 34.068,
        nx: 0.18,
        nz: 0.15,
        criticalDepthM: 0.45,
        populationServed: 29000,
        notes: 'Low-lying bend substation protected by temporary bund.',
      },
      {
        id: 'srg-brg-1',
        name: 'Zero Bridge Jhelum Span',
        category: 'bridge',
        lon: 74.815,
        lat: 34.074,
        nx: 0.02,
        nz: 0.02,
        criticalDepthM: 1.25,
        populationServed: 44000,
        notes: 'Key urban crossing linking Rajbagh and Residency Road.',
      },
      {
        id: 'srg-shl-1',
        name: 'Zabarwan Foothill Relief Hub',
        category: 'shelter',
        lon: 74.856,
        lat: 34.092,
        nx: 0.66,
        nz: -0.54,
        criticalDepthM: 2.6,
        populationServed: 8500,
        notes: 'High-terrace assembly zone overlooking Dal Lake.',
      },
      {
        id: 'srg-res-1',
        name: 'Kursoo Rajbagh Meander',
        category: 'residential',
        lon: 74.824,
        lat: 34.063,
        nx: -0.18,
        nz: 0.28,
        criticalDepthM: 0.4,
        populationServed: 14200,
        notes: 'Inner-meander urban ward susceptible to bund seepage.',
      },
    ],
    timeline: [
      { label: 'T-24h', offsetHours: -24, phaseTitle: 'Pir Panjal Snowmelt Surge', rainfallMmHr: 16, riverStageM: 1.25, dangerStageM: 2.3, soilSaturationPct: 71, cloudCoverPct: 68, windKmh: 18, waterLevelOffsetM: -0.95 },
      { label: 'T-06h', offsetHours: -6, phaseTitle: 'Ram Munshi Bagh Swell', rainfallMmHr: 48, riverStageM: 2.08, dangerStageM: 2.3, soilSaturationPct: 87, cloudCoverPct: 74, windKmh: 26, waterLevelOffsetM: -0.2 },
      { label: 'T+00h', offsetHours: 0, phaseTitle: 'Spill-Channel Breach', rainfallMmHr: 42, riverStageM: 2.68, dangerStageM: 2.3, soilSaturationPct: 94, cloudCoverPct: 45, windKmh: 21, waterLevelOffsetM: 0.42 },
      { label: 'T+12h', offsetHours: 12, phaseTitle: 'Sentinel-2 Clear-Sky Pass', rainfallMmHr: 6, riverStageM: 2.48, dangerStageM: 2.3, soilSaturationPct: 91, cloudCoverPct: 12, windKmh: 14, waterLevelOffsetM: 0.24 },
      { label: 'T+24h', offsetHours: 24, phaseTitle: 'Basin Stabilization', rainfallMmHr: 3, riverStageM: 1.96, dangerStageM: 2.3, soilSaturationPct: 84, cloudCoverPct: 10, windKmh: 11, waterLevelOffsetM: -0.28 },
    ],
  },
];

function pseudoNoise(x: number, y: number, seed: number): number {
  const n1 = Math.sin(x * 3.1 + seed) * Math.cos(y * 2.7 - seed * 0.6);
  const n2 = 0.5 * Math.sin(x * 6.8 - y * 5.2 + seed * 1.3);
  const n3 = 0.25 * Math.cos(x * 13.4 + y * 11.9 - seed * 2.1);
  return (n1 + n2 + n3) / 1.75;
}

export function generateScenarioGrid(
  scenario: AoiScenario,
  waterLevelOffsetM: number,
  size = 64
): GeneratedGrid {
  const total = size * size;
  const dem = new Float32Array(total);
  const s1Backscatter = new Float32Array(total);
  const s2Rgb = new Uint8Array(total * 3);
  const baseProb = new Float32Array(total);
  const groundTruth = new Uint8Array(total);

  const effectiveWaterSurfaceM = 3.2 + waterLevelOffsetM;

  for (let row = 0; row < size; row++) {
    const nz = (row / (size - 1)) * 2 - 1;
    for (let col = 0; col < size; col++) {
      const nx = (col / (size - 1)) * 2 - 1;
      const idx = row * size + col;

      const riverCenter =
        0.28 * Math.sin(nz * scenario.riverBendFreq * Math.PI * 0.65 + scenario.seed * 0.1) +
        0.14 * nz;
      const distRiver = Math.abs(nx - riverCenter);
      const tribCenter = -0.35 + nz * 0.55;
      const distTrib = nz < 0.1 ? Math.abs(nx - tribCenter) : 99;

      const channelFactor = Math.exp(-Math.pow(distRiver / scenario.riverWidth, 2));
      const tribFactor = Math.exp(-Math.pow(distTrib / (scenario.riverWidth * 0.65), 2));

      const ridgeProfile = Math.pow(Math.abs(nx - riverCenter), 1.32) * (10.5 * scenario.baseSlope + 4.2);
      const hillNoise = (pseudoNoise(nx * 2.2, nz * 2.2, scenario.seed) + 1) * (2.6 * scenario.baseSlope + 1.1);
      const floodplainFlatness = Math.max(0, 1 - channelFactor * 1.15 - tribFactor * 0.65);

      let elev =
        1.15 +
        ridgeProfile * floodplainFlatness +
        hillNoise * (0.35 + 0.65 * floodplainFlatness) -
        channelFactor * 1.4 -
        tribFactor * 0.7;

      for (const asset of scenario.assets) {
        if (asset.category === 'shelter') {
          const d = Math.hypot(nx - asset.nx, nz - asset.nz);
          if (d < 0.25) elev += (0.25 - d) * 14;
        }
      }

      elev = Math.max(0.2, elev);
      dem[idx] = elev;

      const depth = effectiveWaterSurfaceM - elev;
      const microUncertainty = pseudoNoise(nx * 9.5, nz * 9.5, scenario.seed + 5.1) * 0.16;

      const isGtWater = depth + microUncertainty * 0.35 > 0.04 ? 1 : 0;
      groundTruth[idx] = isGtWater;

      const logit = (depth + microUncertainty * 0.65) * 2.85;
      const prob = 1 / (1 + Math.exp(-logit));
      baseProb[idx] = Math.min(0.995, Math.max(0.005, prob));

      const speckle = pseudoNoise(nx * 22, nz * 22, scenario.seed + 11.7) * 0.11;
      const landBackscatter = 0.45 + Math.min(0.42, (elev / 16) * 0.42) + speckle;
      const sarVal = isGtWater
        ? Math.max(0.04, 0.14 + speckle * 0.45)
        : Math.min(0.98, Math.max(0.24, landBackscatter));
      s1Backscatter[idx] = sarVal;

      const p3 = idx * 3;
      if (prob > 0.52) {
        const deep = Math.min(1, Math.max(0, depth / 2.5));
        s2Rgb[p3] = Math.round(44 - deep * 24 + speckle * 25);
        s2Rgb[p3 + 1] = Math.round(88 - deep * 26 + speckle * 25);
        s2Rgb[p3 + 2] = Math.round(108 + deep * 34 + speckle * 25);
      } else {
        const veg = Math.max(0, Math.min(1, 0.45 + pseudoNoise(nx * 4.2, nz * 4.2, scenario.seed + 2.2) * 0.4));
        const urban = Math.abs(nx - riverCenter) < 0.45 && elev > effectiveWaterSurfaceM ? 0.25 : 0;
        s2Rgb[p3] = Math.round(58 + urban * 85 + (1 - veg) * 38 + speckle * 30);
        s2Rgb[p3 + 1] = Math.round(92 + veg * 52 + urban * 40 + speckle * 30);
        s2Rgb[p3 + 2] = Math.round(54 + urban * 65 + speckle * 22);
      }
    }
  }

  return { size, dem, s1Backscatter, s2Rgb, baseProb, groundTruth };
}

export function computeSegmentationMetrics(
  grid: GeneratedGrid,
  threshold: number,
  overrideProbGrid?: number[][] | null
): SegmentationMetrics {
  const { size, baseProb, groundTruth } = grid;
  const totalPixels = size * size;
  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;
  let waterPixels = 0;
  const histogram = new Array<number>(10).fill(0);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      const p = overrideProbGrid ? overrideProbGrid[r]?.[c] ?? baseProb[idx] : baseProb[idx];
      const pred = p >= threshold ? 1 : 0;
      const gt = groundTruth[idx];

      if (pred === 1) waterPixels++;
      if (pred === 1 && gt === 1) tp++;
      else if (pred === 0 && gt === 0) tn++;
      else if (pred === 1 && gt === 0) fp++;
      else fn++;

      const bin = Math.min(9, Math.max(0, Math.floor(p * 10)));
      histogram[bin]++;
    }
  }

  const precision = tp + fp > 0 ? tp / (tp + fp) : 1;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 1;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const iou = tp + fp + fn > 0 ? tp / (tp + fp + fn) : 1;
  const areaScaleKm2 = 16.384 / totalPixels;

  return {
    f1,
    iou,
    precision,
    recall,
    tp,
    tn,
    fp,
    fn,
    waterPixels,
    totalPixels,
    waterPct: (waterPixels / totalPixels) * 100,
    inundatedAreaKm2: waterPixels * areaScaleKm2,
    histogram,
  };
}

export function evaluateAssets(
  scenario: AoiScenario,
  grid: GeneratedGrid,
  waterLevelOffsetM: number,
  rainfallMmHr: number
): EvaluatedAsset[] {
  const effectiveWaterSurfaceM = 3.2 + waterLevelOffsetM;
  const { size, dem, baseProb } = grid;

  return scenario.assets
    .map((asset) => {
      const col = Math.min(size - 1, Math.max(0, Math.round(((asset.nx + 1) / 2) * (size - 1))));
      const row = Math.min(size - 1, Math.max(0, Math.round(((asset.nz + 1) / 2) * (size - 1))));
      const idx = row * size + col;

      const terrainElevationM = dem[idx];
      const waterDepthM = Math.max(0, effectiveWaterSurfaceM - terrainElevationM);
      const unetProb = baseProb[idx];

      const depthRatio = waterDepthM / Math.max(0.25, asset.criticalDepthM);
      const rainFactor = Math.min(1, rainfallMmHr / 100) * 18;
      const rawScore = unetProb * 44 + Math.min(1.4, depthRatio) * 38 + rainFactor;
      const riskScore = Math.min(99, Math.max(4, Math.round(rawScore)));

      let status: EvaluatedAsset['status'] = 'NOMINAL';
      if (waterDepthM >= asset.criticalDepthM || riskScore >= 72) {
        status = 'CRITICAL';
      } else if (waterDepthM > 0.08 || unetProb >= 0.42 || riskScore >= 46) {
        status = 'WARNING';
      }

      return {
        ...asset,
        terrainElevationM,
        waterDepthM,
        unetProb,
        riskScore,
        status,
      };
    })
    .sort((a, b) => b.riskScore - a.riskScore);
}

/**
 * Generates smooth concentric flood inundation GeoJSON polygons anchored
 * around the scenario's real [lon, lat] riverPath so MapLibre renders real
 * geographic flood zones & 3D extruded water columns over actual rivers/roads.
 */
export interface FloodFeatureCollection {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    properties: { tier: string; prob: number; depthM: number; heightM: number };
    geometry: { type: 'Polygon'; coordinates: [number, number][][] };
  }[];
}

export function buildFloodGeoJson(
  scenario: AoiScenario,
  waterLevelOffsetM: number,
  threshold: number
): FloodFeatureCollection {
  const path = scenario.riverPath;
  const surgeFactor = Math.max(0.35, 1.0 + waterLevelOffsetM * 0.45 + (0.5 - threshold) * 0.6);

  const buildBufferedCorridor = (halfWidthDeg: number): [number, number][] => {
    const upper: [number, number][] = [];
    const lower: [number, number][] = [];
    for (let i = 0; i < path.length; i++) {
      const [lon, lat] = path[i];
      const prev = path[Math.max(0, i - 1)];
      const next = path[Math.min(path.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dy = next[1] - prev[1];
      const len = Math.hypot(dx, dy) || 1;
      // Normal perpendicular to river segment
      const nx = -dy / len;
      const ny = dx / len;
      const wobble = 1 + 0.22 * Math.sin(i * 1.7 + scenario.seed);
      const w = halfWidthDeg * wobble;
      upper.push([lon + nx * w, lat + ny * w]);
      lower.unshift([lon - nx * w, lat - ny * w]);
    }
    const ring = [...upper, ...lower, upper[0]];
    return ring;
  };

  const outerWidth = 0.022 * surgeFactor;
  const midWidth = 0.013 * surgeFactor;
  const coreWidth = 0.006 * Math.max(0.7, surgeFactor * 0.85);

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { tier: 'outer', prob: 0.45, depthM: 0.6 * surgeFactor, heightM: 120 * surgeFactor },
        geometry: { type: 'Polygon', coordinates: [buildBufferedCorridor(outerWidth)] },
      },
      {
        type: 'Feature',
        properties: { tier: 'mid', prob: 0.72, depthM: 1.5 * surgeFactor, heightM: 220 * surgeFactor },
        geometry: { type: 'Polygon', coordinates: [buildBufferedCorridor(midWidth)] },
      },
      {
        type: 'Feature',
        properties: { tier: 'core', prob: 0.94, depthM: 2.8 * surgeFactor, heightM: 340 * surgeFactor },
        geometry: { type: 'Polygon', coordinates: [buildBufferedCorridor(coreWidth)] },
      },
    ],
  };
}
