import { useCallback, useEffect, useState } from 'react';
import { BookOpen, RotateCcw } from 'lucide-react';
import MijiaViewport, {
  type HoveredPartInfo,
} from './three/MijiaViewport';
import ControlDock from './components/ControlDock';
import DetailPanel from './components/DetailPanel';
import OverviewModal from './components/OverviewModal';
import { PARTS_DATA, type PartId } from './data/partsData';

export default function App() {
  const [isExploded, setIsExploded] = useState(false);
  const [explodeTriggerCount, setExplodeTriggerCount] = useState(0);
  const [explodeProgress, setExplodeProgress] = useState(0);
  const [sliderExplodeValue, setSliderExplodeValue] = useState<number | null>(
    null,
  );
  const [sliderTriggerCount, setSliderTriggerCount] = useState(0);
  const [selectedPartId, setSelectedPartId] = useState<PartId | null>(null);
  const [hiddenLayerIds, setHiddenLayerIds] = useState<PartId[]>([]);
  const [hoveredPart, setHoveredPart] = useState<HoveredPartInfo | null>(null);
  const [resetCameraCount, setResetCameraCount] = useState(0);
  const [isDockCollapsed, setIsDockCollapsed] = useState(false);
  const [isOverviewOpen, setIsOverviewOpen] = useState(false);

  const handleHideLayer = useCallback((id: PartId) => {
    setHiddenLayerIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setSelectedPartId((prev) => (prev === id ? null : prev));
  }, []);

  const handleShowLayer = useCallback((id: PartId) => {
    setHiddenLayerIds((prev) => prev.filter((item) => item !== id));
  }, []);

  const handleShowAllLayers = useCallback(() => {
    setHiddenLayerIds([]);
  }, []);

  const handleToggleExplode = useCallback(() => {
    setIsExploded((prev) => {
      const next = !prev;
      setExplodeTriggerCount((c) => c + 1);
      return next;
    });
  }, []);

  const handleSliderChange = useCallback((value: number) => {
    const clamped = Math.max(0, Math.min(1, value));
    setExplodeProgress(clamped);
    setSliderExplodeValue(clamped);
    setSliderTriggerCount((c) => c + 1);
    setIsExploded(clamped >= 0.5);
  }, []);

  const handleResetView = useCallback(() => {
    setSelectedPartId(null);
    setHiddenLayerIds([]);
    setResetCameraCount((c) => c + 1);
  }, []);

  const handleResetCameraOnly = useCallback(() => {
    setResetCameraCount((c) => c + 1);
  }, []);

  const handleClosePanel = useCallback(() => {
    setSelectedPartId(null);
  }, []);

  // Keyboard shortcuts: Escape closes detail panel & restores view; H toggles bottom dock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        setSelectedPartId(null);
      } else if (e.key === 'h' || e.key === 'H') {
        setIsDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0B0F17] text-[#E8EDF5]">
      {/* Full-viewport 3D canvas container */}
      <div className="absolute inset-0 z-0">
        <MijiaViewport
          explodeTarget={isExploded}
          explodeTriggerCount={explodeTriggerCount}
          sliderExplodeValue={sliderExplodeValue}
          sliderTriggerCount={sliderTriggerCount}
          selectedPartId={selectedPartId}
          hiddenLayerIds={hiddenLayerIds}
          resetCameraCount={resetCameraCount}
          onExplodeProgressSync={setExplodeProgress}
          onHoverPart={setHoveredPart}
          onSelectPart={setSelectedPartId}
          onHideLayer={handleHideLayer}
        />
      </div>

      {/* Minimal Top-Left Product Title (no status badge) */}
      <header className="pointer-events-none fixed top-5 left-6 z-20 select-none">
        <h1 className="text-base sm:text-lg font-semibold tracking-tight text-white">
          샤오미 미지아 로봇청소기 1세대
        </h1>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-[#8B98AB]">
          <span className="font-mono">SDJQR01RR</span>
          <span aria-hidden="true">·</span>
          <span>3D 인터랙티브 분해도</span>
        </div>
      </header>

      {/* Top-Center [탐구 개요] Button */}
      <div className="fixed top-5 left-1/2 z-20 -translate-x-1/2">
        <button
          type="button"
          onClick={() => setIsOverviewOpen(true)}
          className="lab-glass-surface inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white transition-colors hover:border-[#F97316]/70 hover:text-[#FED7AA] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#F97316] shrink-0" />
          <span>탐구 개요</span>
        </button>
      </div>

      {/* Top-Right Controls Guide (right-click hide + arrow-key camera pan + reset) */}
      <div
        aria-hidden={Boolean(selectedPartId)}
        className={`fixed top-5 right-6 z-20 max-w-[276px] transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe-transition ${
          selectedPartId
            ? 'opacity-0 -translate-y-1 pointer-events-none'
            : 'opacity-100 translate-y-0 pointer-events-auto'
        }`}
      >
        <div className="lab-glass-surface rounded-xl px-3.5 py-3 text-right space-y-2.5">
          {/* Right-click hide guide */}
          <div>
            <p className="text-xs font-semibold text-white">
              부품 우클릭 · 레이어 숨기기
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
              5개 레이어를 각각 우클릭해 화면에서 완전히 숨길 수 있습니다.
            </p>
            {hiddenLayerIds.length > 0 && (
              <div className="mt-2 pt-2 border-t border-white/10 space-y-2">
                <div className="flex flex-wrap justify-end gap-1.5">
                  {hiddenLayerIds.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleShowLayer(id)}
                      className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/5 px-2 py-1 text-[10.5px] font-medium text-[#E2E8F0] transition-colors hover:border-[#F97316]/60 hover:text-white cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F97316]"
                    >
                      <span className="font-mono text-[#F97316]">
                        {PARTS_DATA[id].layerNumber}
                      </span>
                      <span>{PARTS_DATA[id].nameKo.split(' (')[0]} 표시</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-end gap-2.5 text-[11px]">
                  <span className="text-[#CBD5E1] font-mono tabular-nums">
                    숨김 {hiddenLayerIds.length}/5
                  </span>
                  <span className="text-white/20" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={handleShowAllLayers}
                    className="text-[#F97316] hover:text-[#FB923C] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F97316]"
                  >
                    모두 표시
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Arrow-key camera pan guide + camera reset button */}
          <div className="pt-2.5 border-t border-white/10 space-y-2">
            <div>
              <p className="text-xs font-semibold text-white">
                방향키 · 카메라 시점 이동
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
                <span className="font-mono text-[#CBD5E1]">← → ↑ ↓</span> 키로 시점 위치와 마우스 회전 중심을 함께 이동할 수 있습니다.
              </p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleResetCameraOnly}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-white/6 px-2.5 text-[11px] font-medium text-[#E2E8F0] transition-colors hover:border-[#F97316]/60 hover:bg-white/12 hover:text-white cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F97316]"
              >
                <RotateCcw className="h-3 w-3 shrink-0" />
                <span>카메라 초기화</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mouse Hover Part Name Tooltip */}
      {hoveredPart && hoveredPart.id !== selectedPartId && (
        <div
          role="tooltip"
          style={{
            transform: `translate3d(${Math.min(hoveredPart.x + 16, window.innerWidth - 220)}px, ${Math.max(hoveredPart.y - 44, 12)}px, 0)`,
          }}
          className="pointer-events-none fixed top-0 left-0 z-40 rounded-lg border border-white/15 bg-[#0F1624]/92 px-3 py-1.5 shadow-xl"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white whitespace-nowrap">
            <span className="font-mono text-[#F97316] tabular-nums">
              {hoveredPart.layerNumber}
            </span>
            <span>{hoveredPart.nameKo}</span>
          </div>
          <p className="font-mono text-[10px] text-[#8B98AB] whitespace-nowrap">
            {hoveredPart.nameEn}
          </p>
        </div>
      )}

      {/* Subtle Interaction Hint (unobtrusive, clears collapse tab) */}
      {!selectedPartId && !isDockCollapsed && (
        <div className="pointer-events-none fixed bottom-[122px] sm:bottom-[118px] left-1/2 z-10 -translate-x-1/2 text-[11px] text-[#64748B] whitespace-nowrap select-none">
          부품 클릭 시 포커싱 및 상세 정보 · 드래그로 회전 · 휠로 확대/축소
        </div>
      )}

      {/* Right Glassmorphism Detail Panel */}
      <DetailPanel
        selectedPartId={selectedPartId}
        onClose={handleClosePanel}
      />

      {/* Bottom Collapsible Control Dock */}
      <ControlDock
        isExploded={isExploded}
        explodeProgress={explodeProgress}
        isCollapsed={isDockCollapsed}
        onToggleExplode={handleToggleExplode}
        onSliderChange={handleSliderChange}
        onResetView={handleResetView}
        onToggleCollapse={() => setIsDockCollapsed((prev) => !prev)}
      />

      {/* Research Overview & Conclusion Modal */}
      <OverviewModal
        isOpen={isOverviewOpen}
        onClose={() => setIsOverviewOpen(false)}
      />
    </main>
  );
}
