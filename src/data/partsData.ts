/**
 * 샤오미 미지아 로봇청소기 1세대 (SDJQR01RR) 부품 탐구 데이터
 */

export type PartId =
  | 'LDS_Sensor'
  | 'Top_Cover'
  | 'Internal_Core'
  | 'Bottom_Chassis'
  | 'Wheels_Brushes';

export interface PartSpecGauge {
  /** 항목 이름 (예: 스캔 속도, 최대 흡입력 등) */
  label: string;
  /** 현재 수치 (게이지 길이 계산 기준) */
  value: number;
  /** 게이지 최대 기준치 */
  max: number;
  /** 단위 (예: rpm, Pa, mm, dB 등) */
  unit: string;
}

export interface PartData {
  /** 계층 식별 키 (변경 금지) */
  id: PartId;
  /** 계층 표시 번호 (상단 → 하단 순서) */
  layerNumber: string;
  /** 유체 시차 분해 순서 (0: 바깥쪽 먼저 이동 → 4: 안쪽 코어 마지막 이동) */
  explodeStaggerOrder: number;
  /** 부품 한글 이름 */
  nameKo: string;
  /** 부품 영문 이름 */
  nameEn: string;
  /** 분류 텍스트 (상단 메타 표기용) */
  category: string;
  /** 짧은 한 줄 요약 */
  summary: string;
  /** 상세 원리 설명 (여러 문단 지원) */
  description: string[];
  /** 탐구 메모 / 관찰 포인트 */
  researchNote: string;
  /** 스펙 게이지 목록 */
  specs: PartSpecGauge[];
  /** 분해 시 Y축 이동량 (씬 단위) */
  explodeOffsetY: number;
  /** 부품 클릭 시 카메라 상대 위치 오프셋 (조립/분해 기준점 대비) */
  cameraOffset: [number, number, number];
  /** 부품 클릭 시 카메라가 바라볼 로컬 Y 보정치 */
  targetOffsetY: number;
  /** 작동 연출 짧은 안내 문구 */
  animationHint: string;
}

export const LAYER_IDS: PartId[] = [
  'LDS_Sensor',
  'Top_Cover',
  'Internal_Core',
  'Bottom_Chassis',
  'Wheels_Brushes',
];

/**
 * 유체 시차 분해 순서 (바깥쪽 레이어 → 안쪽 코어)
 * 재조립 시에는 이 배열의 역순(안쪽 코어 → 바깥쪽 레이어)으로 동작합니다.
 */
export const EXPLODE_ORDER: PartId[] = [
  'LDS_Sensor',
  'Top_Cover',
  'Wheels_Brushes',
  'Bottom_Chassis',
  'Internal_Core',
];

