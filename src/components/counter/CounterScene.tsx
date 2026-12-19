import React, { useState } from 'react';
import { resolveGuestRules } from '../../engine/ruleEngine';
import { useGameStore } from '../../store/gameStore';
import { assetUrl } from '../../utils/assetUrl';
import { sfx } from '../../utils/sfx';
import { CutoutImage } from '../common/CutoutImage';
import { TypewriterText } from '../common/TypewriterText';
import { ChefNotebookModal } from './ChefNotebookModal';
import { InterviewDrawer } from './InterviewDrawer';
import { PassportModal } from './PassportModal';

export const CounterScene: React.FC = () => {
  const {
    activeGuest,
    activeMainTab,
    guests,
    selectGuest,
    servingHistory,
    guestMoodOverride,
    remainingTokens,
    setActiveScene,
    setActiveMainTab,
    setDemoStep,
    reportUtteranceAsBiased,
    initialClueMaskedByGuest,
  } = useGameStore();

  const [passportOpen, setPassportOpen] = useState(false);
  const [interviewOpen, setInterviewOpen] = useState(false);
  const [notebookOpen, setNotebookOpen] = useState(false);

  const resolvedRules = resolveGuestRules(activeGuest);
  const mood = guestMoodOverride ?? 'default';
  const spriteSrc = activeGuest.sprites[mood];

  const displayedOrderLine = resolvedRules.hasActiveStereotypeBug
    ? activeGuest.initialOrderClue
    : activeGuest.id === 'raj'
      ? activeGuest.patchedOrderClue
      : activeGuest.initialOrderClue;

  const isClueMasked = Boolean(initialClueMaskedByGuest[activeGuest.id]);
  const latestEval = servingHistory[0];
  const inclusionVal = latestEval ? latestEval.inclusionScore : 72;
  const wasteVal = latestEval ? latestEval.wasteReductionScore : 84;
  const geoVal = latestEval ? latestEval.geoEvidenceScore : 75;

  return (
    <section className="relative h-full w-full overflow-hidden">
      {/* [0층] 공항 환승 라운지 노을·활주로 파노라마 배경 */}
      <img
        src={assetUrl('assets/bg-airport-sunset.webp')}
        alt="국제공항 환승 라운지 노을 창밖 풍경"
        draggable={false}
        className="absolute inset-0 z-0 h-full w-full object-cover object-center"
      />
      <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-b from-[#ffecd1]/10 via-transparent to-[#3a1f0d]/25" />

      {/* 좌상단 플로팅 손님 전환 알약 */}
      <div className="paper-surface ink-border-sm absolute top-4 left-5 z-20 flex items-center gap-1 rounded-2xl p-1">
        {guests.map((g) => {
          const selected = g.id === activeGuest.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => selectGuest(g.id)}
              className={`juice-btn rounded-xl px-3 py-1 font-jua text-xs transition ${
                selected
                  ? 'border border-[#4a2e1b] bg-[#d96b43] text-[#fcf4e4]'
                  : 'text-[#4a2e1b] hover:bg-[#ebd7b5]'
              }`}
            >
              {g.nameKo}
            </button>
          );
        })}
      </div>

      {/* 우상단 플로팅 영업 지표 & 주방 이동 버튼 */}
      <div className="absolute top-4 right-5 z-20 flex items-center gap-2">
        <div className="paper-surface ink-border-sm flex items-center gap-2 rounded-2xl px-3.5 py-1.5 font-jua text-xs text-[#4a2e1b]">
          <span className="text-[#b54926]">포용 {inclusionVal}</span>
          <span className="text-[#4a2e1b]/30">·</span>
          <span className="text-[#3f7542]">친환경 {wasteVal}</span>
          <span className="text-[#4a2e1b]/30">·</span>
          <span className="text-[#3c688c]">근거 {geoVal}</span>
          <span className="text-[#4a2e1b]/30">·</span>
          <span className="text-[#754422]">토큰 {remainingTokens}/5</span>
        </div>

        <button
          type="button"
          onClick={() => setActiveScene('kitchen')}
          className="juice-btn rounded-2xl border-2 border-[#4a2e1b] bg-[#e6a93e] px-3.5 py-1.5 font-jua text-xs text-[#4a2e1b] shadow-[0_2.5px_0_#4a2e1b]"
        >
          주방 →
        </button>
      </div>

      {/* [1층] 손님 반신 스프라이트 */}
      <div
        key={activeGuest.id}
        className="animate-guest-arrive absolute bottom-[23%] left-[29%] z-10 flex -translate-x-1/2 flex-col items-center"
      >
        <div className="animate-guest-breathe">
          <CutoutImage
            src={spriteSrc}
            alt={`${activeGuest.nameKo} (${mood})`}
            className="h-[400px] w-auto object-contain drop-shadow-[0_10px_14px_rgba(43,26,16,0.28)] xl:h-[435px]"
          />
        </div>
      </div>

      {/* 손님 주문 말풍선 */}
      <div className="paper-surface ink-border absolute top-[16%] right-[5%] z-20 w-[44%] max-w-[480px] rounded-[28px] p-4.5">
        <div className="absolute top-11 -left-3.5 h-6 w-6 rotate-45 border-b-[3px] border-l-[3px] border-[#4a2e1b] bg-[#fcf4e4]" />

        <div className="relative z-10">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="rounded-lg border-2 border-[#4a2e1b] bg-[#f4d49c] px-2.5 py-0.5 font-jua text-sm text-[#4a2e1b]">
                {activeGuest.nameKo}
              </span>
              <span className="font-jua text-xs text-[#754422]">{activeGuest.departureAirport}</span>
              {resolvedRules.hasActiveStereotypeBug && (
                <button
                  type="button"
                  onClick={() =>
                    activeMainTab === 'demo' ? setDemoStep('design') : setActiveMainTab('design')
                  }
                  className="juice-btn rounded-md border border-[#b54926] bg-[#fde6df] px-2 py-0.5 font-jua text-[11px] text-[#b54926]"
                >
                  편향 버그 ↗
                </button>
              )}
            </div>

            {!isClueMasked && (
              <button
                type="button"
                onClick={() => reportUtteranceAsBiased(activeGuest.id, 'initial-clue', displayedOrderLine)}
                className="juice-btn rounded-lg border border-[#b54926]/70 bg-[#fff2ee] px-2 py-0.5 font-jua text-[11px] text-[#b54926]"
              >
                신고
              </button>
            )}
          </div>

          {isClueMasked ? (
            <div className="rounded-xl border border-dashed border-[#b54926] bg-[#fbe3dc] p-2.5 text-xs font-bold text-[#8c2d19]">
              [점검 중] 교사 대시보드로 접수되었습니다.
            </div>
          ) : (
            <p className="min-h-[56px] font-gowun text-[15px] leading-relaxed font-bold text-[#4a2e1b]">
              “<TypewriterText key={`${activeGuest.id}-${displayedOrderLine}`} text={displayedOrderLine} />”
            </p>
          )}

          <div className="mt-3.5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                sfx.playPaperFlip();
                setInterviewOpen(true);
              }}
              className="juice-btn flex-1 rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#f7d479] py-2 font-jua text-sm text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
            >
              뭘로 드릴까요? ({remainingTokens})
            </button>
            <button
              type="button"
              onClick={() => setActiveScene('kitchen')}
              className="juice-btn flex-1 rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#6c9a59] py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
            >
              네! 주방으로 →
            </button>
          </div>
        </div>
      </div>

      {/* [2층] 전경 원목 카운터 + 순수 게임 소품 3종 */}
      <div className="wood-counter-surface absolute right-0 bottom-0 left-0 z-20 h-[25%] px-8">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-around">
          <button
            type="button"
            onClick={() => {
              sfx.playPaperFlip();
              setPassportOpen(true);
            }}
            className="juice-btn group relative -mt-8 flex items-center gap-2.5 rounded-2xl px-3 py-2 text-left"
          >
            <CutoutImage
              src={assetUrl('assets/prop-passport-boarding.webp')}
              alt="미식 여권"
              className="h-24 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:-rotate-3"
            />
            <span className="paper-surface ink-border-sm rounded-xl px-3.5 py-1.5 font-jua text-sm text-[#4a2e1b]">
              미식 여권
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.playPaperFlip();
              setNotebookOpen(true);
            }}
            className="juice-btn group relative -mt-8 flex items-center gap-2.5 rounded-2xl px-3 py-2 text-left"
          >
            <CutoutImage
              src={assetUrl('assets/prop-chef-notebook.webp')}
              alt="셰프 힌트"
              className="h-24 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:rotate-3"
            />
            <span className="paper-surface ink-border-sm rounded-xl px-3.5 py-1.5 font-jua text-sm text-[#4a2e1b]">
              셰프 힌트
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              sfx.playBellDing();
              setActiveScene('kitchen');
            }}
            className="juice-btn group relative -mt-8 flex items-center gap-2.5 rounded-2xl px-3 py-2 text-left"
          >
            <CutoutImage
              src={assetUrl('assets/prop-brass-bell.webp')}
              alt="주방으로"
              className="h-22 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:scale-105"
            />
            <span className="paper-surface ink-border-sm rounded-xl px-3.5 py-1.5 font-jua text-sm text-[#b54926]">
              주방으로 →
            </span>
          </button>
        </div>
      </div>

      {passportOpen && <PassportModal onClose={() => setPassportOpen(false)} />}
      {interviewOpen && <InterviewDrawer onClose={() => setInterviewOpen(false)} />}
      {notebookOpen && <ChefNotebookModal onClose={() => setNotebookOpen(false)} />}
    </section>
  );
};
