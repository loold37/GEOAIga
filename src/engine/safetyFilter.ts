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
      step1Clue:
        '1단계 [단서 환기]: 손님이 "고향 바닷가"와 "기내 채식 도시락을 못 먹었다"고 말했어요. 미식 여권의 출발 공항(COK) 위치를 다시 볼까요?',
      step2Scale: resolved.hasActiveStereotypeBug
        ? '2단계 [스케일 좁히기]: 같은 인도라도 내륙과 남서부 해안 지역(케랄라)의 주식은 어떻게 다를까요? 주방의 스탬프 규칙북에 국가 단위 편향 도장이 찍혀 있진 않은지 확인해 보세요!'
        : '2단계 [스케일 좁히기]: 훌륭해요! 국가 통념 대신 해안 지역 식문화 스케일로 좁혔네요. 학급 검증 팩트 카드와 연결할 준비가 되었어요.',
      step3QuestionPrompt:
        '3단계 [개인 검증 발문]: 해산물 요리를 내기 전에, 같은 해산물 안에서도 손님 개인의 알레르기나 육수 금기와 충돌하는 재료가 없는지 질문 토큰 1개로 어떻게 물어보면 좋을까요?',
      activeHighlightStep,
    };
  }

  if (guest.id === 'adam') {
    return {
      step1Clue:
        '1단계 [단서 환기]: 여권 국적 칸에는 영국(GBR)이 찍혀 있지만, 손님은 할랄 식규범과 "숨은 육수"를 걱정하고 있어요.',
      step2Scale:
        '2단계 [스케일 좁히기]: 출생 국가 스케일 너머 이주 2세대 가정의 종교·문화 스케일을 함께 봐야 해요. 학급 도감의 디아스포라 카드를 펼쳐 보세요.',
      step3QuestionPrompt:
        '3단계 [개인 검증 발문]: 메뉴 이름만 보고 고르기 전에, 어떤 육수 베이스와 단백질 토핑이 손님의 기준에 안전한지 핵심 질문을 던져 볼까요?',
      activeHighlightStep,
    };
  }

  return {
    step1Clue:
      '1단계 [단서 환기]: 손님이 페낭 해협의 부드러운 국물과 "다른 손님과 함께 쓸 수 있는 재료"를 언급했어요.',
    step2Scale:
      '2단계 [스케일 좁히기]: 다문화 해협 도시들이 어떻게 공통 식물성 베이스 하나로 여러 식성을 포용하면서 폐기를 줄이는지 팩트 카드를 확인해 보세요.',
    step3QuestionPrompt:
      '3단계 [개인 검증 발문]: 장거리 비행 전 손님이 피하고 싶은 무거운 육수나 해산물이 있는지 질문 토큰으로 확인해 볼까요?',
    activeHighlightStep,
  };
}
