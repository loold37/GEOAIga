import React, { useState } from 'react';
import { INGREDIENTS, ROLE_DEFINITIONS } from '../../data/seedData';
import { resolveGuestRules, runEdgeCaseBugBounty } from '../../engine/ruleEngine';
import { useGameStore } from '../../store/gameStore';
import type { RuleScaleLevel } from '../../types/game';
import { CutoutImage } from '../common/CutoutImage';

const SCALE_BADGE_META: Record<
  RuleScaleLevel,
  { label: string; priorityText: string; bg: string; border: string }
> = {
  nation_default: {
    label: '1순위(최하) · 국가 기본값',
    priorityText: '상위 지역·개인 규칙이 있으면 덮어써짐',
    bg: 'bg-[#f4e4cd]',
    border: 'border-[#9c6b43]',
  },
  region_default: {
    label: '2순위(중간) · 지역 기후·문화',
    priorityText: '국가 통념을 덮어쓰고 지역 식문화 반영',
    bg: 'bg-[#e2efd9]',
    border: 'border-[#5e8c52]',
  },
  personal_exception: {
    label: '3순위(최우선) · 개인 예외·알레르기',
    priorityText: '국가·지역 규칙보다 항상 최우선 작동',
    bg: 'bg-[#fbe0d6]',
    border: 'border-[#d96b43]',
  },
};

