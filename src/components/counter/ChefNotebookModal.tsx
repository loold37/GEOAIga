import React from 'react';
import { getChefCoachScaffolding } from '../../engine/safetyFilter';
import { useGameStore } from '../../store/gameStore';
import { assetUrl } from '../../utils/assetUrl';
import { CutoutImage } from '../common/CutoutImage';

interface ChefNotebookModalProps {
  onClose: () => void;
}

export const ChefNotebookModal: React.FC<ChefNotebookModalProps> = ({ onClose }) => {
  const { activeGuest, activeGuestTurns, bowlIngredients } = useGameStore();

  const coach = getChefCoachScaffolding({
    guest: activeGuest,
    questionsAskedCount: activeGuestTurns.length,
    selectedIngredients: bowlIngredients,
  });

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#241409]/60 p-6 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="paper-surface ink-border animate-guest-arrive flex w-full max-w-2xl flex-col rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-[#4a2e1b]/30 pb-2.5">
          <h3 className="font-jua text-lg text-[#4a2e1b]">서윤 헤드셰프의 조리 힌트</h3>
          <button
            type="button"
            onClick={onClose}
            className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3 py-1 font-jua text-xs"
          >
            닫기 ✕
          </button>
        </div>

        <div className="mt-4 grid grid-cols-12 items-center gap-4">
          <div className="kraft-surface col-span-4 flex flex-col items-center rounded-2xl border-2 border-[#4a2e1b] p-3 text-center">
            <CutoutImage
              src={assetUrl('assets/coach-chef-seo.webp')}
              alt="헤드셰프 서윤"
              className="max-h-48 w-auto object-contain drop-shadow-[0_4px_0_rgba(74,46,27,0.18)]"
            />
            <span className="mt-1 font-jua text-xs text-[#4a2e1b]">서윤 셰프</span>
          </div>

          <div className="col-span-8 space-y-2.5">
            {[
              { idx: 1, text: coach.step1Clue },
              { idx: 2, text: coach.step2Scale },
              { idx: 3, text: coach.step3QuestionPrompt },
            ].map((item) => (
              <div
                key={item.idx}
                className={`rounded-xl border-2 p-3 ${
                  coach.activeHighlightStep === item.idx
                    ? 'border-[#4a2e1b] bg-[#fff7e2] shadow-[0_2px_0_#4a2e1b]'
                    : 'border-[#4a2e1b]/30 bg-[#f7ebd2]/60'
                }`}
              >
                <p className="font-gowun text-xs font-bold leading-relaxed text-[#4a2e1b]">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
