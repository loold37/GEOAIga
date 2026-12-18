import React, { useState } from 'react';
import { INGREDIENTS, STOCK_PRESETS } from '../../data/seedData';
import { useGameStore } from '../../store/gameStore';
import type { IngredientId } from '../../types/game';
import { CutoutImage } from '../common/CutoutImage';
import { KraftStampRulebook } from './KraftStampRulebook';
import { ReceiptModal } from './ReceiptModal';

const INGREDIENT_SPRITES: Record<IngredientId, string> = {
  'coconut-veg-broth': '/assets/ing-coconut-broth.webp',
  'beef-bone-broth': '/assets/ing-beef-broth.webp',
  'white-fish': '/assets/ing-white-fish.webp',
  'tofu-veggie': '/assets/ing-tofu-veggie.webp',
  'shrimp-shellfish': '/assets/ing-shrimp-shellfish.webp',
  'kerala-curry-spice': '/assets/ing-kerala-spice.webp',
};

const INGREDIENT_TAG_PILL: Record<IngredientId, { text: string; bg: string }> = {
  'coconut-veg-broth': { text: '공통채수·비건·할랄', bg: 'bg-[#5e8c52] text-[#fcf4e4]' },
  'beef-bone-broth': { text: '사골주의(소고기)', bg: 'bg-[#b93829] text-[#fcf4e4]' },
  'white-fish': { text: '해안어식·할랄수산', bg: 'bg-[#3f7a70] text-[#fcf4e4]' },
  'tofu-veggie': { text: '공통식물성·비건', bg: 'bg-[#5e8c52] text-[#fcf4e4]' },
  'shrimp-shellfish': { text: '갑각류 알레르기주의', bg: 'bg-[#d96b43] text-[#fcf4e4]' },
  'kerala-curry-spice': { text: '남인도 해안향신료', bg: 'bg-[#c87d32] text-[#fcf4e4]' },
};

