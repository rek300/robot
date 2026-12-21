import * as THREE from 'three';

/**
 * 샤오미 미지아 로봇청소기 1세대 (SDJQR01RR) 전용 고해상도 캔버스 PBR 텍스처 팩토리
 * - 모든 컬러(Albedo) 텍스처: SRGBColorSpace + maxAnisotropy
 * - 모든 데이터(Bump/Roughness) 텍스처: Linear(NoColorSpace) + maxAnisotropy
 */
export interface MijiaTextureSet {
  absBump: THREE.CanvasTexture;
  absRoughness: THREE.CanvasTexture;
  ldsCapColor: THREE.CanvasTexture;
  lidUndersideColor: THREE.CanvasTexture;
  powerBtnColor: THREE.CanvasTexture;
  homeBtnColor: THREE.CanvasTexture;
  pcbColor: THREE.CanvasTexture;
  pcbBump: THREE.CanvasTexture;
  chipAllwinner: THREE.CanvasTexture;
  chipStm32: THREE.CanvasTexture;
  batteryLabel: THREE.CanvasTexture;
  nidecLabel: THREE.CanvasTexture;
  hepaFilterLabel: THREE.CanvasTexture;
  bottomRatingPlate: THREE.CanvasTexture;
  tireTreadColor: THREE.CanvasTexture;
  tireTreadBump: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function finalizeTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  registry: THREE.CanvasTexture[],
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, anisotropy);
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  registry.push(tex);
  return tex;
}

