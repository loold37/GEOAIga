import React from 'react';
import { INGREDIENTS } from '../../data/seedData';
import { useGameStore } from '../../store/gameStore';
import { CutoutImage } from '../common/CutoutImage';
import { TypewriterText } from '../common/TypewriterText';

export const ReceiptModal: React.FC = () => {
  const {
    latestReceipt,
    activeGuest,
    guests,
    geoFacts,
    dismissLatestReceipt,
    selectGuest,
    setActiveScene,
  } = useGameStore();

  if (!latestReceipt) return null;

  const matchedFact = geoFacts.find((f) => f.id === latestReceipt.selectedFactCardId);
  const nextGuest =
    guests[(guests.findIndex((g) => g.id === activeGuest.id) + 1) % guests.length] ?? guests[0];

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#231409]/65 p-4 backdrop-blur-[2px]"
      onClick={dismissLatestReceipt}
    >
      <div
        className="animate-receipt-up paper-surface ink-border relative flex max-h-[90%] w-full max-w-xl flex-col overflow-hidden rounded-[22px] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 영수증 톱니 점선 장식 */}
        <div className="mb-3 border-b-2 border-dashed border-[#4a2e1b]/40 pb-2 text-center">
          <p className="font-jua text-xs tracking-widest text-[#8c5830]">
            WORLD KITCHEN · TRANSIT LOUNGE RECEIPT
          </p>
          <h3 className="mt-0.5 font-jua text-xl text-[#4a2e1b]">
            환승 라운지 한 접시 정산 영수증
          </h3>
        </div>

        <div className="cozy-scroll flex-1 space-y-3 overflow-y-auto pr-1">
          {/* 손님 표정 일러스트 & 반응 말풍선 */}
          <div className="flex items-center gap-3 rounded-2xl border-2 border-[#4a2e1b] bg-[#f6ead3] p-3">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4]">
              <CutoutImage
                src={activeGuest.sprites[latestReceipt.guestMood]}
                alt={activeGuest.nameKo}
                className="h-full w-full object-contain object-bottom"
              />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-jua text-sm text-[#4a2e1b]">
                  {activeGuest.nameKo} ({activeGuest.flightNo})
                </span>
                <span
                  className={`animate-stamp-slam rounded-lg border-2 px-2.5 py-0.5 font-jua text-xs ${
                    latestReceipt.passedInclusion
                      ? 'border-[#2f6f3e] bg-[#e5f5e8] text-[#2f6f3e]'
                      : 'border-[#b93829] bg-[#fde8e4] text-[#b93829]'
                  }`}
                >
                  {latestReceipt.passedInclusion ? '포용 성공!' : '식탁 배제 발생'}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed font-bold text-[#4a2e1b]">
                &ldquo;
                <TypewriterText text={latestReceipt.guestReactionLine} speedMs={20} />
                &rdquo;
              </p>
            </div>
          </div>

          {/* 3대 결정론적 운영 게이지 (LLM 개입 0%) */}
          <div className="grid grid-cols-3 gap-2">
            {[
              {
                label: '포용 지수',
                score: latestReceipt.inclusionScore,
                sub: '식이 금기·지역성 충족',
                barColor: 'bg-[#5e8c52]',
              },
              {
                label: '잔반·폐기 감축',
                score: latestReceipt.wasteReductionScore,
                sub: latestReceipt.sharedBaseUsed ? '공통 채수 보너스!' : `잔여재고 ${latestReceipt.unusedStockUnits}단위`,
                barColor: 'bg-[#3f7a70]',
              },
              {
                label: '지리 근거 일치',
                score: latestReceipt.geoEvidenceScore,
                sub: matchedFact ? matchedFact.regionTag : '근거 카드 미선택',
                barColor: 'bg-[#d96b43]',
              },
            ].map((g) => (
              <div
                key={g.label}
                className="rounded-xl border-2 border-[#4a2e1b] bg-white p-2.5 text-center"
              >
                <p className="font-jua text-xs text-[#6e472b]">{g.label}</p>
                <p className="mt-0.5 font-jua text-2xl text-[#4a2e1b]">{g.score}점</p>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full border border-[#4a2e1b] bg-[#efe3ce]">
                  <div
                    className={`h-full ${g.barColor} transition-all duration-500`}
                    style={{ width: `${g.score}%` }}
                  />
                </div>
                <p className="mt-1 truncate text-[10px] font-bold text-[#5c3b23]">{g.sub}</p>
              </div>
            ))}
          </div>

          {/* 사용 식재료 & 결정론적 규칙 판정 로그 */}
          <div className="rounded-xl border-2 border-[#4a2e1b] bg-white p-3">
            <div className="mb-2 flex flex-wrap items-center gap-1.5 border-b border-dashed border-[#4a2e1b]/30 pb-2">
              <span className="font-jua text-xs text-[#4a2e1b]">담은 재료:</span>
              {latestReceipt.selectedIngredients.length === 0 ? (
                <span className="text-xs font-bold text-[#b93829]">빈 그릇 서빙</span>
              ) : (
                latestReceipt.selectedIngredients.map((id) => {
                  const item = INGREDIENTS.find((i) => i.id === id);
                  return (
                    <span
                      key={id}
                      className="rounded-md border border-[#4a2e1b] bg-[#fcf4e4] px-2 py-0.5 font-jua text-[11px] text-[#4a2e1b]"
                    >
                      {item?.shortName ?? id}
                    </span>
                  );
                })
              )}
            </div>

            <p className="mb-1.5 font-jua text-xs text-[#4a2e1b]">
              규칙 엔진 판정 내역 (LLM 개입 0% · 순수 함수 검증)
            </p>
            <ul className="space-y-1 text-[11px]">
              {latestReceipt.reasoningLines.map((line) => (
                <li key={line.step} className="flex items-start gap-1.5 leading-snug text-[#4a2e1b]">
                  <span
                    className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-jua text-[10px] text-[#fcf4e4] ${
                      line.verdict === 'violation'
                        ? 'bg-[#b93829]'
                        : line.verdict === 'override'
                        ? 'bg-[#c87d32]'
                        : 'bg-[#5e8c52]'
                    }`}
                  >
                    {line.scaleBadge}
                  </span>
                  <span>
                    <strong>{line.ruleLabel}:</strong> {line.detail}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* 성적 미반영 원칙 명시 배지 */}
          <div className="rounded-xl border-2 border-dashed border-[#4a2e1b] bg-[#f5e6c8] px-3 py-2 text-center text-[11px] font-bold text-[#4a2e1b]">
            ※ 교육 평가 원칙: 본 영수증의 게임 점수는 교과 성적에 절대 반영되지 않으며(gradedInCourse: false), 1차시 모둠 가설 검증과 6차시 서술형 성찰 근거로만 사용됩니다.
          </div>
        </div>

        {/* 하단 액션 버튼 */}
        <div className="mt-3 flex gap-2 pt-1">
          <button
            type="button"
            onClick={dismissLatestReceipt}
            className="juice-btn flex-1 rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] py-2 font-jua text-xs text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
          >
            스탬프북 수정 · 재조리하기
          </button>
          <button
            type="button"
            onClick={() => {
              dismissLatestReceipt();
              selectGuest(nextGuest.id);
              setActiveScene('counter');
            }}
            className="juice-btn flex-1 rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] py-2 font-jua text-xs text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
          >
            다음 손님({nextGuest.nameKo}) 맞이하기 →
          </button>
        </div>
      </div>
    </div>
  );
};
