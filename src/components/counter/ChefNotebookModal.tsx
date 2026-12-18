import React, { useState } from 'react';
import { INGREDIENTS, STOCK_PRESETS } from '../../data/seedData';
import { getChefCoachScaffolding } from '../../engine/safetyFilter';
import { useGameStore } from '../../store/gameStore';
import type { GeoFactCard } from '../../types/game';
import { CutoutImage } from '../common/CutoutImage';

interface ChefNotebookModalProps {
  onClose: () => void;
}

export const ChefNotebookModal: React.FC<ChefNotebookModalProps> = ({ onClose }) => {
  const {
    activeGuest,
    activeGuestTurns,
    bowlIngredients,
    geoFacts,
    selectedFactCardId,
    setSelectedFactCardId,
    addGeoFactCard,
    selectedPresetId,
    selectStockPreset,
    currentStock,
  } = useGameStore();

  const [tab, setTab] = useState<'coach' | 'facts' | 'stock'>('coach');
  const [scale, setScale] = useState<GeoFactCard['scale']>('지역');
  const [regionTag, setRegionTag] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [source1, setSource1] = useState('');
  const [source2, setSource2] = useState('');
  const [formFeedback, setFormFeedback] = useState<string | null>(null);

  const coach = getChefCoachScaffolding({
    guest: activeGuest,
    questionsAskedCount: activeGuestTurns.length,
    selectedIngredients: bowlIngredients,
  });

  const handleAddFact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) {
      setFormFeedback('팩트 제목과 식문화 설명 내용을 입력해 주세요.');
      return;
    }
    const res = addGeoFactCard({ scale, regionTag, title, summary, source1, source2 });
    setFormFeedback(res.message);
    if (res.ok) {
      setRegionTag('');
      setTitle('');
      setSummary('');
      setSource1('');
      setSource2('');
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#241409]/60 p-6 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="paper-surface ink-border animate-guest-arrive flex h-[86%] w-full max-w-4xl flex-col rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 스프링 수첩 헤더 & 인덱스 탭 */}
        <div className="flex items-center justify-between border-b-2 border-[#4a2e1b]/30 pb-3">
          <div className="flex items-center gap-2">
            <h3 className="font-jua text-xl text-[#4a2e1b]">셰프의 현장 탐구 수첩</h3>
            <div className="ml-3 flex gap-1.5">
              <button
                type="button"
                onClick={() => setTab('coach')}
                className={`juice-btn rounded-xl border-2 border-[#4a2e1b] px-3 py-1 font-jua text-xs ${
                  tab === 'coach' ? 'bg-[#f4a896] text-[#4a2e1b]' : 'bg-[#fcf4e4]'
                }`}
              >
                셰프 코치 3단계 발문
              </button>
              <button
                type="button"
                onClick={() => setTab('facts')}
                className={`juice-btn rounded-xl border-2 border-[#4a2e1b] px-3 py-1 font-jua text-xs ${
                  tab === 'facts' ? 'bg-[#f3d16b] text-[#4a2e1b]' : 'bg-[#fcf4e4]'
                }`}
              >
                학급 검증 지리 팩트 DB ({geoFacts.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('stock')}
                className={`juice-btn rounded-xl border-2 border-[#4a2e1b] px-3 py-1 font-jua text-xs ${
                  tab === 'stock' ? 'bg-[#b8d8a0] text-[#4a2e1b]' : 'bg-[#fcf4e4]'
                }`}
              >
                에코 발주 · 신선재고
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3 py-1 font-jua text-xs"
          >
            수첩 덮기 ✕
          </button>
        </div>

        {/* 탭 1: AI 셰프 코치 정답 비누출 3단계 비계 */}
        {tab === 'coach' && (
          <div className="mt-4 grid flex-1 grid-cols-12 gap-4 overflow-hidden">
            <div className="kraft-surface col-span-4 flex flex-col items-center justify-between rounded-2xl border-2 border-[#4a2e1b] p-4 text-center">
              <div>
                <span className="rounded-md border border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-0.5 font-jua text-xs">
                  정답 재료 비누출 가드레일
                </span>
                <h4 className="mt-2 font-jua text-base text-[#4a2e1b]">서윤 멘토 헤드셰프</h4>
                <p className="mt-1 text-xs text-[#6e472b]">
                  코치는 정답 레시피나 규칙 블록을 대신 짜 주지 않고, 스스로 스케일을 좁혀 가도록 3단계 질문만 던집니다.
                </p>
              </div>
              <CutoutImage
                src="/assets/coach-chef-seo.webp"
                alt="멘토 헤드셰프 서윤"
                className="max-h-56 w-auto object-contain drop-shadow-[0_4px_0_rgba(74,46,27,0.18)]"
              />
            </div>

            <div className="col-span-8 flex flex-col justify-between space-y-3">
              {[
                { idx: 1, text: coach.step1Clue },
                { idx: 2, text: coach.step2Scale },
                { idx: 3, text: coach.step3QuestionPrompt },
              ].map((item) => {
                const highlighted = coach.activeHighlightStep === item.idx;
                return (
                  <div
                    key={item.idx}
                    className={`rounded-2xl border-2 p-4 transition-all ${
                      highlighted
                        ? 'border-[#4a2e1b] bg-[#fff7e2] shadow-[0_3px_0_#4a2e1b]'
                        : 'border-[#4a2e1b]/35 bg-[#f7ebd2]/65'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-jua text-xs text-[#b54926]">
                        비계 스텝 {item.idx} {highlighted ? '· 지금 확인해 보세요!' : ''}
                      </span>
                    </div>
                    <p className="font-gowun text-sm font-bold leading-relaxed text-[#4a2e1b]">{item.text}</p>
                  </div>
                );
              })}

              <div className="rounded-xl border-2 border-dashed border-[#4a2e1b]/40 bg-[#efe0c4] p-3 font-gaegu text-base font-bold text-[#5e3a20]">
                핵심 테제: “여권의 국적 칸만 보고 내민 한 접시가 누군가에겐 못 먹는 음식, 남은 재료는 쓰레기가 된다. 고정관념은 지리적 스케일을 잘못 잡은 버그다.”
              </div>
            </div>
          </div>
        )}

        {/* 탭 2: 학급 공용 검증 지리 팩트 DB + 3차시 추가 팩트 작성(출처 2개 필수 & 과잉일반화 플래그) */}
        {tab === 'facts' && (
          <div className="mt-3 grid flex-1 grid-cols-12 gap-4 overflow-hidden">
            <div className="cozy-scroll col-span-7 space-y-2.5 overflow-y-auto pr-1">
              <div className="font-jua text-xs text-[#754422]">
                서빙할 요리의 근거가 되는 지리 팩트 카드 1장을 선택해 연결하세요 (승인된 카드만 판정 반영)
              </div>
              {geoFacts.map((fact) => {
                const isSelected = selectedFactCardId === fact.id;
                const isApproved = fact.status === 'approved';
                return (
                  <div
                    key={fact.id}
                    onClick={() => {
                      if (isApproved) setSelectedFactCardId(fact.id);
                    }}
                    className={`cursor-pointer rounded-xl border-2 p-3 transition-all ${
                      isSelected
                        ? 'border-[#4a2e1b] bg-[#fff4d4] shadow-[0_3px_0_#4a2e1b]'
                        : 'border-[#4a2e1b]/35 bg-[#fcf4e4] hover:bg-[#f9ecd2]'
                    } ${!isApproved ? 'opacity-75' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-[#4a2e1b] px-2 py-0.5 font-jua text-[10px] text-[#fcf4e4]">
                          {fact.scale}
                        </span>
                        <span className="font-jua text-xs text-[#754422]">{fact.regionTag}</span>
                      </div>
                      <span
                        className={`rounded px-2 py-0.5 font-jua text-[10px] ${
                          isApproved
                            ? isSelected
                              ? 'bg-[#5e8c52] text-white'
                              : 'bg-[#dcead5] text-[#2f5327]'
                            : 'bg-[#f8d0c8] text-[#8c2d19]'
                        }`}
                      >
                        {isApproved ? (isSelected ? '✓ 현재 서빙 근거 연결됨' : '검증 승인됨') : '플래그 보류(판정 잠금)'}
                      </span>
                    </div>
                    <h5 className="mt-1 font-jua text-sm text-[#4a2e1b]">{fact.title}</h5>
                    <p className="mt-1 text-xs leading-relaxed text-[#5c3b23]">{fact.summary}</p>
                    <div className="mt-1.5 text-[11px] text-[#754422]">
                      출처: ① {fact.sources[0]} · ② {fact.sources[1]}
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleAddFact}
              className="kraft-surface col-span-5 flex flex-col justify-between rounded-2xl border-2 border-[#4a2e1b] p-3.5"
            >
              <div className="space-y-2">
                <h4 className="font-jua text-sm text-[#4a2e1b]">
                  3차시 모둠 추가 지리 팩트 등록 (출처 2개 필수)
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={scale}
                    onChange={(e) => setScale(e.target.value as GeoFactCard['scale'])}
                    className="rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2 py-1 font-jua text-xs"
                  >
                    <option value="지역">지역 스케일</option>
                    <option value="이주·개인">이주·개인 스케일</option>
                    <option value="국가·제도">국가·제도 스케일</option>
                    <option value="환경·조리">환경·조리 스케일</option>
                  </select>
                  <input
                    type="text"
                    value={regionTag}
                    onChange={(e) => setRegionTag(e.target.value)}
                    placeholder="권역명 (예: 케랄라 코치)"
                    className="rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2 py-1 text-xs"
                  />
                </div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="팩트 제목"
                  className="w-full rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-1 text-xs"
                />
                <textarea
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="기후·종교·이주 요인 요약 ('모든/항상/무조건' 등 과잉일반화 입력 시 1차 자동 플래그!)"
                  className="w-full rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] p-2 text-xs"
                />
                <input
                  type="text"
                  value={source1}
                  onChange={(e) => setSource1(e.target.value)}
                  placeholder="필수 신뢰 출처 ① (예: 주정부 관광청 아카이브)"
                  className="w-full rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-1 text-xs"
                />
                <input
                  type="text"
                  value={source2}
                  onChange={(e) => setSource2(e.target.value)}
                  placeholder="필수 신뢰 출처 ② (예: 세계식문화사전)"
                  className="w-full rounded-lg border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-1 text-xs"
                />
                {formFeedback && (
                  <p className="rounded-lg border border-[#4a2e1b]/40 bg-[#fcf4e4] p-2 text-[11px] font-bold text-[#8c2d19]">
                    {formFeedback}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="juice-btn mt-2 w-full rounded-xl border-2 border-[#4a2e1b] bg-[#d96b43] py-1.5 font-jua text-xs text-[#fcf4e4] shadow-[0_2.5px_0_#4a2e1b]"
              >
                팩트 검증 요청 및 DB 등록
              </button>
            </form>
          </div>
        )}

        {/* 탭 3: 에코 매니저 발주 프리셋 & 마감 폐기 안내 */}
        {tab === 'stock' && (
          <div className="mt-4 grid flex-1 grid-cols-12 gap-4 overflow-hidden">
            <div className="col-span-6 space-y-2.5">
              <div className="font-jua text-sm text-[#4a2e1b]">일일 신선 식재료 발주 프리셋 선택 (④ 에코 매니저)</div>
              {STOCK_PRESETS.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectStockPreset(preset.id)}
                    className={`juice-btn w-full rounded-2xl border-2 p-3.5 text-left ${
                      active
                        ? 'border-[#4a2e1b] bg-[#e5f1dc] shadow-[0_3px_0_#4a2e1b]'
                        : 'border-[#4a2e1b]/35 bg-[#fcf4e4]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-jua text-sm text-[#4a2e1b]">{preset.name}</span>
                      {active && (
                        <span className="rounded bg-[#5e8c52] px-2 py-0.5 font-jua text-[10px] text-white">
                          적용 중
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs font-bold text-[#5c3b23]">{preset.subtitle}</div>
                    <div className="mt-1 text-[11px] text-[#3f6836]">{preset.ecoNote}</div>
                  </button>
                );
              })}
            </div>

            <div className="kraft-surface col-span-6 flex flex-col justify-between rounded-2xl border-2 border-[#4a2e1b] p-4">
              <div>
                <h4 className="font-jua text-sm text-[#4a2e1b]">현재 주방 바트 잔여 신선재고</h4>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {INGREDIENTS.map((ing) => (
                    <div
                      key={ing.id}
                      className="flex items-center justify-between rounded-xl border-2 border-[#4a2e1b]/40 bg-[#fcf4e4] px-3 py-2"
                    >
                      <div>
                        <div className="font-jua text-xs text-[#4a2e1b]">{ing.shortName}</div>
                        <div className="text-[10px] text-[#754422]">
                          {ing.isSharedLocalBase ? '로컬 공통 베이스' : '특수 재고(폐기주의)'}
                        </div>
                      </div>
                      <span className="font-jua text-base text-[#b54926]">{currentStock[ing.id] ?? 0}개</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#4a2e1b]/40 bg-[#fcf4e4]/90 p-3 text-xs leading-relaxed text-[#5c3b23]">
                <strong>교육적 단순화 안내 (SDG 12.3):</strong> 실제 국제선 기내 잔반 전량 검역·소각 원칙과 공항 다품종 소량 재고 딜레마를 체험하기 위해, 수업에서는 <em>‘당일 미사용 신선 식재료 마감 폐기’</em> 모델로 정산합니다.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
