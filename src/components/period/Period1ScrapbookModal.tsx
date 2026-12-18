import React, { useState } from 'react';
import { HYPOTHESIS_PRESETS } from '../../data/seedData';
import { useGameStore } from '../../store/gameStore';
import type { HypothesisType } from '../../types/game';
import { sfx } from '../../utils/sfx';
import { CutoutImage } from '../common/CutoutImage';

interface ScrapCase {
  id: 'iata' | 'hidden-broth' | 'waste';
  badge: string;
  title: string;
  sprite: string;
  headline: string;
  detail: string;
  scaleHint: string;
}

const SCRAP_CASES: ScrapCase[] = [
  {
    id: 'iata',
    badge: '자료 1 · 특별식 코드',
    title: '항공사 표준 특별식(IATA) 대범주의 한계',
    sprite: '/assets/prop-passport-boarding.webp',
    headline: '“인도 국적 = 무조건 채식(VGML)?” 해안 어식 문화와 개인 알레르기 누락',
    detail:
      'MOML(무슬림)·HNML(힌두)·VGML(채식) 등 몇 개 대범주 사전 신청제만으로는 같은 나라 안의 케랄라 해안 생선 식문화나 개인 갑각류 알레르기를 구분하지 못해 기내식을 남기게 됩니다.',
    scaleHint: '핵심 스케일: 국가 ≠ 지역 · 개인',
  },
  {
    id: 'hidden-broth',
    badge: '자료 2 · 메뉴판 사각지대',
    title: '국제공항 식당 메뉴판의 숨은 육수·양념 누락',
    sprite: '/assets/ing-beef-broth.webp',
    headline: '메뉴명엔 고기가 없는데 국물 베이스가 한우 사골 육수?!',
    detail:
      '환승 구역 식당 메뉴판에 영문 메뉴명과 가격은 적혀 있지만, 사골·멸치·새우젓 등 숨은 베이스 성분 표기가 빠져 있어 할랄·힌두·알레르기 여행객이 식탁에서 배제됩니다.',
    scaleHint: '핵심 과제: 정보 접근성 & 사회적 포용 (SDG 10.2)',
  },
  {
    id: 'waste',
    badge: '자료 3 · 마감 폐기 딜레마',
    title: '국제선 검역 소각 원칙과 다품종 신선재고 폐기',
    sprite: '/assets/prop-closing-sign.webp',
    headline: '다국적 수요 맞추려 특수 재료만 잔뜩 발주 → 마감 때 전량 폐기',
    detail:
      '국제선 잔반은 가축전염병 예방법상 전량 검역·소각되며, 공항 식당도 호환되지 않는 특수 육수·식재료를 개별 구비하다가 당일 미소진 신선재고가 대량 폐기됩니다.',
    scaleHint: '핵심 과제: 공통 베이스 전환 & 폐기 감축 (SDG 12.3)',
  },
];

