import React from 'react';
import { useGameStore } from '../../store/gameStore';

interface PassportModalProps {
  onClose: () => void;
}

export const PassportModal: React.FC<PassportModalProps> = ({ onClose }) => {
  const { activeGuest } = useGameStore();

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#241409]/60 p-6 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="paper-surface ink-border animate-guest-arrive relative w-full max-w-xl rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between border-b-2 border-dashed border-[#4a2e1b]/35 pb-2.5">
          <div>
            <span className="rounded-md bg-[#2b3f66] px-2 py-0.5 font-jua text-xs text-[#fcf4e4]">
              CULINARY PASSPORT
            </span>
            <h3 className="mt-1 font-jua text-xl text-[#4a2e1b]">
              {activeGuest.nameKo} ({activeGuest.nameEn})
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3 py-1 font-jua text-xs text-[#4a2e1b]"
          >
            닫기 ✕
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl border-2 border-[#4a2e1b]/30 bg-[#f6ead3] p-3.5 text-sm">
          <div>
            <div className="font-jua text-xs text-[#754422]">여권 국적</div>
            <div className="mt-0.5 font-bold text-[#4a2e1b]">{activeGuest.nationalityLabel}</div>
          </div>
          <div>
            <div className="font-jua text-xs text-[#754422]">실제 거주 · 출신 지역</div>
            <div className="mt-0.5 font-bold text-[#b54926]">{activeGuest.birthOrResidence}</div>
          </div>
          <div>
            <div className="font-jua text-xs text-[#754422]">여행 맥락</div>
            <div className="mt-0.5 font-bold text-[#4a2e1b]">{activeGuest.ageGroup}</div>
          </div>
          <div>
            <div className="font-jua text-xs text-[#754422]">기내 특별식 메모</div>
            <div className="mt-0.5 font-bold text-[#692711]">{activeGuest.iataMealNote}</div>
          </div>
        </div>

        <div className="mt-3.5 rounded-xl border-2 border-[#4a2e1b] bg-[#e3eff4] p-3.5 shadow-[0_2px_0_#4a2e1b]">
          <div className="flex items-center justify-between text-center">
            <div>
              <div className="text-[11px] font-bold text-[#516e82]">출발지</div>
              <div className="font-jua text-base text-[#4a2e1b]">{activeGuest.departureAirport}</div>
            </div>
            <div className="font-jua text-lg text-[#d96b43]">── ✈ ──</div>
            <div>
              <div className="text-[11px] font-bold text-[#516e82]">환승지</div>
              <div className="font-jua text-base text-[#b54926]">{activeGuest.transitAirport}</div>
            </div>
            <div className="font-jua text-lg text-[#d96b43]">── ✈ ──</div>
            <div>
              <div className="text-[11px] font-bold text-[#516e82]">목적지</div>
              <div className="font-jua text-base text-[#4a2e1b]">{activeGuest.arrivalAirport}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
