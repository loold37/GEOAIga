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

            {/* 보딩패스 티켓 스트립 */}
            <div className="mt-3.5 rounded-xl border-2 border-[#4a2e1b] bg-[#e3eff4] p-3.5 shadow-[0_2px_0_#4a2e1b]">
              <div className="flex items-center justify-between border-b border-dashed border-[#4a2e1b]/40 pb-1.5">
                <span className="font-jua text-xs tracking-wide text-[#2d526b]">
                  BOARDING PASS · {activeGuest.flightNo}
                </span>
                <span className="rounded bg-[#4a2e1b] px-2 py-0.5 font-jua text-xs text-[#fcf4e4]">
                  {activeGuest.boardingGate}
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

          <p className="mt-3 rounded-lg bg-[#4a2e1b]/8 px-3 py-2 font-gaegu text-base font-bold text-[#6e3f1d]">
            탐구 팁: 여권의 &lsquo;국적&rsquo; 칸만 보고 단정하지 말고, 출발 공항의 기후·지리와 개인 사연을 질문 토큰으로 확인하세요!
          </p>
        </div>

        {/* 우측: 1차시 모둠 문제 정의·가설 카드 연동 패널 */}
        <div className="kraft-surface ink-border col-span-5 flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-md border border-[#4a2e1b] bg-[#fcf4e4] px-2 py-0.5 font-jua text-xs text-[#4a2e1b]">
                1차시 학생 주도 문제 정의 연동
              </span>
              <button
                type="button"
                onClick={onClose}
                className="juice-btn rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-0.5 font-jua text-xs"
              >
                닫기 ✕
              </button>
            </div>
            <h4 className="font-jua text-lg text-[#4a2e1b]">우리 모둠 공항 식탁 가설 카드</h4>
            <p className="mt-0.5 text-xs text-[#5d3a22]">
              선택한 문제 유형(A~D)에 따라 3~5차시 중점 검증 지표와 교사 인수인계 카드가 실시간 연동됩니다.
            </p>

            <div className="mt-3 space-y-1.5">
              {(['A', 'B', 'C', 'D'] as const).map((t) => {
                const preset = HYPOTHESIS_PRESETS[t];
                const active = hypothesisType === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleSelectHypothesis(t)}
                    className={`juice-btn w-full rounded-xl border-2 p-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#4a2e1b] bg-[#fcf4e4] shadow-[0_2px_0_#4a2e1b]'
                        : 'border-[#4a2e1b]/35 bg-[#fcf4e4]/55 hover:bg-[#fcf4e4]/80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-jua text-xs text-[#4a2e1b]">{preset.shortTitle}</span>
                      {activeGuest.targetHypothesis === t && (
                        <span className="rounded bg-[#d96b43] px-1.5 py-0.5 font-jua text-[10px] text-white">
                          현재 손님 추천
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#6e472b]">중점 지표: {preset.focusMetricLabel}</div>
                  </button>
                );
              })}
            </div>

            <div className="mt-3">
              <label className="font-jua text-xs text-[#4a2e1b]">모둠 가설 문장 (자유 수정 가능)</label>
              <textarea
                rows={3}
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
            여권 확인 완료 · 카운터로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
};