export function createMijiaTextures(maxAnisotropy: number): MijiaTextureSet {
  const all: THREE.CanvasTexture[] = [];
  const rand = seededRandom(20160831); // SDJQR01RR launch seed

  // 1. ABS Matte White micro-grain bump & roughness
  const [absBC, absBCtx] = makeCanvas(256, 256);
  const [absRC, absRCtx] = makeCanvas(256, 256);
  const bImg = absBCtx.createImageData(256, 256);
  const rImg = absRCtx.createImageData(256, 256);
  for (let i = 0; i < 256 * 256; i++) {
    const n = (rand() - 0.5) * 18;
    const bv = Math.min(255, Math.max(0, 128 + n));
    const rv = Math.min(255, Math.max(0, 118 + n * 1.4));
    bImg.data[i * 4] = bImg.data[i * 4 + 1] = bImg.data[i * 4 + 2] = bv;
    bImg.data[i * 4 + 3] = 255;
    rImg.data[i * 4] = rImg.data[i * 4 + 1] = rImg.data[i * 4 + 2] = rv;
    rImg.data[i * 4 + 3] = 255;
  }
  absBCtx.putImageData(bImg, 0, 0);
  absRCtx.putImageData(rImg, 0, 0);
  const absBump = finalizeTex(absBC, false, maxAnisotropy, all, 6, 6);
  const absRoughness = finalizeTex(absRC, false, maxAnisotropy, all, 6, 6);

  // 2. LDS Top Cap Engraving (Mijia minimalist emblem + metallic ring marks)
  const [ldsC, ldsCtx] = makeCanvas(512, 512);
  ldsCtx.fillStyle = '#E8ECF1';
  ldsCtx.fillRect(0, 0, 512, 512);
  // Subtle concentric radial brushed sheen
  const rg = ldsCtx.createRadialGradient(256, 256, 18, 256, 256, 248);
  rg.addColorStop(0, '#F1F4F8');
  rg.addColorStop(0.76, '#E4E9F0');
  rg.addColorStop(0.82, '#C8D0DA');
  rg.addColorStop(0.88, '#9BA5B4');
  rg.addColorStop(0.95, '#D7DCE4');
  rg.addColorStop(1, '#E8ECF1');
  ldsCtx.fillStyle = rg;
  ldsCtx.beginPath();
  ldsCtx.arc(256, 256, 252, 0, Math.PI * 2);
  ldsCtx.fill();

  // Outer metallic hairline groove
  ldsCtx.strokeStyle = '#6B7686';
  ldsCtx.lineWidth = 4;
  ldsCtx.beginPath();
  ldsCtx.arc(256, 256, 210, 0, Math.PI * 2);
  ldsCtx.stroke();

  // Inner thin ring
  ldsCtx.strokeStyle = '#A8B1BE';
  ldsCtx.lineWidth = 2;
  ldsCtx.beginPath();
  ldsCtx.arc(256, 256, 168, 0, Math.PI * 2);
  ldsCtx.stroke();

  // Subtle Mijia-style minimalist geometric emblem (shielded arch lines)
  ldsCtx.strokeStyle = '#737F90';
  ldsCtx.lineWidth = 6;
  ldsCtx.lineCap = 'round';
  ldsCtx.lineJoin = 'round';
  ldsCtx.beginPath();
  ldsCtx.moveTo(222, 260);
  ldsCtx.lineTo(222, 214);
  ldsCtx.arc(238, 214, 16, Math.PI, 0, false);
  ldsCtx.lineTo(254, 260);
  ldsCtx.moveTo(254, 218);
  ldsCtx.arc(270, 218, 16, Math.PI, 0, false);
  ldsCtx.lineTo(286, 260);
  ldsCtx.stroke();
  ldsCtx.fillStyle = '#F97316';
  ldsCtx.beginPath();
  ldsCtx.arc(298, 210, 6, 0, Math.PI * 2);
  ldsCtx.fill();

  // Bilingual laser sensor engraving along arc
  ldsCtx.fillStyle = '#647082';
  ldsCtx.font = '600 18px "JetBrains Mono", "Noto Sans KR", sans-serif';
  ldsCtx.textAlign = 'center';
  ldsCtx.fillText('LDS 레이저 거리 센서', 256, 308);
  ldsCtx.font = '500 13px "JetBrains Mono", sans-serif';
  ldsCtx.fillStyle = '#8590A0';
  ldsCtx.fillText('CLASS 1 LASER · 360° SLAM', 256, 332);
  const ldsCapColor = finalizeTex(ldsC, true, maxAnisotropy, all);

  // 3. Dustbin Lid Underside Bilingual Decal
  const [lidC, lidCtx] = makeCanvas(1024, 512);
  lidCtx.fillStyle = '#E6E9EF';
  lidCtx.fillRect(0, 0, 1024, 512);
  // Subtle rounded inner panel border
  lidCtx.strokeStyle = '#C0C7D2';
  lidCtx.lineWidth = 6;
  lidCtx.strokeRect(110, 96, 804, 310);

  // Orange accent bar
  lidCtx.fillStyle = '#F97316';
  lidCtx.fillRect(140, 128, 12, 120);

  lidCtx.fillStyle = '#1E293B';
  lidCtx.textAlign = 'left';
  lidCtx.font = '700 40px "Noto Sans KR", sans-serif';
  lidCtx.fillText('먼지통 분리 및 관리 안내', 176, 178);
  lidCtx.font = '500 24px "JetBrains Mono", "Noto Sans KR", sans-serif';
  lidCtx.fillStyle = '#475569';
  lidCtx.fillText('1. 전면 걸쇠를 당겨 420ml 먼지통을 위로 분리하세요.', 176, 228);
  lidCtx.fillText('2. E11 HEPA 필터는 물세척 금지 (먼지 털기 청소 전용)', 176, 266);

  lidCtx.fillStyle = '#64748B';
  lidCtx.font = '500 20px "JetBrains Mono", sans-serif';
  lidCtx.fillText('DUSTBIN CARE: Pull latch to remove. Do NOT wash E11 HEPA filter.', 176, 326);
  lidCtx.fillStyle = '#94A3B8';
  lidCtx.fillText('MIJIA ROBOT VACUUM 1ST GEN · MODEL SDJQR01RR', 176, 366);
  const lidUndersideColor = finalizeTex(lidC, true, maxAnisotropy, all);

  // 4. Power Button Icon Texture
  const [pBtnC, pBtnCtx] = makeCanvas(256, 256);
  pBtnCtx.fillStyle = '#EEF1F5';
  pBtnCtx.fillRect(0, 0, 256, 256);
  pBtnCtx.strokeStyle = '#334155';
  pBtnCtx.lineWidth = 14;
  pBtnCtx.lineCap = 'round';
  pBtnCtx.beginPath();
  pBtnCtx.arc(128, 134, 52, -Math.PI * 0.28, Math.PI * 1.28, false);
  pBtnCtx.stroke();
  pBtnCtx.beginPath();
  pBtnCtx.moveTo(128, 66);
  pBtnCtx.lineTo(128, 122);
  pBtnCtx.stroke();
  const powerBtnColor = finalizeTex(pBtnC, true, maxAnisotropy, all);

  // 5. Home / Dock Button Icon Texture
  const [hBtnC, hBtnCtx] = makeCanvas(256, 256);
  hBtnCtx.fillStyle = '#EEF1F5';
  hBtnCtx.fillRect(0, 0, 256, 256);
  hBtnCtx.strokeStyle = '#334155';
  hBtnCtx.lineWidth = 14;
  hBtnCtx.lineJoin = 'round';
  hBtnCtx.lineCap = 'round';
  hBtnCtx.beginPath();
  hBtnCtx.moveTo(70, 128);
  hBtnCtx.lineTo(128, 76);
  hBtnCtx.lineTo(186, 128);
  hBtnCtx.stroke();
  hBtnCtx.beginPath();
  hBtnCtx.moveTo(86, 124);
  hBtnCtx.lineTo(86, 180);
  hBtnCtx.lineTo(170, 180);
  hBtnCtx.lineTo(170, 124);
  hBtnCtx.stroke();
  const homeBtnColor = finalizeTex(hBtnC, true, maxAnisotropy, all);

  // 6. Multi-layer Green PCB Motherboard (Color + Bump) with gold copper traces & bilingual silkscreen
  const [pcbC, pcbCtx] = makeCanvas(1024, 1024);
  const [pcbBC, pcbBCtx] = makeCanvas(1024, 1024);

  // Deep solder-mask emerald green base
  pcbCtx.fillStyle = '#0F4C2E';
  pcbCtx.fillRect(0, 0, 1024, 1024);
  pcbBCtx.fillStyle = '#404040';
  pcbBCtx.fillRect(0, 0, 1024, 1024);

  // Copper ground pour patches
  pcbCtx.fillStyle = '#15603A';
  for (let i = 0; i < 16; i++) {
    const x = 40 + (i % 4) * 240;
    const y = 40 + Math.floor(i / 4) * 240;
    pcbCtx.fillRect(x, y, 210, 200);
  }

  // Orthogonal & 45-degree gold/bright-green routed traces
  const drawTrace = (pts: [number, number][], w = 4, color = '#2A8F56') => {
    pcbCtx.strokeStyle = color;
    pcbCtx.lineWidth = w;
    pcbCtx.lineCap = 'round';
    pcbCtx.lineJoin = 'round';
    pcbCtx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? pcbCtx.moveTo(x, y) : pcbCtx.lineTo(x, y)));
    pcbCtx.stroke();

    pcbBCtx.strokeStyle = '#9A9A9A';
    pcbBCtx.lineWidth = w;
    pcbBCtx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? pcbBCtx.moveTo(x, y) : pcbBCtx.lineTo(x, y)));
    pcbBCtx.stroke();
  };

  for (let i = 0; i < 48; i++) {
    const sx = 60 + rand() * 880;
    const sy = 60 + rand() * 880;
    const midX = sx + (rand() > 0.5 ? 1 : -1) * (40 + rand() * 140);
    const midY = sy + (rand() > 0.5 ? 1 : -1) * (30 + rand() * 120);
    const endX = midX + (rand() > 0.5 ? 1 : -1) * (40 + rand() * 160);
    const color = i % 5 === 0 ? '#D4A847' : '#258751';
    drawTrace(
      [
        [sx, sy],
        [midX, sy],
        [midX + 20, midY],
        [endX, midY],
      ],
      i % 6 === 0 ? 5 : 3,
      color,
    );
  }

  // Bus trace bundle between Allwinner R16 & STM32
  for (let b = 0; b < 14; b++) {
    const off = b * 9;
    drawTrace(
      [
        [340 + off, 330],
        [340 + off, 520],
        [520 + off, 650],
        [680, 650 + off * 0.5],
      ],
      3,
      '#C89E42',
    );
  }

  // Gold vias & solder pads
  for (let v = 0; v < 120; v++) {
    const vx = 48 + rand() * 928;
    const vy = 48 + rand() * 928;
    pcbCtx.fillStyle = '#D9B14C';
    pcbCtx.beginPath();
    pcbCtx.arc(vx, vy, 5.5, 0, Math.PI * 2);
    pcbCtx.fill();
    pcbCtx.fillStyle = '#072416';
    pcbCtx.beginPath();
    pcbCtx.arc(vx, vy, 2.5, 0, Math.PI * 2);
    pcbCtx.fill();

    pcbBCtx.fillStyle = '#E0E0E0';
    pcbBCtx.beginPath();
    pcbBCtx.arc(vx, vy, 5.5, 0, Math.PI * 2);
    pcbBCtx.fill();
  }

  // Corner mounting rings
  [
    [52, 52],
    [972, 52],
    [52, 972],
    [972, 972],
  ].forEach(([cx, cy]) => {
    pcbCtx.fillStyle = '#E2BC58';
    pcbCtx.beginPath();
    pcbCtx.arc(cx, cy, 22, 0, Math.PI * 2);
    pcbCtx.fill();
    pcbCtx.fillStyle = '#071B12';
    pcbCtx.beginPath();
    pcbCtx.arc(cx, cy, 12, 0, Math.PI * 2);
    pcbCtx.fill();
  });

  // White bilingual silkscreen labels & component outlines
  pcbCtx.fillStyle = 'rgba(241, 245, 249, 0.92)';
  pcbCtx.strokeStyle = 'rgba(241, 245, 249, 0.72)';
  pcbCtx.lineWidth = 3;
  pcbCtx.font = '700 30px "JetBrains Mono", "Noto Sans KR", sans-serif';
  pcbCtx.fillText('SDJQR01RR 메인 제어 보드', 96, 130);
  pcbCtx.font = '500 22px "JetBrains Mono", sans-serif';
  pcbCtx.fillText('RUBY-MAIN PCB REV 1.3 · 4-LAYER', 96, 166);
  pcbCtx.fillText('J3: LDS_IF', 110, 880);
  pcbCtx.fillText('J5: NIDEC_FAN', 410, 895);
  pcbCtx.fillText('J1: BAT 4S2P 14.4V', 680, 140);
  pcbCtx.fillText('U1: Allwinner R16', 250, 290);
  pcbCtx.fillText('U2: STM32F103', 620, 620);
  pcbCtx.strokeRect(210, 310, 260, 260);
  pcbCtx.strokeRect(590, 640, 190, 190);

  const pcbColor = finalizeTex(pcbC, true, maxAnisotropy, all);
  const pcbBump = finalizeTex(pcbBC, false, maxAnisotropy, all);

  // 7. IC Chip Markings
  const [awC, awCtx] = makeCanvas(256, 256);
  awCtx.fillStyle = '#181B22';
  awCtx.fillRect(0, 0, 256, 256);
  awCtx.strokeStyle = '#333A46';
  awCtx.lineWidth = 6;
  awCtx.strokeRect(10, 10, 236, 236);
  awCtx.fillStyle = '#A8B3C2';
  awCtx.beginPath();
  awCtx.arc(38, 38, 8, 0, Math.PI * 2);
  awCtx.fill();
  awCtx.textAlign = 'center';
  awCtx.font = '700 28px "JetBrains Mono", sans-serif';
  awCtx.fillText('ALLWINNER', 128, 108);
  awCtx.font = '700 36px "JetBrains Mono", sans-serif';
  awCtx.fillStyle = '#E2E8F0';
  awCtx.fillText('R16', 128, 152);
  awCtx.font = '500 18px "JetBrains Mono", sans-serif';
  awCtx.fillStyle = '#94A3B8';
  awCtx.fillText('QUAD-CORE SoC', 128, 188);
  const chipAllwinner = finalizeTex(awC, true, maxAnisotropy, all);

  const [stC, stCtx] = makeCanvas(256, 256);
  stCtx.fillStyle = '#1A1E26';
  stCtx.fillRect(0, 0, 256, 256);
  stCtx.strokeStyle = '#353C48';
  stCtx.lineWidth = 6;
  stCtx.strokeRect(10, 10, 236, 236);
  stCtx.fillStyle = '#CBD5E1';
  stCtx.textAlign = 'center';
  stCtx.font = '700 28px "JetBrains Mono", sans-serif';
  stCtx.fillText('ST', 128, 96);
  stCtx.font = '700 26px "JetBrains Mono", sans-serif';
  stCtx.fillText('STM32F103', 128, 140);
  stCtx.font = '500 17px "JetBrains Mono", sans-serif';
  stCtx.fillStyle = '#94A3B8';
  stCtx.fillText('MCU · SENSOR CTRL', 128, 178);
  const chipStm32 = finalizeTex(stC, true, maxAnisotropy, all);

  // 8. 18650 4S2P Battery Pack Spec Label
  const [batC, batCtx] = makeCanvas(1024, 512);
  batCtx.fillStyle = '#1E4DB7';
  batCtx.fillRect(0, 0, 1024, 512);
  // Subtle glossy longitudinal highlight bands
  const bg = batCtx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, 'rgba(255,255,255,0.16)');
  bg.addColorStop(0.5, 'rgba(255,255,255,0.02)');
  bg.addColorStop(1, 'rgba(0,0,0,0.22)');
  batCtx.fillStyle = bg;
  batCtx.fillRect(0, 0, 1024, 512);

  // Spec plate box
  batCtx.strokeStyle = 'rgba(255,255,255,0.85)';
  batCtx.lineWidth = 5;
  batCtx.strokeRect(64, 56, 896, 400);

  batCtx.fillStyle = '#FFFFFF';
  batCtx.textAlign = 'left';
  batCtx.font = '700 42px "Noto Sans KR", sans-serif';
  batCtx.fillText('18650 리튬이온 배터리팩 (4S2P)', 106, 134);

  batCtx.fillStyle = '#FCD34D';
  batCtx.font = '700 54px "JetBrains Mono", sans-serif';
  batCtx.fillText('14.4V  5200mAh  74.88Wh', 106, 218);

  batCtx.fillStyle = '#E0E7FF';
  batCtx.font = '500 28px "Noto Sans KR", "JetBrains Mono", sans-serif';
  batCtx.fillText('셀 구성: INR18650 × 8EA (직렬4 × 병렬2) · 보호회로(BMS) 내장', 106, 282);
  batCtx.fillText('모델: BRR-2P4S-5200S · 제조원: Sunwoda / LG Chem Cell', 106, 330);

  batCtx.fillStyle = '#BFDBFE';
  batCtx.font = '500 24px "Noto Sans KR", sans-serif';
  batCtx.fillText('주의: 분해 · 충격 · 가열 · 단락 금지 | CAUTION: Do not disassemble', 106, 396);
  const batteryLabel = finalizeTex(batC, true, maxAnisotropy, all);

  // 9. Japanese Nidec BLDC Suction Motor Label
  const [nidC, nidCtx] = makeCanvas(512, 256);
  nidCtx.fillStyle = '#E2E8F0';
  nidCtx.fillRect(0, 0, 512, 256);
  nidCtx.strokeStyle = '#334155';
  nidCtx.lineWidth = 6;
  nidCtx.strokeRect(12, 12, 488, 232);
  nidCtx.fillStyle = '#0F766E';
  nidCtx.font = 'italic 700 52px "Plus Jakarta Sans", sans-serif';
  nidCtx.textAlign = 'left';
  nidCtx.fillText('Nidec', 36, 86);
  nidCtx.fillStyle = '#F97316';
  nidCtx.fillRect(216, 48, 250, 38);
  nidCtx.fillStyle = '#FFFFFF';
  nidCtx.font = '700 22px "JetBrains Mono", sans-serif';
  nidCtx.textAlign = 'center';
  nidCtx.fillText('BLDC 1800Pa TURBINE', 341, 75);
  nidCtx.fillStyle = '#1E293B';
  nidCtx.textAlign = 'left';
  nidCtx.font = '700 26px "Noto Sans KR", sans-serif';
  nidCtx.fillText('브러시리스 흡입 팬 모터', 36, 144);
  nidCtx.font = '500 22px "JetBrains Mono", sans-serif';
  nidCtx.fillStyle = '#475569';
  nidCtx.fillText('20N704P200 · DC 14.4V · 24W', 36, 184);
  nidCtx.fillText('MADE IN JAPAN', 36, 218);
  const nidecLabel = finalizeTex(nidC, true, maxAnisotropy, all);

  // 10. E11 HEPA Filter Label
  const [hepC, hepCtx] = makeCanvas(512, 192);
  hepCtx.fillStyle = '#F8FAFC';
  hepCtx.fillRect(0, 0, 512, 192);
  hepCtx.fillStyle = '#F97316';
  hepCtx.fillRect(0, 0, 512, 26);
  hepCtx.fillStyle = '#0F172A';
  hepCtx.font = '700 38px "JetBrains Mono", "Noto Sans KR", sans-serif';
  hepCtx.textAlign = 'left';
  hepCtx.fillText('E11 HEPA 필터', 28, 92);
  hepCtx.fillStyle = '#475569';
  hepCtx.font = '500 22px "Noto Sans KR", "JetBrains Mono", sans-serif';
  hepCtx.fillText('초미세먼지 차단 · 물세척 금지 (DRY ONLY)', 28, 134);
  hepCtx.fillStyle = '#94A3B8';
  hepCtx.font = '500 18px "JetBrains Mono", sans-serif';
  hepCtx.fillText('SDJQR01RR · DUST FILTER 420ml CHAMBER', 28, 168);
  const hepaFilterLabel = finalizeTex(hepC, true, maxAnisotropy, all);

  // 11. Bottom Chassis Rating Plate (Korean / English KC Plate)
  const [botC, botCtx] = makeCanvas(1024, 512);
  botCtx.fillStyle = '#181E29';
  botCtx.fillRect(0, 0, 1024, 512);
  botCtx.strokeStyle = '#64748B';
  botCtx.lineWidth = 6;
  botCtx.strokeRect(44, 44, 936, 424);

  botCtx.fillStyle = '#E2E8F0';
  botCtx.textAlign = 'center';
  botCtx.font = '700 44px "Noto Sans KR", sans-serif';
  botCtx.fillText('샤오미 미지아 로봇청소기 1세대', 512, 126);

  botCtx.fillStyle = '#F97316';
  botCtx.font = '600 28px "JetBrains Mono", sans-serif';
  botCtx.fillText('MODEL: SDJQR01RR   |   MIJIA ROBOT VACUUM', 512, 178);

  botCtx.fillStyle = '#CBD5E1';
  botCtx.font = '500 26px "JetBrains Mono", "Noto Sans KR", sans-serif';
  botCtx.fillText('정격 전압: DC 14.4V   ·   소비 전력: 55W   ·   배터리: 5200mAh', 512, 248);
  botCtx.fillText('충전 입력: 20V ⎓ 2.2A   ·   흡입력: 1800Pa   ·   먼지통: 420ml', 512, 294);
  botCtx.fillText('제조: Roborock Technology Co., Ltd.   ·   Designed for Mijia', 512, 344);

  // Simplified KC / CE / RoHS marks
  botCtx.strokeStyle = '#94A3B8';
  botCtx.lineWidth = 3;
  botCtx.strokeRect(322, 382, 92, 52);
  botCtx.strokeRect(434, 382, 92, 52);
  botCtx.strokeRect(546, 382, 156, 52);
  botCtx.fillStyle = '#E2E8F0';
  botCtx.font = '700 26px "JetBrains Mono", sans-serif';
  botCtx.fillText('KC', 368, 417);
  botCtx.fillText('CE', 480, 417);
  botCtx.fillText('RoHS / Li', 624, 417);
  const bottomRatingPlate = finalizeTex(botC, true, maxAnisotropy, all);

  // 12. Tire Chevron Tread Texture (Color + Bump)
  const [trC, trCtx] = makeCanvas(512, 256);
  const [trBC, trBCtx] = makeCanvas(512, 256);
  trCtx.fillStyle = '#151922';
  trCtx.fillRect(0, 0, 512, 256);
  trBCtx.fillStyle = '#303030';
  trBCtx.fillRect(0, 0, 512, 256);

  const stripes = 12;
  const stepX = 512 / stripes;
  for (let i = -2; i < stripes + 2; i++) {
    const x = i * stepX;
    // Left half chevron lug
    trCtx.fillStyle = '#252C3B';
    trCtx.beginPath();
    trCtx.moveTo(x, 10);
    trCtx.lineTo(x + stepX * 0.56, 10);
    trCtx.lineTo(x + stepX * 0.96, 120);
    trCtx.lineTo(x + stepX * 0.4, 120);
    trCtx.closePath();
    trCtx.fill();

    // Right half mirrored chevron lug
    trCtx.beginPath();
    trCtx.moveTo(x + stepX * 0.4, 136);
    trCtx.lineTo(x + stepX * 0.96, 136);
    trCtx.lineTo(x + stepX * 0.56, 246);
    trCtx.lineTo(x, 246);
    trCtx.closePath();
    trCtx.fill();

    // Bump height lugs
    trBCtx.fillStyle = '#E8E8E8';
    trBCtx.beginPath();
    trBCtx.moveTo(x, 10);
    trBCtx.lineTo(x + stepX * 0.56, 10);
    trBCtx.lineTo(x + stepX * 0.96, 120);
    trBCtx.lineTo(x + stepX * 0.4, 120);
    trBCtx.closePath();
    trBCtx.fill();

    trBCtx.beginPath();
    trBCtx.moveTo(x + stepX * 0.4, 136);
    trBCtx.lineTo(x + stepX * 0.96, 136);
    trBCtx.lineTo(x + stepX * 0.56, 246);
    trBCtx.lineTo(x, 246);
    trBCtx.closePath();
    trBCtx.fill();
  }
  const tireTreadColor = finalizeTex(trC, true, maxAnisotropy, all, 1, 1);
  const tireTreadBump = finalizeTex(trBC, false, maxAnisotropy, all, 1, 1);

  return {
    absBump,
    absRoughness,
    ldsCapColor,
    lidUndersideColor,
    powerBtnColor,
    homeBtnColor,
    pcbColor,
    pcbBump,
    chipAllwinner,
    chipStm32,
    batteryLabel,
    nidecLabel,
    hepaFilterLabel,
    bottomRatingPlate,
    tireTreadColor,
    tireTreadBump,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
