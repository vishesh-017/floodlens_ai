import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type {
  AoiScenario,
  CameraPresetId,
  EvaluatedAsset,
  GeneratedGrid,
  LayerMode,
  SensorType,
} from '../types/flood';
import { Crosshair, Compass, RotateCcw } from 'lucide-react';

interface FloodViewport3DProps {
  scenario: AoiScenario;
  grid: GeneratedGrid;
  assets: EvaluatedAsset[];
  layerMode: LayerMode;
  sensor: SensorType;
  threshold: number;
  waterLevelOffsetM: number;
  terrainExaggeration: number;
  showSatellitePass: boolean;
  showBuildings: boolean;
  showRain: boolean;
  rainfallMmHr: number;
  cameraPreset: CameraPresetId;
  cameraPresetTrigger: number;
  focusAsset: EvaluatedAsset | null;
  focusAssetTrigger: number;
  selectedAssetId: string | null;
  onSelectAsset: (assetId: string | null) => void;
  overrideProbGrid?: number[][] | null;
}

interface HoverTelemetry {
  x: number;
  y: number;
  lat: number;
  lon: number;
  elevationM: number;
  waterDepthM: number;
  prob: number;
  sarDb: number;
  assetName?: string;
  assetStatus?: string;
}

const TERRAIN_SPAN = 22; // world units (-11 to +11)

const WATER_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uWaveAmp;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float w1 = sin(pos.x * 1.45 + uTime * 1.65) * cos(pos.y * 1.35 + uTime * 1.25);
    float w2 = 0.45 * sin(pos.x * 3.1 - pos.y * 2.7 + uTime * 2.4);
    float wave = (w1 + w2) * uWaveAmp;
    pos.z += wave;
    vWave = wave;
    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const WATER_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uWaterWorldY;
  uniform sampler2D uDemTex;
  uniform float uExaggeration;
  uniform float uElevScale;
  uniform float uScanZ;
  uniform float uScanActive;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vWave;

  void main() {
    // Sample normalized terrain height [0..1] from red channel
    float normElev = texture2D(uDemTex, vec2(vUv.x, 1.0 - vUv.y)).r;
    float terrainWorldY = normElev * uElevScale * uExaggeration;
    float depth = uWaterWorldY - terrainWorldY;

    if (depth <= 0.01) {
      discard;
    }

    // Depth-based color transition: shallow cyan -> deep Copernicus cobalt-navy
    float shallowMix = clamp(depth / 1.4, 0.0, 1.0);
    vec3 shallowCol = vec3(0.14, 0.68, 0.92);
    vec3 deepCol = vec3(0.03, 0.20, 0.36);
    vec3 col = mix(shallowCol, deepCol, shallowMix);

    // Specular ripple shimmer
    float shimmer = pow(clamp(vWave * 8.0 + 0.5, 0.0, 1.0), 4.0) * 0.22;
    col += vec3(0.45, 0.82, 1.0) * shimmer;

    // Shoreline contour highlight right where depth -> 0
    float shoreLine = smoothstep(0.16, 0.01, depth);
    col = mix(col, vec3(0.56, 0.91, 1.0), shoreLine * 0.58);

    // SAR orbital scan beam pulse across water
    if (uScanActive > 0.5) {
      float distScan = abs(vWorldPos.z - uScanZ);
      float scanGlow = exp(-distScan * 2.2) * 0.55;
      col += vec3(0.22, 0.85, 1.0) * scanGlow;
    }

    float alpha = mix(0.46, 0.84, shallowMix) + shoreLine * 0.14;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.9));
  }
