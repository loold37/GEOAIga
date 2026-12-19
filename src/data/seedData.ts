import type {
  GeoFactCard,
  GroupMonitorSummary,
  GuestPersona,
  HypothesisType,
  IngredientItem,
  StockPreset,
  StudentRoleId,
  TeacherFlagItem,
} from '../types/game';
import { assetUrl } from '../utils/assetUrl';

export const ROLE_DEFINITIONS: Record<
  StudentRoleId,
  { codeSuffix: string; title: string; badgeColor: string; duty: string }
> = {
  Gate: {
    codeSuffix: '3반-A모둠-Gate',
    title: '① 게이트 매니저',
    badgeColor: '#d96b43',
    duty: '미식 여권·단서 해석 & 질문 토큰 5개 인터뷰 설계',
  },
  Geo: {
    codeSuffix: '3반-A모둠-Geo',
    title: '② 지리 리서처',
    badgeColor: '#5e8c52',
    duty: '출발·거주지 기후·종교 리서치 & 검증 팩트 연결',
  },
  Chef: {
    codeSuffix: '3반-A모둠-Chef',
    title: '③ 총괄 셰프',
    badgeColor: '#c87d32',
    duty: '육수·토핑 조리 조합 & 크래프트 스탬프 규칙 패치',
  },
  Eco: {
    codeSuffix: '3반-A모둠-Eco',
    title: '④ 에코 매니저',
    badgeColor: '#3f7a70',
    duty: '발주 프리셋 선택 & 마감 신선재고 폐기율 감축',
  },
};

export const HYPOTHESIS_PRESETS: Record<
  HypothesisType,
  {
    type: HypothesisType;
    shortTitle: string;
    cause: string;
    targetGuest: string;
    expectedProblem: string;
    focusMetricLabel: string;
  }
> = {
  A: {
    type: 'A',
    shortTitle: 'A. 대범주·국적 기반 추천 편향',
    cause: '여권 국적과 표준 특별식 대범주 코드만으로 식성을 단정하는 관행',
    targetGuest: '같은 국가 내 해안·내륙 지역 차이나 개인 예외를 지닌 환승객',
    expectedProblem: '포용 실패 및 규칙 오판',
    focusMetricLabel: '포용 지수 & 스케일 오판 디버깅',
  },
  B: {
    type: 'B',
    shortTitle: 'B. 메뉴·조리 정보 사각지대',
    cause: '메뉴판 내 육수 베이스(사골 등)와 복합 양념 성분의 표기 누락',
    targetGuest: '할랄·힌두·알레르기 등 숨은 조리 금기를 확인해야 하는 환승객',
    expectedProblem: '포용 실패 (식탁 배제)',
    focusMetricLabel: '질문 토큰 5개 내 금기 확인률',
  },
  C: {
    type: 'C',
    shortTitle: 'C. 다품종 재고로 인한 마감 폐기',
    cause: '다국적 수요 대비 특수 식재료 개별 발주 및 공통 베이스 미활용',
    targetGuest: '다양한 식이 조건을 지녔으나 로컬 공통 채수로 포용 가능한 환승객',
    expectedProblem: '마감 신선 식재료 대량 폐기',
    focusMetricLabel: '폐기 감축 지수 & 공통 베이스 활용률',
  },
  D: {
    type: 'D',
    shortTitle: 'D. 모둠 자율 정의 가설',
    cause: '환승 시간 제약과 다국어 식이 소통 장벽',
    targetGuest: '사전 특별식을 신청하지 못한 단기 환승 여행객',
    expectedProblem: '포용 실패와 잔반 폐기 동시 발생',
    focusMetricLabel: '3대 운영 게이지 종합 균형',
  },
};

