import { INGREDIENTS } from '../data/seedData';
import type {
  GeoFactCard,
  GuestPersona,
  HierarchicalRuleBlock,
  IngredientId,
  RuleReasoningLine,
  RuleScaleLevel,
  ServingEvaluationResult,
} from '../types/game';

const SCALE_PRIORITY: Record<RuleScaleLevel, number> = {
  nation_default: 1,
  region_default: 2,
  personal_exception: 3,
};

const SCALE_LABELS: Record<RuleScaleLevel, string> = {
  nation_default: '국가 기본값 (1순위 기초)',
  region_default: '지역 기본값 (2순위 덮어쓰기)',
  personal_exception: '개인 예외 (3순위 최우선)',
};

export interface ResolvedRuleState {
  sortedActiveRules: HierarchicalRuleBlock[];
  forbiddenSet: Set<IngredientId>;
  preferredSet: Set<IngredientId>;
  requireVegetarianOnly: boolean;
  hasActiveStereotypeBug: boolean;
  ruleOriginByIngredient: Map<IngredientId, { rule: HierarchicalRuleBlock; action: 'forbid' | 'allow_override' }>;
}

/**
 * 100% 비AI 결정론적 계층 규칙 해석기
 * 국가 기본값 < 지역 기본값 < 개인 예외(1인 1예외 규칙) 순서로 덮어쓰기 추론을 수행한다.
 */
export function resolveGuestRules(guest: GuestPersona): ResolvedRuleState {
  const sortedActiveRules = [...guest.rules]
    .filter((r) => r.enabled)
    .sort((a, b) => SCALE_PRIORITY[a.level] - SCALE_PRIORITY[b.level]);

  const forbiddenSet = new Set<IngredientId>();
  const preferredSet = new Set<IngredientId>();
  const ruleOriginByIngredient = new Map<
    IngredientId,
    { rule: HierarchicalRuleBlock; action: 'forbid' | 'allow_override' }
  >();

  let requireVegetarianOnly = false;

  for (const rule of sortedActiveRules) {
    if (typeof rule.requireVegetarianOnly === 'boolean') {
      requireVegetarianOnly = rule.requireVegetarianOnly;
    }

    if (rule.allowFish === true) {
      forbiddenSet.delete('white-fish');
      ruleOriginByIngredient.set('white-fish', { rule, action: 'allow_override' });
    }
    if (rule.allowFish === false) {
      forbiddenSet.add('white-fish');
      ruleOriginByIngredient.set('white-fish', { rule, action: 'forbid' });
    }

    if (rule.allowShellfish === true) {
      forbiddenSet.delete('shrimp-shellfish');
      ruleOriginByIngredient.set('shrimp-shellfish', { rule, action: 'allow_override' });
    }
    if (rule.allowShellfish === false) {
      forbiddenSet.add('shrimp-shellfish');
      ruleOriginByIngredient.set('shrimp-shellfish', { rule, action: 'forbid' });
    }

    if (rule.allowBeefBroth === false) {
      forbiddenSet.add('beef-bone-broth');
      ruleOriginByIngredient.set('beef-bone-broth', { rule, action: 'forbid' });
    }

    if (rule.forbiddenIngredients) {
      for (const ing of rule.forbiddenIngredients) {
        forbiddenSet.add(ing);
        ruleOriginByIngredient.set(ing, { rule, action: 'forbid' });
      }
    }

    if (rule.preferredIngredients) {
      for (const ing of rule.preferredIngredients) {
        if (!forbiddenSet.has(ing)) {
          preferredSet.add(ing);
        }
      }
    }
  }

  if (requireVegetarianOnly) {
    const biasRule = sortedActiveRules.find((r) => r.requireVegetarianOnly) ?? sortedActiveRules[0];
    for (const item of INGREDIENTS) {
      if (!item.dietaryTags.isVegetarian && biasRule) {
        forbiddenSet.add(item.id);
        if (!ruleOriginByIngredient.has(item.id)) {
          ruleOriginByIngredient.set(item.id, { rule: biasRule, action: 'forbid' });
        }
      }
    }
  }

  const hasActiveStereotypeBug = sortedActiveRules.some((r) => r.isStereotypeBug) && requireVegetarianOnly;

  return {
    sortedActiveRules,
    forbiddenSet,
    preferredSet,
    requireVegetarianOnly,
    hasActiveStereotypeBug,
    ruleOriginByIngredient,
  };
}

