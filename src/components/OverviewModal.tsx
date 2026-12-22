import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface OverviewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function OverviewModal({ isOpen, onClose }: OverviewModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Immediately release any arrow keys that might have been held when opening
    window.dispatchEvent(new Event('blur'));
    closeBtnRef.current?.focus();

    // Capture-phase guard keeps 3D viewport untouched while blocking arrow/H/Escape leakage
    const handleKeyDownCapture = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
        return;
      }
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'h' ||
        e.key === 'H'
      ) {
        e.stopImmediatePropagation();
      }
    };

    window.addEventListener('keydown', handleKeyDownCapture, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDownCapture, true);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="overview-modal-title"
      onClick={onClose}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 sm:p-6 pointer-events-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-[680px] max-h-[82vh] flex-col rounded-2xl border border-white/14 bg-[#0F1624]/84 backdrop-blur-xl shadow-[0_24px_64px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.09)] overflow-hidden text-[#E8EDF5]"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 sm:px-7 pt-5 pb-4 shrink-0">
          <div>
            <p className="font-mono text-[11px] text-[#F97316] tracking-wide mb-1">
              SDJQR01RR · 3D 인터랙티브 분해도 (10709 김승현)
            </p>
            <h2
              id="overview-modal-title"
              className="text-lg sm:text-xl font-semibold tracking-tight text-white"
            >
              탐구 개요 및 결론
            </h2>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="탐구 개요 닫기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/6 text-[#CBD5E1] transition-colors hover:border-white/25 hover:bg-white/14 hover:text-white focus-visible:outline-2 focus-visible:outline-[#F97316] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable 1-Column Document Body */}
        <div className="lab-scroll flex-1 overflow-y-auto px-6 sm:px-7 py-6 space-y-6">
          {/* Section 1 */}
          <section className="space-y-2.5">
            <h3 className="flex items-baseline gap-2 text-sm sm:text-[15px] font-semibold text-white">
              <span className="font-mono text-xs text-[#F97316] tabular-nums">
                01.
              </span>
              <span>탐구 동기 및 목적</span>
            </h3>
            <p className="text-[13.5px] sm:text-sm leading-relaxed text-[#CBD5E1] max-w-[65ch]">
              컴퓨터·반도체 기술자를 진로로 희망하며 교과서 3단원의 &apos;로봇&apos; 단원을 탐구하던 중, 로봇을 &apos;스스로 움직이는 컴퓨터&apos;로 재해석하게 되었습니다. 그중 가정용 로봇의 시작점이라 볼 수 있는 로봇청소기(샤오미 미지아 1세대)를 탐구 대상으로 선정했습니다. 평면적인 포스터나 글 위주의 보고서로는 하드웨어의 입체적 구조와 작동 원리를 전달하는 데 한계가 있다고 판단하여, 사용자가 직접 누르고 돌리고 확대하며 직관적으로 이해할 수 있는 3D 인터랙티브 웹 형태로 제작했습니다.
            </p>
          </section>

          {/* Section 2 */}
          <section className="border-t border-white/10 pt-6 space-y-2.5">
            <h3 className="flex items-baseline gap-2 text-sm sm:text-[15px] font-semibold text-white">
              <span className="font-mono text-xs text-[#F97316] tabular-nums">
                02.
              </span>
              <span>핵심 탐구 결론</span>
            </h3>
            <p className="text-[13.5px] sm:text-sm leading-relaxed text-[#CBD5E1] max-w-[65ch]">
              로봇청소기의 본질적인 흡입·집진 메커니즘은 우리가 일상에서 사용하는 일반 진공청소기와 크게 다르지 않습니다. 다만 주변 환경을 인식하는 각종 센서를 추가하고, 센서 데이터를 읽어 연산할 반도체 프로세서(CPU·MCU·DSP)를 탑재했으며, 선 없이 스스로 이동하기 위해 배터리와 구동계를 결합한 것이 핵심입니다. 충돌 완화 범퍼와 같은 기구적 요소 외에, 결국 &apos;센서·반도체·동력의 결합을 통해 자율적으로 판단하고 움직이는 컴퓨터 시스템&apos;이라는 결론에 도달했습니다.
            </p>
          </section>

                 {/* Section 3 */}
          <section className="border-t border-white/10 pt-6 space-y-3">
            <h3 className="flex items-baseline gap-2 text-sm sm:text-[15px] font-semibold text-white">
              <span className="font-mono text-xs text-[#F97316] tabular-nums">
                03.
              </span>
              <span>직접 구현 및 고도화한 UX 포인트</span>
            </h3>
            <p className="text-[13.5px] sm:text-sm leading-relaxed text-[#CBD5E1] max-w-[65ch]">
              실제 3D 분해도를 직접 조작하며 발견한 시인성 한계와 모션 몰입도를 개선하기 위해 세 가지 핵심 UX 요소를 직접 기획·반영했습니다.
            </p>
            <div className="space-y-3 pt-1">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 space-y-1">
                <p className="text-[13.5px] font-semibold text-white">
                  ① 레이어 빠른 투명화(숨기기)
                </p>
                <p className="text-[13px] leading-relaxed text-[#CBD5E1]">
                  상하 수직 분해 구조만으로는 내부 코어 부품에 각인된 칩셋 글자와 세부 형상을 가까이 관찰하기 어려워, 원하는 레이어를 우클릭 한 번으로 즉시 숨기거나 다시 표시할 수 있도록 구현했습니다.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 space-y-1">
                <p className="text-[13.5px] font-semibold text-white">
                  ② 자유 시점 이동 제어
                </p>
                <p className="text-[13px] leading-relaxed text-[#CBD5E1]">
                  카메라 회전 중심이 중앙에 고정되어 청소기 가장자리 부품을 확대해 보기 불편한 문제를 해결하기 위해, 키보드 방향키와 마우스 우클릭(패닝)으로 시점을 자유롭게 이동해 사각지대 없이 관찰할 수 있도록 개선했습니다.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 space-y-1">
                <p className="text-[13.5px] font-semibold text-white">
                  ③ 나비에-스토크스 유체 흐름 기반 시차 분해 모션
                </p>
                <p className="text-[13px] leading-relaxed text-[#CBD5E1]">
                  딱딱하게 끊어지는 기계식 분해 대신 유체의 점성과 압력 흐름을 기술하는 나비에-스토크스(Navier-Stokes) 방정식에서 영감을 얻어, 바깥쪽 레이어부터 시차를 두고 부드럽게 퍼진 뒤 무중력 유체 속에 떠 있는 듯한 파동 부유 애니메이션을 적용했습니다.
                </p>
              </div>
            </div>
          </section>

          {/* Section 4 */}
          <section className="border-t border-white/10 pt-6 space-y-2.5">
            <h3 className="flex items-baseline gap-2 text-sm sm:text-[15px] font-semibold text-white">
              <span className="font-mono text-xs text-[#F97316] tabular-nums">
                04.
              </span>
              <span>AI 활용 범위 및 주도성 명시</span>
            </h3>
            <p className="text-[13.5px] sm:text-sm leading-relaxed text-[#CBD5E1] max-w-[65ch]">
              본 프로젝트는 생성형 AI(Google Gemini Helium)를 개발 보조 도구로 활용했습니다. 3D 레이어 기하학 코드 구현과 문서 구조 정리 과정에 AI를 활용했으며, 탐구 주제의 기획, 핵심 공학 원리의 탐색과 학습, 하드웨어 상세 데이터 검증 및 사용자 경험(UX) 개선 기능 설계는 모두 학생 본인이 주도하여 직접 제작했습니다.
            </p>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 px-6 sm:px-7 py-3 text-[11px] text-[#8B98AB] shrink-0">
          <span>바깥 배경 클릭 또는 Esc 키로 닫기</span>
          <button
            type="button"
            onClick={onClose}
            className="text-[#F97316] font-medium hover:text-[#FB923C] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#F97316]"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}
