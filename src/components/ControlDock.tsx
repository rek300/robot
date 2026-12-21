import type { CSSProperties } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Layers,
  Minimize2,
  RotateCcw,
} from 'lucide-react';

interface ControlDockProps {
  isExploded: boolean;
  explodeProgress: number;
  isCollapsed: boolean;
  onToggleExplode: () => void;
  onSliderChange: (value: number) => void;
  onResetView: () => void;
  onToggleCollapse: () => void;
}

export default function ControlDock({
  isExploded,
  explodeProgress,
  isCollapsed,
  onToggleExplode,
  onSliderChange,
  onResetView,
  onToggleCollapse,
}: ControlDockProps) {
  const percent = Math.round(explodeProgress * 100);

  return (
    <div
      className={`fixed left-1/2 z-20 -translate-x-1/2 flex flex-col items-center max-w-[min(780px,calc(100vw-1.5rem))] pointer-events-none transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe-transition ${
        isCollapsed ? 'bottom-4 translate-y-[74px]' : 'bottom-4 translate-y-0'
      }`}
    >
      {/* Collapse / Expand toggle tab */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-expanded={!isCollapsed}
        title="컨트롤 바 숨기기 / 표시 (단축키 H)"
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-white/12 bg-[#0F1624]/88 px-3 py-1 text-[11px] font-medium text-[#CBD5E1] transition-colors hover:border-white/25 hover:text-white focus-visible:outline-2 focus-visible:outline-[#F97316] whitespace-nowrap shrink-0 cursor-pointer"
      >
        {isCollapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span>컨트롤 열기</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span>컨트롤 숨기기</span>
          </>
        )}
      </button>

      {/* Main Dock Bar */}
      <div
        aria-hidden={isCollapsed}
        className={`lab-glass-surface rounded-2xl px-3.5 py-2.5 transition-opacity duration-200 motion-safe-transition ${
          isCollapsed
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100 pointer-events-auto'
        }`}
      >
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-3 sm:gap-4">
          {/* Explode / Reassemble toggle button */}
          <button
            type="button"
            onClick={onToggleExplode}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316] ${
              isExploded
                ? 'bg-white/12 text-white border border-white/20 hover:bg-white/18'
                : 'bg-[#F97316] text-white border border-[#FB923C]/50 hover:bg-[#EA580C]'
            }`}
          >
            {isExploded ? (
              <>
                <Minimize2 className="h-3.5 w-3.5 shrink-0" />
                <span>역순 재조립 (Assemble)</span>
              </>
            ) : (
              <>
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span>유체 시차 분해 (Explode)</span>
              </>
            )}
          </button>

          <div
            className="hidden sm:block h-6 w-px bg-white/12 shrink-0"
            aria-hidden="true"
          />

          {/* Continuous explode slider */}
          <div className="flex items-center gap-3 min-w-[190px] sm:min-w-[220px]">
            <label
              htmlFor="explode-range-slider"
              className="text-[11px] font-medium text-[#94A3B8] whitespace-nowrap shrink-0"
            >
              분해 비율
            </label>
            <input
              id="explode-range-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={percent}
              onChange={(e) => onSliderChange(Number(e.target.value) / 100)}
              style={
                {
                  '--slider-progress': `${percent}%`,
                } as CSSProperties
              }
              className="explode-slider w-full min-w-[96px]"
            />
            <span className="w-9 text-right font-mono text-xs tabular-nums text-white shrink-0">
              {percent}%
            </span>
          </div>

          <div
            className="hidden sm:block h-6 w-px bg-white/12 shrink-0"
            aria-hidden="true"
          />

          {/* Camera reset button */}
          <button
            type="button"
            onClick={onResetView}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3.5 text-xs font-medium text-[#E2E8F0] transition-colors hover:border-white/25 hover:bg-white/12 hover:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>시점 리셋</span>
          </button>
        </div>
      </div>
    </div>
  );
}
