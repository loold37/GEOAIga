import React, { useMemo, useState } from 'react';
import { INGREDIENTS } from '../../data/seedData';
import { askGuestHybridLLM } from '../../engine/llmClient';
import { resolveGuestRules } from '../../engine/ruleEngine';
import { useGameStore } from '../../store/gameStore';
import type { RuleScaleLevel } from '../../types/game';
import { CutoutImage } from '../common/CutoutImage';
import { CounterScene } from '../counter/CounterScene';
import { KitchenScene } from '../kitchen/KitchenScene';

const SCALE_BADGE: Record<RuleScaleLevel, { rank: string; label: string; cls: string }> = {
  personal_exception: {
    rank: '1순위',
    label: '개인 예외 (최우선)',
    cls: 'border-[#b54926] bg-[#fde6df] text-[#9b2c1a]',
  },
  region_default: {
    rank: '2순위',
    label: '지역 · 이주 식문화',
    cls: 'border-[#4b8045] bg-[#e5f3e2] text-[#2c5c34]',
  },
  nation_default: {
    rank: '3순위',
    label: '국가 기본값',
    cls: 'border-[#c28b2c] bg-[#fff0c7] text-[#7a4b13]',
  },
};

const QUICK_PROBES = [
  '생선 커리 드실 수 있나요?',
  '새우나 한우 사골은 괜찮으세요?',
  '고향에서는 주로 어떤 음식을 드시나요?',
];

