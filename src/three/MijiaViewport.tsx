import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import gsap from 'gsap';
import {
  EXPLODE_ORDER,
  LAYER_IDS,
  PARTS_DATA,
  type PartId,
} from '../data/partsData';
import { createMijiaTextures } from './proceduralTextures';
import {
  buildMijiaModel,
  type BoundLayer,
  type LayerFXRig,
} from './buildMijiaModel';

export interface HoveredPartInfo {
  id: PartId;
  nameKo: string;
  nameEn: string;
  layerNumber: string;
  x: number;
  y: number;
}

export interface MijiaViewportProps {
  explodeTarget: boolean;
  explodeTriggerCount: number;
  sliderExplodeValue: number | null;
  sliderTriggerCount: number;
  selectedPartId: PartId | null;
  hiddenLayerIds: PartId[];
  resetCameraCount: number;
  onExplodeProgressSync: (progress: number) => void;
  onHoverPart: (info: HoveredPartInfo | null) => void;
  onSelectPart: (id: PartId | null) => void;
  onHideLayer: (id: PartId) => void;
}

interface CachedMaterialState {
  material: THREE.Material & {
    opacity: number;
    transparent: boolean;
    depthWrite: boolean;
    emissiveIntensity?: number;
  };
  origOpacity: number;
  origTransparent: boolean;
  origDepthWrite: boolean;
  origEmissiveIntensity: number;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(5.35, 3.65, 5.95);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, 0.14, 0);

// Module-scope reusable math helpers (zero per-frame allocations)
const _pointer = new THREE.Vector2();
const _panRight = new THREE.Vector3();
const _panUp = new THREE.Vector3();
const _panDelta = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/** Procedural radial contact shadow texture */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.48,
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.30)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Mark FX helper meshes so raycasting and layer dimming skip them */
function markFxObjects(fx: LayerFXRig) {
  const candidates: (THREE.Object3D | undefined)[] = [
    fx.ldsScanGroup,
    fx.ldsScanPulseRing,
    fx.airflowVortexGroup,
    fx.exhaustAirflowGroup,
    fx.coverLedRing,
    fx.chassisSensorSweep,
  ];
  candidates.forEach((obj) => {
    if (!obj) return;
    obj.traverse((child) => {
      child.userData.isFx = true;
    });
  });
}

/**
 * Tag every descendant mesh with its top-level layerId and clone materials per layer
 * so dimming one layer never bleeds into another sharing the same base material.
 */
function prepareLayers(
  layers: Record<PartId, BoundLayer>,
): Record<PartId, CachedMaterialState[]> {
  const materialCache = {} as Record<PartId, CachedMaterialState[]>;

  LAYER_IDS.forEach((id) => {
    const layer = layers[id];
    markFxObjects(layer.fx);
    const cacheList: CachedMaterialState[] = [];
    const clonedByOriginal = new Map<THREE.Material, THREE.Material>();

    layer.group.traverse((child) => {
      if (child.userData.isFx) return;
      child.userData.layerId = id;

      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const cloneIfNeeded = (mat: THREE.Material): THREE.Material => {
          const existing = clonedByOriginal.get(mat);
          if (existing) return existing;
          const cloned = mat.clone();
          clonedByOriginal.set(mat, cloned);
          const m = cloned as CachedMaterialState['material'];
          cacheList.push({
            material: m,
            origOpacity: m.opacity ?? 1,
            origTransparent: Boolean(m.transparent),
            origDepthWrite: m.depthWrite ?? true,
            origEmissiveIntensity:
              typeof m.emissiveIntensity === 'number' ? m.emissiveIntensity : 0,
          });
          return cloned;
        };

        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map(cloneIfNeeded);
        } else if (mesh.material) {
          mesh.material = cloneIfNeeded(mesh.material);
        }
      }
    });

    materialCache[id] = cacheList;
  });

  return materialCache;
}

