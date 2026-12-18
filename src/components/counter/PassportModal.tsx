import React, { useState } from 'react';
import { HYPOTHESIS_PRESETS } from '../../data/seedData';
import { useGameStore } from '../../store/gameStore';
import type { HypothesisType } from '../../types/game';

interface PassportModalProps {
  onClose: () => void;
}

export const PassportModal: React.FC<PassportModalProps> = ({ onClose }) => {
  const { activeGuest, hypothesisType, customHypothesisText, setHypothesisType } = useGameStore();
  const [draftCustom, setDraftCustom] = useState(customHypothesisText);

  const handleSelectHypothesis = (type: HypothesisType) => {
    if (type === 'D') {
      setHypothesisType('D', draftCustom);
    } else {
      setHypothesisType(type);
      const preset = HYPOTHESIS_PRESETS[type];
      setDraftCustom(
        `우리 지역 국제공항 식당에서는 [${preset.cause}] 때문에 [${preset.targetGuest}]이 [${preset.expectedProblem}] 문제를 겪을 것이다.`
      );
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#241409]/60 p-6 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-guest-arrive grid w-full max-w-4xl grid-cols-1 gap-4 md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 좌측: 실물 미식 여권 (Culinary Passport) */}
        <div className="paper-surface ink-border relative col-span-7 flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="mb-3 flex items-center justify-between border-b-2 border-dashed border-[#4a2e1b]/35 pb-2">
              <div>
                <span className="rounded-md bg-[#2b3f66] px-2 py-0.5 font-jua text-xs text-[#fcf4e4]">
                  TRANSIT CULINARY PASSPORT
                </span>
                <h3 className="mt-1 font-jua text-xl text-[#4a2e1b]">
                  환승객 미식 여권 · {activeGuest.nameKo} ({activeGuest.nameEn})
                </h3>
              </div>
              <div className="rotate-[-6deg] rounded-xl border-2 border-[#b54926] px-2.5 py-1 text-center font-jua text-xs text-[#b54926]">
                ICN TRANSIT
                <br />
                VERIFIED
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border-2 border-[#4a2e1b]/30 bg-[#f6ead3] p-3.5 text-sm">
              <div>
                <div className="font-jua text-xs text-[#754422]">여권 국적 (국가 스케일)</div>
                <div className="mt-0.5 font-bold text-[#4a2e1b]">{activeGuest.nationalityLabel}</div>
              </div>
              <div>
                <div className="font-jua text-xs text-[#754422]">출생 · 실제 생활권 (지역·이주 스케일)</div>
                <div className="mt-0.5 font-bold text-[#b54926]">{activeGuest.birthOrResidence}</div>
              </div>
              <div>
                <div className="font-jua text-xs text-[#754422]">연령 · 여행 맥락</div>
                <div className="mt-0.5 font-bold text-[#4a2e1b]">{activeGuest.ageGroup}</div>
              </div>
              <div>
                <div className="font-jua text-xs text-[#754422]">항공사 기내 특별식 기록</div>
                <div className="mt-0.5 font-bold text-[#692711]">{activeGuest.iataMealNote}</div>
              </div>
            </div>

            {/* 보딩패스 경로 스트립 (불필요한 편명·게이트 번호 제거, 출발-환승-도착 지리 경로만 강조) */}
            <div className="mt-3.5 rounded-xl border-2 border-[#4a2e1b] bg-[#e3eff4] p-3.5 shadow-[0_2px_0_#4a2e1b]">
              <div className="flex items-center justify-between border-b border-dashed border-[#4a2e1b]/40 pb-1.5">
                <span className="font-jua text-xs tracking-wide text-[#2d526b]">
                  TRANSIT ROUTE · 이동 경로 단서
                </span>
                <span className="rounded bg-[#4a2e1b] px-2 py-0.5 font-jua text-xs text-[#fcf4e4]">
                  환승 체류
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between text-center">
                <div>
                  <div className="text-[11px] text-[#516e82]">출발지 (Origin)</div>
                  <div className="font-jua text-base text-[#4a2e1b]">{activeGuest.departureAirport}</div>
                </div>
                <div className="font-jua text-lg text-[#d96b43]">── ✈ ──</div>
                <div>
                  <div className="text-[11px] text-[#516e82]">환승지 (Transit)</div>
                  <div className="font-jua text-base text-[#b54926]">{activeGuest.transitAirport}</div>
                </div>
                <div className="font-jua text-lg text-[#d96b43]">── ✈ ──</div>
                <div>
                  <div className="text-[11px] text-[#516e82]">목적지 (Dest)</div>
                  <div className="font-jua text-base text-[#4a2e1b]">{activeGuest.arrivalAirport}</div>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-3 rounded-lg bg-[#4a2e1b]/8 px-3 py-1.5 font-gaegu text-sm font-bold text-[#6e3f1d]">
            국적만 보지 말고 출발 공항과 개인 사연을 함께 확인하세요!
          </p>
        </div>

        {/* 우측: 1차시 모둠 가설 카드 */}
        <div className="kraft-surface ink-border col-span-5 flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-md border border-[#4a2e1b] bg-[#fcf4e4] px-2 py-0.5 font-jua text-xs text-[#4a2e1b]">
                1차시 모둠 가설
              </span>
              <button
                type="button"
                onClick={onClose}
                className="juice-btn rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-0.5 font-jua text-xs"
              >
                ✕
              </button>
            </div>
            <h4 className="font-jua text-lg text-[#4a2e1b]">탐구 가설 선택 (A~D)</h4>

            <div className="mt-2.5 space-y-1.5">
              {(['A', 'B', 'C', 'D'] as const).map((t) => {
                const preset = HYPOTHESIS_PRESETS[t];
                const active = hypothesisType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleSelectHypothesis(t)}
                    className={`juice-btn w-full rounded-xl border-2 p-2 text-left transition-colors ${
                      active
                        ? 'border-[#4a2e1b] bg-[#fcf4e4] shadow-[0_2px_0_#4a2e1b]'
                        : 'border-[#4a2e1b]/35 bg-[#fcf4e4]/55 hover:bg-[#fcf4e4]/80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-jua text-xs text-[#4a2e1b]">{preset.shortTitle}</span>
                      {activeGuest.targetHypothesis === t && (
                        <span className="rounded bg-[#d96b43] px-1.5 py-0.5 font-jua text-[10px] text-white">
                          추천
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5">
              <label className="font-jua text-xs text-[#4a2e1b]">가설 메모</label>
              <textarea
                rows={2}
                value={draftCustom}
                onChange={(e) => {
                  setDraftCustom(e.target.value);
                  setHypothesisType(hypothesisType, e.target.value);
                }}
                className="mt-1 w-full rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-2 font-gaegu text-sm leading-snug text-[#4a2e1b] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="juice-btn mt-3 w-full rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
          >
            확인 완료
          </button>
        </div>
      </div>
    </div>
  );
};