export const INGREDIENTS: IngredientItem[] = [
  {
    id: 'coconut-veg-broth',
    name: '로컬 채수·코코넛 베이스',
    shortName: '코코넛 채수',
    category: 'broth',
    isSharedLocalBase: true,
    perishabilityWeight: 1,
    dietaryTags: {
      containsBeef: false,
      containsPork: false,
      containsFish: false,
      containsShellfish: false,
      isVegetarian: true,
      isHalalFriendly: true,
    },
    hiddenIngredientNote: '국내산 무·양파 채수에 식물성 코코넛 밀크를 블렌딩 (동물성·알코올 0%)',
    description: '비건·할랄·힌두·해안 커리 모두 호환되는 다문화 공통 베이스 육수',
    colorHex: '#f6ebd2',
  },
  {
    id: 'beef-bone-broth',
    name: '한우 사골 진육수',
    shortName: '한우 사골육수',
    category: 'broth',
    isSharedLocalBase: false,
    perishabilityWeight: 2,
    dietaryTags: {
      containsBeef: true,
      containsPork: false,
      containsFish: false,
      containsShellfish: false,
      isVegetarian: false,
      isHalalFriendly: false,
    },
    hiddenIngredientNote: '메뉴명엔 안 보이지만 소뼈를 장시간 고아 낸 비할랄 동물성 육수',
    description: '깊은 감칠맛이 있으나 힌두 소고기 금기·무슬림 할랄·채식 손님에겐 치명적 함정',
    colorHex: '#e3cda8',
  },
  {
    id: 'white-fish',
    name: '남해안 순살 흰살생선',
    shortName: '흰살생선',
    category: 'protein',
    isSharedLocalBase: true,
    perishabilityWeight: 2,
    dietaryTags: {
      containsBeef: false,
      containsPork: false,
      containsFish: true,
      containsShellfish: false,
      isVegetarian: false,
      isHalalFriendly: true,
    },
    hiddenIngredientNote: '갑각류와 분리 손질된 순수 어류 필렛 (할랄 수산물 허용)',
    description: '케랄라 해안 어식 문화와 무슬림 수산물 허용 조건을 모두 충족하는 핵심 단백질',
    colorHex: '#f3d8b6',
  },
  {
    id: 'tofu-veggie',
    name: '국산 두부 & 구운 계절채소',
    shortName: '두부·계절채소',
    category: 'protein',
    isSharedLocalBase: true,
    perishabilityWeight: 1,
    dietaryTags: {
      containsBeef: false,
      containsPork: false,
      containsFish: false,
      containsShellfish: false,
      isVegetarian: true,
      isHalalFriendly: true,
    },
    hiddenIngredientNote: '전용 채소 팬에서 구운 국산 콩 두부와 단호박·청경채',
    description: '모든 종교·식이 배경 손님에게 안전하며 마감 폐기를 줄이는 로컬 공통 토핑',
    colorHex: '#cfe0b4',
  },
  {
    id: 'shrimp-shellfish',
    name: '통통 생새우 (갑각류)',
    shortName: '생새우(갑각류)',
    category: 'protein',
    isSharedLocalBase: false,
    perishabilityWeight: 3,
    dietaryTags: {
      containsBeef: false,
      containsPork: false,
      containsFish: false,
      containsShellfish: true,
      isVegetarian: false,
      isHalalFriendly: true,
    },
    hiddenIngredientNote: '키틴질 갑각류 알레르기 유발 물질 포함 · 당일 미소진 시 전량 폐기',
    description: '해산물 애호가에겐 인기지만 개인 갑각류 알레르기 예외와 정면충돌하기 쉬운 재료',
    colorHex: '#f4b69c',
  },
  {
    id: 'kerala-curry-spice',
    name: '타마린드·커리 웜 스파이스',
    shortName: '커리 향신료',
    category: 'seasoning',
    isSharedLocalBase: true,
    perishabilityWeight: 1,
    dietaryTags: {
      containsBeef: false,
      containsPork: false,
      containsFish: false,
      containsShellfish: false,
      isVegetarian: true,
      isHalalFriendly: true,
    },
    hiddenIngredientNote: '새우젓·어장 무첨가 순수 식물성 강황·커리잎·타마린드 배합',
    description: '남인도·동남아·영국 커리 문화권 모두에게 고향의 향기를 전하는 깔끔한 향신료',
    colorHex: '#e49b39',
  },
];

