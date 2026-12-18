import React, { useState } from 'react';
import { INGREDIENTS } from '../../data/seedData';
import { useGameStore } from '../../store/gameStore';
import type { IngredientId, ProposalStampId } from '../../types/game';
import { sfx } from '../../utils/sfx';
import { CutoutImage } from '../common/CutoutImage';

const INGREDIENT_SPRITES: Record<IngredientId, string> = {
  'coconut-veg-broth': '/assets/ing-coconut-broth.webp',
  'beef-bone-broth': '/assets/ing-beef-broth.webp',
  'white-fish': '/assets/ing-white-fish.webp',
  'tofu-veggie': '/assets/ing-tofu-veggie.webp',
  'shrimp-shellfish': '/assets/ing-shrimp-shellfish.webp',
  'kerala-curry-spice': '/assets/ing-kerala-spice.webp',
};

const PROPOSAL_STAMP_OPTIONS: { id: ProposalStampId; label: string }[] = [
  { id: 'menu-broth-icon', label: '숨은 육수·알레르기 표기' },
  { id: 'shared-local-base', label: '공통 채수 전환 (폐기 감축)' },
  { id: 'scale-precheck', label: '지역·개인 스케일 사전 안내' },
];

export const ClosingProposalModal: React.FC = () => {
  const {
    closingModalOpen,
    setClosingModalOpen,
    currentStock,
    servingHistory,
    hypothesisType,
    closingProposal,
    submitClosingProposal,
  } = useGameStore();

  const [selectedStamps, setSelectedStamps] = useState<ProposalStampId[]>(
    () => closingProposal?.selectedStamps ?? ['menu-broth-icon', 'shared-local-base']
  );
  const [solutionOneLiner, setSolutionOneLiner] = useState(
    () =>
      closingProposal?.solutionOneLiner ??
      '메뉴판에 육수 성분을 표시하고 공통 코코넛 채수로 다품종 폐기를 줄인다.'
  );
  const [aiLimitationNote, setAiLimitationNote] = useState(
    () =>
      closingProposal?.aiLimitationNote ??
      '규칙 도장 몇 개만으로는 여행객 각자의 복합적인 삶의 맥락을 다 담을 수 없다.'
  );

  if (!closingModalOpen) return null;

  const totalLeft = Object.values(currentStock).reduce((acc, n) => acc + Math.max(0, n), 0);
  const passedCount = servingHistory.filter((s) => s.passedInclusion).length;
  const sharedCount = servingHistory.filter((s) => s.sharedBaseUsed).length;

  const toggleStamp = (id: ProposalStampId) => {
    sfx.playStampThud();
    setSelectedStamps((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitClosingProposal({
      selectedStamps,
      solutionOneLiner,
      aiLimitationNote,
    });
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#231409]/68 p-4 backdrop-blur-[2px]"
      onClick={() => setClosingModalOpen(false)}
    >
      <div
        className="kraft-surface ink-border animate-receipt-up grid max-h-[90%] w-full max-w-4xl grid-cols-12 gap-3.5 overflow-hidden rounded-[26px] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 좌측: ① 오늘 마감 폐기 정산 */}
        <div className="paper-surface col-span-6 flex flex-col justify-between rounded-2xl border-2 border-[#4a2e1b] p-4">
          <div>
            <div className="flex items-center gap-3 border-b-2 border-dashed border-[#4a2e1b]/30 pb-2.5">
              <CutoutImage
                src="/assets/prop-closing-sign.webp"
                alt="마감 정산 팻말"
                className="h-14 w-auto object-contain"
              />
              <div>
                <h3 className="font-jua text-lg text-[#4a2e1b]">① 영업 마감 · 폐기 정산</h3>
                <div className="mt-0.5 flex items-center gap-2 font-jua text-xs text-[#6e472b]">
                  <span>서빙 {servingHistory.length}건</span>
                  <span>·</span>
                  <span className="text-[#2f6f3e]">포용 {passedCount}건</span>
                  <span>·</span>
                  <span className="text-[#b93829]">남은 재고 {totalLeft}개</span>
                </div>
              </div>
            </div>

            {/* 6구 잔여 식재료 아이콘 그리드 */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {INGREDIENTS.map((ing) => {
                const left = Math.max(0, currentStock[ing.id] ?? 0);
                const zeroWaste = left === 0;
                return (
                  <div
                    key={ing.id}
                    className={`flex flex-col items-center rounded-xl border-2 p-2 text-center ${
                      zeroWaste
                        ? 'border-[#5e8c52] bg-[#eaf5e6]'
                        : 'border-[#4a2e1b]/40 bg-[#fcf4e4]'
                    }`}
                  >
                    <div className="h-11 w-14">
                      <CutoutImage
                        src={INGREDIENT_SPRITES[ing.id]}
                        alt={ing.shortName}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <span className="mt-1 font-jua text-xs text-[#4a2e1b]">{ing.shortName}</span>
                    <span
                      className={`mt-0.5 rounded-md px-1.5 py-0.5 font-jua text-[10px] ${
                        zeroWaste
                          ? 'bg-[#5e8c52] text-white'
                          : 'bg-[#fde6df] text-[#b93829]'
                      }`}
                    >
                      {zeroWaste ? '소진 완료 ✓' : `폐기 ×${left}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl border-2 border-[#4a2e1b] bg-[#e5f0dc] px-3 py-2 font-jua text-xs text-[#2b4424]">
            <span>공통 채수 활용 {sharedCount}회</span>
            <span className="font-gaegu text-xs font-bold">* 미사용 신선재고 당일 폐기 모델</span>
          </div>
        </div>

        {/* 우측: ② 6차시 해결안 & AI 한계 한 줄 도장 */}
        <form
          onSubmit={handleSubmit}
          className="paper-surface col-span-6 flex flex-col justify-between rounded-2xl border-2 border-[#4a2e1b] p-4"
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b-2 border-dashed border-[#4a2e1b]/30 pb-2">
              <div className="flex items-center gap-2">
                <h3 className="font-jua text-lg text-[#4a2e1b]">② 6차시 공항 식탁 해결안</h3>
                <span className="rounded-md bg-[#f4d49c] px-2 py-0.5 font-jua text-[11px] text-[#4a2e1b]">
                  가설 {hypothesisType}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setClosingModalOpen(false)}
                className="juice-btn rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2 py-0.5 font-jua text-xs"
              >
                ✕
              </button>
            </div>

            {/* 해결안 도장 선택 */}
            <div className="space-y-1.5">
              {PROPOSAL_STAMP_OPTIONS.map((opt) => {
                const on = selectedStamps.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleStamp(opt.id)}
                    className={`juice-btn flex w-full items-center justify-between rounded-xl border-2 px-3 py-1.5 text-left ${
                      on
                        ? 'border-[#2f6f3e] bg-[#e5f5e8] shadow-[0_2px_0_#4a2e1b]'
                        : 'border-dashed border-[#9e866c] bg-[#f8f1e5]'
                    }`}
                  >
                    <span className="font-jua text-xs text-[#4a2e1b]">{opt.label}</span>
                    <span
                      className={`font-jua text-xs ${
                        on ? 'text-[#2f6f3e]' : 'text-[#8c735b]'
                      }`}
                    >
                      {on ? '도장 ✓' : '찍기'}
                    </span>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="font-jua text-xs text-[#754422]">우리 모둠 한 줄 해결안</label>
              <input
                value={solutionOneLiner}
                onChange={(e) => setSolutionOneLiner(e.target.value)}
                className="mt-1 w-full rounded-xl border-2 border-[#4a2e1b] bg-white px-2.5 py-1.5 text-xs font-bold text-[#4a2e1b]"
              />
            </div>

            <div>
              <label className="font-jua text-xs text-[#9c4522]">AI 규칙 모델의 한계 성찰</label>
              <input
                value={aiLimitationNote}
                onChange={(e) => setAiLimitationNote(e.target.value)}
                className="mt-1 w-full rounded-xl border-2 border-[#4a2e1b] bg-white px-2.5 py-1.5 text-xs font-bold text-[#4a2e1b]"
              />
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            {closingProposal && (
              <span className="animate-stamp-slam shrink-0 rounded-xl border-2 border-[#2f6f3e] bg-[#e5f5e8] px-2.5 py-2 font-jua text-xs text-[#2f6f3e]">
                제출됨 ✓
              </span>
            )}
            <button
              type="submit"
              className="juice-btn flex-1 rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#d96b43] py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
            >
              쾅! 해결안 & 성찰 기록하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