export const KitchenScene: React.FC = () => {
  const {
    activeGuest,
    selectedPresetId,
    selectStockPreset,
    currentStock,
    bowlIngredients,
    toggleBowlIngredient,
    clearBowl,
    geoFacts,
    selectedFactCardId,
    setSelectedFactCardId,
    serveCurrentBowl,
    setActiveScene,
  } = useGameStore();

  const [kitchenNotice, setKitchenNotice] = useState<string | null>(null);
  const [recentDroppedId, setRecentDroppedId] = useState<IngredientId | null>(null);

  const approvedFacts = geoFacts.filter((f) => f.status === 'approved');
  const hasBroth =
    bowlIngredients.includes('coconut-veg-broth') || bowlIngredients.includes('beef-bone-broth');
  const brothColor = bowlIngredients.includes('beef-bone-broth')
    ? 'radial-gradient(circle at 45% 40%, #d8a25e 0%, #9f642c 90%)'
    : bowlIngredients.includes('coconut-veg-broth')
    ? bowlIngredients.includes('kerala-curry-spice')
      ? 'radial-gradient(circle at 45% 40%, #f7d67b 0%, #df9d3c 90%)'
      : 'radial-gradient(circle at 45% 40%, #fcf6e6 0%, #e5d6b5 90%)'
    : null;

  const handlePanClick = (id: IngredientId) => {
    const res = toggleBowlIngredient(id);
    if (!res.ok && res.reason) {
      setKitchenNotice(res.reason);
      return;
    }
    setKitchenNotice(null);
    setRecentDroppedId(id);
    window.setTimeout(() => setRecentDroppedId(null), 420);
  };

  const totalRemainingUnits = Object.values(currentStock).reduce((acc, n) => acc + n, 0);

  return (
    <section className="relative flex h-full w-full overflow-hidden">
      {/* 0층: 따뜻한 오픈 키친 일러스트 배경 */}
      <img
        src="/assets/bg-kitchen-station.webp"
        alt="환승 라운지 오픈 키친"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2b180b]/20 via-transparent to-[#3a2010]/35" />

      {/* 메인 좌우 레이아웃: 좌측 56% 조리 스테이션 / 우측 44% 크래프트 스탬프 규칙북 */}
      <div className="relative z-10 grid h-full w-full grid-cols-12 gap-3.5 p-3.5">
        {/* 좌측 7컬럼: 카운터 복귀 + 재고 프리셋 + 6구 스텐 바트 + 세라믹 그릇 & 황동 벨 */}
        <div className="col-span-7 flex h-full flex-col justify-between gap-2.5">
          {/* 상단 주문 전표 & 발주 프리셋 스위처 바 */}
          <div className="paper-surface ink-border-sm flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3 py-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveScene('counter')}
                className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#e6a93e] px-3 py-1 font-jua text-xs text-[#4a2e1b] shadow-[0_2px_0_#4a2e1b]"
              >
                ← 카운터 인터뷰
              </button>
              <div>
                <p className="font-jua text-xs text-[#4a2e1b]">
                  주문표: {activeGuest.nameKo} ({activeGuest.departureAirport.split(' ')[0]} 출발)
                </p>
                <p className="text-[11px] font-bold text-[#6e472b]">
                  남은 신선재고 합계: {totalRemainingUnits}단위 (낮을수록 마감 폐기 감축!)
                </p>
              </div>
            </div>

            {/* 5차시 에코 매니저 발주 프리셋 3종 */}
            <div className="flex items-center gap-1">
              {STOCK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectStockPreset(preset.id)}
                  title={preset.ecoNote}
                  className={`juice-btn rounded-lg border-2 border-[#4a2e1b] px-2 py-1 font-jua text-[11px] ${
                    selectedPresetId === preset.id
                      ? 'bg-[#3f7a70] text-[#fcf4e4]'
                      : 'bg-[#fcf4e4] text-[#4a2e1b]'
                  }`}
                >
                  {preset.name.replace(' 발주', '')}
                </button>
              ))}
            </div>
          </div>

          {kitchenNotice && (
            <div className="rounded-xl border-2 border-[#4a2e1b] bg-[#fde8e4] px-3 py-1.5 text-xs font-bold text-[#b93829]">
              {kitchenNotice}
            </div>
          )}

          {/* 중앙 6구 스테인리스 바트 조리대 (Good Pizza Great Pizza 토핑 바트 감성) */}
          <div className="bain-marie-frame grid grid-cols-3 gap-2.5 rounded-[22px] p-3">
            {INGREDIENTS.map((ing) => {
              const inBowl = bowlIngredients.includes(ing.id);
              const stockCount = currentStock[ing.id] ?? 0;
              const pill = INGREDIENT_TAG_PILL[ing.id];

              return (
                <button
                  key={ing.id}
                  type="button"
                  onClick={() => handlePanClick(ing.id)}
                  className={`bain-marie-well juice-btn group relative flex flex-col items-center rounded-2xl p-2 text-center transition ${
                    inBowl
                      ? 'ring-4 ring-[#5e8c52] brightness-105'
                      : stockCount <= 0
                      ? 'opacity-55 grayscale-[0.4]'
                      : ''
                  }`}
                >
                  {/* 상단 특성 배지 & 재고 수량 */}
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className={`rounded px-1.5 py-0.5 font-jua text-[9px] ${pill.bg}`}>
                      {pill.text}
                    </span>
                    <span
                      className={`rounded-full border border-[#4a2e1b] px-1.5 py-0.5 font-jua text-[10px] ${
                        stockCount > 0 ? 'bg-[#fcf4e4] text-[#4a2e1b]' : 'bg-[#fde8e4] text-[#b93829]'
                      }`}
                    >
                      재고 {stockCount}
                    </span>
                  </div>

                  {/* 손그림 식재료 일러스트 */}
                  <div className="my-1 h-14 w-16 transition-transform group-hover:scale-110">
                    <CutoutImage
                      src={INGREDIENT_SPRITES[ing.id]}
                      alt={ing.name}
                      className="h-full w-full object-contain drop-shadow-[0_2px_2px_rgba(74,46,27,0.35)]"
                    />
                  </div>

                  <span className="font-jua text-xs text-[#4a2e1b]">{ing.shortName}</span>

                  {/* 그릇 투입 완료 체크 씰 */}
                  {inBowl && (
                    <span className="animate-stamp-slam absolute right-1.5 bottom-1.5 rounded-md border-2 border-[#2f6f3e] bg-[#e5f5e8] px-1.5 py-0.5 font-jua text-[10px] text-[#2f6f3e]">
                      담김 ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* 하단 원목 조리대: 세라믹 완성 그릇(김 파티클 + 투하 모션) + 지리 근거 연결 + 황동 서빙 벨 */}
          <div className="wood-counter-surface ink-border relative flex items-center justify-between gap-3 rounded-[22px] px-4 py-2.5">
            {/* 세라믹 그릇 & 담긴 재료 레이어 합성 */}
            <div className="flex items-center gap-3">
              <div className="relative flex h-28 w-32 items-center justify-center">
                {/* 모락모락 김 파티클 3줄기 */}
                {bowlIngredients.length > 0 && (
                  <div className="pointer-events-none absolute -top-3 inset-x-0 z-20 flex justify-center gap-3">
                    <span className="animate-steam-1 h-5 w-2 rounded-full bg-white/75 blur-[1px]" />
                    <span className="animate-steam-2 h-6 w-2.5 rounded-full bg-white/80 blur-[1px]" />
                    <span className="animate-steam-3 h-5 w-2 rounded-full bg-white/75 blur-[1px]" />
                  </div>
                )}

                {/* 세라믹 빈 그릇 일러스트 */}
                <CutoutImage
                  src="/assets/prop-ceramic-bowl.webp"
                  alt="세라믹 조리 그릇"
                  className="h-full w-full object-contain drop-shadow-[0_5px_0_rgba(45,25,10,0.4)]"
                />

                {/* 육수 채움 오버레이 */}
                {hasBroth && brothColor && (
                  <div
                    className="pointer-events-none absolute top-[24%] h-[42%] w-[68%] rounded-full border border-[#4a2e1b]/30 transition-all duration-300"
                    style={{ background: brothColor }}
                  />
                )}

                {/* 토핑 스프라이트 퐁당 합성 */}
                <div className="pointer-events-none absolute top-[18%] flex h-[50%] w-[68%] flex-wrap items-center justify-center gap-0.5">
                  {bowlIngredients
                    .filter((id) => id !== 'coconut-veg-broth' && id !== 'beef-bone-broth')
                    .map((id) => (
                      <div
                        key={id}
                        className={`h-9 w-9 ${recentDroppedId === id ? 'animate-ing-drop' : ''}`}
                      >
                        <CutoutImage
                          src={INGREDIENT_SPRITES[id]}
                          alt={id}
                          className="h-full w-full object-contain drop-shadow"
                        />
                      </div>
                    ))}
                </div>
              </div>

              {/* 담긴 재료 요약 & 지리 팩트 카드 선택 */}
              <div className="max-w-[230px] space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md bg-[#fcf4e4] px-2 py-0.5 font-jua text-xs text-[#4a2e1b]">
                    조리 그릇 ({bowlIngredients.length}종)
                  </span>
                  {bowlIngredients.length > 0 && (
                    <button
                      type="button"
                      onClick={clearBowl}
                      className="juice-btn rounded-md border border-[#4a2e1b] bg-[#fde8e4] px-2 py-0.5 font-jua text-[10px] text-[#b93829]"
                    >
                      비우기
                    </button>
                  )}
                </div>

                <div>
                  <label className="block font-jua text-[10px] text-[#fcf4e4] drop-shadow">
                    연결할 학급 검증 지리 팩트 카드
                  </label>
                  <select
                    value={selectedFactCardId ?? ''}
                    onChange={(e) => setSelectedFactCardId(e.target.value || null)}
                    className="mt-0.5 w-full rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2 py-1 font-jua text-[11px] text-[#4a2e1b] focus:outline-none"
                  >
                    <option value="">-- 지리 근거 카드 선택 --</option>
                    {approvedFacts.map((fact) => (
                      <option key={fact.id} value={fact.id}>
                        [{fact.scale}] {fact.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 우측 황동 서빙 벨 버튼 */}
            <button
              type="button"
              onClick={() => serveCurrentBowl()}
              className="juice-btn group flex flex-col items-center rounded-2xl border-[3px] border-[#4a2e1b] bg-[#f7d479] px-4 py-2 shadow-[0_4px_0_#4a2e1b] hover:bg-[#ffe08c]"
            >
              <div className="h-12 w-14 transition-transform group-hover:rotate-6">
                <CutoutImage
                  src="/assets/prop-brass-bell.webp"
                  alt="황동 서빙 벨"
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="mt-0.5 font-jua text-sm text-[#4a2e1b]">띵동! 서빙 정산</span>
            </button>
          </div>
        </div>

        {/* 우측 5컬럼: 크래프트 『NPC 규칙 스탬프북』 */}
        <div className="col-span-5 h-full overflow-hidden">
          <KraftStampRulebook />
        </div>
      </div>

      {/* 서빙 후 아래에서 올라오는 종이 영수증 정산 모달 */}
      <ReceiptModal />
    </section>
  );
};