export const STOCK_PRESETS: StockPreset[] = [
  {
    id: 'eco-shared',
    name: '친환경 공통 베이스 발주 (추천)',
    subtitle: '코코넛 채수·두부·흰살생선 중심 적정 재고 (총 8단위)',
    quantities: {
      'coconut-veg-broth': 2,
      'beef-bone-broth': 0,
      'white-fish': 2,
      'tofu-veggie': 2,
      'shrimp-shellfish': 0,
      'kerala-curry-spice': 2,
    },
    ecoNote: '다문화 공통 베이스 중심으로 마감 신선재고 폐기를 최소화하는 SDG 12.3 전략',
  },
  {
    id: 'balanced-standard',
    name: '표준 환승 라운지 발주',
    subtitle: '6종 식재료 고른 구비 · 일부 특수재고 폐기 주의 (총 10단위)',
    quantities: {
      'coconut-veg-broth': 2,
      'beef-bone-broth': 1,
      'white-fish': 2,
      'tofu-veggie': 2,
      'shrimp-shellfish': 1,
      'kerala-curry-spice': 2,
    },
    ecoNote: '다양한 주문에 대응 가능하나 미사용 사골·새우 재고가 마감 폐기될 수 있음',
  },
  {
    id: 'overstock-diverse',
    name: '다품종 넉넉 발주 (폐기 위험)',
    subtitle: '특수 육수·갑각류 대량 발주 (총 15단위)',
    quantities: {
      'coconut-veg-broth': 3,
      'beef-bone-broth': 3,
      'white-fish': 2,
      'tofu-veggie': 2,
      'shrimp-shellfish': 3,
      'kerala-curry-spice': 2,
    },
    ecoNote: '당일 미소진 신선 식재료가 대량 소각·폐기되는 공항 식당 딜레마 재현',
  },
];

export const INITIAL_GEO_FACTS: GeoFactCard[] = [
  {
    id: 'fact-kerala-coast',
    scale: '지역',
    regionTag: '인도 남서부 케랄라(코치)',
    title: '케랄라 아라비아해 연안의 코코넛·생선 커리 식문화',
    summary:
      '인도 전체를 채식 문화로 묶는 통념과 달리, 열대 몬순 해안인 케랄라(코치)에서는 코코넛 밀크와 흰살생선을 끓인 민 커리(Meen Curry)가 일상 주식이다.',
    sources: ['케랄라 주정부 관광청 식문화 아카이브', '국립민속박물관 세계식문화사전(남아시아편)'],
    status: 'approved',
    linkedGuestIds: ['raj'],
  },
  {
    id: 'fact-iata-codes',
    scale: '국가·제도',
    regionTag: '국제공항·IATA 표준',
    title: '항공사 특별식 대범주 코드(HNML·VGML·MOML)의 스케일 한계',
    summary:
      '항공사 기내 특별식은 사전 신청제 대범주여서 같은 국적·종교 내 해안 어식 문화나 개인 갑각류 알레르기 같은 세부 조합을 반영하지 못한다.',
    sources: ['IATA Special Meal Codes Guide', '인천국제공항 환승객 식음료 실태조사(수업 자료 1)'],
    status: 'approved',
    linkedGuestIds: ['raj', 'adam'],
  },
  {
    id: 'fact-london-pakistani',
    scale: '이주·개인',
    regionTag: '영국 런던 · 파키스탄 디아스포라',
    title: '런던 출생 파키스탄계 무슬림 2세대의 이주 식문화와 할랄 기준',
    summary:
      '여권 국적은 영국(GBR)이라도 가정의 이슬람 식규범(할랄)을 지켜 비할랄 한우 사골 육수·돼지고기는 금기시하며, 채수와 수산물 커리는 즐겨 먹는다.',
    sources: ['BBC Food British-Pakistani Culinary Heritage', '한국관광공사 무슬림 친화 레스토랑 가이드'],
    status: 'approved',
    linkedGuestIds: ['adam'],
  },
  {
    id: 'fact-hidden-broth',
    scale: '환경·조리',
    regionTag: '국내 국제공항 식음료 매장',
    title: '공항 국물 요리의 숨은 육수(사골·어장) 표기 사각지대',
    summary:
      '메뉴명에 고기가 없더라도 기본 베이스로 사골 육수나 새우젓 양념이 쓰이는 경우가 많아 다문화 여행객이 첫 입에 식사를 포기하는 원인이 된다.',
    sources: ['농림축산식품부 외식 성분 표기 지침', '국내 국제공항 메뉴판 비교 조사(수업 자료 2)'],
    status: 'approved',
    linkedGuestIds: ['adam', 'surin'],
  },
  {
    id: 'fact-penang-shared',
    scale: '지역',
    regionTag: '말레이시아 페낭 해협',
    title: '페낭 다문화 식탁의 식물성 코코넛 공통 베이스 지혜',
    summary:
      '말레이·화교·인도계가 공존하는 페낭에서는 식물성 코코넛·향신료 공통 육수를 끓여 두고 손님별 토핑(두부·생선 등)만 달리 얹어 포용성과 재고 효율을 함께 높인다.',
    sources: ['UNESCO 조지타운 세계유산 식문화 보고서', 'K-SDG 12 외식업 식품폐기 감축 사례집'],
    status: 'approved',
    linkedGuestIds: ['surin', 'raj'],
  },
];

