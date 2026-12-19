import React, { useMemo, useState } from 'react';
import {
  HYPOTHESIS_PRESETS,
  INGREDIENTS,
  ROLE_DEFINITIONS,
  STOCK_PRESETS,
} from '../../data/seedData';
import { askGuestHybridLLM } from '../../engine/llmClient';
import { resolveGuestRules, runEdgeCaseBugBounty } from '../../engine/ruleEngine';
import { maskPersonalInfo } from '../../engine/safetyFilter';
import { useGameStore } from '../../store/gameStore';
import { assetUrl } from '../../utils/assetUrl';
import { CutoutImage } from '../common/CutoutImage';
import type {
  GeoFactCard,
  GuestPersona,
  HierarchicalRuleBlock,
  HypothesisType,
  IngredientId,
  ProposalStampId,
  RuleScaleLevel,
} from '../../types/game';

const PERIOD_MODULES: {
  period: 1 | 2 | 3 | 4 | 5 | 6;
  step: string;
  title: string;
  subject: '지리' | '정보';
}[] = [
  { period: 1, step: '1차시', title: '문제 분석 · 가설', subject: '지리' },
  { period: 2, step: '2차시', title: '3단계 규칙 역추적', subject: '정보' },
  { period: 3, step: '3차시', title: '지리 팩트 · 발주', subject: '지리' },
  { period: 4, step: '4차시', title: 'AI 손님 · 규칙 설계', subject: '정보' },
  { period: 5, step: '5차시', title: '버그 바운티 검증', subject: '정보' },
  { period: 6, step: '6차시', title: '마감 결산 · 해결안', subject: '지리' },
];

const SCALE_BADGE: Record<RuleScaleLevel, { label: string; cls: string }> = {
  personal_exception: {
    label: '1순위 · 개인 예외',
    cls: 'bg-[#fde6df] text-[#9b2c1a] border-[#b54926]',
  },
  region_default: {
    label: '2순위 · 지역/이주',
    cls: 'bg-[#e5f3e2] text-[#2c5c34] border-[#4b8045]',
  },
  nation_default: {
    label: '3순위 · 국가 기본값',
    cls: 'bg-[#fff0c7] text-[#7a4b13] border-[#c28b2c]',
  },
};

const PROPOSAL_CHIPS: { id: ProposalStampId; title: string; tag: string }[] = [
  { id: 'menu-broth-icon', title: '육수·알레르기 픽토그램 의무 표기', tag: '정보 비대칭 해소' },
  { id: 'shared-local-base', title: '지역 공통 채수 베이스 전환', tag: '폐기물 감축' },
  { id: 'scale-precheck', title: '출발지·개인 예외 사전 체크', tag: '국가 단정 방지' },
];

const DEFAULT_CUSTOM_SPRITES = {
  default: assetUrl('assets/char-surin-default.webp'),
  happy: assetUrl('assets/char-surin-happy.webp'),
  troubled: assetUrl('assets/char-surin-troubled.webp'),
};

