import React, { useState } from 'react';
import { resolveGuestRules } from '../../engine/ruleEngine';
import { useGameStore } from '../../store/gameStore';
import { sfx } from '../../utils/sfx';
import { CutoutImage } from '../common/CutoutImage';
import { TypewriterText } from '../common/TypewriterText';
import { ChefNotebookModal } from './ChefNotebookModal';
import { InterviewDrawer } from './InterviewDrawer';
import { PassportModal } from './PassportModal';

export const CounterScene: React.FC = () => {
  const {
    activeGuest,
    guestMoodOverride,
    remainingTokens,
    setActiveScene,
    reportUtteranceAsBiased,
    initialClueMaskedByGuest,
    geoFacts,
    selectedFactCardId,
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
  const linkedFact = geoFacts.find((f) => f.id === selectedFactCardId);

  return (
    <section className="relative h-full w-full overflow-hidden">
      {/* [0층] 공항 환승 라운지 노을·활주로 파노라마 배경 */}
      <img
        src="/assets/bg-airport-sunset.webp"
        alt="국제공항 환승 라운지 노을 창밖 풍경"
        draggable={false}
        className="absolute inset-0 z-0 h-full w-full object-cover object-center"
      />
      <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-b from-[#ffecd1]/10 via-transparent to-[#3a1f0d]/25" />

      {/* 좌상단 현장 안내 표지판 */}
      <div className="paper-surface ink-border-sm absolute left-5 top-4 z-20 max-w-xs rounded-2xl px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-[#d96b43] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
            GATE LOUNGE · 환승 카운터
          </span>
          <span className="font-jua text-xs text-[#754422]">{activeGuest.flightNo}</span>
        </div>
        <div className="mt-1 font-gaegu text-base font-bold leading-tight text-[#4a2e1b]">
          미식 여권과 수첩을 눌러 단서를 살피고 질문 토큰으로 숨은 금기를 확인하세요!
        </div>
      </div>

      {/* [1층] 크로마키/알파 분리된 손님 반신 스프라이트 + 등장 바운스 + 숨쉬기 idle 모션 + 말풍선 */}
      <div
        key={activeGuest.id}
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

      {/* 손님 자연어 단서 말풍선 (1.5층 — 손님 우측 상단 배치) */}
      <div className="paper-surface ink-border absolute right-[5%] top-[10%] z-20 w-[47%] max-w-[540px] rounded-[28px] p-5">
        {/* 말풍선 왼쪽 꼬리 */}
        <div className="
          absolute -left-3.5 top-12 h-6 w-6 rotate-45 border-b-[3px] border-l-[3px] border-[#4a2e1b] bg-[#fcf4e4]
        " />

        <div className="relative z-10">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="rounded-lg border-2 border-[#4a2e1b] bg-[#f4d49c] px-2.5 py-0.5 font-jua text-sm text-[#4a2e1b]">
                {activeGuest.nameKo} · {activeGuest.passportCode}
              </span>
              {resolvedRules.hasActiveStereotypeBug && (
                <span className="rounded-md border border-[#b54926] bg-[#fde6df] px-2 py-0.5 font-jua text-[11px] text-[#b54926]">
                  국가 편향 버그 감지됨!
                </span>
              )}
            </div>

            {!isClueMasked && (
              <button
                type="button"
                onClick={() => reportUtteranceAsBiased(activeGuest.id, 'initial-clue', displayedOrderLine)}
                className="juice-btn rounded-lg border border-[#b54926]/70 bg-[#fff2ee] px-2 py-0.5 font-jua text-[11px] text-[#b54926]"
                title="편향·환각 의심 시 즉시 가림 처리 및 교사 윤리 안건 등록"
              >
                신고/점검
              </button>
            )}
          </div>

          {isClueMasked ? (
            <div className="rounded-xl border border-dashed border-[#b54926] bg-[#fbe3dc] p-3 text-xs font-bold text-[#8c2d19]">
              [신고/점검 가림 처리 완료] 이 대사는 편향·오류 점검을 위해 가려졌으며 교사 클립보드의 『[12인기03-04] AI 윤리 토의 안건』으로 상정되었습니다.
            </div>
          ) : (
            <p className="min-h-[68px] font-gowun text-[16px] font-bold leading-relaxed text-[#4a2e1b]">
              “<TypewriterText key={`${activeGuest.id}-${displayedOrderLine}`} text={displayedOrderLine} />”
            </p>
          )}

          {/* 연결된 지리 근거 배지 */}
          <div className="mt-2.5 flex items-center justify-between rounded-xl border border-[#4a2e1b]/25 bg-[#f4e6cc] px-3 py-1.5 text-xs">
            <span className="font-jua text-[#6e472b]">
              연결된 지리 근거: {linkedFact ? `[${linkedFact.scale}] ${linkedFact.title}` : '미선택 (수첩에서 선택)'}
            </span>
          </div>

          {/* 좋피위피 감성 주 응답 버튼 2개 */}
          <div className="mt-3.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                sfx.playPaperFlip();
                setInterviewOpen(true);
              }}
              className="juice-btn flex-1 rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#f7d479] py-2.5 font-jua text-sm text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
            >
              뭘로 드릴까요? · 질문하기 (토큰 {remainingTokens})
            </button>
            <button
              type="button"
              onClick={() => setActiveScene('kitchen')}
              className="juice-btn flex-1 rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#6c9a59] py-2.5 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
            >
              네! 주방으로 가기 →
            </button>
          </div>
        </div>
      </div>

      {/* [2층] 전경 원목 카운터 (손님 하반신을 자연스럽게 가리는 레이어) + 클릭 소품 3종 */}
      <div className="wood-counter-surface absolute bottom-0 left-0 right-0 z-20 h-[25%] px-8">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between">
          {/* 소품 1: 미식 여권 & 보딩패스 */}
          <button
            type="button"
            onClick={() => {
              sfx.playPaperFlip();
              setPassportOpen(true);
            }}
            className="juice-btn group relative -mt-8 flex items-center gap-3 rounded-2xl px-3 py-2 text-left"
          >
            <CutoutImage
              src="/assets/prop-passport-boarding.webp"
              alt="미식 여권과 보딩패스"
              className="h-28 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:-rotate-3"
            />
            <div className="paper-surface ink-border-sm rounded-xl px-3 py-1.5">
              <div className="font-jua text-sm text-[#4a2e1b]">미식 여권 · 보딩패스</div>
              <div className="font-gaegu text-sm font-bold text-[#754422]">
                국적·출발지 & 가설 A~D 확인
              </div>
            </div>
          </button>

          {/* 소품 2: 셰프의 현장 탐구 수첩 */}
          <button
            type="button"
            onClick={() => {
              sfx.playPaperFlip();
              setNotebookOpen(true);
            }}
            className="juice-btn group relative -mt-8 flex items-center gap-3 rounded-2xl px-3 py-2 text-left"
          >
            <CutoutImage
              src="/assets/prop-chef-notebook.webp"
              alt="셰프의 탐구 수첩"
              className="h-28 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:rotate-3"
            />
            <div className="paper-surface ink-border-sm rounded-xl px-3 py-1.5">
              <div className="font-jua text-sm text-[#4a2e1b]">셰프 수첩 · AI 코치</div>
              <div className="font-gaegu text-sm font-bold text-[#754422]">
                3단계 비계 발문 · 지리 팩트 · 발주
              </div>
            </div>
          </button>

          {/* 소품 3: 황동 벨 & 주방 슬라이드 이동 */}
          <button
            type="button"
            onClick={() => {
              sfx.playBellDing();
              setActiveScene('kitchen');
            }}
            className="juice-btn group relative -mt-8 flex items-center gap-3 rounded-2xl px-3 py-2 text-left"
          >
            <CutoutImage
              src="/assets/prop-brass-bell.webp"
              alt="황동 서빙 벨"
              className="h-24 w-auto object-contain drop-shadow-[0_6px_6px_rgba(38,23,14,0.38)] transition-transform group-hover:scale-105"
            />
            <div className="paper-surface ink-border-sm rounded-xl px-3 py-1.5">
              <div className="font-jua text-sm text-[#b54926]">주방 조리대 · 규칙 공방 →</div>
              <div className="font-gaegu text-sm font-bold text-[#754422]">
                바트 조리 & 스탬프 패치하러 가기
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* 소품 클로즈업 모달들 */}
      {passportOpen && <PassportModal onClose={() => setPassportOpen(false)} />}
      {interviewOpen && <InterviewDrawer onClose={() => setInterviewOpen(false)} />}
      {notebookOpen && <ChefNotebookModal onClose={() => setNotebookOpen(false)} />}
    </section>
  );
};