`;

export const FloodViewport3D: React.FC<FloodViewport3DProps> = ({
  scenario,
  grid,
  assets,
  layerMode,
  sensor,
  threshold,
  waterLevelOffsetM,
  terrainExaggeration,
  showSatellitePass,
  showBuildings,
  showRain,
  rainfallMmHr,
  cameraPreset,
  cameraPresetTrigger,
  focusAsset,
  focusAssetTrigger,
  selectedAssetId,
  onSelectAsset,
  overrideProbGrid,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoverInfo, setHoverInfo] = useState<HoverTelemetry | null>(null);
  const [satAngleDeg, setSatAngleDeg] = useState<number>(38);

  // Mutable refs for animation loop & props synchronization
  const stateRef = useRef({
    scenario,
    grid,
    assets,
    layerMode,
    sensor,
    threshold,
    waterLevelOffsetM,
    terrainExaggeration,
    showSatellitePass,
    showBuildings,
    showRain,
    rainfallMmHr,
    selectedAssetId,
    overrideProbGrid,
  });
  stateRef.current = {
    scenario,
    grid,
    assets,
    layerMode,
    sensor,
    threshold,
    waterLevelOffsetM,
    terrainExaggeration,
    showSatellitePass,
    showBuildings,
    showRain,
    rainfallMmHr,
    selectedAssetId,
    overrideProbGrid,
  };

  // Scene object refs for dynamic updates without recreating WebGL context
  const sceneObjectsRef = useRef<{
    renderer?: THREE.WebGLRenderer;
    scene?: THREE.Scene;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    terrainMesh?: THREE.Mesh;
    waterMesh?: THREE.Mesh;
    waterMat?: THREE.ShaderMaterial;
    demTexture?: THREE.DataTexture;
    buildingsGroup?: THREE.Group;
    pulseRings: THREE.Mesh[];
    satGroup?: THREE.Group;
    swathMesh?: THREE.Mesh;
    scanLineMesh?: THREE.Mesh;
    rainPoints?: THREE.Points;
    flyAnim?: {
      active: boolean;
      startPos: THREE.Vector3;
      endPos: THREE.Vector3;
      startTarget: THREE.Vector3;
      endTarget: THREE.Vector3;
      progress: number;
    };
  }>({ pulseRings: [] });

  const elevScale = 0.24; // meters -> world units base scale

  // Initialize Three.js WebGL Engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090E13');
    scene.fog = new THREE.FogExp2('#090E13', 0.0175);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 200);
    camera.position.set(14.5, 13.5, 16.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minDistance = 5;
    controls.maxDistance = 42;
    controls.target.set(0, 1.0, 0);

    // Subtle scientific studio lighting
    const hemiLight = new THREE.HemisphereLight('#9CC4E4', '#16202B', 0.95);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#F4F8FC', 1.45);
    dirLight.position.set(16, 24, 14);
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 0.45);
    rimLight.position.set(-14, 10, -14);
    scene.add(rimLight);

    // Subtle base cartographic grid frame around the 128x128 tile
    const gridHelper = new THREE.GridHelper(TERRAIN_SPAN + 4, 26, '#1E3040', '#121D27');
    gridHelper.position.y = -0.05;
    scene.add(gridHelper);

    // Tile bounding pedestal
    const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(TERRAIN_SPAN, 0.35, TERRAIN_SPAN));
    const borderMat = new THREE.LineBasicMaterial({ color: '#2B4257', transparent: true, opacity: 0.7 });
    const borderLines = new THREE.LineSegments(borderGeo, borderMat);
    borderLines.position.y = -0.18;
    scene.add(borderLines);

    // Terrain Mesh (64x64 grid -> 63x63 segments)
    const segs = 63;
    const terrainGeo = new THREE.PlaneGeometry(TERRAIN_SPAN, TERRAIN_SPAN, segs, segs);
    terrainGeo.rotateX(-Math.PI / 2);
    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.08,
      flatShading: false,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    scene.add(terrainMesh);

    // DEM DataTexture for water depth shader
    const demData = new Uint8Array(64 * 64 * 4);
    const demTexture = new THREE.DataTexture(demData, 64, 64, THREE.RGBAFormat);
    demTexture.magFilter = THREE.LinearFilter;
    demTexture.minFilter = THREE.LinearFilter;
    demTexture.needsUpdate = true;

    // Animated Water Mesh
    const waterGeo = new THREE.PlaneGeometry(TERRAIN_SPAN, TERRAIN_SPAN, 96, 96);
    const waterMat = new THREE.ShaderMaterial({
      vertexShader: WATER_VERTEX_SHADER,
      fragmentShader: WATER_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uWaveAmp: { value: 0.045 },
        uWaterWorldY: { value: 1.0 },
        uDemTex: { value: demTexture },
        uExaggeration: { value: 1.6 },
        uElevScale: { value: elevScale },
        uScanZ: { value: 0 },
        uScanActive: { value: 1.0 },
      },
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    scene.add(waterMesh);

    // Buildings & Infrastructure Group
    const buildingsGroup = new THREE.Group();
    scene.add(buildingsGroup);

    // 3D Orbiting Sentinel Satellite + Sweeping SAR Swath
    const satGroup = new THREE.Group();
    const busGeo = new THREE.BoxGeometry(0.65, 0.36, 0.9);
    const busMat = new THREE.MeshStandardMaterial({
      color: '#D4A24C',
      metalness: 0.72,
      roughness: 0.32,
    });
    const satBus = new THREE.Mesh(busGeo, busMat);
    satGroup.add(satBus);

    // Solar wings
    const wingGeo = new THREE.BoxGeometry(2.6, 0.04, 0.55);
    const wingMat = new THREE.MeshStandardMaterial({
      color: '#1E4E79',
      emissive: '#0B243B',
      metalness: 0.55,
      roughness: 0.25,
    });
    const wingLeft = new THREE.Mesh(wingGeo, wingMat);
    wingLeft.position.x = -1.7;
    satGroup.add(wingLeft);

    const wingRight = new THREE.Mesh(wingGeo, wingMat);
    wingRight.position.x = 1.7;
    satGroup.add(wingRight);

    // SAR C-band phased array antenna
    const antGeo = new THREE.BoxGeometry(0.45, 0.1, 1.5);
    const antMat = new THREE.MeshStandardMaterial({
      color: '#B8C7D6',
      metalness: 0.8,
      roughness: 0.22,
    });
    const antenna = new THREE.Mesh(antGeo, antMat);
    antenna.position.y = -0.24;
    satGroup.add(antenna);

    // Satellite nadir beacon
    const beaconGeo = new THREE.SphereGeometry(0.11, 12, 12);
    const beaconMat = new THREE.MeshBasicMaterial({ color: '#38BDF8' });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.y = -0.32;
    satGroup.add(beacon);

    scene.add(satGroup);

    // Translucent SAR swath beam cone (4-sided pyramid from satellite down to terrain stripe)
    const swathGeo = new THREE.BufferGeometry();
    const swathMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.085,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const swathMesh = new THREE.Mesh(swathGeo, swathMat);
    scene.add(swathMesh);

    // Ground scan highlight line
    const scanLineGeo = new THREE.PlaneGeometry(TERRAIN_SPAN, 0.22);
    scanLineGeo.rotateX(-Math.PI / 2);
    const scanLineMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const scanLineMesh = new THREE.Mesh(scanLineGeo, scanLineMat);
    scene.add(scanLineMesh);

    // 3D Rain Particle System
    const rainCount = 1200;
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * TERRAIN_SPAN;
      rainPos[i * 3 + 1] = Math.random() * 14 + 0.5;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * TERRAIN_SPAN;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({
      color: '#93C5FD',
      size: 0.11,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    scene.add(rainPoints);

    sceneObjectsRef.current = {
      renderer,
      scene,
      camera,
      controls,
      terrainMesh,
      waterMesh,
      waterMat,
      demTexture,
      buildingsGroup,
      pulseRings: [],
      satGroup,
      swathMesh,
      scanLineMesh,
      rainPoints,
      flyAnim: undefined,
    };

    // Raycaster for hover + click on terrain and assets
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const onPointerMove = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const st = stateRef.current;

      // Check buildings first
      if (st.showBuildings && buildingsGroup.children.length > 0) {
        const assetHits = raycaster.intersectObjects(buildingsGroup.children, true);
        if (assetHits.length > 0) {
          let obj: THREE.Object3D | null = assetHits[0].object;
          while (obj && !obj.userData?.assetId) {
            obj = obj.parent;
          }
          if (obj?.userData?.assetId) {
            const matched = st.assets.find((a) => a.id === obj?.userData.assetId);
            if (matched) {
              renderer.domElement.style.cursor = 'pointer';
              setHoverInfo({
                x: ev.clientX - rect.left,
                y: ev.clientY - rect.top,
                lat: st.scenario.lat + matched.nz * 0.032,
                lon: st.scenario.lon + matched.nx * 0.032,
                elevationM: matched.terrainElevationM,
                waterDepthM: matched.waterDepthM,
                prob: matched.unetProb,
                sarDb: -18 + (1 - matched.unetProb) * 11,
                assetName: matched.name,
                assetStatus: matched.status,
              });
              return;
            }
          }
        }
      }

      renderer.domElement.style.cursor = 'grab';
      const hits = raycaster.intersectObject(terrainMesh);
      if (hits.length > 0) {
        const pt = hits[0].point;
        const nx = pt.x / (TERRAIN_SPAN / 2);
        const nz = pt.z / (TERRAIN_SPAN / 2);
        const col = Math.min(st.grid.size - 1, Math.max(0, Math.round(((nx + 1) / 2) * (st.grid.size - 1))));
        const row = Math.min(st.grid.size - 1, Math.max(0, Math.round(((nz + 1) / 2) * (st.grid.size - 1))));
        const idx = row * st.grid.size + col;
        const elev = st.grid.dem[idx];
        const effectiveWaterSurfaceM = 3.2 + st.waterLevelOffsetM;
        const depth = Math.max(0, effectiveWaterSurfaceM - elev);
        const prob = st.overrideProbGrid?.[row]?.[col] ?? st.grid.baseProb[idx];
        const sarDb = -21 + st.grid.s1Backscatter[idx] * 14;

        setHoverInfo({
          x: ev.clientX - rect.left,
          y: ev.clientY - rect.top,
          lat: st.scenario.lat + nz * 0.032,
          lon: st.scenario.lon + nx * 0.032,
          elevationM: elev,
          waterDepthM: depth,
          prob,
          sarDb,
        });
      } else {
        setHoverInfo(null);
      }
    };

    const onClick = (ev: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const st = stateRef.current;
      if (st.showBuildings && buildingsGroup.children.length > 0) {
        const assetHits = raycaster.intersectObjects(buildingsGroup.children, true);
        if (assetHits.length > 0) {
          let obj: THREE.Object3D | null = assetHits[0].object;
          while (obj && !obj.userData?.assetId) {
            obj = obj.parent;
          }
          if (obj?.userData?.assetId) {
            onSelectAsset(obj.userData.assetId);
            return;
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    // Animation loop
    let animFrameId = 0;
    const clock = new THREE.Clock();
    let frameCounter = 0;

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const objs = sceneObjectsRef.current;
      const st = stateRef.current;

      // Smooth Camera Fly-To interpolation
      if (objs.flyAnim && objs.flyAnim.active) {
        objs.flyAnim.progress = Math.min(1, objs.flyAnim.progress + dt * 1.45);
        const t = 1 - Math.pow(1 - objs.flyAnim.progress, 3); // easeOutCubic
        camera.position.lerpVectors(objs.flyAnim.startPos, objs.flyAnim.endPos, t);
        controls.target.lerpVectors(objs.flyAnim.startTarget, objs.flyAnim.endTarget, t);
        if (objs.flyAnim.progress >= 1) {
          objs.flyAnim.active = false;
        }
      }

      controls.update();

      // Update Water Shader
      waterMat.uniforms.uTime.value = elapsed;
      const effectiveWaterY = (3.2 + st.waterLevelOffsetM) * elevScale * st.terrainExaggeration;
      waterMesh.position.y = effectiveWaterY;
      waterMat.uniforms.uWaterWorldY.value = effectiveWaterY;
      waterMat.uniforms.uExaggeration.value = st.terrainExaggeration;

      // Orbiting Sentinel Satellite & Sweeping SAR Swath
      satGroup.visible = st.showSatellitePass;
      swathMesh.visible = st.showSatellitePass;
      scanLineMesh.visible = st.showSatellitePass;
      waterMat.uniforms.uScanActive.value = st.showSatellitePass ? 1.0 : 0.0;

      if (st.showSatellitePass) {
        const sweepPeriod = (elapsed * 0.28) % 2; // 0..2 ping-pong or cyclic sweep
        const sweepZ = ((sweepPeriod <= 1 ? sweepPeriod : 2 - sweepPeriod) * 2 - 1) * (TERRAIN_SPAN * 0.48);
        const satX = Math.sin(elapsed * 0.35) * 3.2;
        const satY = 12.2 + Math.cos(elapsed * 0.35) * 0.8;
        const satZ = sweepZ * 0.72;

        satGroup.position.set(satX, satY, satZ);
        satGroup.lookAt(0, 1.0, sweepZ);

        // Update swath pyramid vertices from satellite down to terrain scan strip
        const halfW = TERRAIN_SPAN * 0.49;
        const swathHalfThickness = 0.55;
        const groundY = effectiveWaterY + 0.12;
        const verts = new Float32Array([
          // Front face
          satX, satY - 0.3, satZ,
          -halfW, groundY, sweepZ - swathHalfThickness,
          halfW, groundY, sweepZ - swathHalfThickness,
          // Back face
          satX, satY - 0.3, satZ,
          halfW, groundY, sweepZ + swathHalfThickness,
          -halfW, groundY, sweepZ + swathHalfThickness,
          // Left edge
          satX, satY - 0.3, satZ,
          -halfW, groundY, sweepZ + swathHalfThickness,
          -halfW, groundY, sweepZ - swathHalfThickness,
          // Right edge
          satX, satY - 0.3, satZ,
          halfW, groundY, sweepZ - swathHalfThickness,
          halfW, groundY, sweepZ + swathHalfThickness,
        ]);
        swathMesh.geometry.setAttribute('position', new THREE.BufferAttribute(verts, 3));
        swathMesh.geometry.computeVertexNormals();

        scanLineMesh.position.set(0, groundY + 0.04, sweepZ);
        waterMat.uniforms.uScanZ.value = sweepZ;

        if (frameCounter % 12 === 0) {
          setSatAngleDeg(Math.round(31 + Math.abs(Math.sin(elapsed * 0.35)) * 12));
        }
      }

      // Pulse Breach Rings around Critical/Warning assets
      for (let i = 0; i < objs.pulseRings.length; i++) {
        const ring = objs.pulseRings[i];
        const phase = (elapsed * 1.15 + i * 0.35) % 1;
        const scale = 1 + phase * 1.85;
        ring.scale.set(scale, scale, 1);
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - phase) * 0.72;
      }

      // Update 3D Rain Particles
      const rainActive = st.showRain && st.rainfallMmHr > 4;
      rainPoints.visible = rainActive;
      if (rainActive) {
        const posAttr = rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const speed = 7 + (st.rainfallMmHr / 100) * 14;
        for (let i = 0; i < rainCount; i++) {
          arr[i * 3 + 1] -= speed * dt;
          arr[i * 3] -= 1.2 * dt; // slight wind slant
          if (arr[i * 3 + 1] < 0.2) {
            arr[i * 3 + 1] = 14 + Math.random() * 2;
            arr[i * 3] = (Math.random() - 0.5) * TERRAIN_SPAN;
          }
        }
        posAttr.needsUpdate = true;
        (rainPoints.material as THREE.PointsMaterial).opacity = Math.min(0.75, 0.2 + (st.rainfallMmHr / 120) * 0.55);
      }

      frameCounter++;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animFrameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Synchronize Terrain Heights, Vertex Colors, DEM Texture & 3D Buildings
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs.terrainMesh || !objs.demTexture) return;

    const geo = objs.terrainMesh.geometry as THREE.PlaneGeometry;
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
    const size = grid.size; // 64
    const colors = new Float32Array(size * size * 3);
    const demTexData = objs.demTexture.image.data as Uint8Array;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        const elevM = grid.dem[idx];
        const worldY = elevM * elevScale * terrainExaggeration;

        // PlaneGeometry after rotateX(-PI/2) lays out vertices row-by-row from z=-span/2..+span/2
        posAttr.setY(idx, worldY);

        // Encode normalized elevation [0..255] into DEM texture for GLSL water shader
        const texIdx = idx * 4;
        const normElev = Math.min(255, Math.max(0, Math.round((elevM / 61.2) * 255)));
        // Wait: shader multiplies normElev [0..1] * uElevScale * uExaggeration; so encode elevM / 61.2?
        // Simpler: let's encode elevM / 40.0 in R and set uElevScale = elevScale * 40.0!
        demTexData[texIdx] = Math.min(255, Math.max(0, Math.round((elevM / 40.0) * 255)));
        demTexData[texIdx + 1] = normElev;
        demTexData[texIdx + 2] = 0;
        demTexData[texIdx + 3] = 255;

        // Vertex Coloring by active scientific LayerMode
        const p = overrideProbGrid?.[r]?.[c] ?? grid.baseProb[idx];
        const pred = p >= threshold ? 1 : 0;
        const gt = grid.groundTruth[idx];
        let cr = 0.14;
        let cg = 0.19;
        let cb = 0.24;

        if (layerMode === 'sar_s1') {
          const v = grid.s1Backscatter[idx];
          cr = v * 0.85;
          cg = v * 0.90;
          cb = v * 0.94;
        } else if (layerMode === 'optical_s2') {
          cr = grid.s2Rgb[idx * 3] / 255;
          cg = grid.s2Rgb[idx * 3 + 1] / 255;
          cb = grid.s2Rgb[idx * 3 + 2] / 255;
        } else if (layerMode === 'unet_prob') {
          // Dark basalt dry -> Copernicus electric cyan wet
          cr = 0.08 + 0.10 * p;
          cg = 0.12 + 0.62 * Math.pow(p, 1.15);
          cb = 0.16 + 0.78 * Math.pow(p, 0.85);
        } else if (layerMode === 'binary_mask') {
          if (pred === 1) {
            cr = 0.14;
            cg = 0.64;
            cb = 0.92;
          } else {
            cr = 0.11;
            cg = 0.15;
            cb = 0.19;
          }
        } else if (layerMode === 'contingency') {
          // FloodLens contingency colors: TP #1a5780, FP #8f0932, FN #f6b968, TN #1b242d
          if (pred === 1 && gt === 1) {
            cr = 26 / 255; cg = 115 / 255; cb = 175 / 255;
          } else if (pred === 1 && gt === 0) {
            cr = 195 / 255; cg = 28 / 255; cb = 74 / 255;
          } else if (pred === 0 && gt === 1) {
            cr = 246 / 255; cg = 185 / 255; cb = 104 / 255;
          } else {
            cr = 0.11; cg = 0.15; cb = 0.19;
          }
        } else if (layerMode === 'dem_elevation') {
          const t = Math.min(1, elevM / 18);
          // Hypsometric mineral ramp: low alluvial slate -> olive -> warm ochre -> stone peak
          cr = 0.11 + t * 0.62;
          cg = 0.24 + (1 - Math.abs(t - 0.5) * 2) * 0.34 + t * 0.24;
          cb = 0.22 + t * 0.18;
        }

        // Subtle topographic contour lines every 2.0m of elevation
        const contourMod = Math.abs(((elevM % 2.0) + 2.0) % 2.0 - 1.0);
        if (contourMod > 0.92) {
          cr *= 1.18;
          cg *= 1.18;
          cb *= 1.18;
        }

        colors[idx * 3] = Math.min(1, cr);
        colors[idx * 3 + 1] = Math.min(1, cg);
        colors[idx * 3 + 2] = Math.min(1, cb);
      }
    }

    posAttr.needsUpdate = true;
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    objs.demTexture.needsUpdate = true;
    if (objs.waterMat) {
      objs.waterMat.uniforms.uElevScale.value = elevScale * 40.0;
    }

    // Rebuild 3D Extruded Infrastructure Buildings & Urban Context
    if (objs.buildingsGroup) {
      while (objs.buildingsGroup.children.length > 0) {
        objs.buildingsGroup.remove(objs.buildingsGroup.children[0]);
      }
      objs.pulseRings = [];
      objs.buildingsGroup.visible = showBuildings;

      if (showBuildings) {
        // Add critical infrastructure markers & 3D structures
        assets.forEach((asset) => {
          const wx = asset.nx * (TERRAIN_SPAN / 2);
          const wz = asset.nz * (TERRAIN_SPAN / 2);
          const wy = asset.terrainElevationM * elevScale * terrainExaggeration;

          const group = new THREE.Group();
          group.position.set(wx, wy, wz);
          group.userData = { assetId: asset.id };

          const statusColor =
            asset.status === 'CRITICAL'
              ? '#EF4444'
              : asset.status === 'WARNING'
                ? '#F59E0B'
                : '#22C55E';

          const isSelected = asset.id === selectedAssetId;

          const baseMat = new THREE.MeshStandardMaterial({
            color: isSelected ? '#F8FAFC' : statusColor,
            emissive: statusColor,
            emissiveIntensity: asset.status === 'CRITICAL' ? 0.45 : isSelected ? 0.35 : 0.16,
            roughness: 0.38,
            metalness: 0.25,
          });

          if (asset.category === 'hospital') {
            const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.72, 0.65), baseMat);
            b1.position.y = 0.36;
            group.add(b1);
            const crossMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
            const cH = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.12), crossMat);
            cH.position.y = 0.75;
            const cV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.42), crossMat);
            cV.position.y = 0.75;
            group.add(cH, cV);
          } else if (asset.category === 'substation') {
            const pad = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 0.8), baseMat);
            pad.position.y = 0.11;
            group.add(pad);
            for (const dx of [-0.24, 0.24]) {
              const tower = new THREE.Mesh(
                new THREE.CylinderGeometry(0.06, 0.09, 0.68, 8),
                baseMat
              );
              tower.position.set(dx, 0.45, 0);
              group.add(tower);
            }
          } else if (asset.category === 'bridge') {
            const deck = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.44), baseMat);
            deck.position.y = 0.35;
            group.add(deck);
            for (const dx of [-0.65, 0, 0.65]) {
              const pier = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.32), baseMat);
              pier.position.set(dx, 0.14, 0);
              group.add(pier);
            }
          } else if (asset.category === 'shelter') {
            const hall = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.56, 0.8), baseMat);
            hall.position.y = 0.28;
            group.add(hall);
            const roof = new THREE.Mesh(
              new THREE.ConeGeometry(0.74, 0.32, 4),
              new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.4 })
            );
            roof.rotation.y = Math.PI / 4;
            roof.position.y = 0.72;
            group.add(roof);
          } else {
            // Residential cluster
            for (let k = 0; k < 4; k++) {
              const bx = (k % 2 === 0 ? -0.25 : 0.25);
              const bz = (k < 2 ? -0.22 : 0.22);
              const h = 0.28 + (k % 3) * 0.14;
              const blk = new THREE.Mesh(new THREE.BoxGeometry(0.36, h, 0.32), baseMat);
              blk.position.set(bx, h / 2, bz);
              group.add(blk);
            }
          }

          // Vertical telemetry pin stem above asset
          const pinGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.15, 6);
          const pinMat = new THREE.MeshBasicMaterial({ color: statusColor, transparent: true, opacity: 0.85 });
          const pin = new THREE.Mesh(pinGeo, pinMat);
          pin.position.y = 1.25;
          group.add(pin);

          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(isSelected ? 0.16 : 0.11, 12, 12),
            new THREE.MeshBasicMaterial({ color: isSelected ? '#FFFFFF' : statusColor })
          );
          orb.position.y = 1.85;
          group.add(orb);

          // Animated pulsing breach ring for CRITICAL or WARNING assets
          if (asset.status !== 'NOMINAL') {
            const ringGeo = new THREE.RingGeometry(0.55, 0.72, 32);
            const ringMat = new THREE.MeshBasicMaterial({
              color: statusColor,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.7,
              depthWrite: false,
            });
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = Math.max(0.06, asset.waterDepthM * elevScale * terrainExaggeration + 0.08);
            group.add(ring);
            objs.pulseRings.push(ring);
          }

          objs.buildingsGroup?.add(group);
        });
      }
    }
  }, [
    grid,
    assets,
    layerMode,
    threshold,
    terrainExaggeration,
    showBuildings,
    selectedAssetId,
    overrideProbGrid,
  ]);

  // Smooth Camera Fly-To Presets
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!objs.camera || !objs.controls) return;

    const presets: Record<CameraPresetId, { pos: [number, number, number]; target: [number, number, number] }> = {
      orbital: { pos: [14.5, 13.5, 16.5], target: [0, 1.0, 0] },
      corridor: { pos: [0.5, 6.2, 13.8], target: [0, 1.1, -1.5] },
      low_oblique: { pos: [-11.5, 5.4, 9.5], target: [0.5, 1.0, 0.5] },
      nadir: { pos: [0.01, 23.5, 0.01], target: [0, 0.5, 0] },
    };

    const chosen = presets[cameraPreset];
    objs.flyAnim = {
      active: true,
      startPos: objs.camera.position.clone(),
      endPos: new THREE.Vector3(...chosen.pos),
      startTarget: objs.controls.target.clone(),
      endTarget: new THREE.Vector3(...chosen.target),
      progress: 0,
    };
  }, [cameraPreset, cameraPresetTrigger]);

  // Smooth Camera Fly-To Specific Asset
  useEffect(() => {
    const objs = sceneObjectsRef.current;
    if (!focusAsset || !objs.camera || !objs.controls) return;

    const wx = focusAsset.nx * (TERRAIN_SPAN / 2);
    const wz = focusAsset.nz * (TERRAIN_SPAN / 2);
    const wy = focusAsset.terrainElevationM * elevScale * terrainExaggeration;

    objs.flyAnim = {
      active: true,
      startPos: objs.camera.position.clone(),
      endPos: new THREE.Vector3(wx + 4.8, wy + 4.2, wz + 5.6),
      startTarget: objs.controls.target.clone(),
      endTarget: new THREE.Vector3(wx, wy + 0.5, wz),
      progress: 0,
    };
  }, [focusAsset, focusAssetTrigger, terrainExaggeration]);

  return (
    <div className="relative w-full h-full select-none overflow-hidden bg-[#090E13]">
      <div ref={mountRef} className="w-full h-full" />

      {/* Top-Left Minimal Spatial Telemetry Overlay */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5">
        <div className="flex items-center gap-2 bg-[#0D141B]/90 border border-[#243445] px-2.5 py-1.5 text-[11px] font-mono-tech text-[#C9D6E2]">
          <Compass className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>
            {scenario.lat.toFixed(4)}°N, {scenario.lon.toFixed(4)}°E
          </span>
          <span className="text-[#4B6175]">|</span>
          <span className="text-[#7E94A8]">TILE {scenario.tileId}</span>
        </div>

        {showSatellitePass && (
          <div className="flex items-center gap-2 bg-[#0D141B]/90 border border-[#243445] px-2.5 py-1 text-[10px] font-mono-tech text-[#9FB3C6]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] beacon-dot" />
            <span>
              {sensor === 'sentinel1' ? 'SENTINEL-1A SAR SWATH' : 'SENTINEL-2B MSI PASS'} · INCIDENCE {satAngleDeg}°
            </span>
          </div>
        )}
      </div>

      {/* Top-Right Compact 3D Legend & Reset View */}
      <div className="absolute top-3 right-3 flex items-center gap-2">
        <div className="pointer-events-none hidden md:flex items-center gap-3 bg-[#0D141B]/90 border border-[#243445] px-2.5 py-1.5 text-[10px] font-mono-tech">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-[#EF4444] inline-block" /> CRITICAL
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-[#F59E0B] inline-block" /> WARNING
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 bg-[#22C55E] inline-block" /> NOMINAL
          </span>
          {layerMode === 'contingency' && (
            <>
              <span className="text-[#3C5064]">|</span>
              <span className="text-[#38BDF8]">TP</span>
              <span className="text-[#E11D48]">FP</span>
              <span className="text-[#F6B968]">FN</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            const objs = sceneObjectsRef.current;
            if (!objs.camera || !objs.controls) return;
            objs.flyAnim = {
              active: true,
              startPos: objs.camera.position.clone(),
              endPos: new THREE.Vector3(14.5, 13.5, 16.5),
              startTarget: objs.controls.target.clone(),
              endTarget: new THREE.Vector3(0, 1.0, 0),
              progress: 0,
            };
          }}
          className="flex items-center gap-1.5 bg-[#0D141B]/90 hover:bg-[#16222E] border border-[#243445] px-2.5 py-1.5 text-[11px] font-mono-tech text-[#C9D6E2] transition-colors cursor-pointer"
          title="Reset 3D Orbital Camera"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>RESET 3D</span>
        </button>
      </div>

      {/* Bottom-Left Live Raycast Pixel / Terrain Telemetry */}
      <div className="pointer-events-none absolute bottom-3 left-3 bg-[#0D141B]/92 border border-[#243445] px-3 py-2 text-[11px] font-mono-tech">
        {hoverInfo ? (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-[#E6EDF3]">
              <Crosshair className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>
                {hoverInfo.lat.toFixed(4)}°, {hoverInfo.lon.toFixed(4)}°
              </span>
              {hoverInfo.assetName && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] font-semibold ${
                    hoverInfo.assetStatus === 'CRITICAL'
                      ? 'bg-[#EF4444]/20 text-[#FCA5A5]'
                      : hoverInfo.assetStatus === 'WARNING'
                        ? 'bg-[#F59E0B]/20 text-[#FCD34D]'
                        : 'bg-[#22C55E]/20 text-[#86EFAC]'
                  }`}
                >
                  {hoverInfo.assetName}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-[#8EA4B8]">
              <span>
                DEM <strong className="text-[#E6EDF3]">{hoverInfo.elevationM.toFixed(2)}m</strong>
              </span>
              <span>
                DEPTH{' '}
                <strong className={hoverInfo.waterDepthM > 0.1 ? 'text-[#38BDF8]' : 'text-[#E6EDF3]'}>
                  {hoverInfo.waterDepthM.toFixed(2)}m
                </strong>
              </span>
              <span>
                P(W) <strong className="text-[#38BDF8]">{(hoverInfo.prob * 100).toFixed(1)}%</strong>
              </span>
              <span>
                σ⁰ <strong className="text-[#E6EDF3]">{hoverInfo.sarDb.toFixed(1)} dB</strong>
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[#7E94A8]">
            <Crosshair className="w-3.5 h-3.5 text-[#4B6175]" />
            <span>Drag to orbit · Scroll to zoom · Hover terrain or click 3D infrastructure</span>
          </div>
        )}
      </div>
    </div>
  );
};