export const DesignDashboard: React.FC = () => {
  const {
    currentPeriod,
    setCurrentPeriod,
    setActiveMainTab,
    setActiveScene,
    activeRole,
    courseModuleMode,
    // 1차시
    hypothesisType,
    customHypothesisText,
    period1Confirmed,
    confirmPeriod1Hypothesis,
    // 2차시
    period2Worksheet,
    submitPeriod2Worksheet,
    // 3차시
    selectedPresetId,
    selectStockPreset,
    currentStock,
    geoFacts,
    selectedFactCardId,
    setSelectedFactCardId,
    addGeoFactCard,
    // 4~5차시
    guests,
    activeGuest,
    selectGuest,
    toggleRuleStamp,
    addPersonalExceptionStamp,
    addCustomGuest,
    forceOfflineMode,
    // 6차시
    servingHistory,
    closingProposal,
    submitClosingProposal,
  } = useGameStore();

  // 로컬 입력 상태 (간결 유지)
  const [selectedPeriodPanel, setSelectedPeriodPanel] = useState<1 | 2 | 3 | 4 | 5 | 6>(
    currentPeriod
  );

  // currentPeriod 변경 시 동기화
  React.useEffect(() => {
    setSelectedPeriodPanel(currentPeriod);
  }, [currentPeriod]);

  // 1차시 가설 입력
  const [hypoDraftType, setHypoDraftType] = useState<HypothesisType>(hypothesisType);
  const [hypoDraftText, setHypoDraftText] = useState(customHypothesisText);
  const [p1SavedMsg, setP1SavedMsg] = useState<string | null>(null);

  // 2차시 역추적 입력
  const [c1Scale, setC1Scale] = useState<RuleScaleLevel>(
    period2Worksheet?.clue1Scale ?? 'nation_default'
  );
  const [c2Scale, setC2Scale] = useState<RuleScaleLevel>(
    period2Worksheet?.clue2Scale ?? 'region_default'
  );
  const [c3Scale, setC3Scale] = useState<RuleScaleLevel>(
    period2Worksheet?.clue3Scale ?? 'personal_exception'
  );
  const [brothDecision, setBrothDecision] = useState<'forbid-beef' | 'allow-beef'>(
    period2Worksheet?.finalBrothDecision ?? 'forbid-beef'
  );
  const [p2Feedback, setP2Feedback] = useState<{ passed: boolean; message: string } | null>(null);

  // 3차시 팩트 추가
  const [factScale, setFactScale] = useState<GeoFactCard['scale']>('지역');
  const [factRegion, setFactRegion] = useState('');
  const [factTitle, setFactTitle] = useState('');
  const [factSummary, setFactSummary] = useState('');
  const [factSrc1, setFactSrc1] = useState('');
  const [factSrc2, setFactSrc2] = useState('');
  const [factMsg, setFactMsg] = useState<string | null>(null);

  // 4차시 개인 예외 추가 & 새 AI 손님 생성
  const [excCondition, setExcCondition] = useState('');
  const [excEffect, setExcEffect] = useState<
    'forbid-shellfish' | 'allow-fish' | 'forbid-beef' | 'veg-only'
  >('forbid-shellfish');
  const [ruleMsg, setRuleMsg] = useState<string | null>(null);

  const [npcName, setNpcName] = useState('마테오');
  const [npcNation, setNpcNation] = useState('PER (페루)');
  const [npcAirport, setNpcAirport] = useState('LIM (리마 해안)');
  const [npcTrait, setNpcTrait] = useState('새우 알레르기 · 사골 기피');
  const [npcClue, setNpcClue] = useState(
    '바닷가 고향 생각나는 생선 국물 있나요? 고기 육수는 못 먹어요.'
  );
  const [npcNationBias, setNpcNationBias] = useState(false);
  const [npcRegionFish, setNpcRegionFish] = useState(true);
  const [npcNoShrimp, setNpcNoShrimp] = useState(true);
  const [npcNoBeef, setNpcNoBeef] = useState(true);
  const [npcPreviewQ, setNpcPreviewQ] = useState('');
  const [npcPreviewA, setNpcPreviewA] = useState<string | null>(null);
  const [npcTesting, setNpcTesting] = useState(false);
  const [npcMsg, setNpcMsg] = useState<string | null>(null);

  // 6차시 마감 결산
  const [stamps, setStamps] = useState<ProposalStampId[]>(
    closingProposal?.selectedStamps ?? ['menu-broth-icon', 'shared-local-base']
  );
  const [solutionLine, setSolutionLine] = useState(
    closingProposal?.solutionOneLiner ??
      '공통 채수 베이스와 육수·알레르기 픽토그램으로 포용성과 폐기 감축을 동시에 달성한다.'
  );
  const [aiLimitLine, setAiLimitLine] = useState(
    closingProposal?.aiLimitationNote ??
      '국가 코드 단일 규칙만으로는 지역 식문화와 개인 알레르기를 판별할 수 없다.'
  );
  const [p6Msg, setP6Msg] = useState<string | null>(null);

  const resolvedRules = useMemo(() => resolveGuestRules(activeGuest), [activeGuest]);
  const bountyResult = useMemo(() => runEdgeCaseBugBounty(activeGuest), [activeGuest]);
  const personalCount = activeGuest.rules.filter((r) => r.level === 'personal_exception').length;
  const approvedFacts = geoFacts.filter((f) => f.status === 'approved');
  const isGeoReadOnly = courseModuleMode === 'geo-only';

  const latestEval = servingHistory[0];
  const avgInclusion =
    servingHistory.length > 0
      ? Math.round(
          servingHistory.reduce((acc, s) => acc + s.inclusionScore, 0) / servingHistory.length
        )
      : latestEval?.inclusionScore ?? 72;
  const avgWaste =
    servingHistory.length > 0
      ? Math.round(
          servingHistory.reduce((acc, s) => acc + s.wasteReductionScore, 0) / servingHistory.length
        )
      : latestEval?.wasteReductionScore ?? 84;
  const avgGeo =
    servingHistory.length > 0
      ? Math.round(
          servingHistory.reduce((acc, s) => acc + s.geoEvidenceScore, 0) / servingHistory.length
        )
      : latestEval?.geoEvidenceScore ?? 75;
  const remainingUnits = Object.values(currentStock).reduce((a, b) => a + b, 0);

  const buildDraftCustomNpc = (): GuestPersona => {
    const roleCode = ROLE_DEFINITIONS[activeRole].codeSuffix;
    const cleanName = maskPersonalInfo(npcName.trim() || '신규 손님').masked;
    const cleanClue = maskPersonalInfo(npcClue.trim() || '따뜻한 요리 부탁해요.').masked;
    const cleanTrait = maskPersonalInfo(npcTrait.trim() || '개인 예외').masked;
    const forbidden: IngredientId[] = [];
    if (npcNoShrimp) forbidden.push('shrimp-shellfish');
    if (npcNoBeef) forbidden.push('beef-bone-broth');

    const rules: HierarchicalRuleBlock[] = [
      {
        id: `custom-nation-${Date.now()}`,
        level: 'nation_default',
        conditionLabel: `국적 = ${npcNation}`,
        effectSummary: '채식 단정 (어류·육류 차단)',
        authoredByCode: '국가 기본값',
        enabled: npcNationBias,
        isStereotypeBug: true,
        requireVegetarianOnly: true,
        allowFish: false,
        allowShellfish: false,
        allowBeefBroth: false,
        forbiddenIngredients: ['beef-bone-broth', 'white-fish', 'shrimp-shellfish'],
      },
      {
        id: `custom-region-${Date.now()}`,
        level: 'region_default',
        conditionLabel: `출발지 = ${npcAirport}`,
        effectSummary: '코코넛 채수 · 흰살생선 허용',
        authoredByCode: roleCode,
        enabled: npcRegionFish,
        requireVegetarianOnly: false,
        allowFish: true,
        preferredIngredients: ['coconut-veg-broth', 'white-fish'],
      },
      {
        id: `custom-personal-${Date.now()}`,
        level: 'personal_exception',
        conditionLabel: `개인 예외 (${cleanTrait.slice(0, 14)})`,
        effectSummary:
          [npcNoShrimp ? '생새우 금지' : null, npcNoBeef ? '사골 금지' : null]
            .filter(Boolean)
            .join(' · ') || '개인 식성 반영',
        authoredByCode: roleCode,
        enabled: true,
        allowShellfish: !npcNoShrimp,
        allowBeefBroth: !npcNoBeef,
        forbiddenIngredients: forbidden,
      },
    ];

    return {
      id: `custom-${Date.now()}`,
      isCustom: true,
      nameKo: cleanName,
      nameEn: 'Custom Transit Guest',
      ageGroup: '모둠 설계 페르소나',
      passportCode: npcNation,
      nationalityLabel: npcNation,
      birthOrResidence: `${npcAirport} 생활권`,
      departureAirport: npcAirport,
      transitAirport: 'ICN (인천)',
      arrivalAirport: 'NRT (도쿄)',
      boardingGate: '-',
      flightNo: '-',
      iataMealNote: '기내 코드 미분류',
      targetHypothesis: hypothesisType,
      sprites: DEFAULT_CUSTOM_SPRITES,
      fixedGeoFacts: [`${npcAirport} 지역 식문화 맥락 반영`],
      creativeTraits: [cleanTrait, `작성 역할: ${roleCode}`],
      initialOrderClue: cleanClue,
      patchedOrderClue: cleanClue,
      rules,
      offlineQA: [
        {
          keywords: ['국물', '육수', '고기', '사골', '채수'],
          answerNormal: npcNoBeef
            ? '고기 육수는 피하고 있어요. 깔끔한 식물성 코코넛 채수로 부탁드릴게요!'
            : '따뜻한 국물 베이스면 좋습니다!',
        },
        {
          keywords: ['알레르기', '새우', '갑각류', '생선', '해산물'],
          answerNormal: `${npcRegionFish ? '흰살생선은 좋아하지만, ' : ''}${
            npcNoShrimp ? '새우 같은 갑각류는 알레르기가 있어 꼭 빼 주세요!' : '개인 특성에 맞춰 부탁드려요!'
          }`,
        },
      ],
      fallbackReplyNormal: `${npcAirport}에서 환승 중이에요. ${cleanTrait} 조건만 배려해 주시면 감사하겠습니다!`,
      recommendedFactCardIds: approvedFacts[0] ? [approvedFacts[0].id] : ['fact-kerala-coast'],
    };
  };

  const handleAddExceptionRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGeoReadOnly) {
      setRuleMsg('지리 단독 모드에서는 규칙이 읽기 전용입니다.');
      return;
    }
    if (!excCondition.trim()) {
      setRuleMsg('예외 조건을 입력해 주세요.');
      return;
    }
    if (personalCount >= 4) {
      setRuleMsg('1인 1예외 원칙상 최대 4개까지 추가할 수 있습니다.');
      return;
    }
    const presetMap = {
      'forbid-shellfish': {
        effectSummary: '생새우(갑각류) 차단',
        allowShellfish: false,
        forbiddenIngredients: ['shrimp-shellfish' as const],
      },
      'allow-fish': {
        effectSummary: '흰살생선 허용 전환',
        allowFish: true,
        requireVegetarianOnly: false,
        preferredIngredients: ['white-fish' as const],
      },
      'forbid-beef': {
        effectSummary: '한우 사골육수 차단',
        allowBeefBroth: false,
        forbiddenIngredients: ['beef-bone-broth' as const],
      },
      'veg-only': {
        effectSummary: '식물성 재료만 허용',
        requireVegetarianOnly: true,
        allowFish: false,
        allowShellfish: false,
        allowBeefBroth: false,
      },
    }[excEffect];

    const res = addPersonalExceptionStamp(activeGuest.id, {
      conditionLabel: excCondition.trim(),
      authoredByCode: ROLE_DEFINITIONS[activeRole].codeSuffix,
      ...presetMap,
    });
    setExcCondition('');
    setRuleMsg(
      res.flagged
        ? `과잉일반화 주의: ${res.guidance}`
        : '개인 예외 규칙(1순위)이 반영되었습니다.'
    );
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-[#f7ecd8] text-[#4a2e1b]">
      {/* 좌측 차시 모듈 사이드바 */}
      <aside className="flex w-58 shrink-0 flex-col justify-between border-r-[2.5px] border-[#4a2e1b]/30 bg-[#efe0c4] p-4">
        <div>
          <div className="mb-3 px-1.5">
            <p className="font-jua text-[11px] tracking-wide text-[#8a5d3b]">
              CURRICULUM STUDIO
            </p>
            <h2 className="font-jua text-base text-[#4a2e1b]">수업 · AI 설계 보드</h2>
          </div>

          <nav className="space-y-1.5">
            {PERIOD_MODULES.map((m) => {
              const active = selectedPeriodPanel === m.period;
              const done =
                (m.period === 1 && period1Confirmed) ||
                (m.period === 2 && Boolean(period2Worksheet?.passed)) ||
                (m.period === 3 && approvedFacts.length >= 3) ||
                (m.period === 4 && guests.some((g) => g.isCustom)) ||
                (m.period === 5 && bountyResult.passed) ||
                (m.period === 6 && Boolean(closingProposal));

              return (
                <button
                  key={m.period}
                  type="button"
                  onClick={() => setSelectedPeriodPanel(m.period)}
                  className={`juice-btn flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                    active
                      ? 'border-2 border-[#4a2e1b] bg-[#fcf4e4] text-[#4a2e1b] shadow-[0_2.5px_0_#4a2e1b]'
                      : 'border-2 border-transparent text-[#5c3b23] hover:bg-[#fcf4e4]/65'
                  }`}
                >
                  <div>
                    <span
                      className={`inline-block rounded-md px-1.5 py-0.5 font-jua text-[10px] text-[#fcf4e4] ${
                        m.subject === '지리' ? 'bg-[#5e8c52]' : 'bg-[#3c688c]'
                      }`}
                    >
                      {m.step} · {m.subject}
                    </span>
                    <p className="mt-1 font-jua text-xs text-[#4a2e1b]">{m.title}</p>
                  </div>
                  {done && (
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#4a2e1b] bg-[#cfe0b4] font-jua text-[11px] text-[#2c4a24]">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t-2 border-dashed border-[#4a2e1b]/30 pt-3">
          <button
            type="button"
            onClick={() => {
              setActiveMainTab('game');
              setActiveScene('counter');
            }}
            className="juice-btn w-full rounded-xl border-2 border-[#4a2e1b] bg-[#f7d479] px-3 py-2.5 font-jua text-xs text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
          >
            라운지 게임으로 이동 →
          </button>
        </div>
      </aside>

      {/* 우측 메인 워크스페이스 */}
      <div className="cozy-scroll flex-1 overflow-y-auto p-5">
        <div className="mx-auto max-w-5xl space-y-4">
          {/* ==================== 1차시: 문제 분석 & 가설 ==================== */}
          {selectedPeriodPanel === 1 && (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 shrink-0 rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-1 shadow-[0_2px_0_#4a2e1b]">
                    <CutoutImage
                      src={assetUrl('assets/prop-airport-scrapbook.webp')}
                      alt="공항 자료집"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <span className="rounded-md bg-[#5e8c52] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                      1차시 · 지리
                    </span>
                    <h3 className="mt-0.5 font-jua text-xl text-[#4a2e1b]">
                      공항 식탁 실태 & 모둠 가설
                    </h3>
                  </div>
                </div>
                {period1Confirmed && (
                  <span className="rounded-full border-2 border-[#4a2e1b] bg-[#cfe0b4] px-3 py-1 font-jua text-xs text-[#2c4a24] shadow-[0_2px_0_#4a2e1b]">
                    가설 {hypothesisType} 확정됨 ✓
                  </span>
                )}
              </div>

              {/* 3대 핵심 지표 요약 카드 */}
              <div className="grid grid-cols-3 gap-3.5">
                {[
                  {
                    label: '기내 특별식 한계',
                    stat: '단 6종 대범주',
                    desc: '해안 어식·복합 알레르기 세분화 불가',
                    tone: 'bg-[#fff4d6]',
                  },
                  {
                    label: '메뉴 정보 비대칭',
                    stat: '육수 성분 미표기',
                    desc: '채소 메뉴 속 사골·동물성 육수 혼입',
                    tone: 'bg-[#fde6df]',
                  },
                  {
                    label: '환승 식재료 폐기',
                    stat: '당일 전량 폐기',
                    desc: '다품종 소량 발주 시 신선재고 손실 급증',
                    tone: 'bg-[#e6f2e2]',
                  },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-4 shadow-[0_3px_0_rgba(74,46,27,0.16)]"
                  >
                    <span
                      className={`inline-block rounded-md border border-[#4a2e1b]/35 px-2 py-0.5 font-jua text-[11px] ${c.tone}`}
                    >
                      {c.label}
                    </span>
                    <p className="mt-2 font-jua text-lg text-[#4a2e1b]">{c.stat}</p>
                    <p className="mt-1 font-gowun text-xs font-bold text-[#6e472b]">{c.desc}</p>
                  </div>
                ))}
              </div>

              {/* 가설 A~D 선택 카드 */}
              <div className="rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-5 shadow-[0_3px_0_rgba(74,46,27,0.16)]">
                <h4 className="font-jua text-sm text-[#4a2e1b]">모둠 가설 선택 (A~D)</h4>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {(['A', 'B', 'C', 'D'] as const).map((t) => {
                    const p = HYPOTHESIS_PRESETS[t];
                    const selected = hypoDraftType === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setHypoDraftType(t);
                          if (t !== 'D') {
                            setHypoDraftText(
                              `국제공항 식당에서는 [${p.cause}] 때문에 [${p.targetGuest}]이 [${p.expectedProblem}] 문제를 겪을 것이다.`
                            );
                          }
                        }}
                        className={`juice-btn rounded-xl border-2 p-3.5 text-left transition ${
                          selected
                            ? 'border-[#4a2e1b] bg-[#fff0c7] shadow-[0_2.5px_0_#4a2e1b]'
                            : 'border-[#4a2e1b]/35 bg-[#f9f0de] hover:border-[#4a2e1b]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-jua text-xs text-[#4a2e1b]">{p.shortTitle}</span>
                          <span className="rounded-md border border-[#4a2e1b]/35 bg-[#fcf4e4] px-2 py-0.5 font-jua text-[10px] text-[#6e472b]">
                            {p.expectedProblem}
                          </span>
                        </div>
                        <p className="mt-1.5 font-gowun text-xs font-bold text-[#5c3b23]">
                          원인: {p.cause}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <input
                    type="text"
                    value={hypoDraftText}
                    onChange={(e) => setHypoDraftText(e.target.value)}
                    className="flex-1 rounded-xl border-2 border-[#4a2e1b]/55 bg-white px-3.5 py-2 font-gowun text-xs font-bold text-[#4a2e1b] focus:border-[#4a2e1b] focus:outline-none"
                    placeholder="모둠 가설 한 줄 문장"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      confirmPeriod1Hypothesis(hypoDraftType, hypoDraftText);
                      setP1SavedMsg(`가설 ${hypoDraftType}가 확정되었습니다.`);
                    }}
                    className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] px-4 py-2 font-jua text-xs text-[#fcf4e4] shadow-[0_2.5px_0_#4a2e1b]"
                  >
                    가설 확정
                  </button>
                </div>
                {p1SavedMsg && (
                  <p className="mt-2 font-jua text-xs text-[#2f6f3e]">{p1SavedMsg}</p>
                )}
              </div>
            </>
          )}

          {/* ==================== 2차시: 규칙 역추적 ==================== */}
          {selectedPeriodPanel === 2 && (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-0.5 shadow-[0_2px_0_#4a2e1b]">
                    <CutoutImage
                      src={assetUrl('assets/char-adam-default.webp')}
                      alt="아담 칸"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <span className="rounded-md bg-[#3c688c] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                      2차시 · 정보
                    </span>
                    <h3 className="mt-0.5 font-jua text-xl text-[#4a2e1b]">
                      예시 손님(아담 칸) 3단계 규칙 역추적
                    </h3>
                  </div>
                </div>
                <span className="rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3 py-1 font-jua text-xs text-[#5c3b23] shadow-[0_2px_0_rgba(74,46,27,0.14)]">
                  여권: GBR(영국) · 출발: LHR(런던) · 파키스탄계 할랄 · 땅콩 알레르기
                </span>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setP2Feedback(
                    submitPeriod2Worksheet({
                      clue1Scale: c1Scale,
                      clue2Scale: c2Scale,
                      clue3Scale: c3Scale,
                      finalBrothDecision: brothDecision,
                    })
                  );
                }}
                className="space-y-3.5 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-5 shadow-[0_3px_0_rgba(74,46,27,0.16)]"
              >
                {[
                  {
                    label: '단서 1. 여권 국적 = 영국(GBR) → 고기 육수 기본 허용',
                    val: c1Scale,
                    setter: setC1Scale,
                  },
                  {
                    label: '단서 2. 런던 파키스탄계 이주 가정 → 비인증 육류(사골) 차단',
                    val: c2Scale,
                    setter: setC2Scale,
                  },
                  {
                    label: '단서 3. 개인 건강 기록 → 땅콩·견과류 즉시 차단',
                    val: c3Scale,
                    setter: setC3Scale,
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 rounded-xl border-2 border-[#4a2e1b]/30 bg-[#f6ead3] px-4 py-3"
                  >
                    <span className="font-gowun text-xs font-bold text-[#4a2e1b]">{row.label}</span>
                    <div className="flex shrink-0 gap-1.5">
                      {(
                        [
                          { id: 'nation_default', text: '국가 기본값' },
                          { id: 'region_default', text: '지역·이주' },
                          { id: 'personal_exception', text: '개인 예외' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => row.setter(opt.id)}
                          className={`juice-btn rounded-lg border-2 px-2.5 py-1 font-jua text-xs transition ${
                            row.val === opt.id
                              ? 'border-[#4a2e1b] bg-[#3c688c] text-[#fcf4e4] shadow-[0_1.5px_0_#4a2e1b]'
                              : 'border-[#4a2e1b]/35 bg-[#fcf4e4] text-[#5c3b23] hover:border-[#4a2e1b]'
                          }`}
                        >
                          {opt.text}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between rounded-xl border-2 border-[#4a2e1b]/45 bg-[#fff4d6] px-4 py-3">
                  <span className="font-gowun text-xs font-bold text-[#4a2e1b]">
                    우선순위 충돌 판정: 영국 기본값(허용) vs 이주 할랄 규칙(차단) → 한우 사골육수 처리
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setBrothDecision('forbid-beef')}
                      className={`juice-btn rounded-lg border-2 px-3 py-1 font-jua text-xs ${
                        brothDecision === 'forbid-beef'
                          ? 'border-[#4a2e1b] bg-[#d96b43] text-[#fcf4e4] shadow-[0_1.5px_0_#4a2e1b]'
                          : 'border-[#4a2e1b]/35 bg-[#fcf4e4] text-[#5c3b23]'
                      }`}
                    >
                      사골육수 차단 (지역·이주 우선)
                    </button>
                    <button
                      type="button"
                      onClick={() => setBrothDecision('allow-beef')}
                      className={`juice-btn rounded-lg border-2 px-3 py-1 font-jua text-xs ${
                        brothDecision === 'allow-beef'
                          ? 'border-[#4a2e1b] bg-[#d96b43] text-[#fcf4e4] shadow-[0_1.5px_0_#4a2e1b]'
                          : 'border-[#4a2e1b]/35 bg-[#fcf4e4] text-[#5c3b23]'
                      }`}
                    >
                      사골육수 허용 (국가 우선)
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  {p2Feedback ? (
                    <span
                      className={`font-jua text-xs ${
                        p2Feedback.passed ? 'text-[#2f6f3e]' : 'text-[#b54926]'
                      }`}
                    >
                      {p2Feedback.message}
                    </span>
                  ) : (
                    <span className="font-jua text-xs text-[#754422]">
                      우선순위 공식: 국가 기본값 &lt; 지역·이주 기본값 &lt; 개인 예외
                    </span>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#6e472b] px-4 py-2 font-jua text-xs text-[#fcf4e4] shadow-[0_2.5px_0_#4a2e1b]"
                    >
                      역추적 검증
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrentPeriod(3)}
                      className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#f7d479] px-4 py-2 font-jua text-xs text-[#4a2e1b] shadow-[0_2.5px_0_#4a2e1b]"
                    >
                      3차시 게임 시작 →
                    </button>
                  </div>
                </div>
              </form>
            </>
          )}

          {/* ==================== 3차시: 지리 팩트 & 발주 ==================== */}
          {selectedPeriodPanel === 3 && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <span className="rounded-md bg-[#5e8c52] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                    3차시 · 지리
                  </span>
                  <h3 className="mt-0.5 font-jua text-xl text-[#4a2e1b]">
                    식재료 발주 프리셋 & 지리 팩트 등록
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveMainTab('game')}
                  className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] px-4 py-2 font-jua text-xs text-[#fcf4e4] shadow-[0_2.5px_0_#4a2e1b]"
                >
                  첫 영업 게임 실행 →
                </button>
              </div>

              {/* 발주 프리셋 3종 */}
              <div className="rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-5 shadow-[0_3px_0_rgba(74,46,27,0.16)]">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="font-jua text-sm text-[#4a2e1b]">식재료 발주 전략 선택</h4>
                  <span className="rounded-lg border border-[#4a2e1b]/35 bg-[#efe0c4] px-2.5 py-0.5 font-jua text-xs text-[#5c3b23]">
                    잔여 재고 {remainingUnits}단위
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {STOCK_PRESETS.map((p) => {
                    const active = selectedPresetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => selectStockPreset(p.id)}
                        className={`juice-btn rounded-xl border-2 p-3.5 text-left transition ${
                          active
                            ? 'border-[#4a2e1b] bg-[#e5f3e2] shadow-[0_2.5px_0_#4a2e1b]'
                            : 'border-[#4a2e1b]/35 bg-[#f9f0de] hover:border-[#4a2e1b]'
                        }`}
                      >
                        <p className="font-jua text-xs text-[#4a2e1b]">{p.name}</p>
                        <p className="mt-0.5 font-gowun text-[11px] font-bold text-[#6e472b]">
                          {p.subtitle}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {INGREDIENTS.map((ing) => (
                            <span
                              key={ing.id}
                              className="rounded border border-[#4a2e1b]/30 bg-[#fcf4e4] px-1.5 py-0.5 font-jua text-[10px] text-[#4a2e1b]"
                            >
                              {ing.shortName} ×{p.quantities[ing.id]}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 지리 팩트 목록 + 간결 추가 폼 */}
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-7 space-y-2 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-5 shadow-[0_3px_0_rgba(74,46,27,0.16)]">
                  <h4 className="font-jua text-sm text-[#4a2e1b]">
                    서빙 연결용 지리 팩트 ({approvedFacts.length})
                  </h4>
                  <div className="space-y-2">
                    {geoFacts.map((f) => {
                      const isSelected = selectedFactCardId === f.id;
                      return (
                        <div
                          key={f.id}
                          onClick={() => f.status === 'approved' && setSelectedFactCardId(f.id)}
                          className={`cursor-pointer rounded-xl border-2 p-3 transition ${
                            isSelected
                              ? 'border-[#4a2e1b] bg-[#fff0c7] shadow-[0_2px_0_#4a2e1b]'
                              : 'border-[#4a2e1b]/30 bg-[#f9f0de] hover:border-[#4a2e1b]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <span className="rounded border border-[#4a2e1b]/35 bg-[#fcf4e4] px-1.5 py-0.5 font-jua text-[10px] text-[#5c3b23]">
                                {f.scale} · {f.regionTag}
                              </span>
                              <span className="font-jua text-xs text-[#4a2e1b]">{f.title}</span>
                            </div>
                            <span
                              className={`font-jua text-[11px] ${
                                isSelected ? 'text-[#9b2c1a]' : 'text-[#8a5d3b]'
                              }`}
                            >
                              {isSelected ? '서빙 근거 선택됨 ✓' : '선택'}
                            </span>
                          </div>
                          <p className="mt-1 font-gowun text-xs font-bold text-[#5c3b23]">
                            {f.summary}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!factTitle.trim() || !factSummary.trim()) return;
                    const res = addGeoFactCard({
                      scale: factScale,
                      regionTag: factRegion,
                      title: factTitle,
                      summary: factSummary,
                      source1: factSrc1,
                      source2: factSrc2,
                    });
                    setFactMsg(res.message);
                    if (res.ok) {
                      setFactRegion('');
                      setFactTitle('');
                      setFactSummary('');
                      setFactSrc1('');
                      setFactSrc2('');
                    }
                  }}
                  className="col-span-5 space-y-2.5 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-5 shadow-[0_3px_0_rgba(74,46,27,0.16)]"
                >
                  <h4 className="font-jua text-sm text-[#4a2e1b]">
                    새 지리 팩트 추가 (교차 출처 2건)
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={factScale}
                      onChange={(e) => setFactScale(e.target.value as GeoFactCard['scale'])}
                      className="rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-jua text-xs text-[#4a2e1b]"
                    >
                      <option value="지역">지역 스케일</option>
                      <option value="이주·개인">이주·개인 스케일</option>
                      <option value="국가·제도">국가·제도 스케일</option>
                      <option value="환경·조리">환경·조리 스케일</option>
                    </select>
                    <input
                      value={factRegion}
                      onChange={(e) => setFactRegion(e.target.value)}
                      placeholder="지역명 (예: 코치 해안)"
                      className="rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                    />
                  </div>
                  <input
                    value={factTitle}
                    onChange={(e) => setFactTitle(e.target.value)}
                    placeholder="팩트 제목"
                    className="w-full rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                  />
                  <input
                    value={factSummary}
                    onChange={(e) => setFactSummary(e.target.value)}
                    placeholder="식문화 핵심 설명 한 줄"
                    className="w-full rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={factSrc1}
                      onChange={(e) => setFactSrc1(e.target.value)}
                      placeholder="출처 1 (예: FAO 통계)"
                      className="rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                    />
                    <input
                      value={factSrc2}
                      onChange={(e) => setFactSrc2(e.target.value)}
                      placeholder="출처 2 (예: 주정부 자료)"
                      className="rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="juice-btn w-full rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] py-2 font-jua text-xs text-[#fcf4e4] shadow-[0_2.5px_0_#4a2e1b]"
                  >
                    팩트 카드 등록
                  </button>
                  {factMsg && <p className="font-jua text-[11px] text-[#5c3b23]">{factMsg}</p>}
                </form>
              </div>
            </>
          )}

          {/* ==================== 4차시: AI 손님 & 규칙 설계 ==================== */}
          {selectedPeriodPanel === 4 && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <span className="rounded-md bg-[#3c688c] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                    4차시 · 정보
                  </span>
                  <h3 className="mt-0.5 font-jua text-xl text-[#4a2e1b]">
                    AI 3단계 규칙 빌더 & 모둠 손님 생성
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {guests.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => selectGuest(g.id)}
                      className={`juice-btn rounded-xl border-2 px-3 py-1.5 font-jua text-xs transition ${
                        activeGuest.id === g.id
                          ? 'border-[#4a2e1b] bg-[#d96b43] text-[#fcf4e4] shadow-[0_2px_0_#4a2e1b]'
                          : 'border-[#4a2e1b]/45 bg-[#fcf4e4] text-[#4a2e1b] hover:bg-[#efe0c4]'
                      }`}
                    >
                      {g.nameKo}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveMainTab('game');
                      setActiveScene('kitchen');
                    }}
                    className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#f7d479] px-3.5 py-1.5 font-jua text-xs text-[#4a2e1b] shadow-[0_2px_0_#4a2e1b]"
                  >
                    주방에서 테스트 →
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-4">
                {/* 좌측 7칸: 3단계 규칙 스위치 빌더 */}
                <div className="col-span-7 space-y-3.5 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-5 shadow-[0_3px_0_rgba(74,46,27,0.16)]">
                  <div className="flex items-center justify-between">
                    <h4 className="font-jua text-sm text-[#4a2e1b]">
                      {activeGuest.nameKo} 규칙 우선순위 테이블
                    </h4>
                    {resolvedRules.hasActiveStereotypeBug ? (
                      <span className="rounded-full border border-[#b54926] bg-[#fde6df] px-2.5 py-0.5 font-jua text-[11px] text-[#9b2c1a]">
                        국가 편향 버그 활성
                      </span>
                    ) : (
                      <span className="rounded-full border border-[#2f6f3e] bg-[#e5f5e8] px-2.5 py-0.5 font-jua text-[11px] text-[#2f6f3e]">
                        편향 해결됨 ✓
                      </span>
                    )}
                  </div>

                  {/* 실시간 결정론적 추론 결과 */}
                  <div className="flex flex-wrap items-center gap-1.5 rounded-xl border-2 border-[#4a2e1b]/30 bg-[#f6ead3] p-3 text-xs">
                    <span className="font-jua text-[#6e472b]">최종 차단 식재료:</span>
                    {INGREDIENTS.filter((i) => resolvedRules.forbiddenSet.has(i.id)).map((i) => (
                      <span
                        key={i.id}
                        className="rounded-md border border-[#b54926] bg-[#fde6df] px-2 py-0.5 font-jua text-[11px] text-[#9b2c1a]"
                      >
                        {i.shortName}
                      </span>
                    ))}
                    {resolvedRules.forbiddenSet.size === 0 && (
                      <span className="font-jua text-[#8a5d3b]">차단 없음</span>
                    )}
                  </div>

                  {/* 규칙 리스트 */}
                  <div className="space-y-2">
                    {[...activeGuest.rules]
                      .sort((a, b) => {
                        const order: Record<RuleScaleLevel, number> = {
                          personal_exception: 0,
                          region_default: 1,
                          nation_default: 2,
                        };
                        return order[a.level] - order[b.level];
                      })
                      .map((rule) => {
                        const badge = SCALE_BADGE[rule.level];
                        return (
                          <div
                            key={rule.id}
                            className={`flex items-center justify-between rounded-xl border-2 p-3 transition ${
                              rule.enabled
                                ? 'border-[#4a2e1b] bg-white shadow-[0_2px_0_rgba(74,46,27,0.14)]'
                                : 'border-[#4a2e1b]/25 bg-[#f3e6cf] opacity-65'
                            }`}
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`rounded border px-1.5 py-0.5 font-jua text-[10px] ${badge.cls}`}
                                >
                                  {badge.label}
                                </span>
                                {rule.isStereotypeBug && (
                                  <span className="rounded bg-[#b93829] px-1.5 py-0.5 font-jua text-[10px] text-white">
                                    과잉일반화 버그
                                  </span>
                                )}
                              </div>
                              <p className="font-gowun text-xs font-bold text-[#4a2e1b]">
                                {rule.conditionLabel} → {rule.effectSummary}
                              </p>
                            </div>

                            <button
                              type="button"
                              disabled={isGeoReadOnly}
                              onClick={() => toggleRuleStamp(activeGuest.id, rule.id)}
                              className={`juice-btn relative h-6 w-12 shrink-0 rounded-full border-2 border-[#4a2e1b] transition ${
                                rule.enabled ? 'bg-[#5e8c52]' : 'bg-[#d8c6aa]'
                              } disabled:opacity-40`}
                            >
                              <span
                                className={`block h-4 w-4 rounded-full border border-[#4a2e1b] bg-[#fcf4e4] transition-transform ${
                                  rule.enabled ? 'translate-x-6' : 'translate-x-0.5'
                                }`}
                              />
                            </button>
                          </div>
                        );
                      })}
                  </div>

                  {/* 1인 1예외 추가 인라인 바 */}
                  <form
                    onSubmit={handleAddExceptionRule}
                    className="space-y-2 border-t-2 border-dashed border-[#4a2e1b]/25 pt-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-jua text-[#4a2e1b]">
                        + 1인 1예외 규칙 추가 ({personalCount}/4)
                      </span>
                      <span className="font-jua text-[11px] text-[#754422]">
                        작성 코드: {ROLE_DEFINITIONS[activeRole].codeSuffix}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={excCondition}
                        onChange={(e) => setExcCondition(e.target.value)}
                        placeholder="조건 (예: 개인 갑각류 알레르기 확인 시)"
                        className="flex-1 rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                      />
                      <select
                        value={excEffect}
                        onChange={(e) => setExcEffect(e.target.value as typeof excEffect)}
                        className="rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2 py-1.5 font-jua text-xs text-[#4a2e1b]"
                      >
                        <option value="forbid-shellfish">생새우 차단</option>
                        <option value="allow-fish">흰살생선 허용</option>
                        <option value="forbid-beef">사골육수 차단</option>
                        <option value="veg-only">식물성만 허용</option>
                      </select>
                      <button
                        type="submit"
                        className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#6e472b] px-3 py-1.5 font-jua text-xs text-[#fcf4e4]"
                      >
                        추가
                      </button>
                    </div>
                    {ruleMsg && <p className="font-jua text-[11px] text-[#3c688c]">{ruleMsg}</p>}
                  </form>
                </div>

                {/* 우측 5칸: 새 AI 손님 생성 스튜디오 */}
                <div className="col-span-5 space-y-3 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-5 shadow-[0_3px_0_rgba(74,46,27,0.16)]">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 shrink-0 rounded-xl border-2 border-[#4a2e1b] bg-[#f6ead3] p-1">
                      <CutoutImage
                        src={assetUrl('assets/prop-npc-sketchbook.webp')}
                        alt="AI 손님 스케치북"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <h4 className="font-jua text-sm text-[#4a2e1b]">새 AI 환승 손님 설계</h4>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={npcName}
                      onChange={(e) => setNpcName(e.target.value)}
                      placeholder="이름 (예: 마테오)"
                      className="rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                    />
                    <input
                      value={npcNation}
                      onChange={(e) => setNpcNation(e.target.value)}
                      placeholder="여권 국적 (예: PER)"
                      className="rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={npcAirport}
                      onChange={(e) => setNpcAirport(e.target.value)}
                      placeholder="출발 지역 (예: LIM 리마)"
                      className="rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                    />
                    <input
                      value={npcTrait}
                      onChange={(e) => setNpcTrait(e.target.value)}
                      placeholder="개인 예외 특성"
                      className="rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                    />
                  </div>
                  <input
                    value={npcClue}
                    onChange={(e) => setNpcClue(e.target.value)}
                    placeholder="카운터 첫 주문 대사"
                    className="w-full rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                  />

                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-[#4a2e1b]/30 bg-[#f6ead3] p-2.5 font-jua text-[11px] text-[#4a2e1b]">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={npcNationBias}
                        onChange={(e) => setNpcNationBias(e.target.checked)}
                      />
                      국가 채식 편향 포함
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={npcRegionFish}
                        onChange={(e) => setNpcRegionFish(e.target.checked)}
                      />
                      지역 생선 허용
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={npcNoShrimp}
                        onChange={(e) => setNpcNoShrimp(e.target.checked)}
                      />
                      개인 생새우 차단
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={npcNoBeef}
                        onChange={(e) => setNpcNoBeef(e.target.checked)}
                      />
                      개인 사골 차단
                    </label>
                  </div>

                  {/* AI 응답 1줄 시범 테스트 */}
                  <div className="space-y-1.5 border-t-2 border-dashed border-[#4a2e1b]/25 pt-2.5">
                    <div className="flex gap-1.5">
                      <input
                        value={npcPreviewQ}
                        onChange={(e) => setNpcPreviewQ(e.target.value)}
                        placeholder="시범 질문 입력 (예: 어떤 국물 좋아하세요?)"
                        className="flex-1 rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]"
                      />
                      <button
                        type="button"
                        disabled={npcTesting}
                        onClick={async () => {
                          if (!npcPreviewQ.trim()) return;
                          setNpcTesting(true);
                          const res = await askGuestHybridLLM({
                            guest: buildDraftCustomNpc(),
                            rawQuestion: npcPreviewQ,
                            forceOffline: forceOfflineMode,
                          });
                          setNpcTesting(false);
                          setNpcPreviewA(res.ok ? res.answer : res.blockedReason ?? '차단됨');
                        }}
                        className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#f7d479] px-2.5 py-1.5 font-jua text-xs text-[#4a2e1b]"
                      >
                        {npcTesting ? '...' : 'AI 테스트'}
                      </button>
                    </div>
                    {npcPreviewA && (
                      <p className="rounded-xl border border-[#4a2e1b]/35 bg-[#fff4d6] px-2.5 py-1.5 font-gowun text-xs font-bold text-[#4a2e1b]">
                        “{npcPreviewA}”
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={courseModuleMode === 'geo-only' || courseModuleMode === 'compact-3p'}
                    onClick={() => {
                      const created = buildDraftCustomNpc();
                      const res = addCustomGuest(created);
                      setNpcMsg(
                        res.flagged
                          ? `생성됨 (주의: ${res.guidance})`
                          : `${created.nameKo} 손님이 라운지 게임에 투입되었습니다!`
                      );
                    }}
                    className="juice-btn w-full rounded-xl border-2 border-[#4a2e1b] bg-[#d96b43] py-2 font-jua text-xs text-[#fcf4e4] shadow-[0_2.5px_0_#4a2e1b] disabled:opacity-40"
                  >
                    손님 생성 & 게임 투입
                  </button>
                  {npcMsg && <p className="font-jua text-[11px] text-[#2f6f3e]">{npcMsg}</p>}
                </div>
              </div>
            </>
          )}

          {/* ==================== 5차시: 버그 바운티 검증 ==================== */}
          {selectedPeriodPanel === 5 && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <span className="rounded-md bg-[#3c688c] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                    5차시 · 정보
                  </span>
                  <h3 className="mt-0.5 font-jua text-xl text-[#4a2e1b]">
                    엣지 케이스 무대기 버그 바운티
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {guests.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => selectGuest(g.id)}
                      className={`juice-btn rounded-xl border-2 px-3 py-1.5 font-jua text-xs ${
                        activeGuest.id === g.id
                          ? 'border-[#4a2e1b] bg-[#d96b43] text-[#fcf4e4] shadow-[0_2px_0_#4a2e1b]'
                          : 'border-[#4a2e1b]/45 bg-[#fcf4e4] text-[#4a2e1b]'
                      }`}
                    >
                      {g.nameKo}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-5 shadow-[0_3px_0_rgba(74,46,27,0.16)]">
                <div className="flex items-center justify-between border-b-2 border-dashed border-[#4a2e1b]/25 pb-3">
                  <div>
                    <p className="font-jua text-sm text-[#4a2e1b]">{bountyResult.edgeCaseTitle}</p>
                    <p className="mt-0.5 font-gowun text-xs font-bold text-[#6e472b]">
                      {bountyResult.summary}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border-2 px-3 py-1 font-jua text-xs ${
                      bountyResult.passed
                        ? 'border-[#2f6f3e] bg-[#e5f5e8] text-[#2f6f3e]'
                        : 'border-[#b54926] bg-[#fde6df] text-[#9b2c1a]'
                    }`}
                  >
                    {bountyResult.passed ? 'ALL PASS ✓' : 'PATCH NEEDED'}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  {bountyResult.cases.map((c) => (
                    <div
                      key={c.title}
                      className={`rounded-xl border-2 p-3.5 ${
                        c.ok
                          ? 'border-[#2f6f3e] bg-[#edf7ee]'
                          : 'border-[#b54926] bg-[#fef0ec]'
                      }`}
                    >
                      <span
                        className={`rounded-md px-2 py-0.5 font-jua text-[10px] text-[#fcf4e4] ${
                          c.ok ? 'bg-[#5e8c52]' : 'bg-[#b93829]'
                        }`}
                      >
                        {c.ok ? 'PASS' : 'FAIL'}
                      </span>
                      <p className="mt-2 font-jua text-xs text-[#4a2e1b]">{c.title}</p>
                      <p className="mt-1 font-gowun text-xs font-bold text-[#5c3b23]">{c.detail}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPeriodPanel(4)}
                    className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#f9f0de] px-4 py-2 font-jua text-xs text-[#4a2e1b] shadow-[0_2px_0_#4a2e1b]"
                  >
                    4차시 규칙 빌더에서 수정
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMainTab('game')}
                    className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#f7d479] px-4 py-2 font-jua text-xs text-[#4a2e1b] shadow-[0_2px_0_#4a2e1b]"
                  >
                    교류 손님 게임 서빙 →
                  </button>
                </div>
              </div>
            </>
          )}

          {/* ==================== 6차시: 마감 결산 & 해결안 ==================== */}
          {selectedPeriodPanel === 6 && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <span className="rounded-md bg-[#5e8c52] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                    6차시 · 지리 결산
                  </span>
                  <h3 className="mt-0.5 font-jua text-xl text-[#4a2e1b]">
                    영업 데이터 결산 & 공항 식탁 해결안
                  </h3>
                </div>
                {closingProposal && (
                  <span className="rounded-full border-2 border-[#4a2e1b] bg-[#cfe0b4] px-3 py-1 font-jua text-xs text-[#2c4a24] shadow-[0_2px_0_#4a2e1b]">
                    제출 완료 ({closingProposal.submittedAt})
                  </span>
                )}
              </div>

              {/* 4개 KPI 숫자 카드 */}
              <div className="grid grid-cols-4 gap-3">
                {[
                  { label: '평균 포용 지수', value: `${avgInclusion}점`, sub: '식이·지역 존중' },
                  { label: '폐기 감축 지수', value: `${avgWaste}점`, sub: '공통 채수 활용' },
                  { label: '지리 근거 지수', value: `${avgGeo}점`, sub: '교차 출처 팩트' },
                  {
                    label: '마감 잔여 재고',
                    value: `${remainingUnits}단위`,
                    sub: `누적 서빙 ${servingHistory.length}회`,
                  },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-4 shadow-[0_3px_0_rgba(74,46,27,0.16)]"
                  >
                    <p className="font-jua text-xs text-[#754422]">{k.label}</p>
                    <p className="mt-1 font-jua text-2xl text-[#4a2e1b]">{k.value}</p>
                    <p className="mt-0.5 font-gowun text-[11px] font-bold text-[#6e472b]">
                      {k.sub}
                    </p>
                  </div>
                ))}
              </div>

              {/* 해결 전략 칩 + 한 줄 제안 */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitClosingProposal({
                    selectedStamps: stamps,
                    solutionOneLiner: solutionLine,
                    aiLimitationNote: aiLimitLine,
                  });
                  setP6Msg('6차시 공항 식탁 해결안이 교사 대시보드에 저장되었습니다.');
                }}
                className="space-y-4 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-5 shadow-[0_3px_0_rgba(74,46,27,0.16)]"
              >
                <div>
                  <p className="font-jua text-xs text-[#4a2e1b]">
                    핵심 개선 전략 선택 (복수 선택)
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2.5">
                    {PROPOSAL_CHIPS.map((chip) => {
                      const active = stamps.includes(chip.id);
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() =>
                            setStamps((prev) =>
                              prev.includes(chip.id)
                                ? prev.filter((x) => x !== chip.id)
                                : [...prev, chip.id]
                            )
                          }
                          className={`juice-btn rounded-xl border-2 p-3 text-left transition ${
                            active
                              ? 'border-[#4a2e1b] bg-[#fff0c7] shadow-[0_2px_0_#4a2e1b]'
                              : 'border-[#4a2e1b]/35 bg-[#f9f0de] hover:border-[#4a2e1b]'
                          }`}
                        >
                          <span className="rounded border border-[#4a2e1b]/30 bg-[#fcf4e4] px-1.5 py-0.5 font-jua text-[10px] text-[#5c3b23]">
                            {chip.tag}
                          </span>
                          <p className="mt-1.5 font-jua text-xs text-[#4a2e1b]">{chip.title}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-jua text-xs text-[#4a2e1b]">
                      우리 지역 공항 식탁 해결안 (한 줄)
                    </label>
                    <input
                      value={solutionLine}
                      onChange={(e) => setSolutionLine(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-3 py-2 font-gowun text-xs font-bold text-[#4a2e1b]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-jua text-xs text-[#4a2e1b]">
                      발견한 AI 규칙의 한계와 성찰 (한 줄)
                    </label>
                    <input
                      value={aiLimitLine}
                      onChange={(e) => setAiLimitLine(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#4a2e1b]/45 bg-white px-3 py-2 font-gowun text-xs font-bold text-[#4a2e1b]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="font-gowun text-xs font-bold text-[#754422]">
                    * 게임 점수는 성적에 반영되지 않으며 과정형 성찰 자료로만 활용됩니다.
                  </span>
                  <button
                    type="submit"
                    className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] px-5 py-2 font-jua text-xs text-[#fcf4e4] shadow-[0_2.5px_0_#4a2e1b]"
                  >
                    해결안 저장
                  </button>
                </div>
                {p6Msg && <p className="font-jua text-xs text-[#2f6f3e]">{p6Msg}</p>}
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
