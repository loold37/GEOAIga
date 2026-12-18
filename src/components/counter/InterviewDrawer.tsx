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
        <div className="flex items-center justify-between border-b-2 border-dashed border-[#4a2e1b]/30 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md border border-[#4a2e1b] bg-[#e6a93e] px-2 py-0.5 font-jua text-xs text-[#4a2e1b]">
                환승 시간 제약 인터뷰
              </span>
              <span className="font-jua text-sm text-[#b54926]">
                남은 질문 토큰: {remainingTokens} / 5개
              </span>
            </div>
            <h3 className="mt-1 font-jua text-lg text-[#4a2e1b]">
              {activeGuest.nameKo} 손님에게 식이 맥락 질문하기
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3 py-1 font-jua text-xs"
          >
            대화창 닫기 ✕
          </button>
        </div>

        {/* 추천 발문 칩 */}
        <div className="mt-3">
          <div className="mb-1.5 font-jua text-xs text-[#754422]">
            빠른 핵심 질문 (클릭 시 질문 토큰 1개 사용 · 직접 입력도 가능)
          </div>
          <div className="flex flex-wrap gap-1.5">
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
        </div>

        {/* 대화 기록 메모장 */}
        <div className="cozy-scroll mt-3 flex-1 space-y-2.5 overflow-y-auto rounded-xl border-2 border-[#4a2e1b]/25 bg-[#f8eedb] p-3">
          {activeGuestTurns.length === 0 ? (
            <div className="py-8 text-center font-gaegu text-lg text-[#754422]">
              아직 던진 질문이 없어요! 국가·지역·개인 스케일 단서를 좁혀 가는 질문을 설계해 보세요.
            </div>
          ) : (
            activeGuestTurns.map((turn, idx) => (
              <div
                key={turn.id}
                className="rounded-xl border-2 border-[#4a2e1b]/35 bg-[#fcf4e4] p-3 shadow-[0_2px_0_rgba(74,46,27,0.12)]"
              >
                <div className="flex items-center justify-between text-xs text-[#754422]">
                  <span className="font-jua">질문 #{idx + 1} · {turn.maskedQuestion}</span>
                  <span className="rounded bg-[#4a2e1b]/10 px-1.5 py-0.5 text-[10px]">
                    {turn.source === 'groq-llm' ? 'Groq LLM' : '오프라인 장부 폴백'} · {turn.timestamp}
                  </span>
                </div>

                {turn.reportedAsBiased ? (
                  <div className="mt-2 rounded-lg border border-dashed border-[#b54926] bg-[#fbe3dc] px-3 py-2 text-xs font-bold text-[#8c2d19]">
                    [가림 처리됨] 학생 신고/점검에 의해 대사가 즉시 가려졌으며, 교사 바인더의 『[12인기03-04] AI 윤리·편향 토의 안건』으로 전송되었습니다.
                  </div>
                ) : (
                  <div className="mt-1.5 flex items-start justify-between gap-3">
                    <p className="text-sm font-bold leading-relaxed text-[#4a2e1b]">
                      {activeGuest.nameKo.split(' ')[0]}: “{turn.answer}”
                    </p>
                    <button
                      type="button"
                      onClick={() => reportUtteranceAsBiased(activeGuest.id, turn.id, turn.answer)}
                      className="juice-btn shrink-0 rounded-lg border border-[#b54926] bg-[#fff0eb] px-2 py-1 font-jua text-[11px] text-[#b54926]"
                      title="부적절·환각·고정관념 의심 시 즉시 가림 처리 및 교사 알림"
                    >
                      신고/점검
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
