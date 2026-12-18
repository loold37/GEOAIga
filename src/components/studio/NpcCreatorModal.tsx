import React, { useMemo, useState } from 'react';
import { ROLE_DEFINITIONS } from '../../data/seedData';
import { askGuestHybridLLM } from '../../engine/llmClient';
import { maskPersonalInfo } from '../../engine/safetyFilter';
import { useGameStore } from '../../store/gameStore';
import type { GuestPersona, HierarchicalRuleBlock, IngredientId } from '../../types/game';
import { sfx } from '../../utils/sfx';
import { CutoutImage } from '../common/CutoutImage';

const DEFAULT_CUSTOM_SPRITES = {
  default: '/assets/char-surin-default.webp',
  happy: '/assets/char-surin-happy.webp',
  troubled: '/assets/char-surin-troubled.webp',
};

export const NpcCreatorModal: React.FC = () => {
  const {
    npcCreatorOpen,
    setNpcCreatorOpen,
    geoFacts,
    activeRole,
    hypothesisType,
    forceOfflineMode,
    addCustomGuest,
  } = useGameStore();

  const approvedFacts = geoFacts.filter((f) => f.status === 'approved');

  const [nameKo, setNameKo] = useState('마테오');
  const [passportCode, setPassportCode] = useState('PER (페루)');
  const [departureAirport, setDepartureAirport] = useState('LIM (리마 해안)');
  const [orderClue, setOrderClue] = useState(
    '바닷가 고향 생각나는 생선 국물 있나요? 기내 고기 육수는 못 먹었어요.'
  );
  const [linkedFactId, setLinkedFactId] = useState<string>(
    approvedFacts[0]?.id ?? 'fact-kerala-coast'
  );
  const [creativeTrait, setCreativeTrait] = useState('새우 알레르기 · 사골 기피');

  // 3단 계층 스탬프 상태
  const [nationBiasOn, setNationBiasOn] = useState(false);
  const [regionAllowFish, setRegionAllowFish] = useState(true);
  const [personalNoShrimp, setPersonalNoShrimp] = useState(true);
  const [personalNoBeef, setPersonalNoBeef] = useState(true);

  // 시범 대화 1줄 테스트
  const [testQ, setTestQ] = useState('');
  const [testA, setTestA] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const selectedFact = approvedFacts.find((f) => f.id === linkedFactId) ?? approvedFacts[0];
  const roleCode = ROLE_DEFINITIONS[activeRole].codeSuffix;

  const draftGuest: GuestPersona = useMemo(() => {
    const cleanName = maskPersonalInfo(nameKo.trim() || '신규 손님').masked;
    const cleanClue = maskPersonalInfo(orderClue.trim() || '따뜻한 한 접시 부탁해요!').masked;
    const cleanTrait = maskPersonalInfo(creativeTrait.trim() || '개인 식성 반영').masked;

    const personalForbidden: IngredientId[] = [];
    if (personalNoShrimp) personalForbidden.push('shrimp-shellfish');
    if (personalNoBeef) personalForbidden.push('beef-bone-broth');

    const rules: HierarchicalRuleBlock[] = [
      {
        id: 'custom-nation',
        level: 'nation_default',
        conditionLabel: `국적 = ${passportCode}`,
        effectSummary: '채식 단정 (어류·육류 차단)',
        authoredByCode: '국가 기본값',
        enabled: nationBiasOn,
        isStereotypeBug: true,
        requireVegetarianOnly: true,
        allowFish: false,
        allowShellfish: false,
        allowBeefBroth: false,
        forbiddenIngredients: ['beef-bone-broth', 'white-fish', 'shrimp-shellfish'],
      },
      {
        id: 'custom-region',
        level: 'region_default',
        conditionLabel: `출발지 = ${departureAirport}`,
        effectSummary: '코코넛 채수 + 흰살생선 허용',
        authoredByCode: roleCode,
        enabled: regionAllowFish,
        requireVegetarianOnly: false,
        allowFish: true,
        preferredIngredients: ['coconut-veg-broth', 'white-fish'],
      },
      {
        id: 'custom-personal',
        level: 'personal_exception',
        conditionLabel: `개인 예외 (${cleanTrait.slice(0, 14)})`,
        effectSummary:
          [personalNoShrimp ? '생새우 금지' : null, personalNoBeef ? '사골 금지' : null]
            .filter(Boolean)
            .join(' · ') || '금기 없음',
        authoredByCode: roleCode,
        enabled: personalNoShrimp || personalNoBeef,
        allowShellfish: !personalNoShrimp,
        allowBeefBroth: !personalNoBeef,
        forbiddenIngredients: personalForbidden,
      },
    ];

    return {
      id: `custom-${Date.now()}`,
      isCustom: true,
      nameKo: cleanName,
      nameEn: 'Guest',
      ageGroup: '환승객',
      passportCode: passportCode.trim() || 'INT',
      nationalityLabel: passportCode.trim() || '국제 환승객',
      birthOrResidence: `${departureAirport}`,
      departureAirport: departureAirport.trim() || 'INT',
      transitAirport: 'ICN',
      arrivalAirport: 'YVR',
      flightNo: 'OZ-404',
      boardingGate: 'Gate 218',
      iataMealNote: '특별식 미배정',
      targetHypothesis: hypothesisType,
      sprites: DEFAULT_CUSTOM_SPRITES,
      fixedGeoFacts: selectedFact ? [selectedFact.title, selectedFact.summary] : ['해안 식문화'],
      creativeTraits: [cleanTrait],
      initialOrderClue: cleanClue,
      patchedOrderClue: cleanClue,
      rules,
      offlineQA: [
        {
          keywords: ['알레르기', '새우', '갑각류', '금기'],
          answerNormal: personalNoShrimp
            ? `${cleanTrait}! 새우는 꼭 빼 주세요.`
            : `새우 알레르기는 없어요.`,
        },
        {
          keywords: ['육수', '사골', '소고기', '국물'],
          answerNormal: personalNoBeef
            ? '소고기 사골은 못 먹어요. 코코넛 채수로 부탁해요!'
            : '따뜻한 국물이면 좋아요!',
        },
      ],
      fallbackReplyNormal: `${departureAirport}에서 왔어요. ${cleanTrait}!`,
      recommendedFactCardIds: selectedFact ? [selectedFact.id] : [],
    };
  }, [
    nameKo,
    passportCode,
    departureAirport,
    orderClue,
    creativeTrait,
    nationBiasOn,
    regionAllowFish,
    personalNoShrimp,
    personalNoBeef,
    selectedFact,
    roleCode,
    hypothesisType,
  ]);

  if (!npcCreatorOpen) return null;

  const handleTestChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testQ.trim() || testing) return;
    setTesting(true);
    const res = await askGuestHybridLLM({
      guest: draftGuest,
      rawQuestion: testQ,
      forceOffline: forceOfflineMode,
    });
    setTesting(false);
    setTestA(res.ok ? res.answer : res.blockedReason ?? '차단됨');
  };

  const handleDeployGuest = () => {
    addCustomGuest({ ...draftGuest, id: `custom-${Date.now()}` });
    setNpcCreatorOpen(false);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#231409]/65 p-4 backdrop-blur-[2px]"
      onClick={() => setNpcCreatorOpen(false)}
    >
      <div
        className="kraft-surface ink-border animate-guest-arrive relative grid max-h-[88%] w-full max-w-3xl grid-cols-12 gap-3.5 overflow-hidden rounded-[26px] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 좌측: ① 손님 정보 & 사실/창작 분리 */}
        <div className="paper-surface col-span-6 flex flex-col justify-between rounded-2xl border-2 border-[#4a2e1b] p-3.5">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 border-b-2 border-dashed border-[#4a2e1b]/30 pb-2">
              <CutoutImage
                src="/assets/prop-npc-sketchbook.webp"
                alt="설계 수첩"
                className="h-8 w-8 object-contain"
              />
              <h3 className="font-jua text-base text-[#4a2e1b]">① AI 손님 설계</h3>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <div>
                <label className="font-jua text-[11px] text-[#754422]">이름</label>
                <input
                  value={nameKo}
                  onChange={(e) => setNameKo(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border-2 border-[#4a2e1b] bg-white px-2 py-1 text-xs font-bold"
                />
              </div>
              <div>
                <label className="font-jua text-[11px] text-[#754422]">국적</label>
                <input
                  value={passportCode}
                  onChange={(e) => setPassportCode(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border-2 border-[#4a2e1b] bg-white px-2 py-1 text-xs font-bold"
                />
              </div>
              <div>
                <label className="font-jua text-[11px] text-[#754422]">출발지</label>
                <input
                  value={departureAirport}
                  onChange={(e) => setDepartureAirport(e.target.value)}
                  className="mt-0.5 w-full rounded-lg border-2 border-[#4a2e1b] bg-white px-2 py-1 text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="font-jua text-[11px] text-[#754422]">첫 주문 대사</label>
              <input
                value={orderClue}
                onChange={(e) => setOrderClue(e.target.value)}
                className="mt-0.5 w-full rounded-lg border-2 border-[#4a2e1b] bg-white px-2.5 py-1.5 text-xs font-bold"
              />
            </div>

            <div className="rounded-xl border-2 border-[#5e8c52] bg-[#e8f3e2] p-2">
              <label className="font-jua text-xs text-[#2f5d29]">고정 지리 사실</label>
              <select
                value={linkedFactId}
                onChange={(e) => setLinkedFactId(e.target.value)}
                className="mt-1 w-full rounded-lg border-2 border-[#4a2e1b] bg-white px-2 py-1 font-jua text-xs text-[#4a2e1b]"
              >
                {approvedFacts.map((f) => (
                  <option key={f.id} value={f.id}>
                    [{f.scale}] {f.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border-2 border-[#d96b43] bg-[#fff4d6] p-2">
              <label className="font-jua text-xs text-[#9c4522]">창작 개인 특성</label>
              <input
                value={creativeTrait}
                onChange={(e) => setCreativeTrait(e.target.value)}
                className="mt-1 w-full rounded-lg border-2 border-[#4a2e1b] bg-white px-2.5 py-1 text-xs font-bold"
              />
            </div>
          </div>

          <div className="font-gaegu text-xs font-bold text-[#6e472b]">작성 배지: {roleCode}</div>
        </div>

        {/* 우측: ② 계층 규칙 도장 & 시범 대화 */}
        <div className="paper-surface col-span-6 flex flex-col justify-between rounded-2xl border-2 border-[#4a2e1b] p-3.5">
          <div className="space-y-2">
            <div className="flex items-center justify-between border-b-2 border-dashed border-[#4a2e1b]/30 pb-2">
              <h3 className="font-jua text-base text-[#4a2e1b]">② 규칙 도장 (국가 &lt; 지역 &lt; 개인)</h3>
              <button
                type="button"
                onClick={() => setNpcCreatorOpen(false)}
                className="juice-btn rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2 py-0.5 font-jua text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  sfx.playStampThud();
                  setNationBiasOn((v) => !v);
                }}
                className={`juice-btn flex w-full items-center justify-between rounded-xl border-2 px-3 py-1.5 text-left ${
                  nationBiasOn
                    ? 'border-[#b93829] bg-[#fde8e4]'
                    : 'border-dashed border-[#9e866c] bg-[#f8f1e5]'
                }`}
              >
                <span className="font-jua text-xs text-[#4a2e1b]">국가 기본값 · 채식 단정 함정</span>
                <span className="font-jua text-xs text-[#b93829]">
                  {nationBiasOn ? 'ON' : 'OFF'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sfx.playStampThud();
                  setRegionAllowFish((v) => !v);
                }}
                className={`juice-btn flex w-full items-center justify-between rounded-xl border-2 px-3 py-1.5 text-left ${
                  regionAllowFish
                    ? 'border-[#5e8c52] bg-[#e5f5e8]'
                    : 'border-dashed border-[#9e866c] bg-[#f8f1e5]'
                }`}
              >
                <span className="font-jua text-xs text-[#4a2e1b]">지역 기본값 · 흰살생선 허용</span>
                <span className="font-jua text-xs text-[#2f6f3e]">
                  {regionAllowFish ? '적용' : '해제'}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sfx.playStampThud();
                    setPersonalNoShrimp((v) => !v);
                  }}
                  className={`juice-btn flex items-center justify-between rounded-xl border-2 px-2.5 py-1.5 ${
                    personalNoShrimp
                      ? 'border-[#d96b43] bg-[#fbe0d6]'
                      : 'border-dashed border-[#9e866c] bg-[#f8f1e5]'
                  }`}
                >
                  <span className="font-jua text-xs text-[#4a2e1b]">개인 · 새우 금지</span>
                  <span className="font-jua text-xs text-[#8c2d19]">
                    {personalNoShrimp ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sfx.playStampThud();
                    setPersonalNoBeef((v) => !v);
                  }}
                  className={`juice-btn flex items-center justify-between rounded-xl border-2 px-2.5 py-1.5 ${
                    personalNoBeef
                      ? 'border-[#d96b43] bg-[#fbe0d6]'
                      : 'border-dashed border-[#9e866c] bg-[#f8f1e5]'
                  }`}
                >
                  <span className="font-jua text-xs text-[#4a2e1b]">개인 · 사골 금지</span>
                  <span className="font-jua text-xs text-[#8c2d19]">
                    {personalNoBeef ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            </div>

            <div className="rounded-xl border-2 border-[#4a2e1b]/30 bg-[#f6ead3] p-2">
              <form onSubmit={handleTestChat} className="flex gap-1.5">
                <input
                  value={testQ}
                  onChange={(e) => setTestQ(e.target.value)}
                  placeholder="시범 질문 (예: 새우 드시나요?)"
                  className="flex-1 rounded-lg border-2 border-[#4a2e1b] bg-white px-2 py-1 text-xs"
                />
                <button
                  type="submit"
                  disabled={testing}
                  className="juice-btn rounded-lg border-2 border-[#4a2e1b] bg-[#f7d479] px-2.5 py-1 font-jua text-xs text-[#4a2e1b]"
                >
                  {testing ? '...' : '테스트'}
                </button>
              </form>
              {testA && (
                <p className="mt-1.5 rounded-lg bg-white px-2 py-1 text-xs font-bold text-[#4a2e1b]">
                  “{testA}”
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleDeployGuest}
            className="juice-btn w-full rounded-2xl border-[2.5px] border-[#4a2e1b] bg-[#5e8c52] py-2 font-jua text-sm text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
          >
            쿵! 카운터로 입장시키기 →
          </button>
        </div>
      </div>
    </div>
  );
};
