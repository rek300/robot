import { X, Activity } from 'lucide-react';
import { PARTS_DATA, type PartId } from '../data/partsData';

interface DetailPanelProps {
  selectedPartId: PartId | null;
  onClose: () => void;
}

export default function DetailPanel({
  selectedPartId,
  onClose,
}: DetailPanelProps) {
  const part = selectedPartId ? PARTS_DATA[selectedPartId] : null;
  const isOpen = Boolean(part);

  return (
    <aside
      aria-label="선택된 부품 상세 정보 패널"
      aria-hidden={!isOpen}
      className={`fixed top-5 right-5 bottom-24 z-30 w-[min(372px,calc(100vw-2.5rem))] transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe-transition ${
        isOpen
          ? 'translate-x-0 opacity-100 pointer-events-auto'
          : 'translate-x-[112%] opacity-0 pointer-events-none'
      }`}
    >
      {part && (
        <div className="lab-glass-surface flex h-full flex-col rounded-2xl overflow-hidden text-[#E8EDF5]">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 pt-5 pb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#8B98AB] mb-1.5">
                <span className="font-mono tabular-nums text-[#F97316]">
                  {part.layerNumber}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{part.category}</span>
              </div>
              <h2 className="text-lg font-semibold leading-snug tracking-tight text-white">
                {part.nameKo}
              </h2>
              <p className="mt-0.5 font-mono text-xs text-[#8B98AB]">
                {part.nameEn}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="상세 패널 닫기"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#CBD5E1] transition-colors hover:border-white/20 hover:bg-white/12 hover:text-white focus-visible:outline-2 focus-visible:outline-[#F97316] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable body */}
          <div className="lab-scroll flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {/* Active FX indicator */}
            <div className="flex items-center gap-2.5 rounded-lg border border-[#38BDF8]/25 bg-[#38BDF8]/10 px-3.5 py-2.5 text-xs text-[#BAE6FD]">
              <Activity className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
              <span className="leading-snug">{part.animationHint}</span>
            </div>

            {/* Summary */}
            <section className="space-y-2">
              <h3 className="text-xs font-medium text-[#8B98AB]">개요</h3>
              <p className="text-sm font-medium leading-relaxed text-white">
                {part.summary}
              </p>
            </section>

            {/* Description */}
            <section className="space-y-2.5 border-t border-white/8 pt-5">
              <h3 className="text-xs font-medium text-[#8B98AB]">
                구조 및 작동 원리
              </h3>
              <div className="space-y-3 text-[13.5px] leading-relaxed text-[#CBD5E1]">
                {part.description.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </section>

            {/* Spec gauges */}
            <section className="space-y-3.5 border-t border-white/8 pt-5">
              <h3 className="text-xs font-medium text-[#8B98AB]">
                주요 스펙 게이지
              </h3>
              <div className="space-y-3.5">
                {part.specs.map((spec) => {
                  const pct = Math.max(
                    0,
                    Math.min(100, (spec.value / spec.max) * 100),
                  );
                  return (
                    <div key={spec.label} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="text-[#CBD5E1] truncate">
                          {spec.label}
                        </span>
                        <span className="font-mono tabular-nums text-white shrink-0">
                          {spec.value.toLocaleString()}{' '}
                          <span className="text-[#8B98AB]">{spec.unit}</span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#F97316] transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Research Note */}
            <section className="border-t border-white/8 pt-5 space-y-2">
              <h3 className="text-xs font-medium text-[#8B98AB]">
                탐구 메모 (수정용 플레이스홀더)
              </h3>
              <p className="rounded-lg border border-white/8 bg-white/[0.03] px-3.5 py-3 text-xs leading-relaxed text-[#94A3B8]">
                {part.researchNote}
              </p>
            </section>
          </div>

          {/* Footer hint */}
          <div className="border-t border-white/10 px-6 py-3 flex items-center justify-between text-[11px] text-[#8B98AB]">
            <span>빈 배경 클릭 또는 Esc 키로 복귀</span>
            <span className="font-mono text-[#64748B]">partsData.ts</span>
          </div>
        </div>
      )}
    </aside>
  );
}
