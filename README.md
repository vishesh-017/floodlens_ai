<div align="center">

# FLOODLENS AI
### Multimodal Flood Intelligence, Live Earth-Observation & Early Warning Platform

[![Frontend](https://img.shields.io/badge/Frontend-React%2019%20%C2%B7%20TypeScript%20%C2%B7%20Vite-0EA5E9?style=flat-square&logo=react&logoColor=white)](./frontend)
[![3D Mapping](https://img.shields.io/badge/Geospatial-MapLibre%20GL%20%C2%B7%20Three.js%20%C2%B7%20GLSL-38BDF8?style=flat-square)](#3d-geospatial--hydro-terrain-engine)
[![Backend](https://img.shields.io/badge/Backend-FastAPI%20%C2%B7%20Rasterio%20%C2%B7%20SciPy-22B573?style=flat-square&logo=fastapi&logoColor=white)](./backend)
[![Live EO](https://img.shields.io/badge/Live%20EO-Sentinel--1%2F2%20COG%20%C2%B7%20GloFAS%20%C2%B7%20Open--Meteo-E59A2B?style=flat-square)](#live-earth-observation-pipeline)

**FloodLens AI** transforms multi-sensor satellite imagery (`Sentinel-1 SAR` and `Sentinel-2 L2A Multispectral`), digital elevation models (`DEM`), and live hydro-meteorological telemetry into pixel-level flood inundation masks, 3D terrain visualizations, critical infrastructure risk scores, and actionable emergency responder briefs.

</div>

---

## Table of Contents

- [Why FloodLens AI?](#why-floodlens-ai)
- [Core Capabilities](#core-capabilities)
- [Monitored Indian Flood Basins](#monitored-indian-flood-basins)
- [System Architecture](#system-architecture)
- [Live Earth-Observation Pipeline](#live-earth-observation-pipeline)
- [3D Geospatial & Hydro-Terrain Engine](#3d-geospatial--hydro-terrain-engine)
- [Repository Structure](#repository-structure)
- [Quick Start](#quick-start)
- [API Reference](#api-reference)
- [Technology Stack](#technology-stack)

---

## Why FloodLens AI?

During severe monsoons and cyclonic cloudbursts, optical satellites are frequently occluded by dense cloud cover, while static flood maps fail to capture rapidly evolving river stages or tell emergency teams *which* hospitals, power substations, and bridges are about to breach.

**FloodLens AI** solves this by uniting three layers in one real-time operational workstation:

1. **Multi-Sensor Satellite Intelligence**: Supports C-band Synthetic Aperture Radar (`Sentinel-1 IW VV+VH`, cloud-penetrating) and 9-band multispectral (`Sentinel-2 L2A`) water probability segmentation at `10 m/px` resolution.
2. **Live Satellite & Hydro-Met Fusion**: Streams real `128 × 128` GeoTIFF patches from **AWS Earth Search STAC** and fuses them with live **Open-Meteo** precipitation/soil-moisture and **Copernicus GloFAS** river discharge.
3. **Decision-Ready Emergency Triage**: Maps segmented flood extent directly onto 3D terrain and real-world infrastructure coordinates to prioritize dispatches and export CAP-ready triage briefs.

---

## Core Capabilities

| Module | What It Does | Key Components |
| :--- | :--- | :--- |
| **3D India Command Map** | Starts with a 3D national view of India and smoothly flies (`flyTo`) down to river/street level on pinpoint click, with basemap switching (`Satellite`, `Dark Ops`, `Streets`), 3D DEM relief, and extruded flood corridors. | [`IndiaFloodMap3D.tsx`](./frontend/src/components/IndiaFloodMap3D.tsx) |
| **Click-Anywhere Live EO Predict** | Toggle `CLICK MAP TO PREDICT LIVE` and click any coordinate across India to stream real Sentinel-2 bands, live weather, and GloFAS river discharge for immediate surface-water prediction. | [`RightIntelDrawer.tsx`](./frontend/src/components/RightIntelDrawer.tsx), [`flood_engine.py`](./backend/flood_engine.py) |
| **3D DEM Hydro-Mesh** | Interactive Three.js WebGL terrain mesh with custom GLSL Gerstner wave & shoreline foam shader, 3D infrastructure structures with pulsing breach rings, precipitation particles, and an orbiting Sentinel SAR swath. | [`FloodViewport3D.tsx`](./frontend/src/components/FloodViewport3D.tsx) |
| **2D Tile Swipe Comparator** | Interactive split-screen raster comparator contrasting raw Sentinel input against `U-Net Probability`, `Binary Flood Mask`, and `Contingency (TP/FP/FN)` views with a live pixel inspector. | [`TileComparator2D.tsx`](./frontend/src/components/TileComparator2D.tsx) |
| **Custom Tile Inference Lab** | Upload `.tif`, `.tiff`, `.png`, or `.jpg` satellite imagery via `POST /api/infer` to compute water probability heatmaps, binary masks, inundated area (`km²`), and project results onto the 3D/2D views. | [`flood_engine.py`](./backend/flood_engine.py) |
| **Multimodal Risk & Triage Brief** | Scores hospitals, substations, bridges, relief shelters, and riverbank wards by flood depth vs. structural thresholds; generates copyable & GeoJSON-exportable responder directives. | [`aoiScenarios.ts`](./frontend/src/data/aoiScenarios.ts), [`RightIntelDrawer.tsx`](./frontend/src/components/RightIntelDrawer.tsx) |
| **48-Hour Surge Progression** | Play/pause timeline scrubber (`T-24h` → `T+24h`) animating rainfall intensity, river stage vs. danger level, soil saturation, and dynamic flood extent. | [`TimelineScrubber.tsx`](./frontend/src/components/TimelineScrubber.tsx) |

---

## Monitored Indian Flood Basins

FloodLens AI comes pre-configured with six high-priority Indian hydrological corridors featuring real basin coordinates, river centerlines, and critical infrastructure nodes:

| Basin ID | Corridor & Region | Coordinates | Default Sensor | Focus Hazard |
| :--- | :--- | :--- | :--- | :--- |
| `assam-brahmaputra` | **Brahmaputra Corridor · Kaziranga–Bokakhat** (Assam) | `26.6450°N, 93.4550°E` | `Sentinel-1 SAR` | Monsoon braided-channel overtopping under heavy cloud cover |
| `chennai-adyar` | **Adyar & Velachery Basin · Chennai** (Tamil Nadu) | `13.0068°N, 80.2206°E` | `Sentinel-1 SAR` | Cyclonic urban cloudburst & tidal backwater lock |
| `wayanad-kerala` | **Chaliyar Gorge · Wayanad–Nilambur** (Kerala) | `11.4820°N, 76.1920°E` | `Sentinel-1 SAR` | Steep Western Ghats orographic flash surge |
| `patna-kosi-ganga` | **Ganga–Gandak Confluence · Patna–Hajipur** (Bihar) | `25.6350°N, 85.1820°E` | `Sentinel-1 SAR` | Dual-river flood wave & riverine island submergence |
| `mumbai-mithi` | **Mithi River & Kurla Basin · Mumbai** (Maharashtra) | `19.0720°N, 72.8780°E` | `Sentinel-1 SAR` | High-tide outfall lock with extreme coastal rainfall |
| `srinagar-jhelum` | **Jhelum Floodplain · Srinagar** (J&K) | `34.0780°N, 74.8120°E` | `Sentinel-2 MSI` | Snowmelt-monsoon channel swell & meander bund seepage |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Sources["Earth Observation & Hydro-Met Feeds"]
        STAC["AWS Earth Search STAC<br/>(Sentinel-2 L2A & Sentinel-1 GRD)"]
        MET["Open-Meteo Weather API<br/>(Rain, Cloud, Wind, Soil Moisture)"]
        GLOFAS["Copernicus GloFAS API<br/>(River Discharge m³/s)"]
        UPLOAD["User GeoTIFF / Raster Upload<br/>(.tif / .png / .jpg)"]
    end

    subgraph Backend["FastAPI Geospatial Engine (backend/)"]
        COG["Windowed HTTP COG Reader<br/>(Rasterio 128×128 @ 10m)"]
        SEG["Water Probability & U-Net Pipeline<br/>(FloodLens S1-6B / S2-5B)"]
        RISK["Multimodal Risk Scorer<br/>(Water % + Rain + Soil + Discharge)"]
    end

    subgraph Frontend["Command Workstation (frontend/)"]
        MAP["3D India-to-Region Map<br/>(MapLibre GL + Terrarium DEM)"]
        MESH["3D Hydro-Terrain Mesh<br/>(Three.js + GLSL Water Shader)"]
        SWIPE["2D Tile Swipe & Pixel Inspector"]
        INTEL["Intel Workbench<br/>(Live EO · U-Net · Risk · Brief)"]
    end

    STAC --> COG --> SEG
    UPLOAD --> SEG
    MET --> RISK
    GLOFAS --> RISK
    SEG --> RISK
    SEG --> SWIPE
    SEG --> MESH
    RISK --> INTEL
    RISK --> MAP
```

---

## Live Earth-Observation Pipeline

When `FETCH LIVE DATA & PREDICT` (or map click-to-predict) is triggered for any `(lat, lon)`, the backend executes three parallel queries and fuses the outputs in real time:

```mermaid
sequenceDiagram
    participant UI as React Workstation
    participant API as FastAPI (/api/live/predict)
    participant STAC as AWS Earth Search STAC
    participant S3 as Sentinel-2 L2A S3 COGs
    participant HYDRO as Open-Meteo & GloFAS

    UI->>API: POST { lat, lon, threshold }
    par Parallel Data Retrieval
        API->>STAC: Search cloud < 35% Sentinel-2 & latest Sentinel-1
        STAC-->>API: Scene IDs & Cloud-Optimized GeoTIFF URLs
        API->>HYDRO: Fetch live rain, soil moisture & 10-day discharge
        HYDRO-->>API: Weather telemetry & GloFAS m³/s series
    end
    API->>S3: HTTP Range-Read 128×128 @ 10m (Visual RGB + B08 NIR)
    S3-->>API: Georeferenced pixel arrays
    API->>API: Compute NDWI + specular water probability & risk score
    API-->>UI: Previews (RGB, NIR-R-G, P(water), Mask) + 64×64 grid + GloFAS chart
```

---

## 3D Geospatial & Hydro-Terrain Engine

- **National-to-Local 3D Map (`IndiaFloodMap3D.tsx`)**:
  - Uses MapLibre GL JS with bundled Web Worker ([`maplibre-gl-worker.mjs`](./frontend/public/maplibre-gl-worker.mjs)) for zero-config Vite dev and production builds.
  - Combines **Esri World Imagery**, **Esri Dark Gray Canvas**, and **OpenStreetMap** basemaps with **Mapzen Terrarium 3D DEM** terrain tiles and animated SAR swath scanning overlays.
- **GLSL Flood Water Shader (`FloodViewport3D.tsx`)**:
  - Displaces a `64 × 64` DEM terrain mesh with live `Z`-exaggeration, rendering a custom GLSL water surface with multi-frequency ripples, depth-dependent color absorption, and shoreline contour highlights.

---

## Repository Structure

```text
floodlens_ai/
├── backend/
│   ├── flood_engine.py          # COG streaming, Open-Meteo/GloFAS fusion & tile segmentation
│   ├── main.py                  # FastAPI endpoints (/api/health, /api/live/predict, /api/infer, /api/pipeline/run)
│   └── requirements.txt         # Python dependencies
├── frontend/
│   ├── public/
│   │   └── maplibre-gl-worker.mjs
│   ├── src/
│   │   ├── components/
│   │   │   ├── FloodViewport3D.tsx     # Three.js 3D DEM + GLSL water shader + orbital satellite
│   │   │   ├── IndiaFloodMap3D.tsx     # MapLibre 3D India overview, fly-to & click-to-predict
│   │   │   ├── LeftLayerRail.tsx       # Sensor, overlay layer, threshold & surge controls
│   │   │   ├── RightIntelDrawer.tsx    # Live EO, U-Net Lab, Risk Fusion, Responder & AWS tabs
│   │   │   ├── TileComparator2D.tsx    # Split-screen satellite vs. segmentation swipe inspector
│   │   │   └── TimelineScrubber.tsx    # 48-hour flood progression timeline bar
│   │   ├── data/
│   │   │   └── aoiScenarios.ts         # Basin coordinates, DEM synthesis & GeoJSON builders
│   │   ├── types/
│   │   │   └── flood.ts                # Shared TypeScript interfaces
│   │   ├── App.tsx                     # Top mission-control shell & shared state
│   │   ├── index.css                   # Dark EO typography & custom scrollbar/MapLibre styles
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts                  # Vite + Tailwind CSS + /api proxy to :8000
├── .gitignore
└── README.md
```

---

## Quick Start

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**

### 1. Start the Backend API Server

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

The FastAPI server starts on `http://127.0.0.1:8000` (interactive OpenAPI docs at `http://127.0.0.1:8000/docs`).

### 2. Start the Frontend Workstation

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

### 3. Production Frontend Build

```bash
cd frontend
npm run build
```

---

## API Reference

### `GET /api/health`
Returns service readiness and registered model specifications (`FloodLens S1-UNet-6B` and `FloodLens S2-UNet-5B`).

### `POST /api/live/predict`
Fetches live Open-Meteo weather, Copernicus GloFAS discharge, and streams a `128 × 128` (`10 m`) patch from the latest cloud-filtered Sentinel-2 L2A COG on AWS Earth Search.

```json
{
  "lat": 26.645,
  "lon": 93.455,
  "threshold": 0.5
}
```

### `POST /api/infer`
Accepts `multipart/form-data` (`file`, `sensor`, `threshold`) for multi-band GeoTIFF (`.tif`/`.tiff`) or RGB raster (`.png`/`.jpg`) water probability segmentation.

### `POST /api/pipeline/run`
Executes a structured cloud-pipeline telemetry trace for a selected AOI, sensor, threshold, and surge stage.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, MapLibre GL JS, Three.js, Lucide React
- **Backend**: Python, FastAPI, Uvicorn, Rasterio, NumPy, SciPy, Pillow, Requests
- **Live Data Sources**: AWS Earth Search STAC (`sentinel-2-l2a`, `sentinel-1-grd`), Open-Meteo Forecast API, Copernicus GloFAS Flood API, Mapzen Terrarium DEM
