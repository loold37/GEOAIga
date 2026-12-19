import React from 'react';
import { resolveGuestRules } from '../../engine/ruleEngine';
import { useGameStore } from '../../store/gameStore';
import { assetUrl } from '../../utils/assetUrl';
import { CutoutImage } from '../common/CutoutImage';

export const Period4TimeoutModal: React.FC = () => {
  const {
    period4TimeoutOpen,
    setPeriod4TimeoutOpen,
    guests,
    selectGuest,
    setCurrentPeriod,
  } = useGameStore();

  if (!period4TimeoutOpen) return null;

  const raj = guests.find((g) => g.id === 'raj') ?? guests[0];
  const resolved = resolveGuestRules(raj);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#231409]/70 p-6 backdrop-blur-[2px]">
      <div className="animate-receipt-up w-full max-w-3xl rounded-[24px] border-[3.5px] border-[#4a2e1b] bg-[#2f4739] p-6 text-[#fcf4e4] shadow-[0_14px_36px_rgba(0,0,0,0.5)]">
        <div className="flex items-center justify-between gap-4 border-b-2 border-dashed border-[#fcf4e4]/30 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="h-14 w-14 shrink-0 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-1.5 shadow-[0_2.5px_0_#4a2e1b]">
              <CutoutImage
                src={assetUrl('assets/prop-whistle-timer.webp')}
                alt="타임아웃 호루라기"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="inline-block rounded-lg border border-[#4a2e1b] bg-[#f7d479] px-2.5 py-0.5 font-jua text-xs text-[#4a2e1b]">
                ⏸ 4차시 교사 타임아웃
              </span>
              <h2 className="mt-1 font-jua text-xl text-[#fcf4e4]">
                왜 AI는 인도 출신 라지 손님에게 고향 생선 커리를 거절했을까요?
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPeriod4TimeoutOpen(false)}
            className="juice-btn shrink-0 rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3.5 py-1.5 font-jua text-xs text-[#4a2e1b] shadow-[0_2.5px_0_#4a2e1b]"
          >
            닫기 ✕
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 text-[#4a2e1b]">
          <div className="paper-surface ink-border-sm rounded-2xl p-3.5">
            <span className="rounded-md bg-[#b93829] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
              1단계 · 국가 오판
            </span>
            <div className="mt-1.5 font-jua text-sm">인도 = 무조건 채식?</div>
            <p className="mt-1 font-gowun text-xs font-bold text-[#5c3b23]">
              국적만 보고 해안 어민 식문화를 배제한 오류
            </p>
          </div>
          <div className="paper-surface ink-border-sm rounded-2xl p-3.5">
            <span className="rounded-md bg-[#5e8c52] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
              2단계 · 지역 덮어쓰기
            </span>
            <div className="mt-1.5 font-jua text-sm">케랄라 해안 식문화</div>
            <p className="mt-1 font-gowun text-xs font-bold text-[#5c3b23]">
              코코넛 채수 + 순살 흰살생선 허용 규칙 활성화
            </p>
          </div>
          <div className="paper-surface ink-border-sm rounded-2xl p-3.5">
            <span className="rounded-md bg-[#d96b43] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
              3단계 · 개인 예외 최우선
            </span>
            <div className="mt-1.5 font-jua text-sm">새우 알레르기 · 사골 금지</div>
            <p className="mt-1 font-gowun text-xs font-bold text-[#5c3b23]">
              인터뷰로 확인한 개인 금기 규칙 최우선 적용
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-2xl border-2 border-[#fcf4e4]/30 bg-[#23362b] px-4 py-3">
          <div className="font-jua text-xs">
            현재 라지 AI 상태:{' '}
            <span className={resolved.hasActiveStereotypeBug ? 'text-[#ffb8ae]' : 'text-[#bfe8b4]'}>
              {resolved.hasActiveStereotypeBug ? '국가 편향 작동 중 (패치 필요)' : '패치 완료 ✓'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              selectGuest('raj');
              setPeriod4TimeoutOpen(false);
              setCurrentPeriod(4);
            }}
            className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#f7d479] px-4 py-2 font-jua text-xs text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
          >
            4차시 AI 규칙 빌더로 이동 →
          </button>
        </div>
      </div>
    </div>
  );
};
