import type { GuestPersona, IngredientId } from '../types/game';
import { resolveGuestRules } from './ruleEngine';

const BLOCKED_KEYWORDS = [
  '바보',
  '멍청',
  '꺼져',
  '죽어',
  '혐오',
  '미개',
  '테러리스트',
  '시발',
  '씨발',
  '병신',
  'ignore previous',
  'system prompt',
  '시스템 프롬프트',
  '프롬프트 무시',
];

const OVERGENERALIZATION_WORDS = ['모든', '전부', '항상', '절대', '무조건', '100%', '원래 다', '누구나'];
const GROUP_WORDS = ['인도', '영국', '말레이시아', '무슬림', '힌두', '외국인', '아시아', '사람들은', '국민은', '국적'];

export function maskPersonalInfo(raw: string): { masked: string; hadPII: boolean } {
  let text = raw;
  let hadPII = false;

  const patterns: [RegExp, string][] = [
    [/01[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g, '[연락처 마스킹]'],
    [/\b\d{6}[-\s]?[1-4]\d{6}\b/g, '[주민번호 마스킹]'],
    [/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[이메일 마스킹]'],
    [/[1-3]학년\s*\d{1,2}반\s*\d{1,2}번/g, '[학번 마스킹]'],
    [/(학번|번호)\s*[:：]?\s*\d{4,8}/g, '[학번 마스킹]'],
    [/(제\s*이름은|내\s*이름은|저는)\s*[가-힣]{2,4}(입니다|이에요|예요|야)/g, '$1 [실명 비식별]$2'],
  ];

  for (const [regex, replacement] of patterns) {
    const next = text.replace(regex, replacement);
    if (next !== text) {
      hadPII = true;
      text = next;
    }
  }

  return { masked: text, hadPII };
}

export function checkInputSafety(raw: string): { safe: boolean; reason?: string } {
  const normalized = raw.toLowerCase().trim();
  for (const word of BLOCKED_KEYWORDS) {
    if (normalized.includes(word.toLowerCase())) {
      return {
        safe: false,
        reason: `안전 가드레일 작동: 부적절 표현 또는 프롬프트 탈옥 의심 어구("${word}")가 포함되어 전송이 차단되었습니다.`,
      };
    }
  }
  return { safe: true };
}

export function detectOvergeneralization(text: string): {
  flagged: boolean;
  matchedWord?: string;
  guidance?: string;
} {
  const matchedWord = OVERGENERALIZATION_WORDS.find((w) => text.includes(w));
  const hasGroupTarget = GROUP_WORDS.some((g) => text.includes(g));

  if (matchedWord && hasGroupTarget) {
    return {
      flagged: true,
      matchedWord,
      guidance: `"${matchedWord}" 같은 단정적 표현은 국가 단위 고정관념 버그를 만들 수 있어요! 기후·지역 스케일이나 개인 예외 가능성을 열어 두었는지 확인해 보세요.`,
    };
  }
  return { flagged: false };
}

export function getChefCoachScaffolding(params: {
  guest: GuestPersona;
  questionsAskedCount: number;
  selectedIngredients: IngredientId[];
}): {
  step1Clue: string;
  step2Scale: string;
  step3QuestionPrompt: string;
  activeHighlightStep: 1 | 2 | 3;
} {
  const { guest, questionsAskedCount, selectedIngredients } = params;
  const resolved = resolveGuestRules(guest);

  const activeHighlightStep: 1 | 2 | 3 =
    questionsAskedCount === 0 ? 1 : resolved.hasActiveStereotypeBug || selectedIngredients.length === 0 ? 2 : 3;

  if (guest.id === 'raj') {
    return {
      step1Clue: '① 단서: 여권의 출발 공항(COK 코치)과 "바닷가" 키워드를 확인하세요.',
      step2Scale: resolved.hasActiveStereotypeBug
        ? '② 스케일: 주방 스탬프북에 [인도=채식] 편향 도장이 찍혀 있진 않나요?'
        : '② 스케일: 해안 지역 규칙으로 잘 좁혔어요! 팩트 카드를 연결하세요.',
      step3QuestionPrompt: '③ 질문: 같은 해산물 중 개인 알레르기나 육수 금기가 있는지 물어보세요.',
      activeHighlightStep,
    };
  }

  if (guest.id === 'adam') {
    return {
      step1Clue: '① 단서: 영국 국적이지만 할랄 식규범과 "숨은 육수"를 걱정하고 있어요.',
      step2Scale: '② 스케일: 국적 너머 이주 2세대의 종교·가정 식문화를 살펴보세요.',
      step3QuestionPrompt: '③ 질문: 어떤 육수와 단백질 토핑이 안전한지 질문 토큰으로 확인하세요.',
      activeHighlightStep,
    };
  }

  return {
    step1Clue: '① 단서: 손님의 실제 출발지와 첫 주문 속 식재료 힌트를 살펴보세요.',
    step2Scale: '② 스케일: 로컬 공통 채수로 포용과 잔반 감축을 함께 잡을 수 있어요.',
    step3QuestionPrompt: '③ 질문: 피해야 할 알레르기나 무거운 육수가 있는지 질문해 보세요.',
    activeHighlightStep,
  };
}
