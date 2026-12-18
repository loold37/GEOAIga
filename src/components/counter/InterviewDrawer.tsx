import React, { useState } from 'react';
import { askGuestHybridLLM } from '../../engine/llmClient';
import { useGameStore } from '../../store/gameStore';

interface InterviewDrawerProps {
  onClose: () => void;
}

const QUICK_QUESTIONS_BY_GUEST: Record<string, string[]> = {
  raj: [
    '고향 케랄라 바닷가에서는 주로 어떤 해산물이나 생선을 드시나요?',
    '새우 같은 갑각류 알레르기나 피해야 할 개인 금기가 있으신가요?',
    '한우 사골 육수와 식물성 코코넛 채수 중 어떤 국물이 괜찮으신가요?',
  ],
  adam: [
    '여권은 영국인데 할랄 기준에서 한우 사골 육수를 드셔도 되나요?',
    '흰살생선이나 두부·채소 토핑은 할랄 식규범에 맞나요?',
    '런던 집에서 즐겨 드시던 커리 향신료 풍미를 좋아하시나요?',
  ],
  surin: [
    '비행기 타기 전에 사골 육수나 생새우 중 피하고 싶은 재료가 있나요?',
    '로컬 코코넛 채수에 국산 두부·계절채소 조합은 어떠신가요?',
    '페낭 해협 스타일처럼 따뜻한 커리 스파이스를 더해 드릴까요?',
  ],
};