export const Period1ScrapbookModal: React.FC = () => {
  const {
    scrapbookOpen,
    setScrapbookOpen,
    hypothesisType,
    customHypothesisText,
    period1Confirmed,
    confirmPeriod1Hypothesis,
    setCurrentPeriod,
  } = useGameStore();

  const [selectedCaseId, setSelectedCaseId] = useState<ScrapCase['id']>('iata');
  const [viewedIds, setViewedIds] = useState<ScrapCase['id'][]>(['iata']);
  const [draftType, setDraftType] = useState<HypothesisType>(hypothesisType);
  const [draftCustom, setDraftCustom] = useState<string>(customHypothesisText);
  const [justStamped, setJustStamped] = useState(false);

  if (!scrapbookOpen) return null;

  const activeCase = SCRAP_CASES.find((c) => c.id === selectedCaseId) ?? SCRAP_CASES[0];

  const handleSelectCase = (id: ScrapCase['id']) => {
    sfx.playPaperFlip();
    setSelectedCaseId(id);
    if (!viewedIds.includes(id)) {
      setViewedIds((prev) => [...prev, id]);
    }
  };

  const handleChooseHypothesis = (t: HypothesisType) => {
    sfx.playPop();
    setDraftType(t);
    if (t !== 'D') {
      const p = HYPOTHESIS_PRESETS[t];
      setDraftCustom(
        `우리 지역 국제공항 식당에서는 [${p.cause}] 때문에 [${p.targetGuest}]이 [${p.expectedProblem}] 문제를 겪을 것이다.`
      );
    }
  };

  const handleStampHypothesis = (e: React.FormEvent) => {
    e.preventDefault();
    sfx.playStampThud();
    confirmPeriod1Hypothesis(draftType, draftType === 'D' ? draftCustom : undefined);
    setJustStamped(true);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#231409]/68 p-5 backdrop-blur-[2px]"
      onClick={() => setScrapbookOpen(false)}
    >
      <div
        className="kraft-surface ink-border animate-guest-arrive grid max-h-[90%] w-full max-w-5xl grid-cols-12 gap-4 overflow-hidden rounded-[26px] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 좌측 7컬럼: 공항 식탁 실태 자료 1~3 스크랩북 */}
        <div className="paper-surface col-span-7 flex flex-col justify-between rounded-2xl border-2 border-[#4a2e1b] p-4">
          <div>
            <div className="flex items-center justify-between border-b-2 border-dashed border-[#4a2e1b]/30 pb-2.5">
              <div className="flex items-center gap-2.5">
                <CutoutImage
                  src="/assets/prop-airport-scrapbook.webp"
                  alt="실태 스크랩북"
                  className="h-12 w-auto object-contain"
                />
                <div>
                  <span className="rounded bg-[#5e8c52] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                    1차시 세계시민과 지리 · 문제 발견
                  </span>
                  <h3 className="mt-0.5 font-jua text-lg text-[#4a2e1b]">
                    공항 식탁 실태 스크랩북 ({viewedIds.length}/3 열람)
                  </h3>
                </div>
              </div>
            </div>

            {/* 자료 1~3 인덱스 탭 */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {SCRAP_CASES.map((c) => {
                const active = c.id === selectedCaseId;
                const seen = viewedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectCase(c.id)}
                    className={`juice-btn rounded-xl border-2 px-2.5 py-2 text-left transition ${
                      active
                        ? 'border-[#4a2e1b] bg-[#f7d479] shadow-[0_2.5px_0_#4a2e1b]'
                        : 'border-[#4a2e1b]/40 bg-[#fcf4e4] hover:bg-[#f6ead3]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-jua text-xs text-[#4a2e1b]">
                      <span>{c.badge}</span>
                      {seen && <span className="text-[#2f6f3e]">✓</span>}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 선택된 실태 카드 폴라로이드 뷰 */}
            <div className="mt-3.5 rounded-2xl border-2 border-[#4a2e1b] bg-[#fffaf0] p-4 shadow-[0_3px_0_rgba(74,46,27,0.16)]">
              <div className="flex items-center gap-4">
                <div className="flex h-24 w-28 shrink-0 items-center justify-center rounded-xl border-2 border-[#4a2e1b]/25 bg-[#f6ead3] p-2">
                  <CutoutImage
                    src={activeCase.sprite}
                    alt={activeCase.title}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <span className="rounded-md bg-[#fde6df] px-2 py-0.5 font-jua text-[11px] text-[#b54926]">
                    {activeCase.scaleHint}
                  </span>
                  <h4 className="mt-1 font-jua text-base text-[#4a2e1b]">{activeCase.title}</h4>
                  <p className="mt-1 font-gowun text-xs font-bold text-[#8c2d19]">
                    {activeCase.headline}
                  </p>
                </div>
              </div>
              <p className="mt-3 rounded-xl bg-[#f6ead3]/80 p-3 font-gowun text-sm font-bold leading-relaxed text-[#4a2e1b]">
                {activeCase.detail}
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-xl border-2 border-dashed border-[#4a2e1b]/35 bg-[#efe0c4] px-3 py-2 font-gaegu text-sm font-bold text-[#5e3a20]">
            세 가지 실태를 확인한 뒤 오른쪽에서 우리 모둠이 검증할 핵심 가설(A~D) 도장을 찍으세요!
          </div>
        </div>

        {/* 우측 5컬럼: 모둠 문제 정의 & 가설 도장 확정 */}
        <form
          onSubmit={handleStampHypothesis}
          className="paper-surface col-span-5 flex flex-col justify-between rounded-2xl border-2 border-[#4a2e1b] p-4"
        >
          <div>
            <div className="flex items-center justify-between border-b-2 border-dashed border-[#4a2e1b]/30 pb-2">
              <h3 className="font-jua text-lg text-[#4a2e1b]">우리 모둠 가설 카드 (A~D)</h3>
              <button
                type="button"
                onClick={() => setScrapbookOpen(false)}
                className="juice-btn rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-0.5 font-jua text-xs"
              >
                ✕
              </button>
            </div>

            <div className="mt-2.5 space-y-1.5">
              {(['A', 'B', 'C', 'D'] as const).map((t) => {
                const preset = HYPOTHESIS_PRESETS[t];
                const active = draftType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleChooseHypothesis(t)}
                    className={`juice-btn w-full rounded-xl border-2 p-2.5 text-left transition ${
                      active
                        ? 'border-[#4a2e1b] bg-[#fff4d4] shadow-[0_2px_0_#4a2e1b]'
                        : 'border-[#4a2e1b]/35 bg-[#fcf4e4]/70 hover:bg-[#fcf4e4]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-jua text-xs text-[#4a2e1b]">{preset.shortTitle}</span>
                      {active && (
                        <span className="rounded bg-[#d96b43] px-1.5 py-0.5 font-jua text-[10px] text-white">
                          선택됨
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] font-bold text-[#6e472b]">
                      검증 초점: {preset.focusMetricLabel}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5">
              <label className="block font-jua text-xs text-[#754422]">모둠 가설 문장</label>
              <textarea
                rows={2}
                value={draftCustom}
                onChange={(e) => {
                  setDraftCustom(e.target.value);
                  if (draftType !== 'D') setDraftType('D');
                }}
                className="mt-1 w-full resize-none rounded-xl border-2 border-[#4a2e1b] bg-[#fffdf8] p-2 text-xs font-bold text-[#4a2e1b] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-2 space-y-2">
            {(period1Confirmed || justStamped) && (
              <div className="animate-stamp-slam flex items-center justify-between rounded-xl border-2 border-[#2f6f3e] bg-[#e5f5e8] px-3 py-1.5 font-jua text-xs text-[#2f6f3e]">
                <span>✓ 가설 {draftType} 도장 확정됨 (3~6차시 연동)</span>
                <button
                  type="button"
                  onClick={() => {
                    setScrapbookOpen(false);
                    setCurrentPeriod(2);
                  }}
                  className="rounded-lg border border-[#2f6f3e] bg-white px-2 py-0.5 text-[11px]"
                >
                  2차시로 →
                </button>
              </div>
            )}

            <button
              type="submit"
              className="juice-btn w-full rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#d96b43] py-2.5 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
            >
              쿵! 1차시 모둠 가설 도장 찍기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