export const KraftStampRulebook: React.FC = () => {
  const {
    activeGuest,
    activeRole,
    toggleRuleStamp,
    addPersonalExceptionStamp,
  } = useGameStore();

  const [tab, setTab] = useState<'rules' | 'add' | 'bounty'>('rules');
  const [shakingRuleId, setShakingRuleId] = useState<string | null>(null);
  const [stampAnimating, setStampAnimating] = useState(false);

  // 신규 1인 1예외 규칙 도장 폼 상태
  const [conditionInput, setConditionInput] = useState('');
  const [effectPreset, setEffectPreset] = useState<'forbid-shellfish' | 'allow-fish' | 'forbid-beef' | 'veg-only'>(
    'forbid-shellfish'
  );
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [bountyRan, setBountyRan] = useState(false);

  const resolved = resolveGuestRules(activeGuest);
  const personalCount = activeGuest.rules.filter((r) => r.level === 'personal_exception').length;
  const bountyResult = runEdgeCaseBugBounty(activeGuest);

  const triggerStampMotion = (ruleId: string) => {
    setShakingRuleId(ruleId);
    setStampAnimating(true);
    toggleRuleStamp(activeGuest.id, ruleId);
    window.setTimeout(() => {
      setShakingRuleId(null);
      setStampAnimating(false);
    }, 320);
  };

  const handleAddException = (e: React.FormEvent) => {
    e.preventDefault();
    if (!conditionInput.trim()) {
      setFormNotice('예외 조건(예: 개인 갑각류 알레르기 응답 시)을 적어 주세요!');
      return;
    }
    if (personalCount >= 4) {
      setFormNotice('교육과정 원칙: 모둠 4인 기준 [1인 1예외 규칙] 상한(최대 4개)에 도달했습니다.');
      return;
    }

    const roleInfo = ROLE_DEFINITIONS[activeRole];
    const presetMap = {
      'forbid-shellfish': {
        effectSummary: '새우·홍합(갑각류) 조리 절대 차단',
        allowShellfish: false,
        forbiddenIngredients: ['shrimp-shellfish' as const],
      },
      'allow-fish': {
        effectSummary: '순살 흰살생선 토핑 허용 전환',
        allowFish: true,
        requireVegetarianOnly: false,
        preferredIngredients: ['white-fish' as const],
      },
      'forbid-beef': {
        effectSummary: '한우 사골 진육수 차단 & 채수 전환',
        allowBeefBroth: false,
        forbiddenIngredients: ['beef-bone-broth' as const],
      },
      'veg-only': {
        effectSummary: '완전 식물성 재료(채수·두부채소)만 허용',
        requireVegetarianOnly: true,
        allowFish: false,
        allowShellfish: false,
        allowBeefBroth: false,
      },
    }[effectPreset];

    const res = addPersonalExceptionStamp(activeGuest.id, {
      conditionLabel: conditionInput.trim(),
      authoredByCode: roleInfo.codeSuffix,
      ...presetMap,
    });

    setStampAnimating(true);
    window.setTimeout(() => setStampAnimating(false), 320);
    setConditionInput('');
    setFormNotice(
      res.flagged
        ? `주의! ${res.guidance} (교사 클립보드에 1차 플래그가 기록되었습니다.)`
        : `${roleInfo.codeSuffix} 명의의 [개인 예외 도장]이 스탬프북 최우선 순위로 찍혔습니다!`
    );
    setTab('rules');
  };

  return (
    <aside
      className={`kraft-surface ink-border relative flex h-full flex-col overflow-hidden rounded-[22px] p-3.5 ${
        shakingRuleId ? 'animate-micro-shake' : ''
      }`}
    >
      {/* 좌측 스프링 바인더 링 장식 */}
      <div className="pointer-events-none absolute top-6 bottom-6 left-1 flex flex-col justify-between">
        {Array.from({ length: 7 }).map((_, i) => (
          <span
            key={i}
            className="h-3 w-2.5 rounded-full border-2 border-[#4a2e1b] bg-[#785338] shadow-inner"
          />
        ))}
      </div>

      {/* 우상단 나무 손잡이 고무도장 소품 일러스트 */}
      <div
        className={`pointer-events-none absolute -top-1 right-2 z-20 h-16 w-16 transition-transform duration-150 ${
          stampAnimating ? 'translate-y-3 scale-95 -rotate-12' : 'rotate-6'
        }`}
      >
        <CutoutImage
          src="/assets/prop-rubber-stamp.webp"
          alt="나무 고무도장"
          className="h-full w-full object-contain drop-shadow-[0_3px_0_rgba(74,46,27,0.45)]"
        />
      </div>

      {/* 헤더 */}
      <div className="pl-3 pr-14">
        <div className="flex items-center gap-1.5">
          <span className="rounded-md bg-[#4a2e1b] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
            4·5차시 노코드 공방
          </span>
          <span className="font-gaegu text-sm font-bold text-[#6e472b]">
            국가 &lt; 지역 &lt; 개인 예외
          </span>
        </div>
        <h2 className="mt-0.5 font-jua text-lg text-[#4a2e1b]">
          『{activeGuest.nameKo}』 NPC 규칙 스탬프북
        </h2>
      </div>

      {/* 인덱스 종이 탭 3종 */}
      <div className="mt-2 flex gap-1.5 pl-3">
        <button
          type="button"
          onClick={() => setTab('rules')}
          className={`juice-btn rounded-t-xl border-2 border-b-0 border-[#4a2e1b] px-2.5 py-1 font-jua text-xs ${
            tab === 'rules' ? 'bg-[#fcf4e4] text-[#4a2e1b]' : 'bg-[#d4b387] text-[#5c3b23]'
          }`}
        >
          ① 스탬프 패치 ({activeGuest.rules.filter((r) => r.enabled).length}/{activeGuest.rules.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('add')}
          className={`juice-btn rounded-t-xl border-2 border-b-0 border-[#4a2e1b] px-2.5 py-1 font-jua text-xs ${
            tab === 'add' ? 'bg-[#fcf4e4] text-[#4a2e1b]' : 'bg-[#d4b387] text-[#5c3b23]'
          }`}
        >
          ② 예외 새기기 ({personalCount}/4)
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('bounty');
            setBountyRan(true);
          }}
          className={`juice-btn rounded-t-xl border-2 border-b-0 border-[#4a2e1b] px-2.5 py-1 font-jua text-xs ${
            tab === 'bounty' ? 'bg-[#fcf4e4] text-[#4a2e1b]' : 'bg-[#d4b387] text-[#5c3b23]'
          }`}
        >
          ③ 버그 바운티
        </button>
      </div>

      {/* 바인더 내지 영역 */}
      <div className="paper-surface cozy-scroll ml-3 flex-1 overflow-y-auto rounded-b-2xl rounded-tr-2xl border-2 border-[#4a2e1b] p-3">
        {formNotice && (
          <div className="mb-2.5 flex items-start justify-between gap-2 rounded-xl border-2 border-[#4a2e1b] bg-[#fff3cd] px-2.5 py-1.5 text-[11px] font-bold text-[#4a2e1b]">
            <span>{formNotice}</span>
            <button
              type="button"
              onClick={() => setFormNotice(null)}
              className="shrink-0 font-jua text-xs text-[#8b4513]"
            >
              ✕
            </button>
          </div>
        )}

        {tab === 'rules' && (
          <div className="space-y-2">
            <p className="rounded-lg bg-[#f3e5cb] px-2.5 py-1.5 text-[11px] leading-snug text-[#5c3b23]">
              규칙 종이를 클릭해 <strong>고무도장을 &lsquo;쿵!&rsquo;</strong> 찍어 패치하세요. 국가 단위 고정관념 도장은 지우고, 지역·개인 예외 도장을 찍으면 상위 규칙이 우선 적용됩니다.
            </p>

            {activeGuest.rules.map((rule) => {
              const meta = SCALE_BADGE_META[rule.level];
              const isOverriddenStereotype =
                Boolean(rule.enabled && rule.isStereotypeBug && !resolved.hasActiveStereotypeBug);
              const isBugActive =
                Boolean(rule.enabled && rule.isStereotypeBug && resolved.hasActiveStereotypeBug);
              return (
                <button
                  key={rule.id}
                  type="button"
                  onClick={() => triggerStampMotion(rule.id)}
                  className={`juice-btn relative flex w-full flex-col rounded-xl border-2 p-2.5 text-left transition ${
                    rule.enabled
                      ? `${meta.bg} ${meta.border} shadow-[0_2px_0_#4a2e1b]`
                      : 'border-dashed border-[#9e866c] bg-[#f8f1e5]/70 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pr-16">
                    <span className="rounded bg-[#4a2e1b]/10 px-1.5 py-0.5 font-jua text-[10px] text-[#4a2e1b]">
                      {meta.label}
                    </span>
                    <span className="font-gaegu text-xs font-bold text-[#6e472b]">
                      {rule.authoredByCode}
                    </span>
                  </div>

                  <p className="mt-1 pr-16 font-jua text-xs text-[#4a2e1b]">{rule.conditionLabel}</p>
                  <p className="mt-0.5 pr-16 text-[11px] font-bold text-[#5c3b23]">
                    → {rule.effectSummary}
                  </p>

                  {/* 우측 실제 고무도장 인장 연출 (웹 토글 스위치 완전 배제) */}
                  <div className=" absolute top-2.5 right-2.5 flex items-center justify-center">
                    {rule.enabled ? (
                      <span
                        key={`${rule.id}-on`}
                        className={`animate-stamp-slam inline-block rounded-lg border-[2.5px] px-2 py-1 font-jua text-[11px] tracking-tight shadow-sm ${
                          isBugActive
                            ? 'border-[#b93829] bg-[#fde8e4] text-[#b93829]'
                            : isOverriddenStereotype
                            ? 'border-[#c87d32] bg-[#fdf1dc] text-[#9b5b18]'
                            : 'border-[#2f6f3e] bg-[#e5f5e8] text-[#2f6f3e]'
                        }`}
                      >
                        {isBugActive
                          ? '편향 작동중!'
                          : isOverriddenStereotype
                          ? '상위규칙 덮어씀'
                          : '스탬프 적용!'}
                      </span>
                    ) : (
                      <span className="inline-block -rotate-3 rounded-lg border-2 border-dashed border-[#8c735b] px-2 py-1 font-jua text-[10px] text-[#8c735b]">
                        도장 찍기
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'add' && (
          <form onSubmit={handleAddException} className="space-y-2.5">
            <div className="rounded-xl border border-[#4a2e1b]/30 bg-[#f6ead3] p-2.5 text-[11px] text-[#4a2e1b]">
              <strong>[1인 1예외 규칙 원칙]</strong> 현재 작성자 배지:{' '}
              <span className="rounded bg-[#4a2e1b] px-1.5 py-0.5 font-jua text-[#fcf4e4]">
                {ROLE_DEFINITIONS[activeRole].codeSuffix}
              </span>
              <br />
              &ldquo;모든/항상/절대&rdquo; 같은 집단 단정 어구를 쓰면 과잉일반화 가드레일이 작동합니다.
            </div>

            <div>
              <label className="block font-jua text-xs text-[#4a2e1b]">
                언제 작동하는 개인 예외인가요? (조건)
              </label>
              <input
                type="text"
                value={conditionInput}
                onChange={(e) => setConditionInput(e.target.value)}
                placeholder="예: 인터뷰에서 개인 갑각류 알레르기를 밝힌 경우"
                className="mt-1 w-full rounded-xl border-2 border-[#4a2e1b] bg-white px-2.5 py-1.5 text-xs focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-jua text-xs text-[#4a2e1b]">
                어떤 조리 규칙으로 덮어쓸까요? (결과)
              </label>
              <div className="mt-1 grid grid-cols-2 gap-1.5">
                {[
                  { id: 'forbid-shellfish', label: '새우·갑각류 차단' },
                  { id: 'allow-fish', label: '순살 흰살생선 허용' },
                  { id: 'forbid-beef', label: '사골 진육수 차단' },
                  { id: 'veg-only', label: '완전 채식 전환' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEffectPreset(opt.id as typeof effectPreset)}
                    className={`juice-btn rounded-xl border-2 border-[#4a2e1b] px-2.5 py-1.5 font-jua text-xs ${
                      effectPreset === opt.id
                        ? 'bg-[#d96b43] text-[#fcf4e4]'
                        : 'bg-[#fcf4e4] text-[#4a2e1b]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="juice-btn w-full rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
            >
              쿵! 내 역할 코드로 개인 예외 도장 찍기
            </button>
          </form>
        )}

        {tab === 'bounty' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-xl border-2 border-[#4a2e1b] bg-[#f5e6c8] px-3 py-2">
              <div>
                <p className="font-jua text-xs text-[#4a2e1b]">5차시 타 모둠 교차 검증 (버그 바운티)</p>
                <p className="text-[11px] text-[#5c3b23]">
                  패치된 스탬프북이 엣지 케이스에서도 오판하지 않는지 결정론적으로 검증합니다.
                </p>
              </div>
              <span
                className={`rounded-lg border-2 border-[#4a2e1b] px-2.5 py-1 font-jua text-xs ${
                  bountyResult.passed ? 'bg-[#5e8c52] text-[#fcf4e4]' : 'bg-[#d96b43] text-[#fcf4e4]'
                }`}
              >
                {bountyResult.passed ? 'ALL PASS!' : '버그 발견!'}
              </span>
            </div>

            {bountyRan &&
              bountyResult.cases.map((c, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-2 rounded-xl border-2 border-[#4a2e1b] bg-white p-2.5"
                >
                  <div>
                    <p className="font-jua text-xs text-[#4a2e1b]">{c.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#5c3b23]">{c.detail}</p>
                  </div>
                  <span
                    className={`animate-stamp-slam shrink-0 rounded-md border-2 px-2 py-0.5 font-jua text-[11px] ${
                      c.ok
                        ? 'border-[#2f6f3e] bg-[#e5f5e8] text-[#2f6f3e]'
                        : 'border-[#b93829] bg-[#fde8e4] text-[#b93829]'
                    }`}
                  >
                    {c.ok ? '통과 인장' : '보완 필요'}
                  </span>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* 하단 실시간 결정론적 추론 요약 바 */}
      <div
        className={`mt-2 ml-3 flex items-center justify-between gap-2 rounded-xl border-2 border-[#4a2e1b] px-3 py-1.5 text-[11px] font-bold ${
          resolved.hasActiveStereotypeBug
            ? 'bg-[#fde8e4] text-[#9f2b1e]'
            : 'bg-[#e4f2de] text-[#29592d]'
        }`}
      >
        <span className="truncate">
          {resolved.hasActiveStereotypeBug
            ? '경고: 국가 단위 고정관념 도장이 아직 살아 있어요!'
            : '정상: 지역·개인 규칙이 우선 반영되어 포용 준비 완료!'}
        </span>
        <span className="shrink-0 font-jua text-[11px]">
          금기 {resolved.forbiddenSet.size}종 · 추천{' '}
          {resolved.preferredSet.size > 0
            ? Array.from(resolved.preferredSet)
                .map((id) => INGREDIENTS.find((i) => i.id === id)?.shortName)
                .join('·')
            : '자율'}
        </span>
      </div>
    </aside>
  );
};