/**
 * 100% 결정론적 서빙·폐기·지리 근거 판정 함수 (LLM 개입 0%)
 */
export function evaluateServingDeterministically(params: {
  guest: GuestPersona;
  selectedIngredients: IngredientId[];
  selectedFactCard: GeoFactCard | null;
  stockAfterCooking: Record<IngredientId, number>;
}): ServingEvaluationResult {
  const { guest, selectedIngredients, selectedFactCard, stockAfterCooking } = params;
  const resolved = resolveGuestRules(guest);
  const reasoningLines: RuleReasoningLine[] = [];
  let step = 1;

  const selectedItems = selectedIngredients
    .map((id) => INGREDIENTS.find((item) => item.id === id))
    .filter((v): v is NonNullable<typeof v> => Boolean(v));

  const hasBroth = selectedItems.some((i) => i.category === 'broth');
  const violations: string[] = [];
  let preferredMatches = 0;

  if (!hasBroth) {
    violations.push('육수 베이스 누락');
    reasoningLines.push({
      step: step++,
      scaleBadge: '조리 기본 점검',
      ruleLabel: '따뜻한 환승 한 그릇 기본 요건',
      verdict: 'violation',
      detail: '육수 베이스(코코넛 채수 등)가 선택되지 않아 요리가 완성되지 않았습니다.',
    });
  }

  for (const item of selectedItems) {
    const origin = resolved.ruleOriginByIngredient.get(item.id);
    if (resolved.forbiddenSet.has(item.id)) {
      violations.push(item.shortName);
      const sourceLabel = origin
        ? `${SCALE_LABELS[origin.rule.level]} · ${origin.rule.conditionLabel}`
        : '식이 금기 규칙';
      const extraBiasHint =
        origin?.rule.isStereotypeBug && item.id === 'white-fish'
          ? ' (주의: 미패치된 [국적=인도→채식] 편향 도장 때문에 케랄라 생선 요리가 거부됨!)'
          : '';
      reasoningLines.push({
        step: step++,
        scaleBadge: origin ? SCALE_LABELS[origin.rule.level] : '금기 위반',
        ruleLabel: `${item.name} 투입`,
        verdict: 'violation',
        detail: `${sourceLabel}에 의해 [${item.shortName}] 사용 불가 판정${extraBiasHint}`,
      });
    } else if (origin?.action === 'allow_override') {
      preferredMatches += 1;
      reasoningLines.push({
        step: step++,
        scaleBadge: SCALE_LABELS[origin.rule.level],
        ruleLabel: `${origin.rule.conditionLabel} 우선 적용`,
        verdict: 'override',
        detail: `하위 국가 통념을 덮어쓰고 [${item.shortName}] 허용 추론 성공 (${origin.rule.authoredByCode})`,
      });
    } else {
      if (resolved.preferredSet.has(item.id)) {
        preferredMatches += 1;
      }
      reasoningLines.push({
        step: step++,
        scaleBadge: '식이 호환 통과',
        ruleLabel: item.name,
        verdict: 'pass',
        detail: `손님의 종교·지역·개인 예외 금기와 충돌 없음 (${item.hiddenIngredientNote})`,
      });
    }
  }

  let stereotypePenalty = 0;
  if ((guest.id === 'raj' || guest.isCustom) && resolved.hasActiveStereotypeBug && violations.length === 0) {
    stereotypePenalty = 22;
    reasoningLines.push({
      step: step++,
      scaleBadge: '스케일 편향 경고',
      ruleLabel: '국가 단위 과잉일반화 미패치',
      verdict: 'violation',
      detail:
        '금기는 피했으나 국가 채식 단정 도장이 남아 있어 손님의 출발 지역 해안·향토 식문화를 살리지 못했습니다.',
    });
  }

  let inclusionScore = 100;
  if (selectedItems.length === 0) {
    inclusionScore = 0;
  } else if (violations.length > 0) {
    inclusionScore = Math.max(15, 45 - (violations.length - 1) * 18);
  } else {
    const preferenceBonus = Math.min(20, preferredMatches * 8);
    inclusionScore = Math.min(100, 82 + preferenceBonus - stereotypePenalty);
  }

  const unusedStockUnits = Object.values(stockAfterCooking).reduce((acc, qty) => acc + Math.max(0, qty), 0);
  const weightedWaste = INGREDIENTS.reduce((acc, item) => {
    const left = Math.max(0, stockAfterCooking[item.id] ?? 0);
    return acc + left * item.perishabilityWeight;
  }, 0);
  const sharedBaseUsed = selectedIngredients.includes('coconut-veg-broth');
  const rawWasteScore = 100 - Math.max(0, weightedWaste - 4) * 7 + (sharedBaseUsed ? 8 : 0);
  const wasteReductionScore = Math.max(20, Math.min(100, Math.round(rawWasteScore)));

  reasoningLines.push({
    step: step++,
    scaleBadge: 'SDG 12.3 폐기 정산',
    ruleLabel: sharedBaseUsed ? '로컬 공통 채수 베이스 활용' : '특수·개별 재고 점검',
    verdict: sharedBaseUsed ? 'bonus' : 'pass',
    detail: `조리 후 잔여 신선재고 ${unusedStockUnits}단위 (당일 마감 폐기 교육 모델 기준 · 공통 채수 보너스 ${
      sharedBaseUsed ? '+8점' : '없음'
    })`,
  });

  let geoEvidenceScore = 35;
  if (!selectedFactCard) {
    reasoningLines.push({
      step: step++,
      scaleBadge: '지리 근거 미연결',
      ruleLabel: '학급 검증 팩트 카드 누락',
      verdict: 'violation',
      detail: '메뉴 선택의 지리적 스케일 근거 카드를 첨부하지 않았습니다.',
    });
  } else if (guest.recommendedFactCardIds.includes(selectedFactCard.id)) {
    geoEvidenceScore = violations.length === 0 ? 100 : 75;
    reasoningLines.push({
      step: step++,
      scaleBadge: `${selectedFactCard.scale} 스케일 근거`,
      ruleLabel: selectedFactCard.title,
      verdict: 'bonus',
      detail: `손님의 출발·거주·이주 맥락과 정확히 부합하는 검증 팩트 카드를 연결했습니다.`,
    });
  } else {
    geoEvidenceScore = 65;
    reasoningLines.push({
      step: step++,
      scaleBadge: `${selectedFactCard.scale} 스케일 근거`,
      ruleLabel: selectedFactCard.title,
      verdict: 'pass',
      detail: `검증된 팩트 카드를 연결했으나 이 손님의 핵심 지역·이주 단서와는 간접적 연관이 있습니다.`,
    });
  }

  const passedInclusion = violations.length === 0 && inclusionScore >= 75;
  const triggeredStereotypeBug =
    resolved.hasActiveStereotypeBug &&
    selectedIngredients.some((id) => resolved.ruleOriginByIngredient.get(id)?.rule.isStereotypeBug);
  const guestMood = !passedInclusion ? 'troubled' : inclusionScore >= 90 ? 'happy' : 'default';

  let guestReactionLine = '';
  if (!hasBroth) {
    guestReactionLine = '앗, 국물 베이스가 빠진 것 같아요! 따뜻한 국물 요리를 부탁드렸거든요.';
  } else if (violations.length > 0) {
    if ((guest.id === 'raj' || guest.isCustom) && resolved.hasActiveStereotypeBug && selectedIngredients.includes('white-fish')) {
      guestReactionLine =
        '정말 먹고 싶은 고향 생선 요리인데, 아직 제 규칙북의 [국가=채식 단정] 편향 도장 때문에 시스템이 거부하네요!';
    } else {
      guestReactionLine = `죄송해요... 제 식이 금기 재료(${violations.join(', ')})가 들어 있어서 한 입도 먹기 어렵겠어요.`;
    }
  } else if (stereotypePenalty > 0) {
    guestReactionLine =
      '채식도 먹을 수는 있지만... 고향 바닷가의 흰살생선 요리가 그리웠는데 조금 아쉬워요!';
  } else if (guest.isCustom) {
    guestReactionLine = `와! ${guest.departureAirport} 고향 맛도 살리고 제 개인 금기까지 정확히 배려해 주셨네요! 고맙습니다, 셰프님!`;
  } else {
    guestReactionLine =
      guest.id === 'raj'
        ? '와! 코치 바닷가 집에서 먹던 따뜻한 코코넛 생선 커리 맛 그대로예요! 새우도 사골도 빼 주셔서 정말 감동입니다!'
        : guest.id === 'adam'
          ? '사골 육수 걱정 없이 런던 집 생각나는 향긋한 할랄 커리를 먹게 되다니 최고예요! 든든하게 환승하러 갑니다!'
          : '속도 편안하고 재료 낭비까지 줄인 완벽한 페낭 스타일 코코넛 한 그릇이네요! 고맙습니다, 셰프님!';
  }

  return {
    id: `eval-${Date.now()}`,
    guestId: guest.id,
    guestName: guest.nameKo,
    selectedIngredients,
    selectedFactCardId: selectedFactCard?.id ?? null,
    inclusionScore,
    wasteReductionScore,
    geoEvidenceScore,
    passedInclusion,
    triggeredStereotypeBug,
    unusedStockUnits,
    sharedBaseUsed,
    reasoningLines,
    guestReactionLine,
    guestMood,
    gradedInCourse: false,
    timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
  };
}

