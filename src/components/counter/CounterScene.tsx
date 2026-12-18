import React, { useState } from 'react';
import { resolveGuestRules } from '../../engine/ruleEngine';
import { useGameStore } from '../../store/gameStore';
import { sfx } from '../../utils/sfx';
import { CutoutImage } from '../common/CutoutImage';
import { TypewriterText } from '../common/TypewriterText';
import { ChefNotebookModal } from './ChefNotebookModal';
import { InterviewDrawer } from './InterviewDrawer';
import { PassportModal } from './PassportModal';

const PERIOD_MISSION_BANNERS: Record<
  1 | 2 | 3 | 4 | 5 | 6,
  { badge: string; badgeBg: string; text: string }
> = {
  1: {
    badge: '1차시 지리',
    badgeBg: 'bg-[#5e8c52]',
    text: '실태 스크랩북(자료 1~3)을 열어 공항 식탁 문제를 분석하고 모둠 가설 도장을 찍으세요',
  },
  2: {
    badge: '2차시 정보',
    badgeBg: 'bg-[#3c688c]',
    text: '예시 손님 ‘아담’의 여권과 대사에서 숨은 3단계 규칙(사실·기본값·예외)을 역추적하세요',
  },
  3: {
    badge: '3차시 지리 · Day 1',
    badgeBg: 'bg-[#5e8c52]',
    text: '첫 환승 손님을 인터뷰·조리하고 셰프 수첩에 지리 팩트(출처 2개)를 등록하세요',
  },
  4: {
    badge: '4차시 정보 · Day 2',
    badgeBg: 'bg-[#3c688c]',
    text: '모둠 AI 손님을 직접 설계하고 주방 스탬프북에 1인 1예외 규칙 도장을 찍으세요',
  },
  5: {
    badge: '5차시 정보 · Day 3',
    badgeBg: 'bg-[#3c688c]',
    text: '교류 손님을 대접하고 주방 스탬프북 [③ 검증]에서 무대기 버그 바운티를 패치하세요',
  },
  6: {
    badge: '6차시 지리 · 결산',
    badgeBg: 'bg-[#5e8c52]',
    text: '마감 식재료 폐기량과 AI 오류 기록을 점검해 우리 지역 공항 식탁 해결안을 완성하세요',
  },
};