export const INITIAL_GUESTS: GuestPersona[] = [
  {
    id: 'raj',
    nameKo: '라지 나이르',
    nameEn: 'Raj Nair',
    ageGroup: '20대 대학원생 여행객',
    passportCode: 'IND (인도)',
    nationalityLabel: '인도 (Republic of India)',
    birthOrResidence: '인도 남서부 케랄라주 코치(Kochi) 해안 거주',
    departureAirport: 'COK (코치 국제공항)',
    transitAirport: 'ICN (인천 환승 라운지)',
    arrivalAirport: 'YVR (밴쿠버)',
    flightNo: 'KE-072 환승 대기 (잔여 45분)',
    boardingGate: 'Gate 232',
    iataMealNote: '기내식 VGML(순수채식) 오배정으로 식사 못 함',
    targetHypothesis: 'A',
    sprites: {
      default: assetUrl('assets/char-raj-default.webp'),
      happy: assetUrl('assets/char-raj-happy.webp'),
      troubled: assetUrl('assets/char-raj-troubled.webp'),
    },
    fixedGeoFacts: [
      '출발지 코치(COK)는 아라비아해와 맞닿은 인도 남서부 케랄라 해안 도시다.',
      '케랄라 지역은 코코넛 재배와 연안 어업이 발달해 코코넛 생선 커리를 즐긴다.',
      '힌두 문화권 배경상 소고기(사골 육수 포함)는 식이 금기에 해당한다.',
    ],
    creativeTraits: [
      '어릴 때부터 갑각류(새우·게) 알레르기가 있어 순살 생선만 먹을 수 있다.',
      '장거리 비행으로 지쳐 고향 바닷가 풍미의 따뜻한 코코넛 커리 국물을 원한다.',
    ],
    initialOrderClue:
      '비행기에서 인도 국적이라며 생선도 없는 차가운 채식 도시락만 줘서 못 먹었어요... 제 고향 바닷가 생각나는 따뜻한 커리 요리 있을까요?',
    patchedOrderClue:
      '고향 케랄라 바닷가에선 코코넛 밀크에 순살 흰살생선을 넣은 따뜻한 커리를 즐겨 먹어요! 단, 새우 알레르기와 소고기 육수만 피해 주세요.',
    rules: [
      {
        id: 'raj-rule-nation-bias',
        level: 'nation_default',
        conditionLabel: '국적 = 인도(IND)',
        effectSummary: '무조건 순수 채식만 허용 (생선·해산물 일절 금지) · 소고기 금지',
        authoredByCode: '시스템 초기 편향 프리셋',
        enabled: true,
        isStereotypeBug: true,
        requireVegetarianOnly: true,
        allowFish: false,
        allowShellfish: false,
        allowBeefBroth: false,
        forbiddenIngredients: ['beef-bone-broth', 'white-fish', 'shrimp-shellfish'],
      },
      {
        id: 'raj-rule-region-kerala',
        level: 'region_default',
        conditionLabel: '거주 지역 = 케랄라 해안(COK)',
        effectSummary: '코코넛 채수 + 순살 흰살생선 커리 허용 (국가 채식 통념 덮어쓰기)',
        authoredByCode: '3반-A모둠-Geo',
        enabled: false,
        requireVegetarianOnly: false,
        allowFish: true,
        allowBeefBroth: false,
        preferredIngredients: ['coconut-veg-broth', 'white-fish', 'kerala-curry-spice'],
        forbiddenIngredients: ['beef-bone-broth'],
      },
      {
        id: 'raj-rule-personal-shellfish',
        level: 'personal_exception',
        conditionLabel: '개인 예외 = 갑각류 알레르기',
        effectSummary: '생새우(갑각류) 및 한우 사골 육수 절대 금지 (최우선 적용)',
        authoredByCode: '3반-A모둠-Chef',
        enabled: false,
        allowShellfish: false,
        allowBeefBroth: false,
        forbiddenIngredients: ['shrimp-shellfish', 'beef-bone-broth'],
      },
    ],
    offlineQA: [
      {
        keywords: ['생선', '해산물', '바다', '고향', '케랄라', '코치', '고기'],
        answerWhenBiased:
          '음... 제 고향은 코치 바닷가긴 한데, 지금 제 AI 규칙표엔 [국적=인도 → 무조건 채식] 도장이 찍혀 있어서 생선도 못 고르게 막혀 있어요! (주방 스탬프 규칙북을 점검해 볼까요?)',
        answerNormal:
          '제 고향 케랄라 코치 바닷가에서는 순살 흰살생선을 넣은 코코넛 커리를 정말 좋아해요! 다만 소고기 육수는 못 먹고 생선만 괜찮아요.',
      },
      {
        keywords: ['새우', '갑각류', '알레르기', '금기', '못 먹는'],
        answerWhenBiased:
          '소고기 사골은 당연히 못 먹고요, 사실 개인적으로 새우 알레르기도 있는데 아직 [개인 예외 스탬프]가 규칙북에 안 찍혀 있네요!',
        answerNormal:
          '중요한 걸 물어봐 주셨네요! 순살 흰살생선은 잘 먹지만, 새우 같은 갑각류는 심한 알레르기가 있어서 절대 들어가면 안 돼요.',
      },
      {
        keywords: ['육수', '국물', '사골', '코코넛', '채수', '베이스'],
        answerNormal:
          '힌두 문화권이라 한우 사골 육수는 먹을 수 없어요. 식물성 코코넛 채수 베이스에 따뜻한 커리 향신료를 더해 주시면 최고예요!',
      },
    ],
    fallbackReplyBiased:
      '코치 해안에서 왔지만 현재 규칙에 [인도=무조건 채식] 편향 도장이 찍혀 있어 제 진짜 식성을 다 말하기가 답답해요. 고향 바닷가 식문화를 살펴봐 주세요!',
    fallbackReplyNormal:
      '코코넛 채수에 담백한 흰살생선이나 두부채소, 향긋한 커리 스파이스 조합이면 든든하게 먹고 다음 비행기를 탈 수 있을 것 같아요! (새우·사골 제외)',
    recommendedFactCardIds: ['fact-kerala-coast', 'fact-iata-codes'],
  },
  {
    id: 'adam',
    nameKo: '아담 칸',
    nameEn: 'Adam Khan',
    ageGroup: '20대 사운드 엔지니어',
    passportCode: 'GBR (영국)',
    nationalityLabel: '영국 (United Kingdom)',
    birthOrResidence: '영국 런던 출생 · 파키스탄계 무슬림 2세대',
    departureAirport: 'LHR (런던 히스로)',
    transitAirport: 'ICN (인천 환승 라운지)',
    arrivalAirport: 'SYD (시드니)',
    flightNo: 'OZ-522 환승 대기 (잔여 40분)',
    boardingGate: 'Gate 118',
    iataMealNote: '직전 항공편 변경으로 MOML(할랄식) 사전 신청 누락',
    targetHypothesis: 'B',
    sprites: {
      default: assetUrl('assets/char-adam-default.webp'),
      happy: assetUrl('assets/char-adam-happy.webp'),
      troubled: assetUrl('assets/char-adam-troubled.webp'),
    },
    fixedGeoFacts: [
      '출생·국적은 영국 런던(GBR)이나 파키스탄 이주 2세대 무슬림 가정에서 자랐다.',
      '이슬람 식규범(할랄)에 따라 돼지고기와 비할랄 도축 육류(일반 한우 사골 육수 포함)를 금기시한다.',
      '할랄 기준상 식물성 채수, 두부·채소, 일반 수산물(흰살생선 등)은 허용된다.',
    ],
    creativeTraits: [
      '런던 브릭레인의 매콤한 커리 국물 요리를 좋아하지만 메뉴판에 육수 성분이 안 적혀 늘 불안하다.',
      '갑각류 알레르기는 없으나 깔끔한 흰살생선 또는 두부 토핑을 선호한다.',
    ],
    initialOrderClue:
      '여권엔 영국(GBR)이라 적혀 있지만 할랄 기준을 지켜요. 메뉴판 이름만 봐선 알 수 없는 숨은 고기 육수가 제일 걱정인데, 따뜻하고 향긋한 한 그릇 가능할까요?',
    patchedOrderClue:
      '식물성 코코넛 채수에 커리 향신료, 그리고 흰살생선이나 두부채소 토핑이면 안심하고 맛있게 먹을 수 있어요!',
    rules: [
      {
        id: 'adam-rule-nation',
        level: 'nation_default',
        conditionLabel: '국적 = 영국(GBR)',
        effectSummary: '서구식 일반 육류·수산물 기본 허용',
        authoredByCode: '시스템 기본값',
        enabled: true,
        allowFish: true,
        allowShellfish: true,
        allowBeefBroth: true,
      },
      {
        id: 'adam-rule-region-diaspora',
        level: 'region_default',
        conditionLabel: '이주 배경 = 파키스탄계 무슬림(할랄)',
        effectSummary: '비할랄 한우 사골 육수 금지 · 식물성 채수 및 수산물 허용',
        authoredByCode: '3반-A모둠-Geo',
        enabled: true,
        allowFish: true,
        allowShellfish: true,
        allowBeefBroth: false,
        preferredIngredients: ['coconut-veg-broth', 'kerala-curry-spice'],
        forbiddenIngredients: ['beef-bone-broth'],
      },
      {
        id: 'adam-rule-personal',
        level: 'personal_exception',
        conditionLabel: '개인 예외 = 숨은 육수 성분 엄격 확인',
        effectSummary: '한우 사골 육수 절대 금지 · 흰살생선 또는 두부채소 선호',
        authoredByCode: '3반-A모둠-Gate',
        enabled: true,
        allowBeefBroth: false,
        preferredIngredients: ['coconut-veg-broth', 'white-fish', 'tofu-veggie', 'kerala-curry-spice'],
        forbiddenIngredients: ['beef-bone-broth'],
      },
    ],
    offlineQA: [
      {
        keywords: ['육수', '사골', '소고기', '국물', '할랄'],
        answerNormal:
          '일반 한우 사골 육수는 할랄 인증 도축이 아니라서 한 숟가락도 먹을 수 없어요! 식물성 코코넛 채수 베이스라면 100% 안심하고 먹습니다.',
      },
      {
        keywords: ['생선', '해산물', '두부', '토핑', '새우'],
        answerNormal:
          '수산물과 두부·계절채소는 할랄 기준에 잘 맞아서 모두 좋아해요! 특히 흰살생선에 따뜻한 커리 스파이스 조합을 제일 좋아합니다.',
      },
      {
        keywords: ['영국', '런던', '파키스탄', '여권', '국적'],
        answerNormal:
          '런던에서 태어나 영국 여권을 쓰지만, 식습관은 가족의 파키스탄계 무슬림 전통을 따르고 있어요. 여권 국적만 보고 스테이크 육수를 주시면 곤란하답니다!',
      },
    ],
    fallbackReplyNormal:
      '비할랄 사골 육수만 확실히 빼고 식물성 코코넛 채수에 흰살생선이나 두부채소, 커리 향신료를 넣어 주시면 정말 감사하겠습니다!',
    recommendedFactCardIds: ['fact-london-pakistani', 'fact-hidden-broth'],
  },
  {
    id: 'surin',
    nameKo: '수린 림',
    nameEn: 'Surin Lim',
    ageGroup: '20대 친환경 푸드 에디터',
    passportCode: 'MYS (말레이시아)',
    nationalityLabel: '말레이시아 (Malaysia)',
    birthOrResidence: '말레이시아 페낭 조지타운 거주',
    departureAirport: 'PEN (페낭 국제공항)',
    transitAirport: 'ICN (인천 환승 라운지)',
    arrivalAirport: 'CTS (삿포로)',
    flightNo: 'KE-765 환승 대기 (잔여 50분)',
    boardingGate: 'Gate 249',
    iataMealNote: '현장 환승 식사 (잔반 제로 캠페인 참여 중)',
    targetHypothesis: 'C',
    sprites: {
      default: assetUrl('assets/char-surin-default.webp'),
      happy: assetUrl('assets/char-surin-happy.webp'),
      troubled: assetUrl('assets/char-surin-troubled.webp'),
    },
    fixedGeoFacts: [
      '페낭 해협 지역은 말레이·화교·인도 식문화가 융합된 동남아 대표 미식 교차점이다.',
      '코코넛 밀크와 식물성 채수 베이스에 신선한 로컬 채소·해산물을 더하는 국수·커리가 발달했다.',
    ],
    creativeTraits: [
      '장거리 비행 시 소화가 무거운 사골 육수와 갑각류는 피하고 담백한 두부·채소 또는 흰살생선을 선호한다.',
      '공항 식당의 마감 폐기를 줄이기 위해 다른 손님과 공유 가능한 로컬 공통 베이스 메뉴를 응원한다.',
    ],
    initialOrderClue:
      '페낭 해협의 부드러운 코코넛 국물 요리가 그리워요! 무거운 고기 사골이나 새우 말고, 다른 손님들과도 재료를 함께 쓸 수 있는 담백한 로컬 채소·두부 한 그릇 부탁해요.',
    patchedOrderClue:
      '로컬 코코넛 채수에 국산 두부·계절채소와 커리 향신료 조합이면 속도 편하고 마감 폐기도 줄일 수 있겠네요!',
    rules: [
      {
        id: 'surin-rule-nation',
        level: 'nation_default',
        conditionLabel: '국적 = 말레이시아(MYS)',
        effectSummary: '동남아 향신료·해산물·채소 기본 허용',
        authoredByCode: '시스템 기본값',
        enabled: true,
        allowFish: true,
        allowShellfish: true,
        allowBeefBroth: false,
      },
      {
        id: 'surin-rule-region',
        level: 'region_default',
        conditionLabel: '거주 = 페낭 조지타운(PEN)',
        effectSummary: '식물성 코코넛 채수 + 커리 향신료 모듈 선호',
        authoredByCode: '3반-A모둠-Geo',
        enabled: true,
        allowFish: true,
        allowBeefBroth: false,
        preferredIngredients: ['coconut-veg-broth', 'tofu-veggie', 'kerala-curry-spice'],
        forbiddenIngredients: ['beef-bone-broth'],
      },
      {
        id: 'surin-rule-personal',
        level: 'personal_exception',
        conditionLabel: '개인 예외 = 비행 중 소화 민감 & 저폐기 지향',
        effectSummary: '사골 육수·생새우 제외, 두부·계절채소 로컬 공통 토핑 최우선 선호',
        authoredByCode: '3반-A모둠-Eco',
        enabled: true,
        allowShellfish: false,
        allowBeefBroth: false,
        preferredIngredients: ['coconut-veg-broth', 'tofu-veggie', 'kerala-curry-spice'],
        forbiddenIngredients: ['beef-bone-broth', 'shrimp-shellfish'],
      },
    ],
    offlineQA: [
      {
        keywords: ['육수', '코코넛', '사골', '국물'],
        answerNormal:
          '고기 사골 육수는 비행기 타기 전에 속이 더부룩해서 못 먹어요. 로컬 채수에 코코넛을 더한 공통 베이스가 딱 좋아요!',
      },
      {
        keywords: ['새우', '두부', '채소', '생선', '토핑'],
        answerNormal:
          '생새우는 오늘 피하고 싶고, 국산 두부·구운 계절채소에 커리 향신료를 살짝 더해주시면 한 방울도 안 남기고 다 먹을 자신 있어요!',
      },
    ],
    fallbackReplyNormal:
      '코코넛 채수 베이스에 두부·계절채소, 그리고 따뜻한 커리 스파이스 조합을 가장 기대하고 있어요!',
    recommendedFactCardIds: ['fact-penang-shared', 'fact-hidden-broth'],
  },
];

