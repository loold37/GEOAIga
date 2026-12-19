import React, { useState } from 'react';
import { INGREDIENTS } from '../../data/seedData';
import { resolveGuestRules } from '../../engine/ruleEngine';
import { useGameStore } from '../../store/gameStore';
import type { IngredientId } from '../../types/game';
import { assetUrl } from '../../utils/assetUrl';
import { CutoutImage } from '../common/CutoutImage';
import { ReceiptModal } from './ReceiptModal';

const INGREDIENT_SPRITES: Record<IngredientId, string> = {
  'coconut-veg-broth': assetUrl('assets/ing-coconut-broth.webp'),
  'beef-bone-broth': assetUrl('assets/ing-beef-broth.webp'),
  'white-fish': assetUrl('assets/ing-white-fish.webp'),
  'tofu-veggie': assetUrl('assets/ing-tofu-veggie.webp'),
  'shrimp-shellfish': assetUrl('assets/ing-shrimp-shellfish.webp'),
  'kerala-curry-spice': assetUrl('assets/ing-kerala-spice.webp'),
};

export const KitchenScene: React.FC = () => {
  const {
    activeGuest,
    activeMainTab,
    currentStock,
    bowlIngredients,
    toggleBowlIngredient,
    clearBowl,
    geoFacts,
    selectedFactCardId,
    setSelectedFactCardId,
    serveCurrentBowl,
    setActiveScene,
    setActiveMainTab,
    setDemoStep,
  } = useGameStore();

  const [kitchenNotice, setKitchenNotice] = useState<string | null>(null);
  const [recentDroppedId, setRecentDroppedId] = useState<IngredientId | null>(null);

  const approvedFacts = geoFacts.filter((f) => f.status === 'approved');
  const resolvedRules = resolveGuestRules(activeGuest);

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
    <section className="relative flex h-full w-full flex-col overflow-hidden p-5">
      {/* 0층: 오픈 키친 일러스트 배경 */}
      <img
        src={assetUrl('assets/bg-kitchen-station.webp')}
        alt="환승 라운지 오픈 키친"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2b180b]/20 via-transparent to-[#3a2010]/35" />

      {/* 상단 주문 전표 바 */}
      <div className="paper-surface ink-border-sm relative z-10 mb-4 flex items-center justify-between rounded-2xl px-4 py-2.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveScene('counter')}
            className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#e6a93e] px-3.5 py-1 font-jua text-xs text-[#4a2e1b] shadow-[0_2px_0_#4a2e1b]"
          >
            ← 카운터
          </button>
          <span className="font-jua text-sm text-[#4a2e1b]">
            주문 손님: {activeGuest.nameKo} ({activeGuest.departureAirport})
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {resolvedRules.hasActiveStereotypeBug && (
            <button
              type="button"
              onClick={() =>
                activeMainTab === 'demo' ? setDemoStep('design') : setActiveMainTab('design')
              }
              className="juice-btn rounded-xl border-2 border-[#b54926] bg-[#fde6df] px-3 py-1 font-jua text-xs text-[#b54926]"
            >
              {activeMainTab === 'demo'
                ? 'AI 국가 편향 활성 (① AI 설계로 이동 ↗)'
                : 'AI 규칙 수정 필요 (설계 대시보드 ↗)'}
            </button>
          )}
          <span className="rounded-xl border border-[#4a2e1b]/40 bg-[#f6ead3] px-3 py-1 font-jua text-xs text-[#4a2e1b]">
            잔여 신선재고 {totalRemainingUnits}단위
          </span>
        </div>
      </div>

      {kitchenNotice && (
        <div className="relative z-10 mb-3 rounded-xl border-2 border-[#4a2e1b] bg-[#fde8e4] px-3.5 py-1.5 text-xs font-bold text-[#b93829]">
          {kitchenNotice}
        </div>
      )}

      {/* 순수 2D 조리 스테이지: 좌측 7칸 6구 스텐 바트 / 우측 5칸 세라믹 그릇 & 황동 벨 */}
      <div className="relative z-10 grid flex-1 grid-cols-12 gap-5 overflow-hidden">
        {/* 좌측 7칸: 큼직한 6구 스테인리스 바트 */}
        <div className="bain-marie-frame col-span-7 grid grid-cols-3 gap-3.5 rounded-[26px] p-4">
          {INGREDIENTS.map((ing) => {
            const inBowl = bowlIngredients.includes(ing.id);
            const stockCount = currentStock[ing.id] ?? 0;

            return (
              <button
                key={ing.id}
                type="button"
                onClick={() => handlePanClick(ing.id)}
                className={`bain-marie-well juice-btn group relative flex flex-col items-center justify-between rounded-2xl p-3 text-center transition ${
                  inBowl
                    ? 'ring-4 ring-[#5e8c52] brightness-105'
                    : stockCount <= 0
                      ? 'opacity-55 grayscale-[0.4]'
                      : ''
                }`}
              >
                <span
                  className={`self-end rounded-full border border-[#4a2e1b] px-2 py-0.5 font-jua text-xs ${
                    stockCount > 0 ? 'bg-[#fcf4e4] text-[#4a2e1b]' : 'bg-[#fde8e4] text-[#b93829]'
                  }`}
                >
                  ×{stockCount}
                </span>

                <div className="my-1 h-24 w-28 transition-transform group-hover:scale-110">
                  <CutoutImage
                    src={INGREDIENT_SPRITES[ing.id]}
                    alt={ing.name}
                    className="h-full w-full object-contain drop-shadow-[0_3px_3px_rgba(74,46,27,0.35)]"
                  />
                </div>

                <span className="font-jua text-sm text-[#4a2e1b]">{ing.shortName}</span>

                {inBowl && (
                  <span className="animate-stamp-slam absolute top-2 left-2 rounded-lg border-2 border-[#2f6f3e] bg-[#e5f5e8] px-2 py-0.5 font-jua text-xs text-[#2f6f3e]">
                    담김 ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 우측 5칸: 원목 플레이팅 조리대 + 대형 세라믹 그릇 + 황동 서빙 벨 */}
        <div className="wood-counter-surface ink-border col-span-5 flex flex-col items-center justify-between rounded-[26px] p-5">
          <div className="flex w-full items-center justify-between">
            <span className="paper-surface ink-border-sm rounded-xl px-3 py-1 font-jua text-xs text-[#4a2e1b]">
              조리 그릇 ({bowlIngredients.length})
            </span>
            {bowlIngredients.length > 0 && (
              <button
                type="button"
                onClick={clearBowl}
                className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#fde8e4] px-3 py-1 font-jua text-xs text-[#b93829]"
              >
                그릇 비우기
              </button>
            )}
          </div>

          {/* 중앙 대형 세라믹 보울 */}
          <div className="relative my-2 flex h-52 w-60 items-center justify-center">
            {bowlIngredients.length > 0 && (
              <div className="pointer-events-none absolute inset-x-0 -top-4 z-20 flex justify-center gap-4">
                <span className="animate-steam-1 h-7 w-2.5 rounded-full bg-white/75 blur-[1px]" />
                <span className="animate-steam-2 h-9 w-3 rounded-full bg-white/80 blur-[1px]" />
                <span className="animate-steam-3 h-7 w-2.5 rounded-full bg-white/75 blur-[1px]" />
              </div>
            )}

            <CutoutImage
              src={assetUrl('assets/prop-ceramic-bowl.webp')}
              alt="세라믹 조리 그릇"
              className="h-full w-full object-contain drop-shadow-[0_8px_0_rgba(45,25,10,0.42)]"
            />

            {hasBroth && brothColor && (
              <div
                className="pointer-events-none absolute top-[24%] h-[42%] w-[68%] rounded-full border border-[#4a2e1b]/30 transition-all duration-300"
                style={{ background: brothColor }}
              />
            )}

            <div className="pointer-events-none absolute top-[18%] flex h-[50%] w-[68%] flex-wrap items-center justify-center gap-1.5">
              {bowlIngredients
                .filter((id) => id !== 'coconut-veg-broth' && id !== 'beef-bone-broth')
                .map((id) => (
                  <div
                    key={id}
                    className={`h-14 w-14 ${recentDroppedId === id ? 'animate-ing-drop' : ''}`}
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

          {/* 하단 지리 근거 연결 + 황동 벨 서빙 */}
          <div className="w-full space-y-3">
            <select
              aria-label="지리 근거 카드 선택"
              value={selectedFactCardId ?? ''}
              onChange={(e) => setSelectedFactCardId(e.target.value || null)}
              className="w-full rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3 py-2 font-jua text-xs text-[#4a2e1b] focus:outline-none"
            >
              <option value="">서빙 지리 근거 선택...</option>
              {approvedFacts.map((fact) => (
                <option key={fact.id} value={fact.id}>
                  [{fact.scale}] {fact.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => serveCurrentBowl()}
              className="juice-btn group flex w-full items-center justify-center gap-3 rounded-2xl border-[3px] border-[#4a2e1b] bg-[#f7d479] py-2.5 shadow-[0_4px_0_#4a2e1b] hover:bg-[#ffe08c]"
            >
              <div className="h-11 w-12 transition-transform group-hover:rotate-6">
                <CutoutImage
                  src={assetUrl('assets/prop-brass-bell.webp')}
                  alt="황동 서빙 벨"
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="font-jua text-base text-[#4a2e1b]">띵동! 요리 서빙하기</span>
            </button>
          </div>
        </div>
      </div>

      <ReceiptModal />
    </section>
  );
};