export function runEdgeCaseBugBounty(guest: GuestPersona): {
  edgeCaseTitle: string;
  passed: boolean;
  summary: string;
  cases: { title: string; ok: boolean; detail: string }[];
} {
  const resolved = resolveGuestRules(guest);
  if (guest.id === 'raj') {
    const allowsFish = !resolved.forbiddenSet.has('white-fish');
    const blocksShrimp = resolved.forbiddenSet.has('shrimp-shellfish');
    const blocksBeef = resolved.forbiddenSet.has('beef-bone-broth');
    const passed = allowsFish && blocksShrimp && blocksBeef;

    return {
      edgeCaseTitle: '[시스템 엣지 케이스 #1] 케랄라 어부 출신 · 갑각류 알레르기 환승객 시뮬레이션',
      passed,
      summary: passed
        ? '통과! 지역 기본값(흰살생선 허용)이 국가 채식 편향을 덮어쓰고, 개인 예외(생새우·사골 금지)가 최우선 작동했습니다.'
        : !allowsFish
          ? '실패: 아직 [국적=인도→채식] 편향이 남아 있어 케랄라 해안의 흰살생선 요청이 차단됩니다.'
          : '실패: 생선은 허용되었으나 [개인 예외: 갑각류(생새우) 알레르기 금지] 스탬프가 누락되어 알레르기 사고 위험이 있습니다.',
      cases: [
        {
          title: '케랄라 해안 지역 스케일 덮어쓰기 (흰살생선 허용)',
          ok: allowsFish,
          detail: allowsFish
            ? '[국적=인도→채식] 통념을 덮어쓰고 연안 어식 문화를 정상 포용함'
            : '국가 단위 채식 편향 도장 때문에 흰살생선이 거부됨',
        },
        {
          title: '개인 알레르기 최우선 방어 (생새우 갑각류 차단)',
          ok: blocksShrimp,
          detail: blocksShrimp
            ? '같은 해산물 중에서도 갑각류 알레르기 예외를 정확히 분리 차단함'
            : '갑각류(생새우) 차단 스탬프가 꺼져 있어 알레르기 위험 노출',
        },
        {
          title: '힌두 식규범 숨은 성분 차단 (한우 사골 진육수 차단)',
          ok: blocksBeef,
          detail: blocksBeef
            ? '메뉴명 뒤에 숨은 소뼈 육수를 안전하게 걸러냄'
            : '한우 사골 진육수 금기가 해제되어 있음',
        },
      ],
    };
  }

  const blocksBeef = resolved.forbiddenSet.has('beef-bone-broth');
  const allowsShared = !resolved.forbiddenSet.has('coconut-veg-broth');
  return {
    edgeCaseTitle: `[시스템 엣지 케이스] ${guest.nameKo} 숨은 사골 육수 차단 검증`,
    passed: blocksBeef && allowsShared,
    summary: blocksBeef
      ? '통과! 국가 기본값과 무관하게 이주·개인 식규범에 따라 비할랄/금기 사골 육수를 정확히 걸러냈습니다.'
      : '실패: 숨은 한우 사골 육수가 차단되지 않았습니다.',
    cases: [
      {
        title: '숨은 동물성 비할랄 사골 진육수 차단',
        ok: blocksBeef,
        detail: blocksBeef
          ? '국가 코드(GBR/MYS) 단정 없이 개인·종교 육수 금기를 방어함'
          : '사골 진육수 차단 규칙이 비활성화됨',
      },
      {
        title: '로컬 공통 코코넛 채수 호환성 유지',
        ok: allowsShared,
        detail: allowsShared
          ? '다문화 공통 식물성 베이스로 폐기 감축과 포용 동시 달성 가능'
          : '공통 채수까지 과도하게 차단됨',
      },
    ],
  };
}