export const InterviewDrawer: React.FC<InterviewDrawerProps> = ({ onClose }) => {
  const {
    activeGuest,
    activeGuestTurns,
    remainingTokens,
    forceOfflineMode,
    recordInterviewTurn,
    recordSafetyBlockFlag,
    reportUtteranceAsBiased,
  } = useGameStore();

  const [questionText, setQuestionText] = useState('');
  const [loading, setLoading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const quickQuestions = QUICK_QUESTIONS_BY_GUEST[activeGuest.id] ?? QUICK_QUESTIONS_BY_GUEST.raj;

  const submitQuestion = async (rawQ: string) => {
    const trimmed = rawQ.trim();
    if (!trimmed || loading) return;
    if (remainingTokens <= 0) {
      setStatusNotice('환승 탑승 마감 시간이 임박해 질문 토큰 5개를 모두 사용했습니다! 이제 주방에서 조리해 보세요.');
      return;
    }

    setLoading(true);
    setStatusNotice(null);

    const res = await askGuestHybridLLM({
      guest: activeGuest,
      rawQuestion: trimmed,
      forceOffline: forceOfflineMode,
    });

    setLoading(false);

    if (!res.ok) {
      setStatusNotice(res.blockedReason ?? '입력 안전 필터에 의해 차단되었습니다.');
      recordSafetyBlockFlag(trimmed, res.blockedReason ?? '금칙어·탈옥 차단');
      return;
    }

    if (res.hadPII) {
      setStatusNotice('개인정보 보호 가드레일 작동: 질문 속 실명·연락처·학번 패턴을 자동 마스킹한 뒤 전송했습니다.');
    }

    recordInterviewTurn({
      question: trimmed,
      maskedQuestion: res.maskedQuestion,
      answer: res.answer,
      source: res.source,
    });
    setQuestionText('');
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#241409]/55 p-6 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="paper-surface ink-border animate-guest-arrive flex max-h-[86%] w-full max-w-3xl flex-col rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 헤더 */}
        <div className="flex items-center justify-between border-b-2 border-dashed border-[#4a2e1b]/30 pb-2.5">
          <div className="flex items-center gap-2.5">
            <h3 className="font-jua text-lg text-[#4a2e1b]">{activeGuest.nameKo}에게 질문하기</h3>
            <span className="rounded-md border border-[#4a2e1b] bg-[#e6a93e] px-2 py-0.5 font-jua text-xs text-[#4a2e1b]">
              토큰 {remainingTokens}/5
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-0.5 font-jua text-xs"
          >
            ✕
          </button>
        </div>

        {/* 추천 발문 칩 */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {quickQuestions.map((q) => (
            <button
              key={q}
              type="button"
              disabled={remainingTokens <= 0 || loading}
              onClick={() => submitQuestion(q)}
              className="juice-btn rounded-xl border-2 border-[#4a2e1b]/60 bg-[#f7ebd2] px-2.5 py-1 text-left text-xs font-bold text-[#4a2e1b] hover:bg-[#f2dbb1] disabled:opacity-45"
            >
              “{q}”
            </button>
          ))}
        </div>

        {/* 대화 기록 메모장 */}
        <div className="cozy-scroll mt-2.5 flex-1 space-y-2 overflow-y-auto rounded-xl border-2 border-[#4a2e1b]/25 bg-[#f8eedb] p-3">
          {activeGuestTurns.length === 0 ? (
            <div className="py-8 text-center font-gaegu text-base text-[#754422]">
              궁금한 식성·알레르기·육수 기준을 물어보세요!
            </div>
          ) : (
            activeGuestTurns.map((turn, idx) => (
              <div
                key={turn.id}
                className="rounded-xl border-2 border-[#4a2e1b]/35 bg-[#fcf4e4] p-2.5 shadow-[0_2px_0_rgba(74,46,27,0.12)]"
              >
                <div className="flex items-center justify-between text-xs text-[#754422]">
                  <span className="font-jua">Q{idx + 1}. {turn.maskedQuestion}</span>
                  <span className="rounded bg-[#4a2e1b]/10 px-1.5 py-0.5 text-[10px]">
                    {turn.source === 'groq-llm' ? 'Groq' : '오프라인'}
                  </span>
                </div>

                {turn.reportedAsBiased ? (
                  <div className="mt-1.5 rounded-lg border border-dashed border-[#b54926] bg-[#fbe3dc] px-2.5 py-1.5 text-xs font-bold text-[#8c2d19]">
                    [점검 중] 교사 윤리 안건으로 가림 처리됨
                  </div>
                ) : (
                  <div className="mt-1 flex items-start justify-between gap-2">
                    <p className="text-sm font-bold leading-relaxed text-[#4a2e1b]">
                      “{turn.answer}”
                    </p>
                    <button
                      type="button"
                      onClick={() => reportUtteranceAsBiased(activeGuest.id, turn.id, turn.answer)}
                      className="juice-btn shrink-0 rounded-lg border border-[#b54926] bg-[#fff0eb] px-2 py-0.5 font-jua text-[10px] text-[#b54926]"
                    >
                      신고
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {statusNotice && (
          <div className="mt-2 rounded-xl border-2 border-[#b54926] bg-[#fde9e2] px-3 py-1.5 text-xs font-bold text-[#8c2d19]">
            {statusNotice}
          </div>
        )}

        {/* 직접 질문 입력 폼 */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(questionText);
          }}
          className="mt-3 flex gap-2"
        >
          <input
            type="text"
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            disabled={remainingTokens <= 0 || loading}
            placeholder={
              remainingTokens > 0
                ? '손님에게 물어볼 질문을 입력하세요 (연락처·학번 등 개인정보는 전송 전 자동 마스킹)'
                : '질문 토큰 5개를 모두 소진했습니다.'
            }
            className="flex-1 rounded-xl border-2 border-[#4a2e1b] bg-white px-3.5 py-2 text-sm text-[#4a2e1b] focus:outline-none disabled:bg-gray-100"
          />
          <button
            type="submit"
            disabled={remainingTokens <= 0 || loading || !questionText.trim()}
            className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#d96b43] px-4 py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b] disabled:opacity-45"
          >
            {loading ? '응답 중...' : `질문 전송 (-1 토큰)`}
          </button>
        </form>
      </div>
    </div>
  );
};
