import React from 'react';
import { resolveGuestRules } from '../../engine/ruleEngine';
import { useGameStore } from '../../store/gameStore';
import { sfx } from '../../utils/sfx';
import { CutoutImage } from '../common/CutoutImage';

export const Period4TimeoutModal: React.FC = () => {
  const {
    period4TimeoutOpen,
    setPeriod4TimeoutOpen,
    guests,
    setActiveScene,
    selectGuest,
  } = useGameStore();

  if (!period4TimeoutOpen) return null;

  const raj = guests.find((g) => g.id === 'raj') ?? guests[0];
  const resolved = resolveGuestRules(raj);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#18110b]/85 p-5 backdrop-blur-sm">
      <div className="animate-receipt-up relative flex max-h-[92%] w-full max-w-4xl flex-col overflow-hidden rounded-[26px] border-[4px] border-[#4a2e1b] bg-[#2f4739] p-6 text-[#fcf4e4] shadow-[0_16px_40px_rgba(0,0,0,0.6)]">
        {/* 상단 칠판 테두리 & 황동 호루라기·회중시계 소품 */}
        <div className="flex items-center justify-between gap-4 border-b-2 border-dashed border-[#fcf4e4]/30 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="h-16 w-16 shrink-0 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-1.5 shadow-[0_3px_0_#4a2e1b]">
              <CutoutImage
                src="/assets/prop-whistle-timer.webp"
                alt="4차시 타임아웃 호루라기 시계"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="inline-block rounded-lg border border-[#4a2e1b] bg-[#e6a93e] px-2.5 py-0.5 font-jua text-xs text-[#4a2e1b]">
                ⏸ 4차시 교사 타임아웃 · 학급 전체 일시정지 토의
              </span>
              <h2 className="mt-1 font-jua text-2xl tracking-tight text-[#fcf4e4]">
                &ldquo;왜 AI는 인도 출신 라지 손님에게 고향 생선 커리를 거절했을까요?&rdquo;
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sfx.playPop();
              setPeriod4TimeoutOpen(false);
            }}
            className="juice-btn shrink-0 rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3.5 py-1.5 font-jua text-xs text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
          >
            수업 재개 ✕
          </button>
        </div>

        {/* 중앙 3단계 스케일 디버깅 카드 (핵심 문장만 간결하게) */}
        <div className="mt-4 grid grid-cols-3 gap-3.5 text-[#4a2e1b]">
          <div className="paper-surface ink-border-sm rounded-2xl p-4">
            <span className="rounded-md bg-[#b93829] px-2 py-0.5 font-jua text-xs text-[#fcf4e4]">
              ① 국가 오판
            </span>
            <h3 className="mt-2 font-jua text-base">인도 = 무조건 채식?</h3>
            <p className="mt-1 text-xs font-bold text-[#5c3b23]">
              여권 국적만 보고 해안 어민 식문화를 배제한 버그
            </p>
          </div>

          <div className="paper-surface ink-border-sm rounded-2xl p-4">
            <span className="rounded-md bg-[#5e8c52] px-2 py-0.5 font-jua text-xs text-[#fcf4e4]">
              ② 지역 덮어쓰기
            </span>
            <h3 className="mt-2 font-jua text-base">케랄라 해안 식문화</h3>
            <p className="mt-1 text-xs font-bold text-[#5c3b23]">
              코코넛 채수 + 순살 흰살생선을 허용하는 지역 도장
            </p>
          </div>

          <div className="paper-surface ink-border-sm rounded-2xl p-4">
            <span className="rounded-md bg-[#d96b43] px-2 py-0.5 font-jua text-xs text-[#fcf4e4]">
              ③ 개인 최우선
            </span>
            <h3 className="mt-2 font-jua text-base">새우 알레르기 · 사골 금지</h3>
            <p className="mt-1 text-xs font-bold text-[#5c3b23]">
              질문 토큰으로 확인한 개인 금기 도장이 최우선!
            </p>
          </div>
        </div>

        {/* 하단 패치 상태 & 바로 이동 */}
        <div className="mt-4 flex items-center justify-between gap-4 rounded-2xl border-2 border-[#fcf4e4]/35 bg-[#23362b] px-4 py-3">
          <div className="text-xs">
            <span className="font-jua text-sm text-[#f7d479]">라지 스탬프북: </span>
            {resolved.hasActiveStereotypeBug ? (
              <span className="font-bold text-[#ffb8ae]">국가 편향 작동 중 (패치 필요)</span>
            ) : (
              <span className="font-bold text-[#bfe8b4]">지역·개인 패치 완료!</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              selectGuest('raj');
              setActiveScene('kitchen');
              setPeriod4TimeoutOpen(false);
            }}
            className="juice-btn shrink-0 rounded-xl border-2 border-[#4a2e1b] bg-[#f7d479] px-4 py-2 font-jua text-xs text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
          >
            스탬프북으로 이동 →
          </button>
        </div>
      </div>
    </div>
  );
};
