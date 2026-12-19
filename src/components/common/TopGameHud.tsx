import React, { useEffect, useState } from 'react';
import { ROLE_DEFINITIONS } from '../../data/seedData';
import {
  GROQ_KEY_CHANGED_EVENT,
  buildPagesMagicLink,
  clearStoredGroqKey,
  getBrowserStoredGroqKey,
  getStoredGroqKey,
  hasBrowserStoredGroqKey,
  hasEnvGroqKey,
  setStoredGroqKey,
  verifyGroqKeyConnection,
} from '../../engine/llmClient';
import { useGameStore, type MainAppTab } from '../../store/gameStore';
import type { StudentRoleId } from '../../types/game';

const PERIOD_TABS: { period: 1 | 2 | 3 | 4 | 5 | 6; label: string }[] = [
  { period: 1, label: '1·가설' },
  { period: 2, label: '2·역추적' },
  { period: 3, label: '3·첫영업' },
  { period: 4, label: '4·AI설계' },
  { period: 5, label: '5·바운티' },
  { period: 6, label: '6·결산' },
];

export const TopGameHud: React.FC = () => {
  const {
    activeMainTab,
    setActiveMainTab,
    demoStep,
    setDemoStep,
    currentPeriod,
    setCurrentPeriod,
    activeRole,
    setActiveRole,
    soundMuted,
    toggleSoundMuted,
    forceOfflineMode,
    setForceOfflineMode,
    teacherFlags,
    resetDemoInOneSecond,
  } = useGameStore();

  const [apiPopoverOpen, setApiPopoverOpen] = useState(false);
  const [keyInput, setKeyInput] = useState(() => getBrowserStoredGroqKey());
  const [, setKeyRefreshTick] = useState(0);
  const [keyTestMsg, setKeyTestMsg] = useState<string | null>(null);
  const [testingKey, setTestingKey] = useState(false);

  useEffect(() => {
    const syncStoredKey = () => {
      setKeyInput(getBrowserStoredGroqKey());
      setKeyRefreshTick((n) => n + 1);
    };
    window.addEventListener(GROQ_KEY_CHANGED_EVENT, syncStoredKey);
    return () => window.removeEventListener(GROQ_KEY_CHANGED_EVENT, syncStoredKey);
  }, []);

  const pendingFlagsCount = teacherFlags.filter(
    (f) => f.status === 'pending' || f.status === 'held_for_ethics'
  ).length;
  const activeGroqKey = getStoredGroqKey();
  const hasApiKey = Boolean(activeGroqKey);
  const browserKeySaved = hasBrowserStoredGroqKey();
  const envKeyLoaded = hasEnvGroqKey();

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    setStoredGroqKey(keyInput);
    setForceOfflineMode(false);
    setApiPopoverOpen(false);
  };

  const handleCopyPagesMagicLink = async () => {
    const magicLink = buildPagesMagicLink(keyInput);
    if (!magicLink) {
      setKeyTestMsg('먼저 Groq API 키를 입력해 주세요.');
      return;
    }
    try {
      await navigator.clipboard.writeText(magicLink);
      setKeyTestMsg('Pages 자동등록 링크 복사 완료! 접속 즉시 저장 후 주소창에서 숨겨집니다.');
    } catch {
      const temp = document.createElement('textarea');
      temp.value = magicLink;
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
      setKeyTestMsg('Pages 자동등록 링크 복사 완료! 접속 즉시 저장 후 주소창에서 숨겨집니다.');
    }
  };

  const handleClearSavedKey = () => {
    clearStoredGroqKey();
    setKeyInput('');
    setKeyTestMsg('브라우저(localStorage·sessionStorage)에 저장된 키를 삭제했습니다.');
  };

  const mainTabs: { id: MainAppTab; label: string; activeBg: string; badge?: number }[] = [
    { id: 'demo', label: '시연 모드', activeBg: 'bg-[#f7d479] text-[#4a2e1b]' },
    { id: 'game', label: '라운지 게임', activeBg: 'bg-[#d96b43] text-[#fcf4e4]' },
    { id: 'design', label: '설계 대시보드', activeBg: 'bg-[#5e8c52] text-[#fcf4e4]' },
    {
      id: 'teacher',
      label: '교사 대시보드',
      activeBg: 'bg-[#6e472b] text-[#fcf4e4]',
      badge: pendingFlagsCount,
    },
  ];

  return (
    <header className="relative z-40 flex h-[58px] w-full shrink-0 items-center justify-between gap-3 border-b-[3px] border-[#4a2e1b] bg-[#f4e2c1] px-4 text-[#4a2e1b] shadow-[0_2px_0_rgba(74,46,27,0.16)]">
      {/* 좌측: 브랜드 + 4대 메인 뷰 탭 */}
      <div className="flex shrink-0 items-center gap-3">
        <span className="font-jua text-base tracking-tight text-[#4a2e1b]">World Kitchen</span>

        <div className="flex items-center gap-1 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-1 shadow-[0_2px_0_#4a2e1b]">
          {mainTabs.map((t) => {
            const active = activeMainTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveMainTab(t.id)}
                className={`juice-btn flex items-center gap-1.5 rounded-xl px-3 py-1 font-jua text-xs whitespace-nowrap transition ${
                  active
                    ? `border border-[#4a2e1b] ${t.activeBg} shadow-[0_1.5px_0_#4a2e1b]`
                    : 'text-[#5c3b23] hover:bg-[#ebd7b5]'
                }`}
              >
                <span>{t.label}</span>
                {typeof t.badge === 'number' && t.badge > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full border border-[#4a2e1b] bg-[#d94336] px-1 font-jua text-[10px] text-white">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 중앙: 시연 모드일 때는 2단계 스텝 바 / 일반 모드일 때는 1~6차시 + 역할 */}
      {activeMainTab === 'demo' ? (
        <div className="flex shrink-0 items-center gap-1.5 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-1 shadow-[0_2px_0_#4a2e1b]">
          <button
            type="button"
            onClick={() => setDemoStep('design')}
            className={`juice-btn rounded-xl px-3 py-1 font-jua text-xs transition ${
              demoStep === 'design'
                ? 'border border-[#4a2e1b] bg-[#5e8c52] text-[#fcf4e4] shadow-[0_1.5px_0_#4a2e1b]'
                : 'text-[#5c3b23] hover:bg-[#ebd7b5]'
            }`}
          >
            ① 간단한 AI 설계
          </button>
          <span className="font-jua text-xs text-[#8a5d3b]">→</span>
          <button
            type="button"
            onClick={() => setDemoStep('play')}
            className={`juice-btn rounded-xl px-3 py-1 font-jua text-xs transition ${
              demoStep === 'play'
                ? 'border border-[#4a2e1b] bg-[#d96b43] text-[#fcf4e4] shadow-[0_1.5px_0_#4a2e1b]'
                : 'text-[#5c3b23] hover:bg-[#ebd7b5]'
            }`}
          >
            ② 게임 체험 (틀린 답 · 맞는 답)
          </button>
        </div>
      ) : (
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-1 shadow-[0_2px_0_#4a2e1b]">
            {PERIOD_TABS.map((p) => {
              const active = currentPeriod === p.period;
              return (
                <button
                  key={p.period}
                  type="button"
                  onClick={() => setCurrentPeriod(p.period)}
                  className={`juice-btn rounded-xl px-2.5 py-1 font-jua text-xs whitespace-nowrap transition ${
                    active
                      ? 'border border-[#4a2e1b] bg-[#f7d479] text-[#4a2e1b] shadow-[0_1.5px_0_#4a2e1b]'
                      : 'text-[#5c3b23] hover:bg-[#ebd7b5]'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <select
            aria-label="4역할 순환 코드"
            value={activeRole}
            onChange={(e) => setActiveRole(e.target.value as StudentRoleId)}
            title={ROLE_DEFINITIONS[activeRole].duty}
            className="rounded-xl border-2 border-[#4a2e1b] bg-[#e8f0dc] px-2.5 py-1 font-jua text-xs text-[#35532d] shadow-[0_2px_0_#4a2e1b] focus:outline-none"
          >
            {(['Gate', 'Geo', 'Chef', 'Eco'] as const).map((r) => (
              <option key={r} value={r}>
                {r} 역할
              </option>
            ))}
          </select>
        </div>
      )}

      {/* 우측: Groq 상태 · 사운드 · 리셋 */}
      <div className="flex shrink-0 items-center gap-1.5">
        <div className="relative">
          <button
            type="button"
            onClick={() => setApiPopoverOpen((v) => !v)}
            className={`juice-btn flex items-center gap-1.5 rounded-xl border-2 border-[#4a2e1b] px-3 py-1 font-jua text-xs shadow-[0_2px_0_#4a2e1b] ${
              !forceOfflineMode && hasApiKey
                ? 'bg-[#cfe0b4] text-[#2c4a24]'
                : 'bg-[#fcf4e4] text-[#6e472b]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full border border-[#4a2e1b]/50 ${
                !forceOfflineMode && hasApiKey ? 'bg-[#3f7542]' : 'bg-[#a68a6d]'
              }`}
            />
            <span>{!forceOfflineMode && hasApiKey ? 'Groq ZDR 연결됨' : '오프라인 폴백'}</span>
          </button>

          {apiPopoverOpen && (
            <form
              onSubmit={handleSaveKey}
              className="paper-surface ink-border absolute top-11 right-0 z-50 w-80 rounded-2xl p-3.5 text-left"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="font-jua text-xs text-[#4a2e1b]">
                  Groq ZDR 설정{' '}
                  {browserKeySaved
                    ? '(브라우저 저장됨)'
                    : envKeyLoaded
                      ? '(.env.local 활성)'
                      : ''}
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
                  envKeyLoaded
                    ? '.env.local 키 사용 중 (직접 입력 시 덮어씀)'
                    : '발급받은 Groq API 키 붙여넣기'
                }
                className="mb-2 w-full rounded-xl border-2 border-[#4a2e1b] bg-white px-2.5 py-1.5 text-xs focus:outline-none"
              />
              {keyTestMsg && (
                <div className="mb-2 rounded-xl border border-[#4a2e1b]/30 bg-[#f6ead3] px-2.5 py-1.5 text-[11px] font-bold text-[#4a2e1b]">
                  {keyTestMsg}
                </div>
              )}
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 font-jua text-xs text-[#4a2e1b]">
                  <input
                    type="checkbox"
                    checked={forceOfflineMode}
                    onChange={(e) => setForceOfflineMode(e.target.checked)}
                  />
                  오프라인 강제
                </label>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={testingKey}
                    onClick={async () => {
                      setTestingKey(true);
                      const result = await verifyGroqKeyConnection(keyInput);
                      setTestingKey(false);
                      setKeyTestMsg(result.message);
                      if (result.ok) {
                        if (keyInput.trim()) setStoredGroqKey(keyInput);
                        setForceOfflineMode(false);
                      }
                    }}
                    className="juice-btn rounded-lg border-2 border-[#4a2e1b] bg-[#f7d479] px-2.5 py-1 font-jua text-xs text-[#4a2e1b]"
                  >
                    {testingKey ? '...' : '테스트'}
                  </button>
                  <button
                    type="submit"
                    className="juice-btn rounded-lg border-2 border-[#4a2e1b] bg-[#5e8c52] px-2.5 py-1 font-jua text-xs text-[#fcf4e4]"
                  >
                    저장
                  </button>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-1.5 border-t border-dashed border-[#4a2e1b]/30 pt-2.5">
                <button
                  type="button"
                  disabled={!hasApiKey && !keyInput.trim()}
                  onClick={handleCopyPagesMagicLink}
                  className="juice-btn flex-1 rounded-lg border-2 border-[#4a2e1b] bg-[#e8f0dc] px-2.5 py-1.5 font-jua text-[11px] text-[#2c4a24] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Pages 자동등록 링크 복사
                </button>
                <button
                  type="button"
                  disabled={!browserKeySaved && !keyInput.trim()}
                  onClick={handleClearSavedKey}
                  className="juice-btn shrink-0 rounded-lg border-2 border-[#4a2e1b] bg-[#fde8e4] px-2.5 py-1.5 font-jua text-[11px] text-[#9b2c20] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  저장 키 삭제
                </button>
              </div>
            </form>
          )}
        </div>

        <button
          type="button"
          onClick={toggleSoundMuted}
          className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-2.5 py-1 font-jua text-xs text-[#4a2e1b] shadow-[0_2px_0_#4a2e1b]"
        >
          {soundMuted ? '음소거' : '소리 ON'}
        </button>

        <button
          type="button"
          onClick={resetDemoInOneSecond}
          className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#f4c7ab] px-2.5 py-1 font-jua text-xs text-[#692711] shadow-[0_2px_0_#4a2e1b]"
        >
          초기화
        </button>
      </div>
    </header>
  );
};