export const CounterScene: React.FC = () => {
  const {
    activeGuest,
    currentPeriod,
    freeDemoUnlockAll,
    period1Confirmed,
    period2Worksheet,
    closingProposal,
    guestMoodOverride,
    remainingTokens,
    courseModuleMode,
    setActiveScene,
    setNpcCreatorOpen,
    setClosingModalOpen,
    setScrapbookOpen,
    setDetectiveOpen,
    reportUtteranceAsBiased,
    initialClueMaskedByGuest,
  } = useGameStore();

  const [passportOpen, setPassportOpen] = useState(false);
  const [interviewOpen, setInterviewOpen] = useState(false);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [notebookInitialTab, setNotebookInitialTab] = useState<'coach' | 'facts' | 'stock'>('coach');

  const resolvedRules = resolveGuestRules(activeGuest);
  const mood = guestMoodOverride ?? 'default';
  const spriteSrc = activeGuest.sprites[mood];

  const baseOrderLine = resolvedRules.hasActiveStereotypeBug
    ? activeGuest.initialOrderClue
    : activeGuest.id === 'raj'
      ? activeGuest.patchedOrderClue
      : activeGuest.initialOrderClue;

  const displayedOrderLine =
    !freeDemoUnlockAll && currentPeriod === 1
      ? '비행기 특별식 코드엔 제 고향 해안 식성도, 새우 알레르기도 없었어요... 공항 식당 메뉴판엔 육수 성분조차 안 적혀 있어 늘 굶곤 해요.'
      : !freeDemoUnlockAll && currentPeriod === 2
        ? '여권엔 영국(GBR)이라 적혀 있지만 할랄 기준을 지켜요! 제 여권과 대사에서 숨은 3단계 규칙 우선순위를 찾아보실래요?'
        : !freeDemoUnlockAll && currentPeriod === 6
          ? '3일간의 환승 라운지 영업이 마무리되었어요! 모은 영업 기록과 AI 편향 패치 증거로 모두를 위한 공항 식탁 해결안을 제안해 주세요.'
          : baseOrderLine;

  const isClueMasked = Boolean(initialClueMaskedByGuest[activeGuest.id]);
  const mission = PERIOD_MISSION_BANNERS[currentPeriod];

  const showScrapbookProp = freeDemoUnlockAll || currentPeriod === 1;
  const showPassportProp = freeDemoUnlockAll || currentPeriod <= 5;
  const showDetectiveProp = freeDemoUnlockAll || currentPeriod === 2;
  const showNotebookProp =
    freeDemoUnlockAll || currentPeriod === 3 || currentPeriod === 5 || currentPeriod === 6;
  const showNpcDesignProp =
    (freeDemoUnlockAll || currentPeriod === 4) &&
    courseModuleMode !== 'geo-only' &&
    courseModuleMode !== 'compact-3p';
  const showClosingProp = freeDemoUnlockAll || currentPeriod === 6;
  const showKitchenBellProp =
    freeDemoUnlockAll || currentPeriod === 3 || currentPeriod === 4 || currentPeriod === 5;

  const openNotebookWithTab = (tab: 'coach' | 'facts' | 'stock') => {
    sfx.playPaperFlip();
    setNotebookInitialTab(tab);
    setNotebookOpen(true);
  };

  return (
    <section className="relative h-full w-full overflow-hidden">
      {/* [0층] 공항 환승 라운지 노을·활주로 파노라마 배경 (좌상단 편명 제거로 창밖 시야 개방) */}
      <img
        src="/assets/bg-airport-sunset.webp"
        alt="국제공항 환승 라운지 노을 창밖 풍경"
        draggable={false}
        className="absolute inset-0 z-0 h-full w-full object-cover object-center"
      />
      <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-b from-[#ffecd1]/10 via-transparent to-[#3a1f0d]/25" />

      {/* 상단 중앙 차시 활동 안내 나무 현판 (한 줄) */}
      <div className="paper-surface ink-border-sm absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-1">
        <span className={`rounded-full px-2.5 py-0.5 font-jua text-[11px] text-[#fcf4e4] ${mission.badgeBg}`}>
          {mission.badge}
        </span>
        <span className="font-jua text-xs text-[#4a2e1b]">{mission.text}</span>
      </div>

      {/* [1층] 손님 반신 스프라이트 */}
      <div
        key={`${activeGuest.id}-${currentPeriod}`}
        className="animate-guest-arrive absolute bottom-[23%] left-[29%] z-10 flex -translate-x-1/2 flex-col items-center"
      >
        <div className="animate-guest-breathe">
          <CutoutImage
            src={spriteSrc}
            alt={`${activeGuest.nameKo} (${mood})`}
            className="h-[395px] w-auto object-contain drop-shadow-[0_10px_14px_rgba(43,26,16,0.28)] xl:h-[430px]"
          />
        </div>
      </div>

      {/* 손님 주문·차시 안내 말풍선 */}
      <div className="paper-surface ink-border absolute right-[5%] top-[14%] z-20 w-[44%] max-w-[490px] rounded-[28px] p-4">
        <div className="absolute -left-3.5 top-11 h-6 w-6 rotate-45 border-b-[3px] border-l-[3px] border-[#4a2e1b] bg-[#fcf4e4]" />

        <div className="relative z-10">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="rounded-lg border-2 border-[#4a2e1b] bg-[#f4d49c] px-2.5 py-0.5 font-jua text-sm text-[#4a2e1b]">
                {activeGuest.nameKo}
              </span>
              <span className="font-jua text-xs text-[#754422]">{activeGuest.departureAirport}</span>
            {resolvedRules.hasActiveStereotypeBug && (freeDemoUnlockAll || currentPeriod >= 3) && (
                <span className="rounded-md border border-[#b54926] bg-[#fde6df] px-2 py-0.5 font-jua text-[11px] text-[#b54926]">
                  편향 버그!
                </span>
              )}
            </div>

            {!isClueMasked && (freeDemoUnlockAll || (currentPeriod >= 3 && currentPeriod <= 5)) && (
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
              [점검 중] 교사 클립보드로 접수되었습니다.
            </div>
          ) : (
            <p className="min-h-[56px] font-gowun text-[15px] font-bold leading-relaxed text-[#4a2e1b]">
            “<TypewriterText key={`${activeGuest.id}-${currentPeriod}-${displayedOrderLine}`} text={displayedOrderLine} />”
            </p>
          )}

          {/* 차시별 맞춤 말풍선 액션 버튼 */}
          <div className="mt-3 flex items-center gap-2.5">
            {!freeDemoUnlockAll && currentPeriod === 1 ? (
            <>
              <button
                type="button"
                onClick={() => {
                  sfx.playPaperFlip();
                  setScrapbookOpen(true);
                }}
                className="juice-btn flex-1 rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#f7d479] py-2 font-jua text-sm text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
              >
                실태 스크랩북 · 가설 도장
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.playPaperFlip();
                  setPassportOpen(true);
                }}
                className="juice-btn rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#6c9a59] px-4 py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
              >
                미식 여권
              </button>
            </>
            ) : !freeDemoUnlockAll && currentPeriod === 2 ? (
            <>
              <button
                type="button"
                onClick={() => {
                  sfx.playPaperFlip();
                  setDetectiveOpen(true);
                }}
                className="juice-btn flex-1 rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#3c688c] py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
              >
                아담 규칙 역추적 실습
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.playPaperFlip();
                  setInterviewOpen(true);
                }}
                className="juice-btn rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#f7d479] px-4 py-2 font-jua text-sm text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
              >
                질문 ({remainingTokens})
              </button>
            </>
            ) : !freeDemoUnlockAll && currentPeriod === 4 ? (
            <>
              {showNpcDesignProp && (
                <button
                  type="button"
                  onClick={() => {
                    sfx.playPaperFlip();
                    setNpcCreatorOpen(true);
                  }}
                  className="juice-btn flex-1 rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#f7d479] py-2 font-jua text-sm text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
                >
                  + 모둠 AI 손님 설계
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveScene('kitchen')}
                className="juice-btn flex-1 rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#6c9a59] py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
              >
                주방 스탬프북 →
              </button>
            </>
            ) : !freeDemoUnlockAll && currentPeriod === 6 ? (
            <>
              <button
                type="button"
                onClick={() => {
                  sfx.playPaperFlip();
                  setClosingModalOpen(true);
                }}
                className="juice-btn flex-1 rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#5e8c52] py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
              >
                마감 정산 · 해결안 작성
              </button>
              <button
                type="button"
                onClick={() => openNotebookWithTab('facts')}
                className="juice-btn rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#f7d479] px-4 py-2 font-jua text-sm text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
              >
                팩트 · 수첩
              </button>
            </>
            ) : (
            <>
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
                {currentPeriod === 5 && !freeDemoUnlockAll ? '조리 · 버그 바운티 →' : '네! 주방으로 →'}
              </button>
            </>
            )}
          </div>
        </div>
      </div>

      {/* [2층] 전경 원목 카운터 + 차시별 활성 소품만 배치 */}
      <div className="wood-counter-surface absolute bottom-0 left-0 right-0 z-20 h-[25%] px-6">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-around">
          {/* 1차시 소품: 실태 스크랩북 */}
          {showScrapbookProp && (
            <button
              type="button"
              onClick={() => {
                sfx.playPaperFlip();
              setScrapbookOpen(true);
              }}
            className="juice-btn group relative -mt-8 flex items-center gap-2 rounded-2xl px-2 py-2 text-left"
            >
            <CutoutImage
              src="/assets/prop-airport-scrapbook.webp"
              alt="실태 스크랩북"
              className="h-24 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:-rotate-3"
            />
            <span className="paper-surface ink-border-sm rounded-xl px-3 py-1.5 font-jua text-sm text-[#4a2e1b]">
              실태 스크랩북 {period1Confirmed ? '✓' : ''}
            </span>
            </button>
          )}

          {/* 공통(1~5차시) 소품: 미식 여권 */}
          {showPassportProp && (
            <button
              type="button"
            onClick={() => {
              sfx.playPaperFlip();
              setPassportOpen(true);
            }}
            className="juice-btn group relative -mt-8 flex items-center gap-2 rounded-2xl px-2 py-2 text-left"
            >
            <CutoutImage
              src="/assets/prop-passport-boarding.webp"
              alt="미식 여권"
              className="h-24 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:-rotate-3"
            />
            <span className="paper-surface ink-border-sm rounded-xl px-3 py-1.5 font-jua text-sm text-[#4a2e1b]">
              미식 여권
            </span>
            </button>
          )}

          {/* 2차시 소품: 아담 규칙 역추적 탐정 수첩 */}
          {showDetectiveProp && (
            <button
            type="button"
            onClick={() => {
              sfx.playPaperFlip();
              setDetectiveOpen(true);
            }}
            className="juice-btn group relative -mt-8 flex items-center gap-2 rounded-2xl px-2 py-2 text-left"
            >
            <CutoutImage
              src="/assets/prop-rule-detective-pad.webp"
              alt="규칙 역추적 수첩"
              className="h-24 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:rotate-3"
            />
            <span className="paper-surface ink-border-sm rounded-xl px-3 py-1.5 font-jua text-sm text-[#2c4f6b]">
              규칙 역추적 {period2Worksheet?.passed ? '✓' : ''}
            </span>
            </button>
          )}

          {/* 3·5·6차시 소품: 셰프 수첩 */}
          {showNotebookProp && (
            <button
            type="button"
            onClick={() => openNotebookWithTab(currentPeriod === 3 ? 'facts' : 'coach')}
            className="juice-btn group relative -mt-8 flex items-center gap-2 rounded-2xl px-2 py-2 text-left"
            >
            <CutoutImage
              src="/assets/prop-chef-notebook.webp"
              alt="셰프 수첩"
              className="h-24 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:rotate-3"
            />
            <span className="paper-surface ink-border-sm rounded-xl px-3 py-1.5 font-jua text-sm text-[#4a2e1b]">
              {currentPeriod === 3 && !freeDemoUnlockAll ? '팩트 등록 수첩' : '셰프 수첩'}
            </span>
            </button>
          )}

          {/* 4차시 소품: AI 손님 설계 수첩 */}
          {showNpcDesignProp && (
            <button
              type="button"
              onClick={() => {
                sfx.playPaperFlip();
                setNpcCreatorOpen(true);
              }}
              className="juice-btn group relative -mt-8 flex items-center gap-2 rounded-2xl px-2 py-2 text-left"
            >
              <CutoutImage
                src="/assets/prop-npc-sketchbook.webp"
                alt="AI 손님 설계"
                className="h-22 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:-rotate-3"
              />
              <span className="paper-surface ink-border-sm rounded-xl px-3 py-1.5 font-jua text-sm text-[#754422]">
              AI 손님 설계
              </span>
            </button>
          )}

          {/* 6차시 소품: 마감 정산 & 해결안 팻말 */}
          {showClosingProp && (
            <button
            type="button"
            onClick={() => {
              sfx.playPaperFlip();
              setClosingModalOpen(true);
            }}
            className="juice-btn group relative -mt-8 flex items-center gap-2 rounded-2xl px-2 py-2 text-left"
            >
            <CutoutImage
              src="/assets/prop-closing-sign.webp"
              alt="마감 정산"
              className="h-22 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:rotate-2"
            />
            <span className="paper-surface ink-border-sm rounded-xl px-3 py-1.5 font-jua text-sm text-[#3f7542]">
              마감 · 해결안 {closingProposal ? '✓' : ''}
            </span>
            </button>
          )}

          {/* 3·4·5차시 소품: 황동 벨 & 주방 */}
          {showKitchenBellProp && (
            <button
            type="button"
            onClick={() => {
              sfx.playBellDing();
              setActiveScene('kitchen');
            }}
            className="juice-btn group relative -mt-8 flex items-center gap-2 rounded-2xl px-2 py-2 text-left"
            >
            <CutoutImage
              src="/assets/prop-brass-bell.webp"
              alt="황동 벨"
              className="h-22 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:scale-105"
            />
            <span className="paper-surface ink-border-sm rounded-xl px-3 py-1.5 font-jua text-sm text-[#b54926]">
              주방으로 →
            </span>
            </button>
          )}
        </div>
      </div>

      {/* 소품 클로즈업 모달들 */}
      {passportOpen && <PassportModal onClose={() => setPassportOpen(false)} />}
      {interviewOpen && <InterviewDrawer onClose={() => setInterviewOpen(false)} />}
      {notebookOpen && (
        <ChefNotebookModal
          initialTab={notebookInitialTab}
          onClose={() => setNotebookOpen(false)}
        />
      )}
    </section>
  );
};
