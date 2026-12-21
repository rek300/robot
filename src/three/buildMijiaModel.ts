import * as THREE from 'three';
import type { PartId } from '../data/partsData';
import type { MijiaTextureSet } from './proceduralTextures';

export interface LayerFXRig {
  /** LDS_Sensor rotating optical turret & slit-aligned laser beam */
  ldsTurret?: THREE.Object3D;
  ldsBeltPulley?: THREE.Object3D;
  ldsScanGroup?: THREE.Group;
  ldsScanPulseRing?: THREE.Mesh;
  /** Top_Cover hinged half-moon dustbin lid, LED halo & rear exhaust airflow */
  dustbinLidPivot?: THREE.Group;
  coverLedRing?: THREE.Mesh;
  exhaustAirflowGroup?: THREE.Group;
  exhaustParticles?: THREE.Points;
  exhaustSeeds?: Float32Array;
  /** Internal_Core Nidec BLDC impeller & suction vortex */
  impellerFan?: THREE.Object3D;
  airflowVortexGroup?: THREE.Group;
  airflowParticles?: THREE.Points;
  airflowParticleSeeds?: Float32Array;
  airflowRings?: THREE.Mesh[];
  /** Bottom_Chassis cliff/bumper sensor sweep */
  chassisSensorSweep?: THREE.Mesh;
  /** Wheels_Brushes rotating components */
  sideBrush?: THREE.Object3D;
  mainBrush?: THREE.Object3D;
  driveWheels?: THREE.Object3D[];
  casterFork?: THREE.Object3D;
}

export interface BoundLayer {
  id: PartId;
  group: THREE.Group;
  baseY: number;
  fx: LayerFXRig;
}

/** Helper: Create rounded horizontal arc / D-shape in XZ plane via ExtrudeGeometry rotated -PI/2 around X */
function extrudeXZ(
  shape: THREE.Shape,
  depth: number,
  bevelThickness = 0.014,
  bevelSize = 0.012,
  bevelSegments = 3,
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelThickness > 0,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 40,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/** Helper: Build a helical coil spring TubeGeometry */
function createCoilSpring(
  radius: number,
  height: number,
  turns: number,
  tubeRadius: number,
): THREE.TubeGeometry {
  const points: THREE.Vector3[] = [];
  const total = turns * 18;
  for (let i = 0; i <= total; i++) {
    const t = i / total;
    const angle = t * turns * Math.PI * 2;
    points.push(
      new THREE.Vector3(Math.cos(angle) * radius, t * height, Math.sin(angle) * radius),
    );
  }
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, total, tubeRadius, 8, false);
}

/** Helper: Create an accordion pleated HEPA filter geometry */
function createPleatedFilterGeometry(
  width: number,
  height: number,
  depth: number,
  pleats: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const halfW = width / 2;
  const halfD = depth / 2;
  const step = width / pleats;

  shape.moveTo(-halfW, -halfD);
  for (let i = 0; i < pleats; i++) {
    const x0 = -halfW + i * step;
    const xMid = x0 + step * 0.5;
    const x1 = x0 + step;
    shape.lineTo(xMid, halfD);
    shape.lineTo(x1, -halfD);
  }
  const thickness = 0.012;
  for (let i = pleats - 1; i >= 0; i--) {
    const x0 = -halfW + i * step;
    const xMid = x0 + step * 0.5;
    shape.lineTo(xMid, halfD - thickness);
    shape.lineTo(x0, -halfD - thickness);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -height / 2, 0);
  return geo;
}

/**
 * 샤오미 미지아 로봇청소기 1세대 (SDJQR01RR)
 * 초정밀 절차적 5층 3D 모델 빌더
 * - 실물 비율 기준: 직경 345mm (R ≈ 1.725 unit), +Z: 전면, -Z: 후방
 */