export default function MijiaViewport({
  explodeTarget,
  explodeTriggerCount,
  sliderExplodeValue,
  sliderTriggerCount,
  selectedPartId,
  hiddenLayerIds,
  resetCameraCount,
  onExplodeProgressSync,
  onHoverPart,
  onSelectPart,
  onHideLayer,
}: MijiaViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const callbacksRef = useRef({
    onExplodeProgressSync,
    onHoverPart,
    onSelectPart,
    onHideLayer,
  });
  callbacksRef.current = {
    onExplodeProgressSync,
    onHoverPart,
    onSelectPart,
    onHideLayer,
  };

  const engineRef = useRef<{
    layers: Record<PartId, BoundLayer> | null;
    materialCache: Record<PartId, CachedMaterialState[]> | null;
    layerProgress: Record<PartId, { value: number }>;
    selectedId: PartId | null;
    hiddenSet: Set<PartId>;
    isReducedMotion: boolean;
    focusOnLayer: (id: PartId) => void;
    resetCameraView: () => void;
    applyLayerDimming: (id: PartId | null) => void;
    applyLayerVisibility: (hiddenIds: Set<PartId>) => void;
    toggleLayerFxVisibility: (id: PartId | null) => void;
    animateDustbinLid: (open: boolean) => void;
    killExplodeTweens: () => void;
  }>({
    layers: null,
    materialCache: null,
    layerProgress: {
      LDS_Sensor: { value: 0 },
      Top_Cover: { value: 0 },
      Internal_Core: { value: 0 },
      Bottom_Chassis: { value: 0 },
      Wheels_Brushes: { value: 0 },
    },
    selectedId: null,
    hiddenSet: new Set<PartId>(),
    isReducedMotion: false,
    focusOnLayer: () => {},
    resetCameraView: () => {},
    applyLayerDimming: () => {},
    applyLayerVisibility: () => {},
    toggleLayerFxVisibility: () => {},
    animateDustbinLid: () => {},
    killExplodeTweens: () => {},
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const isReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    engineRef.current.isReducedMotion = isReducedMotion;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0f17);
    scene.fog = new THREE.FogExp2(0x0b0f17, 0.04);

    const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 80);
    camera.position.copy(DEFAULT_CAMERA_POS);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // Zero-dependency procedural studio environment reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Balanced 3-point Dark Engineering Lab lighting rig
    const hemiLight = new THREE.HemisphereLight(0xc8dcff, 0x161c26, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3e0, 2.35);
    keyLight.position.set(5.8, 8.8, 5.4);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      const d = 5.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    rimLight.position.set(-5.8, 4.4, -6.0);
    scene.add(rimLight);

    const underFillLight = new THREE.DirectionalLight(0xf97316, 0.42);
    underFillLight.position.set(1.5, -5.0, 2.5);
    scene.add(underFillLight);

    // Engineering lab floor grid & radial contact shadow
    const gridHelper = new THREE.GridHelper(24, 32, 0x243044, 0x161f2e);
    gridHelper.position.y = -3.05;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.55;
    scene.add(gridHelper);

    const contactTex = createContactShadowTexture();
    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 5.8),
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.58,
      }),
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = -3.03;
    scene.add(contactPlane);

    // Generate bilingual CanvasTexture PBR maps and build hyper-detailed procedural 5-layer model
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const textureSet = createMijiaTextures(maxAnisotropy);
    const layers = buildMijiaModel(textureSet);

    const modelRoot = new THREE.Group();
    LAYER_IDS.forEach((id) => {
      modelRoot.add(layers[id].group);
    });
    scene.add(modelRoot);

    const materialCache = prepareLayers(layers);
    engineRef.current.layers = layers;
    engineRef.current.materialCache = materialCache;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Subtle vertical guide axis line when exploded
    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -2.8, 0),
      new THREE.Vector3(0, 3.2, 0),
    ]);
    const axisMat = new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      dashSize: 0.14,
      gapSize: 0.14,
      transparent: true,
      opacity: 0,
    });
    const centerAxisLine = new THREE.Line(axisGeo, axisMat);
    centerAxisLine.computeLineDistances();
    centerAxisLine.userData.isFx = true;
    scene.add(centerAxisLine);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_CAMERA_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.0;
    controls.maxDistance = 15.5;
    controls.maxPolarAngle = Math.PI * 0.92;
    controls.update();

    let camPosTween: gsap.core.Tween | null = null;
    let camTargetTween: gsap.core.Tween | null = null;
    const cancelCameraTween = () => {
      camPosTween?.kill();
      camTargetTween?.kill();
      camPosTween = null;
      camTargetTween = null;
    };
    controls.addEventListener('start', cancelCameraTween);

    const animateCameraTo = (pos: THREE.Vector3, target: THREE.Vector3) => {
      cancelCameraTween();
      const duration = isReducedMotion ? 0 : 0.95;
      camPosTween = gsap.to(camera.position, {
        x: pos.x,
        y: pos.y,
        z: pos.z,
        duration,
        ease: 'expo.out',
        overwrite: 'auto',
      });
      camTargetTween = gsap.to(controls.target, {
        x: target.x,
        y: target.y,
        z: target.z,
        duration,
        ease: 'expo.out',
        overwrite: 'auto',
        onUpdate: () => controls.update(),
      });
    };

    const applyLayerDimming = (selectedId: PartId | null) => {
      const cache = engineRef.current.materialCache;
      if (!cache) return;

      LAYER_IDS.forEach((id) => {
        const list = cache[id];
        const isSelected = selectedId !== null && id === selectedId;
        const shouldDim = selectedId !== null && id !== selectedId;

        list.forEach((item) => {
          const mat = item.material;
          gsap.killTweensOf(mat);

          if (shouldDim) {
            mat.transparent = true;
            mat.depthWrite = false;
            gsap.to(mat, {
              opacity: 0.15,
              duration: isReducedMotion ? 0 : 0.42,
              ease: 'power2.out',
            });
            if (typeof mat.emissiveIntensity === 'number') {
              gsap.to(mat, {
                emissiveIntensity: item.origEmissiveIntensity * 0.25,
                duration: isReducedMotion ? 0 : 0.35,
              });
            }
          } else {
            const targetOpacity = item.origOpacity;
            if (!item.origTransparent && targetOpacity >= 0.99) {
              mat.depthWrite = item.origDepthWrite;
            }
            gsap.to(mat, {
              opacity: targetOpacity,
              duration: isReducedMotion ? 0 : 0.42,
              ease: 'power2.out',
              onComplete: () => {
                if (!item.origTransparent) {
                  mat.transparent = false;
                  mat.depthWrite = item.origDepthWrite;
                }
              },
            });
            if (typeof mat.emissiveIntensity === 'number') {
              gsap.to(mat, {
                emissiveIntensity: isSelected
                  ? Math.max(item.origEmissiveIntensity, 0.45)
                  : item.origEmissiveIntensity,
                duration: isReducedMotion ? 0 : 0.35,
              });
            }
          }
        });
      });
    };

    const applyLayerVisibility = (hiddenIds: Set<PartId>) => {
      const lyr = engineRef.current.layers;
      if (!lyr) return;
      LAYER_IDS.forEach((id) => {
        lyr[id].group.visible = !hiddenIds.has(id);
      });
    };

    const toggleLayerFxVisibility = (selectedId: PartId | null) => {
      const lyr = engineRef.current.layers;
      if (!lyr) return;

      if (lyr.LDS_Sensor.fx.ldsScanGroup) {
        lyr.LDS_Sensor.fx.ldsScanGroup.visible = selectedId === 'LDS_Sensor';
      }
      if (lyr.LDS_Sensor.fx.ldsScanPulseRing) {
        lyr.LDS_Sensor.fx.ldsScanPulseRing.visible = selectedId === 'LDS_Sensor';
      }
      if (lyr.Top_Cover.fx.coverLedRing) {
        lyr.Top_Cover.fx.coverLedRing.visible = selectedId === 'Top_Cover';
      }
      // Show rear exhaust airflow stream when either Top_Cover or Internal_Core is active
      if (lyr.Top_Cover.fx.exhaustAirflowGroup) {
        lyr.Top_Cover.fx.exhaustAirflowGroup.visible =
          selectedId === 'Top_Cover' || selectedId === 'Internal_Core';
      }
      if (lyr.Internal_Core.fx.airflowVortexGroup) {
        lyr.Internal_Core.fx.airflowVortexGroup.visible =
          selectedId === 'Internal_Core';
      }
      if (lyr.Bottom_Chassis.fx.chassisSensorSweep) {
        lyr.Bottom_Chassis.fx.chassisSensorSweep.visible =
          selectedId === 'Bottom_Chassis';
      }
    };

    const animateDustbinLid = (open: boolean) => {
      const pivot = engineRef.current.layers?.Top_Cover.fx.dustbinLidPivot;
      if (!pivot) return;
      gsap.killTweensOf(pivot.rotation);
      gsap.to(pivot.rotation, {
        x: open ? -Math.PI * 0.44 : 0,
        duration: isReducedMotion ? 0 : open ? 0.85 : 0.65,
        ease: 'expo.out',
      });
    };

    const focusOnLayer = (id: PartId) => {
      const lyr = engineRef.current.layers;
      if (!lyr) return;
      const layer = lyr[id];
      const part = PARTS_DATA[id];
      const currentProgress = engineRef.current.layerProgress[id].value;
      const focusY =
        layer.baseY + part.explodeOffsetY * currentProgress + part.targetOffsetY;

      const target = new THREE.Vector3(0, focusY, id === 'LDS_Sensor' ? -0.34 : 0);
      const pos = new THREE.Vector3(
        part.cameraOffset[0],
        focusY + part.cameraOffset[1],
        part.cameraOffset[2] + (id === 'LDS_Sensor' ? -0.34 : 0),
      );
      animateCameraTo(pos, target);
    };

    const resetCameraView = () => {
      animateCameraTo(DEFAULT_CAMERA_POS, DEFAULT_CAMERA_TARGET);
    };

    const killExplodeTweens = () => {
      LAYER_IDS.forEach((id) => {
        gsap.killTweensOf(engineRef.current.layerProgress[id]);
      });
    };

    engineRef.current.focusOnLayer = focusOnLayer;
    engineRef.current.resetCameraView = resetCameraView;
    engineRef.current.applyLayerDimming = applyLayerDimming;
    engineRef.current.applyLayerVisibility = applyLayerVisibility;
    engineRef.current.toggleLayerFxVisibility = toggleLayerFxVisibility;
    engineRef.current.animateDustbinLid = animateDustbinLid;
    engineRef.current.killExplodeTweens = killExplodeTweens;

    // Raycaster hover & click interaction
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverTime = 0;
    let activeHoverId: PartId | null = null;

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickTopLayer = (clientX: number, clientY: number): PartId | null => {
      updatePointerNdc(clientX, clientY);
      raycaster.setFromCamera(_pointer, camera);

      const visibleRoots = modelRoot.children.filter((child) => child.visible);
      const hits = raycaster.intersectObjects(visibleRoots, true);
      for (const hit of hits) {
        if (hit.object.userData.isFx) continue;
        let curr: THREE.Object3D | null = hit.object;
        while (curr) {
          const lid = curr.userData.layerId as PartId | undefined;
          if (lid && PARTS_DATA[lid] && !engineRef.current.hiddenSet.has(lid)) {
            return lid;
          }
          curr = curr.parent;
        }
      }
      return null;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 40) return;
      lastHoverTime = now;

      const hitId = pickTopLayer(e.clientX, e.clientY);
      activeHoverId = hitId;

      if (hitId) {
        const part = PARTS_DATA[hitId];
        renderer.domElement.style.cursor = 'pointer';
        callbacksRef.current.onHoverPart({
          id: hitId,
          nameKo: part.nameKo,
          nameEn: part.nameEn,
          layerNumber: part.layerNumber,
          x: e.clientX,
          y: e.clientY,
        });
      } else {
        renderer.domElement.style.cursor = 'grab';
        callbacksRef.current.onHoverPart(null);
      }
    };

    const handlePointerLeave = () => {
      activeHoverId = null;
      renderer.domElement.style.cursor = 'default';
      callbacksRef.current.onHoverPart(null);
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (!activeHoverId) {
        renderer.domElement.style.cursor = 'grabbing';
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) {
        renderer.domElement.style.cursor = activeHoverId ? 'pointer' : 'grab';
        return;
      }

      const hitId = pickTopLayer(e.clientX, e.clientY);
      if (e.button === 2) {
        if (hitId) {
          callbacksRef.current.onHideLayer(hitId);
          activeHoverId = null;
          callbacksRef.current.onHoverPart(null);
          renderer.domElement.style.cursor = 'grab';
        }
        return;
      }
      if (e.button !== 0) return;

      callbacksRef.current.onSelectPart(hitId);
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    // Keyboard arrow panning state (camera-relative screen right/up)
    const keysDown = {
      ArrowLeft: false,
      ArrowRight: false,
      ArrowUp: false,
      ArrowDown: false,
    };
    const isArrowKey = (key: string): key is keyof typeof keysDown =>
      key === 'ArrowLeft' ||
      key === 'ArrowRight' ||
      key === 'ArrowUp' ||
      key === 'ArrowDown';

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (isArrowKey(e.key)) {
        e.preventDefault();
        keysDown[e.key] = true;
        cancelCameraTween();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (isArrowKey(e.key)) {
        keysDown[e.key] = false;
      }
    };

    const handleWindowBlur = () => {
      keysDown.ArrowLeft = false;
      keysDown.ArrowRight = false;
      keysDown.ArrowUp = false;
      keysDown.ArrowDown = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);

    const canvas = renderer.domElement;
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('contextmenu', handleContextMenu);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    const handleContextRestored = () => {
      renderer.setSize(
        Math.max(container.clientWidth, 1),
        Math.max(container.clientHeight, 1),
      );
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation loop (software-WebGL paced via afterDraw)
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastSyncedProgress = -1;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += delta;

      const selectedId = engineRef.current.selectedId;
      let avgProgress = 0;

      LAYER_IDS.forEach((id, idx) => {
        const layer = layers[id];
        const p = engineRef.current.layerProgress[id].value;
        avgProgress += p;

        // Navier-Stokes inspired fluid idle floating wave when exploded
        const floatAmp = isReducedMotion ? 0 : Math.pow(p, 1.35);
        const waveY =
          (Math.sin(elapsed * 1.45 + idx * 1.15) * 0.068 +
            Math.cos(elapsed * 0.88 + idx * 0.72) * 0.024) *
          floatAmp;

        layer.group.position.y =
          layer.baseY + PARTS_DATA[id].explodeOffsetY * p + waveY;

        if (floatAmp > 0.05 && selectedId !== id && !isReducedMotion) {
          layer.group.rotation.z =
            Math.sin(elapsed * 0.75 + idx * 1.4) * 0.01 * floatAmp;
        } else {
          layer.group.rotation.z = THREE.MathUtils.damp(
            layer.group.rotation.z,
            0,
            6,
            delta,
          );
        }
      });

      avgProgress /= LAYER_IDS.length;
      axisMat.opacity = avgProgress * 0.34;

      if (Math.abs(avgProgress - lastSyncedProgress) > 0.012) {
        lastSyncedProgress = avgProgress;
        callbacksRef.current.onExplodeProgressSync(avgProgress);
      }

      // 1. LDS_Sensor: slit optical turret + belt pulley + scan pulse ring
      const ldsFx = layers.LDS_Sensor.fx;
      if (selectedId === 'LDS_Sensor') {
        if (ldsFx.ldsTurret) ldsFx.ldsTurret.rotation.y += delta * 2.9;
        if (ldsFx.ldsBeltPulley) ldsFx.ldsBeltPulley.rotation.y -= delta * 7.2;
        if (ldsFx.ldsScanPulseRing) {
          const pulseT = (elapsed * 0.9) % 1;
          const s = 1 + pulseT * 2.6;
          ldsFx.ldsScanPulseRing.scale.set(s, s, 1);
          (ldsFx.ldsScanPulseRing.material as THREE.MeshBasicMaterial).opacity =
            (1 - pulseT) * 0.56;
        }
      } else {
        // Gentle idle scan spin so internal optical turret reads as alive
        if (ldsFx.ldsTurret) ldsFx.ldsTurret.rotation.y += delta * 0.45;
        if (ldsFx.ldsBeltPulley) ldsFx.ldsBeltPulley.rotation.y -= delta * 1.1;
      }

      // 2. Top_Cover: LED ring halo + rear vertical exhaust vent airflow stream
      const topFx = layers.Top_Cover.fx;
      if (topFx.coverLedRing && selectedId === 'Top_Cover') {
        (topFx.coverLedRing.material as THREE.MeshBasicMaterial).opacity =
          0.42 + Math.sin(elapsed * 3.2) * 0.24;
      }
      if (
        topFx.exhaustParticles &&
        topFx.exhaustSeeds &&
        (selectedId === 'Top_Cover' || selectedId === 'Internal_Core')
      ) {
        const attr = topFx.exhaustParticles.geometry.getAttribute(
          'position',
        ) as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        const seeds = topFx.exhaustSeeds;
        const count = seeds.length / 3;
        for (let i = 0; i < count; i++) {
          const baseAngle = seeds[i * 3];
          const life = (seeds[i * 3 + 1] + elapsed * 1.1) % 1;
          const yOff = seeds[i * 3 + 2] + Math.sin(elapsed * 4 + i) * 0.025;
          const r = 1.76 + life * 1.15;
          arr[i * 3] = Math.sin(baseAngle) * r;
          arr[i * 3 + 1] = yOff + life * 0.08;
          arr[i * 3 + 2] = Math.cos(baseAngle) * r;
        }
        attr.needsUpdate = true;
      }

      // 3. Internal_Core: Nidec 9-blade impeller + rising suction vortex
      const coreFx = layers.Internal_Core.fx;
      if (selectedId === 'Internal_Core') {
        if (coreFx.impellerFan) coreFx.impellerFan.rotation.y += delta * 17.5;
        if (coreFx.airflowParticles && coreFx.airflowParticleSeeds) {
          const posAttr = coreFx.airflowParticles.geometry.getAttribute(
            'position',
          ) as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          const seeds = coreFx.airflowParticleSeeds;
          const count = seeds.length / 3;
          for (let i = 0; i < count; i++) {
            const baseAngle = seeds[i * 3];
            const baseH = seeds[i * 3 + 1];
            const baseR = seeds[i * 3 + 2];
            const cycle = (baseH + elapsed * 1.0) % 1.25;
            const angle = baseAngle + elapsed * 5.4 + cycle * 2.2;
            const radius = baseR * (0.72 + cycle * 0.35);
            arr[i * 3] = Math.cos(angle) * radius;
            arr[i * 3 + 1] = cycle;
            arr[i * 3 + 2] = Math.sin(angle) * radius;
          }
          posAttr.needsUpdate = true;
        }
        if (coreFx.airflowRings) {
          coreFx.airflowRings.forEach((ring, i) => {
            const c = (elapsed * 0.9 + i * 0.33) % 1;
            ring.position.y = 0.08 + c * 1.15;
            const s = 0.85 + c * 0.5;
            ring.scale.set(s, s, 1);
            (ring.material as THREE.MeshBasicMaterial).opacity =
              Math.sin(c * Math.PI) * 0.6;
          });
        }
      } else if (coreFx.impellerFan) {
        coreFx.impellerFan.rotation.y += delta * 0.65;
      }

      // 4. Bottom_Chassis: front cliff-sensor sweep arc
      const chassisSweep = layers.Bottom_Chassis.fx.chassisSensorSweep;
      if (chassisSweep && selectedId === 'Bottom_Chassis') {
        const mat = chassisSweep.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.45 + Math.sin(elapsed * 3.6) * 0.28;
        chassisSweep.rotation.z = Math.PI * 0.02 + Math.sin(elapsed * 1.4) * 0.12;
      }

      // 5. Wheels_Brushes: V-roller, 3-arm side brush, tread drive wheels & caster swivel
      const wbFx = layers.Wheels_Brushes.fx;
      if (selectedId === 'Wheels_Brushes') {
        if (wbFx.sideBrush) wbFx.sideBrush.rotation.y -= delta * 5.4;
        if (wbFx.mainBrush) wbFx.mainBrush.rotation.x += delta * 7.8;
        if (wbFx.driveWheels) {
          wbFx.driveWheels.forEach((w) => {
            w.rotation.x += delta * 4.0;
          });
        }
        if (wbFx.casterFork) {
          wbFx.casterFork.rotation.y = Math.sin(elapsed * 1.8) * 0.45;
        }
      }

      // Arrow-key camera panning: moves camera.position & controls.target together
      const inputX =
        (keysDown.ArrowRight ? 1 : 0) - (keysDown.ArrowLeft ? 1 : 0);
      const inputY =
        (keysDown.ArrowUp ? 1 : 0) - (keysDown.ArrowDown ? 1 : 0);
      if (inputX !== 0 || inputY !== 0) {
        const panSpeed = 3.2 * delta;
        camera.updateMatrixWorld();
        _panRight.setFromMatrixColumn(camera.matrix, 0).normalize();
        _panUp.setFromMatrixColumn(camera.matrix, 1).normalize();
        _panDelta
          .set(0, 0, 0)
          .addScaledVector(_panRight, inputX * panSpeed)
          .addScaledVector(_panUp, inputY * panSpeed);

        const nextTargetX = THREE.MathUtils.clamp(
          controls.target.x + _panDelta.x,
          -6,
          6,
        );
        const nextTargetY = THREE.MathUtils.clamp(
          controls.target.y + _panDelta.y,
          -4.5,
          4.5,
        );
        const nextTargetZ = THREE.MathUtils.clamp(
          controls.target.z + _panDelta.z,
          -6,
          6,
        );
        _panDelta.set(
          nextTargetX - controls.target.x,
          nextTargetY - controls.target.y,
          nextTargetZ - controls.target.z,
        );
        controls.target.add(_panDelta);
        camera.position.add(_panDelta);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      cancelCameraTween();
      killExplodeTweens();
      resizeObserver.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('contextmenu', handleContextMenu);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.removeEventListener('start', cancelCameraTween);
      controls.dispose();
      envTarget.dispose();
      contactTex.dispose();
      textureSet.dispose();
      axisGeo.dispose();
      axisMat.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });

      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  // Fluid staggered explode / reverse reassemble
  useEffect(() => {
    if (explodeTriggerCount === 0) return;
    const engine = engineRef.current;
    engine.killExplodeTweens();

    const orderedIds = explodeTarget
      ? EXPLODE_ORDER
      : [...EXPLODE_ORDER].reverse();
    const targetValue = explodeTarget ? 1 : 0;
    const duration = engine.isReducedMotion ? 0 : explodeTarget ? 0.95 : 0.85;
    const staggerStep = engine.isReducedMotion ? 0 : 0.08;

    orderedIds.forEach((id, idx) => {
      gsap.to(engine.layerProgress[id], {
        value: targetValue,
        duration,
        delay: idx * staggerStep,
        ease: 'expo.out',
        onComplete: () => {
          if (
            idx === orderedIds.length - 1 &&
            engine.selectedId !== null &&
            engine.layers
          ) {
            engine.focusOnLayer(engine.selectedId);
          }
        },
      });
    });
  }, [explodeTarget, explodeTriggerCount]);

  // Continuous explode slider
  useEffect(() => {
    if (sliderTriggerCount === 0 || sliderExplodeValue === null) return;
    const engine = engineRef.current;
    engine.killExplodeTweens();

    LAYER_IDS.forEach((id) => {
      engine.layerProgress[id].value = sliderExplodeValue;
    });
  }, [sliderExplodeValue, sliderTriggerCount]);

  // Selection focusing, dimming, FX activation, Top_Cover lid hinge & camera zoom
  useEffect(() => {
    const engine = engineRef.current;
    engine.selectedId = selectedPartId;
    engine.applyLayerDimming(selectedPartId);
    engine.toggleLayerFxVisibility(selectedPartId);
    engine.animateDustbinLid(selectedPartId === 'Top_Cover');

    if (selectedPartId) {
      engine.focusOnLayer(selectedPartId);
    } else {
      engine.resetCameraView();
    }
  }, [selectedPartId]);

  // Apply per-layer visibility (right-click hide)
  useEffect(() => {
    const engine = engineRef.current;
    engine.hiddenSet = new Set<PartId>(hiddenLayerIds);
    engine.applyLayerVisibility(engine.hiddenSet);
  }, [hiddenLayerIds]);

  // Explicit camera reset trigger
  useEffect(() => {
    if (resetCameraCount === 0) return;
    engineRef.current.resetCameraView();
  }, [resetCameraCount]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden touch-none select-none"
      aria-label="샤오미 미지아 로봇청소기 1세대 3D 인터랙티브 분해도 뷰포트"
    />
  );
}