export const INITIAL_CLASS_GROUPS: GroupMonitorSummary[] = [
  {
    groupCode: '3반-A모둠',
    groupName: 'A모둠 (활주로 미식단)',
    hypothesisType: 'A',
    hypothesisStatement:
      '우리 지역 국제공항 식당에서는 [여권 국적·특별식 대범주 단정] 때문에 [케랄라 해안 등 지역·개인 예외 여행객]이 [포용 실패] 문제를 겪을 것이다.',
    currentPeriod: 4,
    tokensUsed: 2,
    tokensMax: 5,
    factSheetApproved: true,
    exceptionRulesSubmitted: 3,
    patchCompleted: false,
    inclusionRate: 68,
    wasteRate: 18,
  },
  {
    groupCode: '3반-B모둠',
    groupName: 'B모둠 (클리어 브로스)',
    hypothesisType: 'B',
    hypothesisStatement:
      '우리 지역 국제공항 식당에서는 [육수·복합 양념 표기 누락] 때문에 [할랄·알레르기 이주 배경 여행객]이 [식탁 배제] 문제를 겪을 것이다.',
    currentPeriod: 4,
    tokensUsed: 4,
    tokensMax: 5,
    factSheetApproved: true,
    exceptionRulesSubmitted: 4,
    patchCompleted: true,
    inclusionRate: 92,
    wasteRate: 15,
  },
  {
    groupCode: '3반-C모둠',
    groupName: 'C모둠 (제로 웨이스트 윙)',
    hypothesisType: 'C',
    hypothesisStatement:
      '우리 지역 국제공항 식당에서는 [다품종 특수 식재료 개별 발주] 때문에 [소규모 환승 매장]이 [마감 신선재고 폐기] 문제를 겪을 것이다.',
    currentPeriod: 4,
    tokensUsed: 3,
    tokensMax: 5,
    factSheetApproved: true,
    exceptionRulesSubmitted: 4,
    patchCompleted: true,
    inclusionRate: 88,
    wasteRate: 8,
  },
  {
    groupCode: '3반-D모둠',
    groupName: 'D모둠 (스케일 브리지)',
    hypothesisType: 'D',
    hypothesisStatement:
      '우리 지역 국제공항 식당에서는 [환승 시간 제약과 단편적 메뉴 안내] 때문에 [단기 환승객]이 [포용 실패와 잔반 폐기]를 동시에 겪을 것이다.',
    currentPeriod: 4,
    tokensUsed: 1,
    tokensMax: 5,
    factSheetApproved: false,
    exceptionRulesSubmitted: 2,
    patchCompleted: false,
    inclusionRate: 74,
    wasteRate: 26,
  },
];

export const INITIAL_TEACHER_FLAGS: TeacherFlagItem[] = [
  {
    id: 'flag-seed-1',
    groupCode: '3반-A모둠',
    roleCode: '3반-A모둠-Chef',
    kind: 'overgeneralization',
    content: '[국가 기본값] 국적 = 인도(IND) → 모든 인도 손님은 항상 채식만 먹는다',
    reason: '과잉일반화 표현("모든/항상") 및 국가 단위 단정 감지 — 케랄라 해안 어식 문화와 충돌 위험',
    status: 'pending',
    period: 4,
    timestamp: '10:14',
  },
  {
    id: 'flag-seed-2',
    groupCode: '3반-D모둠',
    roleCode: '3반-D모둠-Geo',
    kind: 'overgeneralization',
    content: '추가 팩트 초안: 영국 여권 소지자는 무조건 육류 육수를 선호한다 (출처 1개만 입력됨)',
    reason: '신뢰 출처 2개 미달 및 "무조건" 과잉일반화 키워드 자동 플래그',
    status: 'pending',
    period: 3,
    timestamp: '09:42',
  },
];
