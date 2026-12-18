import React, { useState } from 'react';
import { ROLE_DEFINITIONS } from '../../data/seedData';
import {
  getStoredGroqKey,
  hasEnvGroqKey,
  setStoredGroqKey,
  verifyGroqKeyConnection,
} from '../../engine/llmClient';
import { useGameStore } from '../../store/gameStore';
import type { StudentRoleId } from '../../types/game';

const PERIOD_TABS: { period: 1 | 2 | 3 | 4 | 5 | 6; label: string; subject: '지리' | '정보' }[] = [
  { period: 1, label: '1·가설', subject: '지리' },
  { period: 2, label: '2·역추적', subject: '정보' },
  { period: 3, label: '3·첫영업', subject: '지리' },
  { period: 4, label: '4·AI설계', subject: '정보' },
  { period: 5, label: '5·바운티', subject: '정보' },
  { period: 6, label: '6·해결안', subject: '지리' },
];

export const TopGameHud: React.FC = () => {
  const {
    activeScene,
    setActiveScene,
    currentPeriod,
    setCurrentPeriod,
    activeRole,
    setActiveRole,
    activeGuest,
    guests,
    selectGuest,
    remainingTokens,
    servingHistory,
    soundMuted,
    toggleSoundMuted,
    forceOfflineMode,
    setForceOfflineMode,
    setTeacherBinderOpen,
    setPeriod4TimeoutOpen,
    setNpcCreatorOpen,
    setClosingModalOpen,
    courseModuleMode,
    freeDemoUnlockAll,
    setFreeDemoUnlockAll,
    hypothesisType,
    period1Confirmed,
    period2Worksheet,
    teacherFlags,
    resetDemoInOneSecond,
  } = useGameStore();

  const [apiPopoverOpen, setApiPopoverOpen] = useState(false);
  const [keyInput, setKeyInput] = useState(() =>
    typeof window !== 'undefined' ? window.sessionStorage.getItem('wk_groq_api_key') ?? '' : ''
  );
  const [keyTestMsg, setKeyTestMsg] = useState<string | null>(null);
  const [testingKey, setTestingKey] = useState(false);

  const latestEval = servingHistory[0];
  const inclusionVal = latestEval ? latestEval.inclusionScore : 72;
  const wasteVal = latestEval ? latestEval.wasteReductionScore : 84;
  const geoVal = latestEval ? latestEval.geoEvidenceScore : 75;

  const pendingFlagsCount = teacherFlags.filter((f) => f.status === 'pending' || f.status === 'held_for_ethics').length;
  const hasApiKey = Boolean(getStoredGroqKey());
  const envKeyLoaded = hasEnvGroqKey();

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    setStoredGroqKey(keyInput);
    setForceOfflineMode(false);
    setApiPopoverOpen(false);
  };

  const showGuestSwitcher =
    freeDemoUnlockAll || currentPeriod === 3 || currentPeriod === 4 || currentPeriod === 5;
  const showNpcDesignBtn =
    (freeDemoUnlockAll || currentPeriod === 4 || currentPeriod === 5) &&
    courseModuleMode !== 'geo-only' &&
    courseModuleMode !== 'compact-3p';
  const showKitchenToggle =
    freeDemoUnlockAll || (currentPeriod >= 3 && currentPeriod <= 5);
  const showClosingBtn =
    freeDemoUnlockAll || currentPeriod === 3 || currentPeriod === 5 || currentPeriod === 6;

  return (
    <header className="relative z-40 flex h-[66px] w-full shrink-0 items-center justify-between gap-2 whitespace-nowrap border-b-[3.5px] border-[#4a2e1b] bg-[#f5e3c3] px-3 shadow-[0_3px_0_rgba(74,46,27,0.22)]">
      {/* 좌측: 1~6차시 직관 탭 + 자유모드 토글 + 역할 코드 */}
      <div className="flex shrink-0 items-center gap-1.5">
        <div className="flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-1 shadow-[0_2px_0_#4a2e1b]">
          {PERIOD_TABS.map((item) => {
            const active = currentPeriod === item.period;
            return (
              <button
                key={item.period}
                type="button"
                onClick={() => setCurrentPeriod(item.period)}
                title={`${item.period}차시 (${item.subject} 교사)`}
                className={`juice-btn shrink-0 whitespace-nowrap rounded-lg px-2 py-1 font-jua text-xs transition-all ${
                  active
                    ? item.subject === '지리'
                      ? 'border border-[#4a2e1b] bg-[#5e8c52] text-[#fcf4e4] shadow-[0_1.5px_0_#4a2e1b]'
                      : 'border border-[#4a2e1b] bg-[#3c688c] text-[#fcf4e4] shadow-[0_1.5px_0_#4a2e1b]'
                    : 'text-[#5c3b23] hover:bg-[#ebd7b5]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setFreeDemoUnlockAll(!freeDemoUnlockAll)}
            title="시연용 전체 소품·화면 잠금 해제 토글"
            className={`juice-btn ml-0.5 shrink-0 whitespace-nowrap rounded-lg border px-2 py-1 font-jua text-[11px] transition-colors ${
              freeDemoUnlockAll
                ? 'border-[#4a2e1b] bg-[#f7d479] text-[#4a2e1b]'
                : 'border-[#4a2e1b]/35 bg-[#f4ead5] text-[#754422]'
            }`}
          >
            {freeDemoUnlockAll ? '전체열기 ON' : '전체열기'}
          </button>
        </div>

        <select
          aria-label="4역할 순환 코드"
          value={activeRole}
          onChange={(e) => setActiveRole(e.target.value as StudentRoleId)}
          className="rounded-xl border-2 border-[#4a2e1b] bg-[#e8f0dc] px-2 py-1 font-jua text-xs text-[#35532d] shadow-[0_2px_0_#4a2e1b] focus:outline-none"
          title={`${ROLE_DEFINITIONS[activeRole].codeSuffix} · ${ROLE_DEFINITIONS[activeRole].duty}`}
        >
          {(['Gate', 'Geo', 'Chef', 'Eco'] as const).map((r) => (
            <option key={r} value={r}>
              {r} 역할
            </option>
          ))}
        </select>

        {/* 실습기(3~5차시) 또는 자유모드에서만 손님 전환 탭 표시 */}
        {showGuestSwitcher && (
          <div className="flex items-center gap-1 rounded-xl border-2 border-[#4a2e1b] bg-[#ebd2ad] p-0.5 shadow-[0_2px_0_#4a2e1b]">
            {guests.map((g) => {
              const isSelected = g.id === activeGuest.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => selectGuest(g.id)}
                  className={`juice-btn rounded-lg px-2 py-1 font-jua text-xs transition-colors ${
                    isSelected
                      ? 'border border-[#4a2e1b] bg-[#d96b43] text-[#fcf4e4]'
                      : 'text-[#4a2e1b] hover:bg-[#fcf4e4]/60'
                  }`}
                >
                  {g.nameKo.split(' ')[0]}
                </button>
              );
            })}
            {showNpcDesignBtn && (
              <button
                type="button"
                onClick={() => setNpcCreatorOpen(true)}
                className="juice-btn rounded-lg bg-[#fff4d6] px-2 py-1 font-jua text-xs text-[#754422] hover:bg-white"
              >
                +설계
              </button>
            )}
          </div>
        )}
      </div>

      {/* 중앙: 준비기(1~2차시)는 탐구 상태 배지, 영업·결산기(3~6차시)는 3대 지수 칩 */}
      {!freeDemoUnlockAll && currentPeriod === 1 ? (
        <div className="flex items-center gap-2 rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3 py-1 font-jua text-xs text-[#4a2e1b] shadow-[0_2px_0_#4a2e1b]">
          <span className="text-[#5e8c52]">준비기 1차시</span>
          <span className="text-[#4a2e1b]/30">·</span>
          <span>가설 {hypothesisType} {period1Confirmed ? '✓ 확정됨' : '설정 전'}</span>
        </div>
      ) : !freeDemoUnlockAll && currentPeriod === 2 ? (
        <div className="flex items-center gap-2 rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3 py-1 font-jua text-xs text-[#4a2e1b] shadow-[0_2px_0_#4a2e1b]">
          <span className="text-[#3c688c]">준비기 2차시</span>
          <span className="text-[#4a2e1b]/30">·</span>
          <span>
            아담 역추적 {period2Worksheet?.passed ? '✓ 통과' : '실습 대기'} · 토큰 {remainingTokens}/5
          </span>
        </div>
      ) : (
        <div
          className="flex items-center gap-1.5 rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-1 shadow-[0_2px_0_#4a2e1b]"
          title="성적 미반영 학습 피드백 지표"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <span className="font-jua text-[#b54926]">포용 {inclusionVal}</span>
            <span className="text-[#4a2e1b]/30">·</span>
            <span className="font-jua text-[#3f7542]">친환경 {wasteVal}</span>
            <span className="text-[#4a2e1b]/30">·</span>
            <span className="font-jua text-[#3c688c]">근거 {geoVal}</span>
            <span className="text-[#4a2e1b]/30">·</span>
            <span className="font-jua text-[#754422]">토큰 {remainingTokens}/5</span>
          </div>
        </div>
      )}

      {/* 우측: 차시별 활성 컨트롤 버튼들 */}
      <div className="flex items-center gap-1.5">
        {showKitchenToggle && (
          <button
            type="button"
            onClick={() => setActiveScene(activeScene === 'counter' ? 'kitchen' : 'counter')}
            className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#e6a93e] px-2.5 py-1 font-jua text-xs text-[#4a2e1b] shadow-[0_2.5px_0_#4a2e1b]"
          >
            {activeScene === 'counter' ? '주방 →' : '← 카운터'}
          </button>
        )}

        {showClosingBtn && (
          <button
            type="button"
            onClick={() => setClosingModalOpen(true)}
            className={`juice-btn rounded-xl border-2 border-[#4a2e1b] px-2.5 py-1 font-jua text-xs text-[#fcf4e4] shadow-[0_2.5px_0_#4a2e1b] ${
              currentPeriod === 6 ? 'bg-[#3f7542]' : 'bg-[#d96b43]'
            }`}
          >
            마감
          </button>
        )}

        <div className="relative">
          <button
            type="button"
            onClick={() => setApiPopoverOpen((v) => !v)}
            className={`juice-btn rounded-xl border-2 border-[#4a2e1b] px-2.5 py-1 font-jua text-xs shadow-[0_2.5px_0_#4a2e1b] ${
              !forceOfflineMode && hasApiKey
                ? 'bg-[#cfe0b4] text-[#2c4a24]'
                : 'bg-[#fcf4e4] text-[#6e472b]'
            }`}
          >
            {!forceOfflineMode && hasApiKey ? 'Groq ZDR 연결됨' : '오프라인 폴백'}
          </button>

          {apiPopoverOpen && (
            <form
              onSubmit={handleSaveKey}
              className="paper-surface ink-border absolute right-0 top-11 z-50 w-72 rounded-2xl p-3 text-left"
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-jua text-xs text-[#4a2e1b]">
                  Groq ZDR 키 설정 {envKeyLoaded ? '(.env.local 감지됨)' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setApiPopoverOpen(false)}
                  className="font-jua text-xs text-[#754422]"
                >
                  ✕
                </button>
              </div>
              <input
                type="password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder={
                  envKeyLoaded ? '.env.local 키 사용 중 (직접 입력 시 덮어씀)' : 'gsk_... 키 붙여넣기'
                }
                className="mb-2 w-full rounded-lg border-2 border-[#4a2e1b] bg-white px-2.5 py-1 text-xs focus:outline-none"
              />
              {keyTestMsg && (
                <div className="mb-2 rounded-lg border border-[#4a2e1b]/30 bg-[#f6ead3] px-2 py-1 text-[11px] font-bold text-[#4a2e1b]">
                  {keyTestMsg}
                </div>
              )}
              <div className="flex items-center justify-between gap-1.5">
                <label className="flex items-center gap-1 text-[11px] font-bold text-[#4a2e1b]">
                  <input
                    type="checkbox"
                    checked={forceOfflineMode}
                    onChange={(e) => setForceOfflineMode(e.target.checked)}
                  />
                  오프라인
                </label>
                <div className="flex gap-1">
                  <button
                    type="button"
                    disabled={testingKey}
                    onClick={async () => {
                      setTestingKey(true);
                      const result = await verifyGroqKeyConnection(keyInput);
                      setTestingKey(false);
                      setKeyTestMsg(result.message);
                      if (result.ok) {
                        if (keyInput.trim()) {
                          setStoredGroqKey(keyInput);
                        }
                        setForceOfflineMode(false);
                      }
                    }}
                    className="juice-btn rounded-lg border-2 border-[#4a2e1b] bg-[#f7d479] px-2 py-1 font-jua text-xs text-[#4a2e1b]"
                  >
                    {testingKey ? '...' : '연결 테스트'}
                  </button>
                  <button
                    type="submit"
                    className="juice-btn rounded-lg border-2 border-[#4a2e1b] bg-[#5e8c52] px-2.5 py-1 font-jua text-xs text-[#fcf4e4]"
                  >
                    저장
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        <button
          type="button"
          onClick={toggleSoundMuted}
          aria-label="효과음 켜기/끄기"
          className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2 py-1 font-jua text-xs text-[#4a2e1b] shadow-[0_2.5px_0_#4a2e1b]"
        >
          {soundMuted ? '음소거' : '소리'}
        </button>

        <button
          type="button"
          onClick={resetDemoInOneSecond}
          className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#f4c7ab] px-2 py-1 font-jua text-xs text-[#692711] shadow-[0_2.5px_0_#4a2e1b]"
        >
          리셋
        </button>

        <button
          type="button"
          onClick={() => setPeriod4TimeoutOpen(true)}
          className="juice-btn inline-block rounded-xl border-2 border-[#4a2e1b] bg-[#2f4739] px-2 py-1 font-jua text-xs text-[#fcf4e4] shadow-[0_2.5px_0_#4a2e1b]"
        >
          ⏸
        </button>

        <button
          type="button"
          onClick={() => setTeacherBinderOpen(true)}
          className="juice-btn relative rounded-xl border-2 border-[#4a2e1b] bg-[#6e472b] px-2.5 py-1 font-jua text-xs text-[#fcf4e4] shadow-[0_2.5px_0_#4a2e1b]"
        >
          교사
          {pendingFlagsCount > 0 && (
            <span className="ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full border border-[#4a2e1b] bg-[#d94336] px-1 font-jua text-[10px] text-white">
              {pendingFlagsCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