export const PARTS_DATA: Record<PartId, PartData> = {
  LDS_Sensor: {
    id: 'LDS_Sensor',
    layerNumber: '01',
    explodeStaggerOrder: 0,
    nameKo: 'LDS 레이저 거리 센서',
    nameEn: 'Laser Distance Sensor',
    category: '항법 및 공간 매핑',
    summary: '360° 회전하는 포탑에서 레이저를 방출해 방의 구조와 청소 반경을 실시간으로 입력하는 핵심 센서입니다.',
    description: [
      '포탑에서 발사된 레이저가 벽에 반사되어 돌아오는 각도를 CIS(빛 에너지를 디지털 신호로 변환하는 반도체)로 포착한 뒤, 광학 삼각측량법의 비례식을 이용해 거리를 정밀하게 계산합니다.',
      '회전하며 수천 개의 거리 좌표(점)를 찍어 방 전체 구조와 청소 반경을 파악하는 SLAM(센서로 위치를 파악하는 기술)을 수행합니다.',
    ],
    researchNote:
      '관찰 메모: 포탑 하단의 전방향 압력 감지 스위치를 통해 침대나 소파 밑 낮은 틈에 포탑이 끼이는 현상까지 방지합니다.',
    specs: [
      { label: '회전 속도', value: 5, max: 10, unit: 'rps' },
      { label: '스캔 샘플링', value: 1800, max: 2500, unit: 'pts/s' },
      { label: '측정 유효 거리', value: 6, max: 10, unit: 'm' },
      { label: '기여도 게이지', value: 92, max: 100, unit: '%' },
    ],
    explodeOffsetY: 2.35,
    cameraOffset: [2.6, 1.35, 2.7],
    targetOffsetY: 0.14,
    animationHint: '측면 틈새 광학 터렛 회전 및 정밀 레이저 스캔 빔 연출 활성',
  },

  Top_Cover: {
    id: 'Top_Cover',
    layerNumber: '02',
    explodeStaggerOrder: 1,
    nameKo: '상단 커버 및 조작부',
    nameEn: 'Top Cover & Controls',
    category: '외장 하우징',
    summary: 'ABS 플라스틱 하우징에 전방 충돌 범퍼와 초음파 센서를 결합해 기기 보호와 벽면 주행 효율을 높인 상부 모듈입니다.',
    description: [
      '전방의 적외선 센서가 장애물 접근을 감지해 충돌을 방지하며, 부딪히더라도 충돌 범퍼가 충격을 흡수하면서 신호를 보내 즉시 방향을 전환합니다.',
      '초음파 센서를 통해 벽면에 직접 닿지 않고 약 10mm의 일정한 간격을 유지하며 주행하면서 벽면 긁힘을 방지하고 청소 효율을 최적화합니다.',
    ],
    researchNote:
      '관찰 메모: 빛(적외선)에 취약한 검은색 가구나 투명 유리는 소리의 반사를 이용하는 초음파 센서로 감지해 일정한 거리를 유지합니다.',
    specs: [
      { label: '외장 직경', value: 345, max: 400, unit: 'mm' },
      { label: '커버 두께', value: 2.8, max: 5, unit: 'mm' },
      { label: '내충격 지수', value: 78, max: 100, unit: 'pt' },
      { label: '보호 등급', value: 84, max: 100, unit: '%' },
    ],
    explodeOffsetY: 1.25,
    cameraOffset: [3.6, 2.25, 3.5],
    targetOffsetY: 0.12,
    animationHint: '반달형 먼지통 덮개 개폐 · 버튼 LED 링 · 후방 배기 기류 활성',
  },

  Internal_Core: {
    id: 'Internal_Core',
    layerNumber: '03',
    explodeStaggerOrder: 4,
    nameKo: '내부 코어 (배터리 · PCB · Nidec 팬 · 먼지통)',
    nameEn: 'Internal Core Assembly',
    category: '동력 및 제어 중심부',
    summary: '마찰 없는 BLDC 흡입 모터로 1,800Pa의 진공 압력 차를 형성하고, 4S2P 고밀도 배터리와 3중 프로세서가 연동되는 핵심 구동 코어입니다.',
    description: [
      '모터에 전원 공급용 접촉 브러시를 제거해 마모와 스파크를 없앤 Nidec BLDC 모터가 고속 회전하며 내부 공기를 배출하고, 외부 대기압과 1,800Pa의 진공 압력 차를 만들어 바닥 먼지를 강력히 빨아들인 뒤 E11 HEPA 필터로 미세먼지를 99.2% 걸러냅니다.',
      '3.6V 18650 배터리 셀 8개를 4직렬 2병렬(4S2P)로 연결해 높은 전압(14.4V)과 긴 사용 시간(5,200mAh)으로 로봇 청소기에 최적화된 배터리 효율을 만들고, 지도 연산(Allwinner R16)·실시간 제어(STM32)·거리 삼각측량 계산(TI DSP)을 3개 칩이 분업해 연산 부하와 전력 소모를 최적화했습니다.',
    ],
    researchNote:
      '관찰 메모: 선풍기의 반대와 비슷한 원리이지만 선풍기의 목적은 풍량이기 때문에 단위로 RPM을 사용하고, 먼지를 흡입하는 것이 목적이기 때문에 압력의 단위인 파스칼(Pa)을 사용합니다.',
    specs: [
      { label: '최대 흡입력', value: 1800, max: 2500, unit: 'Pa' },
      { label: '배터리 용량', value: 5200, max: 6000, unit: 'mAh' },
      { label: '임펠러 회전', value: 15000, max: 20000, unit: 'rpm' },
      { label: '유로 효율', value: 86, max: 100, unit: '%' },
    ],
    explodeOffsetY: 0.0,
    cameraOffset: [3.1, 2.2, 3.0],
    targetOffsetY: 0.12,
    animationHint: 'Nidec 임펠러 고속 회전 · 흡입 와류 · 후방 배기 기류 활성',
  },

  Bottom_Chassis: {
    id: 'Bottom_Chassis',
    layerNumber: '04',
    explodeStaggerOrder: 3,
    nameKo: '하단 섀시 및 센서 프레임',
    nameEn: 'Bottom Chassis & Sensors',
    category: '구조 프레임',
    summary: '전체 하중을 지지하는 하판에 4개의 적외선 절벽 감지 센서와 6축 관성 측정 장치(IMU)를 통합해 주행 안전성과 위치 정밀도를 확보한 하부 모듈입니다.',
    description: [
      '하판에 있는 적외선 절벽 감지 센서 4개가 바닥으로 쏜 적외선의 반사를 실시간으로 측정하며, 계단이나 턱에서 반사 신호가 끊기면 모터에 신호를 보내 추락을 방지합니다.',
      '하부 기판의 6축 IMU(3축 자이로스코프·3축 가속도계)가 기울기와 회전 각속도(축을 중심으로 1초간 얼마나 많이 회전하는지)를 측정하여 경사로 주행이나 바퀴가 미끄러질 때 발생하는 바퀴 회전수(오도메트리) 오차를 보정하고 절벽 오인식을 막아줍니다.',
    ],
    researchNote:
      '관찰 메모: 무거운 배터리와 구동 모듈을 하부 섀시 중앙 아래쪽에 낮게 배치해 무게중심을 낮춤으로써 주행 안정성을 높였습니다.',
    specs: [
      { label: '추락 방지 센서', value: 4, max: 6, unit: 'ea' },
      { label: '섀시 강성 지수', value: 88, max: 100, unit: 'pt' },
      { label: '흡입 밀폐도', value: 81, max: 100, unit: '%' },
      { label: '범퍼 감지 각도', value: 180, max: 220, unit: 'deg' },
    ],
    explodeOffsetY: -1.15,
    cameraOffset: [3.4, -1.0, 3.7],
    targetOffsetY: -0.04,
    animationHint: '4채널 IR 절벽 감지 센서 및 전면 감지 라인 강조 활성',
  },

  Wheels_Brushes: {
    id: 'Wheels_Brushes',
    layerNumber: '05',
    explodeStaggerOrder: 2,
    nameKo: '구동 바퀴 및 오렌지 브러시 유닛',
    nameEn: 'Wheels & Brushes Module',
    category: '구동 및 청소 기구',
    summary: '서스펜션이 적용된 좌우 바퀴의 속도 차이를 이용해 방향을 조절하며(차동 구동 휠) 가변 듀얼 브러시를 결합해 20mm 문턱 극복과 사각지대 없는 청소를 하는 최하단 영역입니다.',
    description: [
      '별도의 핸들(조향 장치) 없이 양쪽 바퀴의 회전 속도와 방향 차이만으로 좌우 회전 및 제자리 360도 회전을 구현하는 방식(차동 구동)을 사용하며, 코일 스프링 독립 서스펜션이 균형을 유지해 최대 20mm 문턱과 경사를 돌파합니다.',
      '측면 사이드 브러시는 평지 직진 시 반대로 먼지가 퍼지는 것을 막기 위해 130rpm으로 회전하다가 벽 모서리 청소 시 330rpm으로 가속하며, V자 메인 브러시와 금속 와이어 가드가 바닥 굴곡에 밀착해 먼지를 중앙 흡입구로 모아줍니다.',
    ],
    researchNote:
      '관찰 메모: 천이나 전선이 감겨 모터 전류가 급증(과전류)하면 제어 칩이 즉시 모터 극성을 반전시켜 역회전으로 이물질을 풀어내거나 작동을 멈춰 기기를 보호합니다.',
    specs: [
      { label: '등반 가능 높이', value: 15, max: 25, unit: 'mm' },
      { label: '사이드 브러시', value: 130, max: 350, unit: 'rpm' },
      { label: '메인 브러시', value: 1350, max: 2000, unit: 'rpm' },
      { label: '구동 접지력', value: 90, max: 100, unit: '%' },
    ],
    explodeOffsetY: -2.25,
    cameraOffset: [3.3, 0.85, 3.5],
    targetOffsetY: -0.04,
    animationHint: 'V자 메인 롤러 · 3날 사이드 브러시 · 트레드 구동 휠 회전 활성',
  },
};