export function buildMijiaModel(tex: MijiaTextureSet): Record<PartId, BoundLayer> {
  // ---------------------------------------------------------------------------
  // 공통 PBR 재질 라이브러리 (인접 부품 간 roughness/metalness 강한 대비 확보)
  // ---------------------------------------------------------------------------
  const matteWhiteAbs = new THREE.MeshPhysicalMaterial({
    color: 0xeef1f5,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.14,
    clearcoatRoughness: 0.48,
    bumpMap: tex.absBump,
    bumpScale: 0.004,
    roughnessMap: tex.absRoughness,
  });

  const coolOffWhite = new THREE.MeshStandardMaterial({
    color: 0xdce1e8,
    roughness: 0.46,
    metalness: 0.05,
  });

  const seamDark = new THREE.MeshStandardMaterial({
    color: 0x0d1118,
    roughness: 0.88,
    metalness: 0.08,
  });

  const darkChassisMat = new THREE.MeshStandardMaterial({
    color: 0x262d38,
    roughness: 0.68,
    metalness: 0.16,
    bumpMap: tex.absBump,
    bumpScale: 0.005,
  });

  const brushedSilver = new THREE.MeshStandardMaterial({
    color: 0xb8c2d0,
    roughness: 0.24,
    metalness: 0.9,
  });

  const machinedSteel = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.88,
  });

  const mijiaOrange = new THREE.MeshPhysicalMaterial({
    color: 0xf97316,
    roughness: 0.36,
    metalness: 0.06,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
  });

  const rubberBlack = new THREE.MeshStandardMaterial({
    color: 0x161b24,
    roughness: 0.92,
    metalness: 0.04,
  });

  const sensorAcrylic = new THREE.MeshPhysicalMaterial({
    color: 0x090f1a,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.25,
  });

  const dustbinClearMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    roughness: 0.18,
    metalness: 0.04,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    side: THREE.DoubleSide,
  });

  const batteryBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x2563eb,
    roughness: 0.32,
    metalness: 0.1,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25,
  });

  const kaptonTapeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.34,
    metalness: 0.18,
    transparent: true,
    opacity: 0.88,
  });

  const copperGoldMat = new THREE.MeshStandardMaterial({
    color: 0xd4a442,
    roughness: 0.28,
    metalness: 0.92,
  });

  const nickelTabMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    roughness: 0.25,
    metalness: 0.92,
  });

  // ===========================================================================
  // 1. LDS_Sensor (상단 레이저 포탑 — 후방 오프셋 + 측면 틈새 광학 터렛)
  // ===========================================================================
  const ldsGroup = new THREE.Group();
  ldsGroup.name = 'LDS_Sensor';
  const ldsBaseY = 0.58;
  ldsGroup.position.set(0, ldsBaseY, 0);

  const turretZ = -0.34; // 미지아 1세대 특유의 후방 오프셋

  // 하부 고정 칼라 (LatheGeometry 계단형 베젤)
  const collarProfile = [
    new THREE.Vector2(0.0, -0.05),
    new THREE.Vector2(0.55, -0.05),
    new THREE.Vector2(0.54, 0.0),
    new THREE.Vector2(0.49, 0.04),
    new THREE.Vector2(0.46, 0.05),
    new THREE.Vector2(0.46, 0.02),
    new THREE.Vector2(0.0, 0.02),
  ];
  const collarMesh = new THREE.Mesh(new THREE.LatheGeometry(collarProfile, 48), matteWhiteAbs);
  collarMesh.position.set(0, 0, turretZ);
  collarMesh.castShadow = true;
  collarMesh.receiveShadow = true;
  ldsGroup.add(collarMesh);

  // 측면 틈새 안쪽 바닥 어두운 베이스 플레이트
  const innerDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.44, 0.02, 40),
    darkChassisMat,
  );
  innerDeck.position.set(0, 0.025, turretZ);
  ldsGroup.add(innerDeck);

  // 포탑 지지 기둥 4개 (개구부 틈새를 넓게 열어 내부 회전 모듈이 선명히 보이게 배치)
  const pillarGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.17, 12);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const pillar = new THREE.Mesh(pillarGeo, coolOffWhite);
    pillar.position.set(Math.cos(a) * 0.415, 0.12, turretZ + Math.sin(a) * 0.415);
    ldsGroup.add(pillar);
  }

  // 소형 구동 벨트 풀리 & 고무 벨트 (내부 실물 디테일)
  const ldsBeltPulley = new THREE.Group();
  ldsBeltPulley.position.set(0.28, 0.06, turretZ + 0.16);
  const pulleyWheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.04, 18),
    mijiaOrange,
  );
  const motorCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.02, 16),
    brushedSilver,
  );
  motorCap.position.y = 0.03;
  ldsBeltPulley.add(pulleyWheel, motorCap);
  ldsGroup.add(ldsBeltPulley);

  // 고무 구동 벨트 (TubeGeometry 폐루프)
  const beltCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.22, 0.055, turretZ + 0.0),
      new THREE.Vector3(0.0, 0.055, turretZ - 0.22),
      new THREE.Vector3(0.26, 0.055, turretZ + 0.11),
      new THREE.Vector3(0.32, 0.055, turretZ + 0.18),
      new THREE.Vector3(0.24, 0.055, turretZ + 0.21),
      new THREE.Vector3(-0.08, 0.055, turretZ + 0.21),
    ],
    true,
  );
  const beltMesh = new THREE.Mesh(
    new THREE.TubeGeometry(beltCurve, 40, 0.009, 6, true),
    rubberBlack,
  );
  ldsGroup.add(beltMesh);

  // 회전하는 적외선 광학 터렛 (시그니처 주황색 포인트 링 포함)
  const ldsTurret = new THREE.Group();
  ldsTurret.position.set(0, 0.11, turretZ);

  const rotorBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.255, 0.1, 32),
    darkChassisMat,
  );
  ldsTurret.add(rotorBody);

  // 시그니처 오렌지 포인트 링 (터렛 외주)
  const orangeTurretBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.248, 0.016, 12, 36),
    mijiaOrange,
  );
  orangeTurretBand.rotation.x = Math.PI / 2;
  orangeTurretBand.position.y = -0.025;
  ldsTurret.add(orangeTurretBand);

  // 발광/수광 듀얼 광학 렌즈 배럴 (앞쪽 측면 틈새로 조준)
  const emitterHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.075, 0.09),
    mijiaOrange,
  );
  emitterHousing.position.set(-0.07, 0.008, 0.23);
  ldsTurret.add(emitterHousing);

  const receiverHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.075, 0.09),
    brushedSilver,
  );
  receiverHousing.position.set(0.07, 0.008, 0.23);
  ldsTurret.add(receiverHousing);

  const lensBarrelGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.035, 18);
  lensBarrelGeo.rotateX(Math.PI / 2);
  const emitterLens = new THREE.Mesh(lensBarrelGeo, sensorAcrylic);
  emitterLens.position.set(-0.07, 0.008, 0.275);
  const receiverLens = new THREE.Mesh(lensBarrelGeo, sensorAcrylic);
  receiverLens.position.set(0.07, 0.008, 0.275);
  ldsTurret.add(emitterLens, receiverLens);

  // 발광부 작은 시안 IR 코어 점
  const irCoreDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  irCoreDot.position.set(-0.07, 0.008, 0.292);
  ldsTurret.add(irCoreDot);

  // 정밀 레이저 스캔 빔 연출 (포탑 틈새 높이의 발광 렌즈 입구에서만 수평으로 방출)
  const ldsScanGroup = new THREE.Group();
  ldsScanGroup.position.set(-0.07, 0.008, 0.295);
  ldsScanGroup.visible = false;

  // 수평 부채꼴 스캔 시트 (위아래 캡을 뚫지 않는 평면형 빔)
  const fanShape = new THREE.Shape();
  fanShape.moveTo(0, 0);
  fanShape.absarc(0, 0, 2.85, -0.22, 0.22, false);
  fanShape.closePath();
  const fanGeo = new THREE.ShapeGeometry(fanShape, 24);
  fanGeo.rotateX(-Math.PI / 2);
  fanGeo.rotateY(-Math.PI / 2); // +Z 정면 방향
  const fanMesh = new THREE.Mesh(
    fanGeo,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ldsScanGroup.add(fanMesh);

  // 초정밀 중심 레이저 광선
  const rayGeo = new THREE.CylinderGeometry(0.008, 0.008, 2.9, 8);
  rayGeo.rotateX(Math.PI / 2);
  rayGeo.translate(0, 0, 1.45);
  const rayMesh = new THREE.Mesh(
    rayGeo,
    new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ldsScanGroup.add(rayMesh);

  // 수광부로 되돌아오는 얇은 반사 에코 라인
  const echoGeo = new THREE.CylinderGeometry(0.004, 0.004, 2.8, 6);
  echoGeo.rotateX(Math.PI / 2);
  echoGeo.rotateY(-0.05);
  echoGeo.translate(0.07, 0, 1.4);
  const echoLine = new THREE.Mesh(
    echoGeo,
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ldsScanGroup.add(echoLine);
  ldsTurret.add(ldsScanGroup);
  ldsGroup.add(ldsTurret);

  // 상단 압력 감지 보호 캡 (LatheGeometry 정교한 챔퍼 곡률)
  const capProfile = [
    new THREE.Vector2(0.0, 0.265),
    new THREE.Vector2(0.39, 0.265),
    new THREE.Vector2(0.435, 0.258),
    new THREE.Vector2(0.465, 0.238),
    new THREE.Vector2(0.47, 0.205),
    new THREE.Vector2(0.445, 0.195),
    new THREE.Vector2(0.0, 0.195),
  ];
  const topCapMesh = new THREE.Mesh(new THREE.LatheGeometry(capProfile, 56), matteWhiteAbs);
  topCapMesh.position.set(0, 0, turretZ);
  topCapMesh.castShadow = true;
  ldsGroup.add(topCapMesh);

  // 상단 캡 메탈릭 실버/그레이 베벨 링
  const silverCapRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.405, 0.018, 14, 56),
    brushedSilver,
  );
  silverCapRing.rotation.x = Math.PI / 2;
  silverCapRing.position.set(0, 0.264, turretZ);
  ldsGroup.add(silverCapRing);

  // 상단 캡 원판 (Mijia 스타일 심볼 & 한글·영문 각인)
  const capTopDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.392, 48),
    new THREE.MeshStandardMaterial({
      map: tex.ldsCapColor,
      roughness: 0.32,
      metalness: 0.18,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  capTopDisc.rotation.x = -Math.PI / 2;
  capTopDisc.position.set(0, 0.267, turretZ);
  ldsGroup.add(capTopDisc);

  // 360° 수평 스캔 파동 링 (선택 시 발산)
  const ldsScanPulseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.6, 56),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  ldsScanPulseRing.rotation.x = -Math.PI / 2;
  ldsScanPulseRing.position.set(0, 0.118, turretZ);
  ldsScanPulseRing.visible = false;
  ldsGroup.add(ldsScanPulseRing);

  // ===========================================================================
  // 2. Top_Cover (매트 화이트 쉘 + 반달형 개폐 힌지 덮개 + 듀얼 버튼 + 범퍼 + 배기구)
  // ===========================================================================
  const topCoverGroup = new THREE.Group();
  topCoverGroup.name = 'Top_Cover';
  const topCoverBaseY = 0.31;
  topCoverGroup.position.set(0, topCoverBaseY, 0);

  // 외장 하부 스커트 (후방 180° 고정 바디 + 상단 라운딩 베벨)
  const rearSkirtGeo = new THREE.CylinderGeometry(
    1.725,
    1.73,
    0.26,
    56,
    1,
    true,
    Math.PI * 0.5,
    Math.PI,
  );
  const rearSkirtMat = matteWhiteAbs.clone();
  rearSkirtMat.side = THREE.DoubleSide;
  const rearSkirt = new THREE.Mesh(rearSkirtGeo, rearSkirtMat);
  rearSkirt.position.y = 0.01;
  rearSkirt.castShadow = true;
  rearSkirt.receiveShadow = true;
  topCoverGroup.add(rearSkirt);

  // 상단 외장 고정 프레임 베이스 (다크 내부 음각 틈새 역할)
  const innerSeamRim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.705, 1.705, 0.04, 56),
    seamDark,
  );
  innerSeamRim.position.y = 0.11;
  topCoverGroup.add(innerSeamRim);

  // 고정 상판 — 후방 D-쉘 (Shape Y = -Z → y >= -0.06은 z <= 0.06)
  const rearDeckShape = new THREE.Shape();
  rearDeckShape.moveTo(-1.705, -0.06);
  rearDeckShape.lineTo(1.705, -0.06);
  rearDeckShape.absarc(0, 0, 1.705, -0.035, Math.PI + 0.035, false);
  rearDeckShape.closePath();
  const rearDeckGeo = extrudeXZ(rearDeckShape, 0.055, 0.018, 0.018, 4);
  const rearDeck = new THREE.Mesh(rearDeckGeo, matteWhiteAbs);
  rearDeck.position.y = 0.105;
  rearDeck.castShadow = true;
  rearDeck.receiveShadow = true;
  topCoverGroup.add(rearDeck);

  // LDS 포탑이 앉는 원형 리세스 림 베젤 (z = -0.34)
  const ldsSeatRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.555, 0.025, 12, 48),
    coolOffWhite,
  );
  ldsSeatRing.rotation.x = Math.PI / 2;
  ldsSeatRing.position.set(0, 0.172, -0.34);
  topCoverGroup.add(ldsSeatRing);

  // 고정 전방 상판 테두리 (반달형 덮개 바깥쪽: r=1.705, 안쪽: 덮개 개구부 구멍)
  const frontDeckShape = new THREE.Shape();
  frontDeckShape.moveTo(-1.705, -0.09);
  frontDeckShape.absarc(0, 0, 1.705, Math.PI + 0.05, Math.PI * 2 - 0.05, false);
  frontDeckShape.closePath();
  // 반달형 먼지통 개구부 구멍 (중심 z = 0.16, r = 1.05 → 전면 z = 1.21, 전면 버튼 영역 1.32~1.56과 완전 분리!)
  const lidHole = new THREE.Path();
  lidHole.moveTo(-1.05, -0.16);
  lidHole.lineTo(1.05, -0.16);
  lidHole.absarc(0, -0.16, 1.05, 0, Math.PI, true);
  lidHole.closePath();
  frontDeckShape.holes.push(lidHole);

  const frontDeckGeo = extrudeXZ(frontDeckShape, 0.055, 0.016, 0.015, 3);
  const frontDeck = new THREE.Mesh(frontDeckGeo, matteWhiteAbs);
  frontDeck.position.y = 0.105;
  frontDeck.castShadow = true;
  frontDeck.receiveShadow = true;
  topCoverGroup.add(frontDeck);

  // 반달형 덮개 개구부 틈새 음각 섀도우 라인
  const lidSeamEdgeShape = new THREE.Shape();
  lidSeamEdgeShape.moveTo(-1.06, -0.155);
  lidSeamEdgeShape.lineTo(1.06, -0.155);
  lidSeamEdgeShape.absarc(0, -0.155, 1.06, 0, Math.PI, true);
  lidSeamEdgeShape.closePath();
  const lidSeamCut = new THREE.Path();
  lidSeamCut.moveTo(-1.025, -0.17);
  lidSeamCut.lineTo(1.025, -0.17);
  lidSeamCut.absarc(0, -0.17, 1.025, 0, Math.PI, true);
  lidSeamCut.closePath();
  lidSeamEdgeShape.holes.push(lidSeamCut);
  const seamRimMesh = new THREE.Mesh(
    extrudeXZ(lidSeamEdgeShape, 0.02, 0, 0, 1),
    seamDark,
  );
  seamRimMesh.position.y = 0.152;
  topCoverGroup.add(seamRimMesh);

  // ----- 개폐 가능한 반달형 먼지통 덮개 (힌지 피벗 z = 0.16, y = 0.165) -----
  const dustbinLidPivot = new THREE.Group();
  dustbinLidPivot.position.set(0, 0.165, 0.16);

  // 힌지 너클 2개
  const hingeGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.24, 14);
  hingeGeo.rotateZ(Math.PI / 2);
  [-0.58, 0.58].forEach((hx) => {
    const knuckle = new THREE.Mesh(hingeGeo, brushedSilver);
    knuckle.position.set(hx, -0.008, 0);
    dustbinLidPivot.add(knuckle);
  });

  // 반달형 도어 본체 (피벗 로컬: r = 1.015)
  const lidShape = new THREE.Shape();
  lidShape.moveTo(-1.015, 0);
  lidShape.lineTo(1.015, 0);
  lidShape.absarc(0, 0, 1.015, 0, Math.PI, true);
  lidShape.closePath();
  const lidMesh = new THREE.Mesh(
    extrudeXZ(lidShape, 0.028, 0.014, 0.012, 3),
    matteWhiteAbs,
  );
  lidMesh.position.y = -0.024;
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  dustbinLidPivot.add(lidMesh);

  // 덮개 앞쪽 끝 손가락 걸이(오목한 리프트 노치)
  const notchTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.014, 0.052),
    coolOffWhite,
  );
  notchTrim.position.set(0, 0.014, 0.94);
  dustbinLidPivot.add(notchTrim);
  const notchShadow = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.01, 0.026),
    seamDark,
  );
  notchShadow.position.set(0, 0.017, 0.962);
  dustbinLidPivot.add(notchShadow);

  // 덮개 안쪽 면 한글·영문 먼지통 분리 안내 라벨 (뚜껑이 열렸을 때 선명히 보임!)
  const undersideLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.16, 0.56),
    new THREE.MeshStandardMaterial({
      map: tex.lidUndersideColor,
      roughness: 0.45,
      metalness: 0.04,
      side: THREE.FrontSide,
    }),
  );
  undersideLabel.rotation.x = Math.PI / 2;
  undersideLabel.position.set(0, -0.04, 0.46);
  dustbinLidPivot.add(undersideLabel);

  topCoverGroup.add(dustbinLidPivot);

  // ----- 알약 형태 듀얼 물리 버튼 모듈 (전방 끝 z = 1.44) -----
  const pillGroup = new THREE.Group();
  pillGroup.position.set(0, 0.168, 1.46);

  const pillShape = new THREE.Shape();
  pillShape.absarc(-0.18, 0, 0.115, Math.PI * 0.5, Math.PI * 1.5, false);
  pillShape.absarc(0.18, 0, 0.115, -Math.PI * 0.5, Math.PI * 0.5, false);
  pillShape.closePath();

  const pillBezel = new THREE.Mesh(
    extrudeXZ(pillShape, 0.018, 0.008, 0.008, 3),
    coolOffWhite,
  );
  pillGroup.add(pillBezel);

  // 은은한 LED 링 조명 (알약 베젤 외곽)
  const pillLedMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const powerLedHalo = new THREE.Mesh(new THREE.RingGeometry(0.088, 0.104, 32), pillLedMat);
  powerLedHalo.rotation.x = -Math.PI / 2;
  powerLedHalo.position.set(-0.14, 0.029, 0);
  pillGroup.add(powerLedHalo);

  // 전원 버튼 (좌측 원형 아이콘)
  const pBtnCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.088, 0.024, 32),
    [
      coolOffWhite,
      new THREE.MeshStandardMaterial({
        map: tex.powerBtnColor,
        roughness: 0.3,
        metalness: 0.06,
      }),
      coolOffWhite,
    ],
  );
  pBtnCap.position.set(-0.14, 0.022, 0);
  pillGroup.add(pBtnCap);

  // 홈 복귀 버튼 (우측 집 모양 아이콘)
  const hBtnCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.088, 0.024, 32),
    [
      coolOffWhite,
      new THREE.MeshStandardMaterial({
        map: tex.homeBtnColor,
        roughness: 0.3,
        metalness: 0.06,
      }),
      coolOffWhite,
    ],
  );
  hBtnCap.position.set(0.14, 0.022, 0);
  pillGroup.add(hBtnCap);

  topCoverGroup.add(pillGroup);

  // ----- 전방 180° 탄성 충돌 범퍼 (분할선 + 하단 고무 완충 띠) -----
  const bumperRadius = 1.755;
  const bumperGeo = new THREE.CylinderGeometry(
    bumperRadius,
    bumperRadius + 0.006,
    0.26,
    56,
    1,
    true,
    -Math.PI * 0.485,
    Math.PI * 0.97,
  );
  const bumperMat = matteWhiteAbs.clone();
  bumperMat.side = THREE.DoubleSide;
  const frontBumper = new THREE.Mesh(bumperGeo, bumperMat);
  frontBumper.position.y = -0.005;
  frontBumper.castShadow = true;
  topCoverGroup.add(frontBumper);

  // 범퍼 상단 분할선(어두운 갭 테두리)
  const bumperGapRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.742, 0.012, 8, 56, Math.PI * 0.97),
    seamDark,
  );
  bumperGapRim.rotation.x = Math.PI / 2;
  bumperGapRim.rotation.z = Math.PI * 0.015;
  bumperGapRim.position.y = 0.125;
  topCoverGroup.add(bumperGapRim);

  // 범퍼 하단 블랙 고무 충격 흡수 띠
  const bumperRubberBand = new THREE.Mesh(
    new THREE.CylinderGeometry(
      bumperRadius + 0.012,
      bumperRadius + 0.012,
      0.042,
      56,
      1,
      true,
      -Math.PI * 0.47,
      Math.PI * 0.94,
    ),
    rubberBlack,
  );
  bumperRubberBand.position.y = -0.105;
  topCoverGroup.add(bumperRubberBand);

  // 전방 적외선 도킹 센서 윈도우 (범퍼 정면 검은 아크릴 밴드)
  const irDockWindow = new THREE.Mesh(
    new THREE.CylinderGeometry(
      bumperRadius + 0.006,
      bumperRadius + 0.006,
      0.072,
      40,
      1,
      true,
      -0.46,
      0.92,
    ),
    sensorAcrylic,
  );
  irDockWindow.position.y = 0.01;
  topCoverGroup.add(irDockWindow);

  // 우측 측면 초음파 벽면 추적 센서 창 (+X 전면 우측 측면)
  const wallSensorGroup = new THREE.Group();
  const wsAngle = Math.PI * 0.34;
  wallSensorGroup.position.set(
    Math.sin(wsAngle) * (bumperRadius + 0.008),
    0.005,
    Math.cos(wsAngle) * (bumperRadius + 0.008),
  );
  wallSensorGroup.rotation.y = wsAngle;
  const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.095, 0.025), darkChassisMat);
  const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.072, 0.028), sensorAcrylic);
  wallSensorGroup.add(wsFrame, wsGlass);
  // 초음파 진동자 듀얼 실버 링
  [-0.055, 0.055].forEach((tx) => {
    const trans = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.004, 8, 18),
      brushedSilver,
    );
    trans.position.set(tx, 0, 0.016);
    wallSensorGroup.add(trans);
  });
  topCoverGroup.add(wallSensorGroup);

  // ----- 후방 세로형 검은색 배기구(에어벤트) 슬릿 디테일 (InstancedMesh) -----
  const ventBacking = new THREE.Mesh(
    new THREE.CylinderGeometry(
      1.705,
      1.705,
      0.16,
      36,
      1,
      true,
      Math.PI - 0.92,
      1.84,
    ),
    seamDark,
  );
  ventBacking.position.y = 0.0;
  topCoverGroup.add(ventBacking);

  const slitCount = 34;
  const slitGeo = new THREE.BoxGeometry(0.022, 0.14, 0.036);
  const slitInst = new THREE.InstancedMesh(slitGeo, rubberBlack, slitCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < slitCount; i++) {
    const frac = i / (slitCount - 1);
    const angle = Math.PI - 0.88 + frac * 1.76; // -Z 후방 아크
    dummy.position.set(Math.sin(angle) * 1.724, 0.0, Math.cos(angle) * 1.724);
    dummy.rotation.set(0, angle, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    slitInst.setMatrixAt(i, dummy.matrix);
  }
  slitInst.instanceMatrix.needsUpdate = true;
  slitInst.computeBoundingSphere();
  topCoverGroup.add(slitInst);

  // Top_Cover 선택 강조 LED 링
  const coverLedRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.018, 10, 64),
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  coverLedRing.rotation.x = Math.PI / 2;
  coverLedRing.position.y = 0.15;
  coverLedRing.visible = false;
  topCoverGroup.add(coverLedRing);

  // 후방 배기구 공기 배출 파티클 FX (Top_Cover 또는 Internal_Core 선택 시 활성)
  const exhaustAirflowGroup = new THREE.Group();
  exhaustAirflowGroup.visible = false;
  const exCount = 84;
  const exPos = new Float32Array(exCount * 3);
  const exSeeds = new Float32Array(exCount * 3); // [angle, lifeOffset, yOffset]
  for (let i = 0; i < exCount; i++) {
    const angle = Math.PI - 0.8 + (i / exCount) * 1.6;
    const life = Math.random();
    const yOff = (Math.random() - 0.5) * 0.1;
    exSeeds[i * 3] = angle;
    exSeeds[i * 3 + 1] = life;
    exSeeds[i * 3 + 2] = yOff;
    const r = 1.76 + life * 1.05;
    exPos[i * 3] = Math.sin(angle) * r;
    exPos[i * 3 + 1] = yOff;
    exPos[i * 3 + 2] = Math.cos(angle) * r;
  }
  const exGeo = new THREE.BufferGeometry();
  exGeo.setAttribute('position', new THREE.BufferAttribute(exPos, 3));
  const exhaustParticles = new THREE.Points(
    exGeo,
    new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.055,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  exhaustAirflowGroup.add(exhaustParticles);
  topCoverGroup.add(exhaustAirflowGroup);

  // ===========================================================================
  // 3. Internal_Core (8셀 4S2P 배터리 · 다층 PCB · Nidec BLDC · 420ml 먼지통 · E11 HEPA)
  // ===========================================================================
  const coreGroup = new THREE.Group();
  coreGroup.name = 'Internal_Core';
  const coreBaseY = 0.09;
  coreGroup.position.set(0, coreBaseY, 0);

  // 내부 캐리어 섀시 트레이
  const carrierTray = new THREE.Mesh(
    new THREE.CylinderGeometry(1.58, 1.56, 0.055, 48),
    darkChassisMat,
  );
  carrierTray.receiveShadow = true;
  coreGroup.add(carrierTray);

  // 구획 분리 리브 벽체 (내부 구조감)
  const ribWallA = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 1.3), darkChassisMat);
  ribWallA.position.set(-0.08, 0.12, -0.52);
  coreGroup.add(ribWallA);

  // ----- (A) 8× 18650 리튬이온 배터리팩 (4S2P, 파란 수축 튜브 + 니켈 탭 + 캡톤 테이프) -----
  const batteryGroup = new THREE.Group();
  batteryGroup.position.set(0.0, 0.125, -0.82);

  // 4S2P 가로 2단 × 4열 배열 (총 8셀)
  const cellGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.64, 20);
  cellGeo.rotateZ(Math.PI / 2);
  const terminalGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.025, 14);
  terminalGeo.rotateZ(Math.PI / 2);

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const cx = (row === 0 ? -0.34 : 0.34);
      const cz = -0.27 + col * 0.185;
      const cell = new THREE.Mesh(cellGeo, batteryBlueMat);
      cell.position.set(cx, 0, cz);
      cell.castShadow = true;
      batteryGroup.add(cell);

      // 양극 금속 단자
      const term = new THREE.Mesh(terminalGeo, nickelTabMat);
      term.position.set(cx + (row === 0 ? -0.325 : 0.325), 0, cz);
      batteryGroup.add(term);
    }
  }

  // 스폿 용접 니켈 버스바 스트립
  [-0.668, 0.668, 0].forEach((bx) => {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.09, 0.62), nickelTabMat);
    bar.position.set(bx, 0, 0.01);
    batteryGroup.add(bar);
  });

  // 노란색 캡톤 절연 테이프 밴드 (양 끝)
  [-0.56, 0.56].forEach((tx) => {
    const tape = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.195, 0.78), kaptonTapeMat);
    tape.position.set(tx, 0, 0.01);
    batteryGroup.add(tape);
  });

  // 상단 한글·영문 정격 사양 라벨 스티커
  const batSticker = new THREE.Mesh(
    new THREE.PlaneGeometry(1.16, 0.58),
    new THREE.MeshStandardMaterial({
      map: tex.batteryLabel,
      roughness: 0.34,
      metalness: 0.08,
    }),
  );
  batSticker.rotation.x = -Math.PI / 2;
  batSticker.position.set(0, 0.099, 0.01);
  batteryGroup.add(batSticker);

  // 배터리 → 메인보드 전원 와이어 하네스 (적/흑)
  const batRedCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.68, 0.02, 0.2),
    new THREE.Vector3(-0.92, 0.08, 0.38),
    new THREE.Vector3(-0.76, 0.05, 0.65),
  ]);
  batteryGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(batRedCurve, 20, 0.014, 8, false),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 }),
    ),
  );
  const batBlkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.68, -0.02, 0.24),
    new THREE.Vector3(-0.88, 0.05, 0.44),
    new THREE.Vector3(-0.72, 0.04, 0.68),
  ]);
  batteryGroup.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(batBlkCurve, 20, 0.014, 8, false),
      rubberBlack,
    ),
  );

  coreGroup.add(batteryGroup);

  // ----- (B) 다층 녹색 PCB 메인보드 (Allwinner R16 · STM32 · 콘덴서 · 구리 패턴) -----
  const pcbGroup = new THREE.Group();
  pcbGroup.position.set(-0.6, 0.06, -0.02);

  const pcbMat = new THREE.MeshStandardMaterial({
    map: tex.pcbColor,
    bumpMap: tex.pcbBump,
    bumpScale: 0.006,
    roughness: 0.42,
    metalness: 0.28,
  });
  const pcbBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.036, 0.78),
    [
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.6 }),
      pcbMat,
      pcbMat,
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.6 }),
    ],
  );
  pcbBoard.castShadow = true;
  pcbGroup.add(pcbBoard);

  // Allwinner R16 쿼드코어 SoC
  const awChip = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.032, 0.26),
    [
      darkChassisMat,
      darkChassisMat,
      new THREE.MeshStandardMaterial({ map: tex.chipAllwinner, roughness: 0.45 }),
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
    ],
  );
  awChip.position.set(-0.18, 0.032, -0.06);
  pcbGroup.add(awChip);

  // STM32F103 MCU 칩셋
  const stmChip = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.026, 0.18),
    [
      darkChassisMat,
      darkChassisMat,
      new THREE.MeshStandardMaterial({ map: tex.chipStm32, roughness: 0.45 }),
      darkChassisMat,
      darkChassisMat,
      darkChassisMat,
    ],
  );
  stmChip.position.set(0.22, 0.028, 0.12);
  pcbGroup.add(stmChip);

  // EMI RF 실드 캔
  const emiCan = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.045, 0.22),
    brushedSilver,
  );
  emiCan.position.set(0.26, 0.04, -0.2);
  pcbGroup.add(emiCan);

  // 원통형 전해 콘덴서 4개
  const capGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.11, 16);
  const capPositions: [number, number][] = [
    [-0.42, 0.24],
    [-0.3, 0.28],
    [0.42, 0.28],
    [0.44, -0.02],
  ];
  capPositions.forEach(([cx, cz]) => {
    const cap = new THREE.Mesh(capGeo, rubberBlack);
    cap.position.set(cx, 0.072, cz);
    const capTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.01, 16),
      brushedSilver,
    );
    capTop.position.set(cx, 0.128, cz);
    pcbGroup.add(cap, capTop);
  });

  // SMD 부품 군집 (InstancedMesh)
  const smdGeo = new THREE.BoxGeometry(0.04, 0.018, 0.026);
  const smdMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.4, metalness: 0.5 });
  const smdCount = 28;
  const smdInst = new THREE.InstancedMesh(smdGeo, smdMat, smdCount);
  for (let i = 0; i < smdCount; i++) {
    const row = Math.floor(i / 7);
    const col = i % 7;
    dummy.position.set(-0.46 + col * 0.145, 0.026, -0.35 + row * 0.23);
    dummy.rotation.set(0, (i % 2) * Math.PI * 0.5, 0);
    dummy.scale.set(1 + (i % 3) * 0.2, 1, 1);
    dummy.updateMatrix();
    smdInst.setMatrixAt(i, dummy.matrix);
  }
  smdInst.instanceMatrix.needsUpdate = true;
  smdInst.computeBoundingSphere();
  pcbGroup.add(smdInst);

  // 흰색 JST 커넥터 헤더 3개
  [
    [-0.45, -0.36],
    [0.05, -0.36],
    [0.42, 0.14],
  ].forEach(([jx, jz]) => {
    const jst = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.048, 0.065), coolOffWhite);
    jst.position.set(jx, 0.04, jz);
    pcbGroup.add(jst);
  });

  coreGroup.add(pcbGroup);

  // ----- (C) 일본 Nidec BLDC 흡입 팬 터빈 하우징 (볼류트 형태 + 9날 임펠러) -----
  const nidecGroup = new THREE.Group();
  nidecGroup.position.set(0.62, 0.055, -0.02);

  // 달팽이관(볼류트) 외형
  const voluteShape = new THREE.Shape();
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r = 0.34 + 0.09 * (i / 36);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) voluteShape.moveTo(x, y);
    else voluteShape.lineTo(x, y);
  }
  voluteShape.lineTo(0.45, -0.18);
  voluteShape.lineTo(0.35, -0.45);
  voluteShape.closePath();

  const voluteMesh = new THREE.Mesh(
    extrudeXZ(voluteShape, 0.21, 0.015, 0.015, 3),
    coolOffWhite,
  );
  voluteMesh.castShadow = true;
  nidecGroup.add(voluteMesh);

  // 상단 흡입 플랜지 링 & 구리 스테이터 내부링
  const intakeFlange = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.024, 12, 32),
    brushedSilver,
  );
  intakeFlange.rotation.x = Math.PI / 2;
  intakeFlange.position.y = 0.228;
  nidecGroup.add(intakeFlange);

  const statorRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.025, 10, 24),
    copperGoldMat,
  );
  statorRing.rotation.x = Math.PI / 2;
  statorRing.position.y = 0.14;
  nidecGroup.add(statorRing);

  // Nidec BLDC 스티커 라벨
  const nidecBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.21),
    new THREE.MeshStandardMaterial({
      map: tex.nidecLabel,
      roughness: 0.35,
      metalness: 0.12,
    }),
  );
  nidecBadge.rotation.x = -Math.PI / 2;
  nidecBadge.position.set(0.06, 0.23, 0.32);
  nidecGroup.add(nidecBadge);

  // 회전하는 9날 곡면 BLDC 임펠러 팬
  const impellerFan = new THREE.Group();
  impellerFan.position.set(0, 0.185, 0);
  const fanHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.095, 0.065, 24),
    darkChassisMat,
  );
  const hubAccent = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.072, 16),
    mijiaOrange,
  );
  impellerFan.add(fanHub, hubAccent);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0.07, 0);
  bladeShape.quadraticCurveTo(0.15, 0.05, 0.22, 0.03);
  bladeShape.lineTo(0.22, 0.005);
  bladeShape.quadraticCurveTo(0.14, 0.02, 0.07, -0.02);
  bladeShape.closePath();
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.052,
    bevelEnabled: false,
  });
  bladeGeo.rotateX(-Math.PI / 2);
  bladeGeo.translate(0, -0.026, 0);
  for (let i = 0; i < 9; i++) {
    const blade = new THREE.Mesh(bladeGeo, machinedSteel);
    blade.rotation.y = (i / 9) * Math.PI * 2;
    impellerFan.add(blade);
  }
  nidecGroup.add(impellerFan);

  // 흡입 와류(Airflow Vortex) 시각 연출 (Internal_Core 선택 시 활성)
  const airflowVortexGroup = new THREE.Group();
  airflowVortexGroup.position.set(0, 0.24, 0);
  airflowVortexGroup.visible = false;

  const vCount = 80;
  const vPos = new Float32Array(vCount * 3);
  const vSeeds = new Float32Array(vCount * 3);
  for (let i = 0; i < vCount; i++) {
    const a = (i / vCount) * Math.PI * 6;
    const h = (i / vCount) * 1.2;
    const r = 0.16 + (i / vCount) * 0.26;
    vSeeds[i * 3] = a;
    vSeeds[i * 3 + 1] = h;
    vSeeds[i * 3 + 2] = r;
    vPos[i * 3] = Math.cos(a) * r;
    vPos[i * 3 + 1] = h;
    vPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const vGeo = new THREE.BufferGeometry();
  vGeo.setAttribute('position', new THREE.BufferAttribute(vPos, 3));
  const airflowParticles = new THREE.Points(
    vGeo,
    new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.06,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  airflowVortexGroup.add(airflowParticles);

  const airflowRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.24 + i * 0.09, 0.011, 8, 36),
      new THREE.MeshBasicMaterial({
        color: i === 0 ? 0xbae6fd : 0x38bdf8,
        transparent: true,
        opacity: 0.55 - i * 0.12,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.14 + i * 0.28;
    airflowVortexGroup.add(ring);
    airflowRings.push(ring);
  }
  nidecGroup.add(airflowVortexGroup);
  coreGroup.add(nidecGroup);

  // ----- (D) 반투명 420ml 먼지통 + 주름진 흰색 E11 HEPA 필터 (전방 중앙 — 덮개 개방 시 노출!) -----
  const dustbinGroup = new THREE.Group();
  dustbinGroup.position.set(0, 0.135, 0.69);

  // 먼지통 외곽 반투명 챔버
  const binShape = new THREE.Shape();
  const bw = 0.62;
  const bd = 0.28;
  binShape.moveTo(-bw + 0.06, -bd);
  binShape.lineTo(bw - 0.06, -bd);
  binShape.quadraticCurveTo(bw, -bd, bw, -bd + 0.06);
  binShape.lineTo(bw, bd - 0.06);
  binShape.quadraticCurveTo(bw, bd, bw - 0.06, bd);
  binShape.lineTo(-bw + 0.06, bd);
  binShape.quadraticCurveTo(-bw, bd, -bw, bd - 0.06);
  binShape.lineTo(-bw, -bd + 0.06);
  binShape.quadraticCurveTo(-bw, -bd, -bw + 0.06, -bd);

  const binShell = new THREE.Mesh(extrudeXZ(binShape, 0.19, 0.01, 0.01, 2), dustbinClearMat);
  binShell.position.y = -0.085;
  binShell.renderOrder = 3;
  dustbinGroup.add(binShell);

  // 내부 배플 가이드 리브 (반투명 너머로 비치는 내부 디테일)
  [-0.28, 0.28].forEach((rx) => {
    const baffle = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.15, 0.36),
      coolOffWhite,
    );
    baffle.position.set(rx, 0.0, 0.02);
    dustbinGroup.add(baffle);
  });

  // 시그니처 오렌지 실링 가스켓 및 손잡이 걸쇠
  const orangeGasket = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.032, 0.045),
    mijiaOrange,
  );
  orangeGasket.position.set(0, 0.095, 0.255);
  dustbinGroup.add(orangeGasket);

  const binLatchHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.045, 0.09),
    mijiaOrange,
  );
  binLatchHandle.position.set(0, 0.115, 0.21);
  dustbinGroup.add(binLatchHandle);

  // 주름이 실제로 조형된 흰색 E11 HEPA 필터
  const hepaFrame = new THREE.Group();
  hepaFrame.position.set(0, 0.01, -0.275);

  const pleatedPaper = new THREE.Mesh(
    createPleatedFilterGeometry(0.92, 0.14, 0.055, 22),
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.85,
      metalness: 0.02,
    }),
  );
  hepaFrame.add(pleatedPaper);

  // 필터 테두리 화이트/오렌지 프레임
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.022, 0.085), matteWhiteAbs);
  frameTop.position.y = 0.078;
  const frameBot = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.022, 0.085), mijiaOrange);
  frameBot.position.y = -0.078;
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.168, 0.085), matteWhiteAbs);
  frameL.position.x = -0.47;
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.168, 0.085), matteWhiteAbs);
  frameR.position.x = 0.47;
  hepaFrame.add(frameTop, frameBot, frameL, frameR);

  // E11 HEPA 필터 한글·영문 라벨
  const hepaSticker = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.17),
    new THREE.MeshStandardMaterial({
      map: tex.hepaFilterLabel,
      roughness: 0.45,
    }),
  );
  hepaSticker.rotation.x = -Math.PI / 2;
  hepaSticker.position.set(0, 0.091, 0.0);
  hepaFrame.add(hepaSticker);

  dustbinGroup.add(hepaFrame);
  coreGroup.add(dustbinGroup);

  // ===========================================================================
  // 4. Bottom_Chassis (다크그레이 하판 프레임 + 4× IR 절벽 센서 + 2× 충전 접점 + 정격 명판)
  // ===========================================================================
  const chassisGroup = new THREE.Group();
  chassisGroup.name = 'Bottom_Chassis';
  const chassisBaseY = -0.14;
  chassisGroup.position.set(0, chassisBaseY, 0);

  // 다크그레이 컨투어 하판 (LatheGeometry 계단형 엣지)
  const chassisProfile = [
    new THREE.Vector2(0.0, -0.12),
    new THREE.Vector2(1.52, -0.12),
    new THREE.Vector2(1.66, -0.085),
    new THREE.Vector2(1.72, -0.02),
    new THREE.Vector2(1.725, 0.08),
    new THREE.Vector2(1.69, 0.11),
    new THREE.Vector2(0.0, 0.11),
  ];
  const chassisTub = new THREE.Mesh(
    new THREE.LatheGeometry(chassisProfile, 56),
    darkChassisMat,
  );
  chassisTub.castShadow = true;
  chassisTub.receiveShadow = true;
  chassisGroup.add(chassisTub);

  // 전방 가장자리 4개 적외선(IR) 절벽 감지 센서 창
  const cliffAngles = [-0.95, -0.35, 0.35, 0.95];
  cliffAngles.forEach((a) => {
    const pod = new THREE.Group();
    pod.position.set(Math.sin(a) * 1.44, -0.112, Math.cos(a) * 1.44);
    pod.rotation.y = a;

    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.026, 0.11), seamDark);
    const lensPlate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.075), sensorAcrylic);
    // 트윈 옵티컬 미소 렌즈
    [-0.048, 0.048].forEach((lx) => {
      const microLens = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.032, 12),
        new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x0284c7,
          emissiveIntensity: 0.35,
          roughness: 0.15,
        }),
      );
      microLens.position.set(lx, -0.002, 0);
      pod.add(microLens);
    });
    pod.add(bezel, lensPlate);
    chassisGroup.add(pod);
  });

  // 후방 금속 충전 접점 단자 2개 (-Z 하단)
  [-0.24, 0.24].forEach((cx) => {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.14), seamDark);
    pocket.position.set(cx, -0.116, -1.24);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.026, 0.095), brushedSilver);
    plate.position.set(cx, -0.119, -1.24);
    chassisGroup.add(pocket, plate);
  });

  // 하판 중앙 한글·영문 KC 정격 사양 명판
  const ratingPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 0.74),
    new THREE.MeshStandardMaterial({
      map: tex.bottomRatingPlate,
      roughness: 0.48,
      metalness: 0.16,
    }),
  );
  ratingPlate.rotation.x = Math.PI / 2;
  ratingPlate.position.set(0, -0.123, -0.58);
  chassisGroup.add(ratingPlate);

  // 외곽 조립 나사 보스 (InstancedMesh 16개)
  const screwGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.018, 12);
  const screwInst = new THREE.InstancedMesh(screwGeo, brushedSilver, 16);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    dummy.position.set(Math.sin(a) * 1.38, -0.118, Math.cos(a) * 1.38);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    screwInst.setMatrixAt(i, dummy.matrix);
  }
  screwInst.instanceMatrix.needsUpdate = true;
  screwInst.computeBoundingSphere();
  chassisGroup.add(screwInst);

  // 메인 흡입구 연결 실링 개구부 (오렌지 엣지)
  const throatSeal = new THREE.Mesh(
    new THREE.BoxGeometry(1.06, 0.03, 0.28),
    seamDark,
  );
  throatSeal.position.set(0, -0.115, -0.12);
  chassisGroup.add(throatSeal);

  // 선택 시 전방 4채널 절벽 센서 감지 강조 링
  const chassisSensorSweep = new THREE.Mesh(
    new THREE.TorusGeometry(1.76, 0.018, 10, 48, Math.PI * 0.96),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  chassisSensorSweep.rotation.x = Math.PI / 2;
  chassisSensorSweep.rotation.z = Math.PI * 0.02;
  chassisSensorSweep.position.y = -0.1;
  chassisSensorSweep.visible = false;
  chassisGroup.add(chassisSensorSweep);

  // ===========================================================================
  // 5. Wheels_Brushes (비비드 오렌지 브러시 프레임 + V자 나선 롤러 + 서스펜션 휠 + 투톤 캐스터 + 3날 브러시)
  // ===========================================================================
  const wheelsGroup = new THREE.Group();
  wheelsGroup.name = 'Wheels_Brushes';
  const wheelsBaseY = -0.39;
  wheelsGroup.position.set(0, wheelsBaseY, 0);

  // ----- (A) 비비드 오렌지 메인 브러시 프레임 & 와이어 가드 -----
  const mainFrameGroup = new THREE.Group();
  mainFrameGroup.position.set(0, 0.06, -0.12);

  // 오렌지 외곽 프레임 4면
  const mfFront = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.085, 0.06), mijiaOrange);
  mfFront.position.set(0, 0, 0.2);
  const mfRear = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.085, 0.06), mijiaOrange);
  mfRear.position.set(0, 0, -0.2);
  const mfLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.46), mijiaOrange);
  mfLeft.position.set(-0.56, 0, 0);
  const mfRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.46), mijiaOrange);
  mfRight.position.set(0.56, 0, 0);
  // 좌우 고정 베어링 캡
  const bearingL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 18), mijiaOrange);
  bearingL.rotation.z = Math.PI / 2;
  bearingL.position.set(-0.6, -0.02, 0);
  const bearingR = bearingL.clone();
  bearingR.position.x = 0.6;
  // 후방 바닥 밀착 고무 스크레이퍼
  const wiperStrip = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.04, 0.02), rubberBlack);
  wiperStrip.position.set(0, -0.05, -0.2);

  // 엉킴 방지 스테인리스 와이어 가드 바 4개
  for (let i = 0; i < 4; i++) {
    const wx = -0.36 + i * 0.24;
    const wireCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(wx, -0.035, 0.19),
      new THREE.Vector3(wx, -0.11, 0.08),
      new THREE.Vector3(wx, -0.11, -0.08),
      new THREE.Vector3(wx, -0.035, -0.19),
    ]);
    mainFrameGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(wireCurve, 12, 0.008, 6, false), brushedSilver),
    );
  }

  mainFrameGroup.add(mfFront, mfRear, mfLeft, mfRight, bearingL, bearingR, wiperStrip);
  wheelsGroup.add(mainFrameGroup);

  // ----- (B) V자형 대칭 나선 강모 & 오렌지 고무 블레이드 롤러 브러시 -----
  const mainBrush = new THREE.Group();
  mainBrush.position.set(0, 0.015, -0.12);

  const rollerAxisGeo = new THREE.CylinderGeometry(0.078, 0.078, 1.04, 24);
  rollerAxisGeo.rotateZ(Math.PI / 2);
  mainBrush.add(new THREE.Mesh(rollerAxisGeo, mijiaOrange));

  // 좌우 양쪽 끝 황동/실버 베어링 엔드캡
  [-0.535, 0.535].forEach((ex) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.032, 16), brushedSilver);
    cap.rotation.z = Math.PI / 2;
    cap.position.x = ex;
    mainBrush.add(cap);
  });

  // 좌/우 V-chevron 대칭 나선 리본 (검은 강모 2줄 + 주황 고무 날 2줄 교차)
  const buildSpiralRibbon = (startAngle: number, isBristle: boolean) => {
    const mat = isBristle ? rubberBlack : mijiaOrange;
    const radius = isBristle ? 0.095 : 0.09;
    const tubeR = isBristle ? 0.016 : 0.012;
    [-1, 1].forEach((side) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14; // 0 (중앙) → 1 (바깥쪽)
        const x = side * t * 0.49;
        const angle = startAngle + t * Math.PI * 1.45;
        pts.push(new THREE.Vector3(x, Math.sin(angle) * radius, Math.cos(angle) * radius));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      mainBrush.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, tubeR, 6, false), mat));
    });
  };
  buildSpiralRibbon(0, true);
  buildSpiralRibbon(Math.PI * 0.5, false);
  buildSpiralRibbon(Math.PI, true);
  buildSpiralRibbon(Math.PI * 1.5, false);

  wheelsGroup.add(mainBrush);

  // ----- (C) 독립 코일 스프링 서스펜션 구동 바퀴 2개 (트레드 패턴 텍스처) -----
  const driveWheels: THREE.Object3D[] = [];
  const tireSideMat = rubberBlack;
  const tireTreadMat = new THREE.MeshStandardMaterial({
    map: tex.tireTreadColor,
    bumpMap: tex.tireTreadBump,
    bumpScale: 0.022,
    roughness: 0.88,
    metalness: 0.04,
  });
  const tireGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 36);
  tireGeo.rotateZ(Math.PI / 2);

  [-1.08, 1.08].forEach((wx) => {
    const unit = new THREE.Group();
    unit.position.set(wx, 0.04, 0.02);

    // 기어모터 & 서스펜션 암 브라켓
    const motorHousing = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.14, 0.28),
      darkChassisMat,
    );
    motorHousing.position.set(wx < 0 ? 0.14 : -0.14, 0.14, -0.14);
    unit.add(motorHousing);

    // 실제 나선 코일 스프링 서스펜션
    const coilSpring = new THREE.Mesh(
      createCoilSpring(0.036, 0.18, 6, 0.008),
      brushedSilver,
    );
    coilSpring.position.set(wx < 0 ? 0.04 : -0.04, 0.06, 0.06);
    unit.add(coilSpring);

    // 회전하는 구동 바퀴 (깊은 쉐브론 트레드 맵핑)
    const wheelSpin = new THREE.Group();
    const tireMesh = new THREE.Mesh(tireGeo, [tireTreadMat, tireSideMat, tireSideMat]);
    tireMesh.castShadow = true;
    const wheelHub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.172, 20),
      brushedSilver,
    );
    wheelHub.rotation.z = Math.PI / 2;
    const spokeA = new THREE.Mesh(new THREE.BoxGeometry(0.178, 0.2, 0.03), mijiaOrange);
    const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.178, 0.03, 0.2), mijiaOrange);
    wheelSpin.add(tireMesh, wheelHub, spokeA, spokeB);

    unit.add(wheelSpin);
    wheelsGroup.add(unit);
    driveWheels.push(wheelSpin);
  });

  // ----- (D) 전방 360° 회전 흑백 투톤 캐스터 휠 -----
  const casterFork = new THREE.Group();
  casterFork.position.set(0, 0.02, 1.32);

  const casterCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.16, 0.08, 24),
    darkChassisMat,
  );
  casterCup.position.y = 0.09;
  casterFork.add(casterCup);

  const yokeL = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.07), brushedSilver);
  yokeL.position.set(-0.08, 0.01, 0);
  const yokeR = yokeL.clone();
  yokeR.position.x = 0.08;
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 12), brushedSilver);
  axle.rotation.z = Math.PI / 2;
  axle.position.y = -0.02;
  // 투톤 나일론 휠 (좌: 화이트, 우: 블랙)
  const cwGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.06, 24);
  cwGeo.rotateZ(Math.PI / 2);
  const cwWhite = new THREE.Mesh(cwGeo, matteWhiteAbs);
  cwWhite.position.set(-0.032, -0.02, 0);
  const cwBlack = new THREE.Mesh(cwGeo, rubberBlack);
  cwBlack.position.set(0.032, -0.02, 0);
  casterFork.add(yokeL, yokeR, axle, cwWhite, cwBlack);
  wheelsGroup.add(casterFork);

  // ----- (E) 3날 곡면 사이드 브러시 (전방 우측/좌측 코너) -----
  const sideBrush = new THREE.Group();
  sideBrush.position.set(-0.96, 0.0, 0.94);

  const sbPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.055, 24), coolOffWhite);
  const sbScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.07, 14), brushedSilver);
  sbScrew.position.y = -0.006;
  sideBrush.add(sbPlate, sbScrew);

  // 곡면 3날 암 + 부채꼴 오렌지 브리슬 다발
  const armCurveGeo = (() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.01, 0.07),
      new THREE.Vector3(0.05, -0.018, 0.22),
      new THREE.Vector3(0.14, -0.024, 0.36),
    ]);
    return new THREE.TubeGeometry(c, 12, 0.022, 8, false);
  })();

  const bristleGeo = new THREE.CylinderGeometry(0.005, 0.008, 0.24, 6);
  bristleGeo.rotateX(Math.PI / 2);
  const bristleInst = new THREE.InstancedMesh(bristleGeo, mijiaOrange, 18);
  let bIdx = 0;
  for (let i = 0; i < 3; i++) {
    const armAngle = (i / 3) * Math.PI * 2;
    const arm = new THREE.Mesh(armCurveGeo, matteWhiteAbs);
    arm.rotation.y = armAngle;
    sideBrush.add(arm);

    for (let j = 0; j < 6; j++) {
      const fanSpread = -0.26 + j * 0.1;
      const tipX = Math.sin(armAngle) * 0.34 + Math.cos(armAngle) * 0.14;
      const tipZ = Math.cos(armAngle) * 0.34 - Math.sin(armAngle) * 0.14;
      dummy.position.set(tipX, -0.024, tipZ);
      dummy.rotation.set(0, armAngle + 0.38 + fanSpread, 0);
      dummy.translateZ(0.11);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bristleInst.setMatrixAt(bIdx++, dummy.matrix);
    }
  }
  bristleInst.instanceMatrix.needsUpdate = true;
  bristleInst.computeBoundingSphere();
  sideBrush.add(bristleInst);
  wheelsGroup.add(sideBrush);

  return {
    LDS_Sensor: {
      id: 'LDS_Sensor',
      group: ldsGroup,
      baseY: ldsBaseY,
      fx: { ldsTurret, ldsBeltPulley, ldsScanGroup, ldsScanPulseRing },
    },
    Top_Cover: {
      id: 'Top_Cover',
      group: topCoverGroup,
      baseY: topCoverBaseY,
      fx: { dustbinLidPivot, coverLedRing, exhaustAirflowGroup, exhaustParticles, exhaustSeeds: exSeeds },
    },
    Internal_Core: {
      id: 'Internal_Core',
      group: coreGroup,
      baseY: coreBaseY,
      fx: {
        impellerFan,
        airflowVortexGroup,
        airflowParticles,
        airflowParticleSeeds: vSeeds,
        airflowRings,
      },
    },
    Bottom_Chassis: {
      id: 'Bottom_Chassis',
      group: chassisGroup,
      baseY: chassisBaseY,
      fx: { chassisSensorSweep },
    },
    Wheels_Brushes: {
      id: 'Wheels_Brushes',
      group: wheelsGroup,
      baseY: wheelsBaseY,
      fx: { sideBrush, mainBrush, driveWheels, casterFork },
    },
  };
}
