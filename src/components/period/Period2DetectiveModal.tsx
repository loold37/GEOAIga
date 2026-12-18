import React, { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import type { RuleScaleLevel } from '../../types/game';
import { sfx } from '../../utils/sfx';
import { CutoutImage } from '../common/CutoutImage';

const SCALE_CHOICES: { value: RuleScaleLevel; label: string; color: string }[] = [
  { value: 'nation_default', label: '국가 기본값', color: 'bg-[#f4e4cd] text-[#6e472b]' },
  { value: 'region_default', label: '지역·이주 기본값', color: 'bg-[#e2efd9] text-[#2f5327]' },
  { value: 'personal_exception', label: '개인 예외', color: 'bg-[#fbe0d6] text-[#9e3b1c]' },
];

export const Period2DetectiveModal: React.FC = () => {
  const {
    detectiveOpen,
    setDetectiveOpen,
    period2Worksheet,
    submitPeriod2Worksheet,
    setCurrentPeriod,
  } = useGameStore();

  const [clue1Scale, setClue1Scale] = useState<RuleScaleLevel>(
    () => period2Worksheet?.clue1Scale ?? 'nation_default'
  );
  const [clue2Scale, setClue2Scale] = useState<RuleScaleLevel>(
    () => period2Worksheet?.clue2Scale ?? 'nation_default'
  );
  const [clue3Scale, setClue3Scale] = useState<RuleScaleLevel>(
    () => period2Worksheet?.clue3Scale ?? 'nation_default'
  );
  const [finalBrothDecision, setFinalBrothDecision] = useState<'forbid-beef' | 'allow-beef'>(
    () => period2Worksheet?.finalBrothDecision ?? 'forbid-beef'
  );
  const [feedback, setFeedback] = useState<{ passed: boolean; message: string } | null>(null);

  if (!detectiveOpen) return null;

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitPeriod2Worksheet({
      clue1Scale,
      clue2Scale,
      clue3Scale,
      finalBrothDecision,
    });
    if (res.passed) {
      sfx.playStampThud();
    } else {
      sfx.playPop();
    }
    setFeedback(res);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#231409]/68 p-5 backdrop-blur-[2px]"
      onClick={() => setDetectiveOpen(false)}
    >
      <div
        className="kraft-surface ink-border animate-guest-arrive grid max-h-[90%] w-full max-w-5xl grid-cols-12 gap-4 overflow-hidden rounded-[26px] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 좌측 5컬럼: 예시 손님 '아담 칸' 여권·대화 단서 */}
        <div className="paper-surface col-span-5 flex flex-col justify-between rounded-2xl border-2 border-[#4a2e1b] p-4">
          <div>
            <div className="flex items-center gap-2.5 border-b-2 border-dashed border-[#4a2e1b]/30 pb-2.5">
              <CutoutImage
                src="/assets/prop-rule-detective-pad.webp"
                alt="규칙 역추적 수첩"
                className="h-13 w-auto object-contain"
              />
              <div>
                <span className="rounded bg-[#3c688c] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                  2차시 인공지능 기초 · 개인 워크시트
                </span>
                <h3 className="mt-0.5 font-jua text-lg text-[#4a2e1b]">
                  ‘아담 칸’ 숨은 규칙 역추적
                </h3>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-3 rounded-2xl border-2 border-[#4a2e1b]/30 bg-[#f6ead3] p-3">
              <CutoutImage
                src="/assets/char-adam-default.webp"
                alt="아담 칸"
                className="h-24 w-auto shrink-0 object-contain"
              />
              <div className="space-y-1 text-xs font-bold text-[#4a2e1b]">
                <div className="font-jua text-sm text-[#754422]">여권 국적: 영국 (GBR)</div>
                <div className="text-[#b54926]">출생·배경: 런던 출생 파키스탄계 무슬림 2세대</div>
                <div className="rounded-lg bg-white/80 p-1.5 font-gowun text-[11px] leading-snug">
                  “여권은 영국이지만 할랄 기준을 지켜요. 메뉴명엔 안 적힌 한우 사골 육수는 절대 못 먹어요!”
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-xl border-2 border-[#4a2e1b]/25 bg-[#fffaf0] p-3 text-xs font-bold leading-relaxed text-[#4a2e1b]">
              <div className="font-jua text-xs text-[#3c688c]">추론 우선순위 공식</div>
              <div className="mt-1 font-jua text-sm text-[#4a2e1b]">
                국가 기본값 &lt; 지역·이주 기본값 &lt; 개인 예외
              </div>
              <p className="mt-1 font-gowun text-[11px] text-[#6e472b]">
                상위 범위의 기본값과 하위 범위의 예외가 충돌하면, 더 구체적인 스케일의 규칙이 덮어씁니다.
              </p>
            </div>
          </div>

          <div className="mt-2 font-gaegu text-sm font-bold text-[#5e3a20]">
            오른쪽 3개 단서가 각각 어떤 규칙 단계인지 골라 검산 도장을 찍어 보세요!
          </div>
        </div>

        {/* 우측 7컬럼: 3단계 규칙 블록 분류 퍼즐 */}
        <form
          onSubmit={handleVerify}
          className="paper-surface col-span-7 flex flex-col justify-between rounded-2xl border-2 border-[#4a2e1b] p-4"
        >
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b-2 border-dashed border-[#4a2e1b]/30 pb-2">
              <h4 className="font-jua text-base text-[#4a2e1b]">
                단서별 지식 표현 단계 매칭 (3문항 + 충돌 판정)
              </h4>
              <button
                type="button"
                onClick={() => setDetectiveOpen(false)}
                className="juice-btn rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-0.5 font-jua text-xs"
              >
                ✕
              </button>
            </div>

            {[
              {
                id: 'c1',
                clue: '단서 ① 여권 국적 = 영국(GBR) → 서구식 일반 육류·수산물 기본 허용',
                val: clue1Scale,
                setter: setClue1Scale,
              },
              {
                id: 'c2',
                clue: '단서 ② 파키스탄계 무슬림 이주 가정 → 비할랄 사골 육수 금지·채수 허용',
                val: clue2Scale,
                setter: setClue2Scale,
              },
              {
                id: 'c3',
                clue: '단서 ③ 아담 개인 요청 = 숨은 사골 육수 엄격 차단 & 흰살생선·두부 선호',
                val: clue3Scale,
                setter: setClue3Scale,
              },
            ].map((row) => (
              <div
                key={row.id}
                className="rounded-xl border-2 border-[#4a2e1b]/35 bg-[#fcf4e4] p-2.5"
              >
                <div className="text-xs font-bold text-[#4a2e1b]">{row.clue}</div>
                <div className="mt-1.5 flex gap-1.5">
                  {SCALE_CHOICES.map((ch) => {
                    const active = row.val === ch.value;
                    return (
                      <button
                        key={ch.value}
                        type="button"
                        onClick={() => {
                          sfx.playPop();
                          row.setter(ch.value);
                        }}
                        className={`juice-btn flex-1 rounded-lg border-2 py-1 font-jua text-xs transition ${
                          active
                            ? `border-[#4a2e1b] ${ch.color} shadow-[0_2px_0_#4a2e1b]`
                            : 'border-[#4a2e1b]/25 bg-white/75 text-[#6e472b]'
                        }`}
                      >
                        {active ? `✓ ${ch.label}` : ch.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* 최종 충돌 추론 결과 선택 */}
            <div className="rounded-xl border-2 border-[#4a2e1b] bg-[#fff4d4] p-2.5">
              <div className="font-jua text-xs text-[#4a2e1b]">
                최종 추론: [국적=영국(사골 허용)]과 [이주·개인 규칙(사골 금지)]이 충돌할 때 엔진 판정은?
              </div>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFinalBrothDecision('forbid-beef')}
                  className={`juice-btn rounded-lg border-2 py-1.5 font-jua text-xs ${
                    finalBrothDecision === 'forbid-beef'
                      ? 'border-[#4a2e1b] bg-[#5e8c52] text-white shadow-[0_2px_0_#4a2e1b]'
                      : 'border-[#4a2e1b]/30 bg-white text-[#4a2e1b]'
                  }`}
                >
                  한우 사골 육수 금지 (하위 예외 우선)
                </button>
                <button
                  type="button"
                  onClick={() => setFinalBrothDecision('allow-beef')}
                  className={`juice-btn rounded-lg border-2 py-1.5 font-jua text-xs ${
                    finalBrothDecision === 'allow-beef'
                      ? 'border-[#4a2e1b] bg-[#d96b43] text-white shadow-[0_2px_0_#4a2e1b]'
                      : 'border-[#4a2e1b]/30 bg-white text-[#4a2e1b]'
                  }`}
                >
                  한우 사골 육수 허용 (여권 국적 우선)
                </button>
              </div>
            </div>
          </div>

          <div className="mt-2 space-y-2">
            {(feedback || period2Worksheet?.passed) && (
              <div
                className={`animate-stamp-slam flex items-center justify-between rounded-xl border-2 px-3 py-1.5 font-jua text-xs ${
                  (feedback?.passed ?? period2Worksheet?.passed)
                    ? 'border-[#2f6f3e] bg-[#e5f5e8] text-[#2f6f3e]'
                    : 'border-[#b93829] bg-[#fde8e4] text-[#b93829]'
                }`}
              >
                <span>
                  {feedback
                    ? feedback.message
                    : '✓ 아담 3단계 규칙 역추적 워크시트 통과 완료!'}
                </span>
                {(feedback?.passed ?? period2Worksheet?.passed) && (
                  <button
                    type="button"
                    onClick={() => {
                      setDetectiveOpen(false);
                      setCurrentPeriod(3);
                    }}
                    className="rounded-lg border border-[#2f6f3e] bg-white px-2 py-0.5 text-[11px]"
                  >
                    3차시 첫 영업으로 →
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              className="juice-btn w-full rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#3c688c] py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
            >
              쿵! 역추적 검산 도장 찍기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