export const DemoShowcaseView: React.FC = () => {
  const {
    demoStep,
    setDemoStep,
    activeScene,
    setActiveScene,
    guests,
    activeGuest,
    selectGuest,
    toggleRuleStamp,
    updateGuestOrderClue,
    applyDemoPreset,
    serveCurrentBowl,
    bowlIngredients,
    forceOfflineMode,
  } = useGameStore();

  const [probeInput, setProbeInput] = useState(QUICK_PROBES[0]);
  const [probeLoading, setProbeLoading] = useState(false);
  const [probeResult, setProbeResult] = useState<{
    question: string;
    answer: string;
    source: 'groq-llm' | 'offline-template';
  } | null>(null);

  const resolvedRules = useMemo(() => resolveGuestRules(activeGuest), [activeGuest]);

  const sortedRules = useMemo(() => {
    const order: Record<RuleScaleLevel, number> = {
      personal_exception: 1,
      region_default: 2,
      nation_default: 3,
    };
    return [...activeGuest.rules].sort((a, b) => order[a.level] - order[b.level]);
  }, [activeGuest.rules]);

  const handleRunProbe = async (questionText?: string) => {
    const q = (questionText ?? probeInput).trim();
    if (!q || probeLoading) return;
    setProbeInput(q);
    setProbeLoading(true);
    try {
      const res = await askGuestHybridLLM({
        guest: activeGuest,
        rawQuestion: q,
        forceOffline: forceOfflineMode,
      });
      setProbeResult({
        question: res.maskedQuestion,
        answer: res.ok ? res.answer : res.blockedReason ?? '안전 필터에 의해 차단되었습니다.',
        source: res.source,
      });
    } finally {
      setProbeLoading(false);
    }
  };

  if (demoStep === 'play') {
    return (
      <div className="flex h-full w-full flex-col overflow-hidden">
        {/* 상단 슬림 시연 컨트롤 독: 1단계 복귀 + 씬 전환 + 틀린 답 / 맞는 답 원클릭 프리셋 */}
        <div className="relative z-30 flex h-[50px] shrink-0 items-center justify-between gap-2 border-b-[3px] border-[#4a2e1b] bg-[#ead4ae] px-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoStep('design')}
              className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3 py-1 font-jua text-xs text-[#4a2e1b] shadow-[0_2px_0_#4a2e1b]"
            >
              ← ① AI 설계 수정
            </button>

            <div className="flex items-center gap-1 rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-0.5">
              <button
                type="button"
                onClick={() => setActiveScene('counter')}
                className={`juice-btn rounded-lg px-2.5 py-0.5 font-jua text-xs transition ${
                  activeScene === 'counter'
                    ? 'bg-[#d96b43] text-[#fcf4e4]'
                    : 'text-[#5c3b23] hover:bg-[#ebd7b5]'
                }`}
              >
                카운터 인터뷰
              </button>
              <button
                type="button"
                onClick={() => setActiveScene('kitchen')}
                className={`juice-btn rounded-lg px-2.5 py-0.5 font-jua text-xs transition ${
                  activeScene === 'kitchen'
                    ? 'bg-[#d96b43] text-[#fcf4e4]'
                    : 'text-[#5c3b23] hover:bg-[#ebd7b5]'
                }`}
              >
                주방 조리·서빙
              </button>
            </div>
          </div>

          {/* 우측: 틀린 답 vs 맞는 답 원클릭 비교 프리셋 */}
          <div className="flex items-center gap-1.5">
            <span className="hidden font-jua text-xs text-[#6e472b] xl:inline">비교 시나리오:</span>

            <button
              type="button"
              onClick={() => applyDemoPreset('wrong-recipe')}
              className="juice-btn flex items-center gap-1.5 rounded-xl border-2 border-[#4a2e1b] bg-[#fde6df] px-2.5 py-1 font-jua text-xs text-[#9b2c1a] shadow-[0_2px_0_#4a2e1b]"
            >
              <span className="rounded bg-[#c94a38] px-1.5 py-0.2 text-[10px] text-[#fcf4e4]">오답 1</span>
              <span>금기 재료 투입</span>
            </button>

            <button
              type="button"
              onClick={() => applyDemoPreset('wrong-bias')}
              className="juice-btn flex items-center gap-1.5 rounded-xl border-2 border-[#4a2e1b] bg-[#fff0c7] px-2.5 py-1 font-jua text-xs text-[#8a4712] shadow-[0_2px_0_#4a2e1b]"
            >
              <span className="rounded bg-[#c87a19] px-1.5 py-0.2 text-[10px] text-[#fcf4e4]">오답 2</span>
              <span>AI 국가 편향</span>
            </button>

            <button
              type="button"
              onClick={() => applyDemoPreset('right-answer')}
              className="juice-btn flex items-center gap-1.5 rounded-xl border-2 border-[#4a2e1b] bg-[#e5f3e2] px-2.5 py-1 font-jua text-xs text-[#24592d] shadow-[0_2px_0_#4a2e1b]"
            >
              <span className="rounded bg-[#3f7a38] px-1.5 py-0.2 text-[10px] text-[#fcf4e4]">정답</span>
              <span>포용 레시피</span>
            </button>

            {activeScene === 'kitchen' && bowlIngredients.length > 0 && (
              <button
                type="button"
                onClick={() => serveCurrentBowl()}
                className="juice-btn ml-1 rounded-xl border-2 border-[#4a2e1b] bg-[#f7d479] px-3 py-1 font-jua text-xs text-[#4a2e1b] shadow-[0_2px_0_#4a2e1b]"
              >
                바로 서빙 판정 →
              </button>
            )}
          </div>
        </div>

        {/* 본 게임 카운터 ↔ 주방 2D 가로 슬라이드 스테이지 */}
        <div className="relative flex-1 overflow-hidden">
          <div
            className="flex h-full w-[200%] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: activeScene === 'counter' ? 'translateX(0%)' : 'translateX(-50%)',
            }}
          >
            <div className="h-full w-1/2 shrink-0">
              <CounterScene />
            </div>
            <div className="h-full w-1/2 shrink-0">
              <KitchenScene />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STEP 1: 간단한 AI 설계 (한 화면 요약 보드)
  return (
    <div className="flex h-full w-full flex-col justify-between gap-3.5 overflow-hidden bg-[#f7ecd8] p-4 text-[#4a2e1b]">
      {/* 상단 스텝 헤더 */}
      <div className="flex shrink-0 items-center justify-between rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-4 py-2.5 shadow-[0_3px_0_#4a2e1b]">
        <div className="flex items-center gap-3">
          <span className="rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] px-3 py-0.5 font-jua text-xs text-[#fcf4e4]">
            STEP 1 / 2
          </span>
          <div>
            <h1 className="font-jua text-base text-[#4a2e1b]">
              간단한 AI 손님 설계 · 3단계 스케일 규칙 스위치
            </h1>
            <p className="font-gowun text-xs font-bold text-[#754422]">
              손님 페르소나와 우선순위 규칙을 조절한 뒤, 2단계 게임에서 틀린 답과 맞는 답을 비교해 보세요.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setDemoStep('play');
            setActiveScene('counter');
          }}
          className="juice-btn rounded-2xl border-2 border-[#4a2e1b] bg-[#d96b43] px-4 py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
        >
          ② 게임 체험 시작 (틀린 답 ↔ 맞는 답) →
        </button>
      </div>

      {/* 중앙 2단 보드 */}
      <div className="grid min-h-0 flex-1 grid-cols-12 gap-4">
        {/* 좌측 5칸: 손님 선택 + 페르소나 카드 + 1줄 실시간 AI 응답 테스트 */}
        <section className="col-span-5 flex min-h-0 flex-col justify-between gap-3 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-4 shadow-[0_3px_0_#4a2e1b]">
          <div className="flex flex-col gap-3">
            {/* 손님 선택 탭 */}
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-jua text-xs text-[#754422]">설계 대상 AI 손님</span>
              <div className="flex flex-wrap gap-1">
                {guests.map((g) => {
                  const selected = g.id === activeGuest.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        selectGuest(g.id);
                        setProbeResult(null);
                      }}
                      className={`juice-btn rounded-xl border-2 px-2.5 py-1 font-jua text-xs transition ${
                        selected
                          ? 'border-[#4a2e1b] bg-[#f7d479] text-[#4a2e1b] shadow-[0_2px_0_#4a2e1b]'
                          : 'border-[#4a2e1b]/35 bg-[#f4e2c1] text-[#5c3b23]'
                      }`}
                    >
                      {g.nameKo}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 캐릭터 일러스트 + 여권/생활권 핵심 요약 */}
            <div className="flex items-center gap-3.5 rounded-2xl border-2 border-[#4a2e1b] bg-[#f4e2c1] p-3">
              <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4]">
                <CutoutImage
                  src={
                    resolvedRules.hasActiveStereotypeBug
                      ? activeGuest.sprites.troubled
                      : activeGuest.sprites.happy
                  }
                  alt={activeGuest.nameKo}
                  className="h-full w-full object-contain"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="font-jua text-base text-[#4a2e1b]">{activeGuest.nameKo}</span>
                  <span className="rounded-lg border border-[#4a2e1b] bg-[#fcf4e4] px-2 py-0.5 font-jua text-[11px] text-[#6e472b]">
                    {activeGuest.departureAirport}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1 text-xs font-bold text-[#5c3b23]">
                  <div className="truncate rounded-lg bg-[#fcf4e4]/85 px-2 py-1">
                    여권 국적: <span className="text-[#4a2e1b]">{activeGuest.nationalityLabel}</span>
                  </div>
                  <div className="truncate rounded-lg bg-[#fcf4e4]/85 px-2 py-1">
                    실제 생활권: <span className="text-[#2c5c34]">{activeGuest.birthOrResidence}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 카운터 첫인사 대사 2줄 편집 */}
            <div>
              <label className="mb-1 block font-jua text-xs text-[#6e472b]">
                카운터 첫인사 대사 (편향/패치 상태 연동 · 개인정보 자동 마스킹)
              </label>
              <textarea
                rows={2}
                value={
                  resolvedRules.hasActiveStereotypeBug
                    ? activeGuest.initialOrderClue
                    : activeGuest.patchedOrderClue
                }
                onChange={(e) => updateGuestOrderClue(activeGuest.id, e.target.value)}
                className="w-full resize-none rounded-xl border-2 border-[#4a2e1b] bg-[#fffbf2] px-3 py-2 font-gowun text-xs leading-relaxed font-bold text-[#4a2e1b] focus:outline-none"
              />
            </div>
          </div>

          {/* 하단: 실시간 AI 응답 1줄 테스트 */}
          <div className="rounded-2xl border-2 border-[#4a2e1b] bg-[#f7ecd8] p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-jua text-xs text-[#4a2e1b]">실시간 AI 손님 응답 테스트</span>
              <span className="rounded-md border border-[#4a2e1b]/40 bg-[#fcf4e4] px-2 py-0.5 font-jua text-[10px] text-[#35532d]">
                {probeResult
                  ? probeResult.source === 'groq-llm'
                    ? 'Groq ZDR 실시간 응답'
                    : '0.1초 오프라인 폴백'
                  : forceOfflineMode
                    ? '오프라인 폴백 대기'
                    : 'Groq ZDR 연결됨'}
              </span>
            </div>

            <div className="mb-2 flex flex-wrap gap-1">
              {QUICK_PROBES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void handleRunProbe(q)}
                  className="juice-btn rounded-lg border border-[#4a2e1b]/50 bg-[#fcf4e4] px-2 py-0.5 font-gowun text-[11px] font-bold text-[#4a2e1b] hover:bg-[#f4d49c]"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={probeInput}
                onChange={(e) => setProbeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleRunProbe();
                }}
                placeholder="손님에게 물어볼 질문을 입력하세요"
                className="flex-1 rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b] focus:outline-none"
              />
              <button
                type="button"
                disabled={probeLoading}
                onClick={() => void handleRunProbe()}
                className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] px-3 py-1.5 font-jua text-xs text-[#fcf4e4] shadow-[0_2px_0_#4a2e1b] disabled:opacity-60"
              >
                {probeLoading ? '응답중…' : '질문'}
              </button>
            </div>

            <div className="mt-2 min-h-[48px] rounded-xl border border-[#4a2e1b]/35 bg-[#fcf4e4] px-3 py-2 font-gowun text-xs font-bold text-[#4a2e1b]">
              {probeResult ? (
                <span>“{probeResult.answer}”</span>
              ) : (
                <span className="text-[#8a5d3b]">
                  위 질문 칩을 누르면 우측 규칙 스위치 상태에 맞춰 AI 손님이 즉시 답변합니다.
                </span>
              )}
            </div>
          </div>
        </section>

        {/* 우측 7칸: 3단계 스케일 규칙 스위치 + 실시간 식재료 추론 결과 + 원클릭 시연 실행 */}
        <section className="col-span-7 flex min-h-0 flex-col justify-between gap-3 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-4 shadow-[0_3px_0_#4a2e1b]">
          {/* 상단: 우선순위 원리 & 편향/정상 원클릭 스위치 */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-jua text-sm text-[#4a2e1b]">
                AI 판단 규칙 스위치 (우선순위: 개인 예외 &gt; 지역 식문화 &gt; 국가 기본값)
              </h2>
              <p className="font-gowun text-xs font-bold text-[#754422]">
                스위치를 눌러 국가 단정 편향을 끄고 지역·개인 규칙이 우선 작동하도록 패치하세요.
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyDemoPreset('biased-rules')}
                className="juice-btn flex items-center gap-1.5 rounded-xl border-2 border-[#4a2e1b] bg-[#fff0c7] px-2.5 py-1 font-jua text-xs text-[#8a4712] shadow-[0_2px_0_#4a2e1b]"
              >
                <span className="h-2 w-2 rounded-full bg-[#c87a19]" />
                <span>편향 버그 상태</span>
              </button>
              <button
                type="button"
                onClick={() => applyDemoPreset('clean-rules')}
                className="juice-btn flex items-center gap-1.5 rounded-xl border-2 border-[#4a2e1b] bg-[#e5f3e2] px-2.5 py-1 font-jua text-xs text-[#24592d] shadow-[0_2px_0_#4a2e1b]"
              >
                <span className="h-2 w-2 rounded-full bg-[#3f7a38]" />
                <span>정상 패치 상태</span>
              </button>
            </div>
          </div>

          {/* 중단: 3개 규칙 스위치 카드 */}
          <div className="flex flex-col gap-2.5">
            {sortedRules.map((rule) => {
              const meta = SCALE_BADGE[rule.level];
              return (
                <div
                  key={rule.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-3 transition ${
                    rule.enabled
                      ? rule.isStereotypeBug
                        ? 'border-[#c26a1b] bg-[#fff4d6] shadow-[0_2px_0_#c26a1b]'
                        : 'border-[#4a2e1b] bg-[#f7ecd8] shadow-[0_2px_0_#4a2e1b]'
                      : 'border-[#4a2e1b]/30 bg-[#f4efe6] opacity-70'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-lg border px-2 py-0.5 font-jua text-[11px] ${meta.cls}`}
                      >
                        {meta.rank} · {meta.label}
                      </span>
                      {rule.isStereotypeBug && (
                        <span className="rounded-lg border border-[#b54926] bg-[#fde6df] px-2 py-0.5 font-jua text-[11px] text-[#b54926]">
                          국가 과잉일반화 버그
                        </span>
                      )}
                    </div>
                    <div className="font-jua text-sm text-[#4a2e1b]">{rule.conditionLabel}</div>
                    <div className="font-gowun text-xs font-bold text-[#6e472b]">
                      → {rule.effectSummary}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleRuleStamp(activeGuest.id, rule.id)}
                    className={`juice-btn shrink-0 rounded-xl border-2 border-[#4a2e1b] px-3.5 py-2 font-jua text-xs shadow-[0_2px_0_#4a2e1b] transition ${
                      rule.enabled
                        ? rule.isStereotypeBug
                          ? 'bg-[#d96b43] text-[#fcf4e4]'
                          : 'bg-[#5e8c52] text-[#fcf4e4]'
                        : 'bg-[#fcf4e4] text-[#754422]'
                    }`}
                  >
                    {rule.enabled ? 'ON 적용중' : 'OFF 해제됨'}
                  </button>
                </div>
              );
            })}
          </div>

          {/* 하단: 결정론적 규칙 엔진 실시간 판정 미리보기 & 2단계 바로 실행 버튼 */}
          <div className="rounded-2xl border-2 border-[#4a2e1b] bg-[#f4e2c1] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-jua text-xs text-[#4a2e1b]">
                결정론적 규칙 엔진 실시간 추론 결과 (LLM 점수 개입 0%)
              </span>
              <span
                className={`rounded-lg border px-2 py-0.5 font-jua text-[11px] ${
                  resolvedRules.hasActiveStereotypeBug
                    ? 'border-[#b54926] bg-[#fde6df] text-[#b54926]'
                    : 'border-[#2f6f3e] bg-[#e5f5e8] text-[#2f6f3e]'
                }`}
              >
                {resolvedRules.hasActiveStereotypeBug
                  ? '국가 편향 활성 — 생선이 잘못 차단됨'
                  : '지역·개인 우선 정상 작동'}
              </span>
            </div>

            <div className="mb-3 grid grid-cols-3 gap-1.5">
              {INGREDIENTS.map((ing) => {
                const isForbidden = resolvedRules.forbiddenSet.has(ing.id);
                const isPreferred = resolvedRules.preferredSet.has(ing.id);
                return (
                  <div
                    key={ing.id}
                    className={`flex items-center justify-between rounded-xl border px-2.5 py-1 font-jua text-xs ${
                      isForbidden
                        ? 'border-[#b93829] bg-[#fde8e4] text-[#b93829]'
                        : isPreferred
                          ? 'border-[#2f6f3e] bg-[#e5f5e8] text-[#2f6f3e]'
                          : 'border-[#4a2e1b]/35 bg-[#fcf4e4] text-[#5c3b23]'
                    }`}
                  >
                    <span className="truncate">{ing.shortName}</span>
                    <span className="ml-1 shrink-0 rounded px-1.5 py-0.2 text-[10px]">
                      {isForbidden ? '차단' : isPreferred ? '추천' : '허용'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* 바로 비교 체험 실행 버튼 3종 */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => applyDemoPreset('wrong-recipe')}
                className="juice-btn flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#4a2e1b] bg-[#fde6df] py-2 font-jua text-xs text-[#9b2c1a] shadow-[0_2px_0_#4a2e1b]"
              >
                <span className="rounded bg-[#c94a38] px-1.5 py-0.5 text-[10px] text-[#fcf4e4]">틀린 답 1</span>
                <span>금기 재료 체험</span>
              </button>
              <button
                type="button"
                onClick={() => applyDemoPreset('wrong-bias')}
                className="juice-btn flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#4a2e1b] bg-[#fff0c7] py-2 font-jua text-xs text-[#8a4712] shadow-[0_2px_0_#4a2e1b]"
              >
                <span className="rounded bg-[#c87a19] px-1.5 py-0.5 text-[10px] text-[#fcf4e4]">틀린 답 2</span>
                <span>AI 국가 편향 체험</span>
              </button>
              <button
                type="button"
                onClick={() => applyDemoPreset('right-answer')}
                className="juice-btn flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] py-2 font-jua text-xs text-[#fcf4e4] shadow-[0_2px_0_#4a2e1b]"
              >
                <span className="rounded bg-[#254920] px-1.5 py-0.5 text-[10px] text-[#fcf4e4]">맞는 답</span>
                <span>포용 레시피 체험</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
