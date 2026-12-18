import React, { useState } from 'react';
import { ROLE_DEFINITIONS } from '../../data/seedData';
import {
  getStoredGroqKey,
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
  const [keyInput, setKeyInput] = useState(() =>
    typeof window !== 'undefined' ? window.sessionStorage.getItem('wk_groq_api_key') ?? '' : ''
  );
  const [keyTestMsg, setKeyTestMsg] = useState<string | null>(null);
  const [testingKey, setTestingKey] = useState(false);

  const pendingFlagsCount = teacherFlags.filter(
    (f) => f.status === 'pending' || f.status === 'held_for_ethics'
  ).length;
  const hasApiKey = Boolean(getStoredGroqKey());
  const envKeyLoaded = hasEnvGroqKey();

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    setStoredGroqKey(keyInput);
    setForceOfflineMode(false);
    setApiPopoverOpen(false);
  };

  const mainTabs: { id: MainAppTab; label: string; badge?: number }[] = [
    { id: 'game', label: '라운지 게임' },
    { id: 'design', label: '설계 대시보드' },
    { id: 'teacher', label: '교사 대시보드', badge: pendingFlagsCount },
  ];

  return (
    <header className="font-clean-ui relative z-50 flex h-14 w-full shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 text-slate-800">
      {/* 좌측: 브랜드 + 3대 메인 뷰 탭 */}
      <div className="flex shrink-0 items-center gap-4">
        <span className="text-sm font-extrabold tracking-tight text-slate-900">World Kitchen</span>

        <div className="flex items-center rounded-xl bg-slate-100 p-1">
          {mainTabs.map((t) => {
            const active = activeMainTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveMainTab(t.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>{t.label}</span>
                {typeof t.badge === 'number' && t.badge > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 중앙: 1~6차시 빠른 전환 + 역할 선택 */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
          {PERIOD_TABS.map((p) => {
            const active = currentPeriod === p.period;
            return (
              <button
                key={p.period}
                type="button"
                onClick={() => setCurrentPeriod(p.period)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70'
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
          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
        >
          {(['Gate', 'Geo', 'Chef', 'Eco'] as const).map((r) => (
            <option key={r} value={r}>
              {r} 역할
            </option>
          ))}
        </select>
      </div>

      {/* 우측: Groq 상태 · 사운드 · 리셋 */}
      <div className="flex shrink-0 items-center gap-2">
        <div className="relative">
          <button
            type="button"
            onClick={() => setApiPopoverOpen((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                !forceOfflineMode && hasApiKey ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            <span>{!forceOfflineMode && hasApiKey ? 'Groq ZDR 연결됨' : '오프라인 폴백'}</span>
          </button>

          {apiPopoverOpen && (
            <form
              onSubmit={handleSaveKey}
              className="absolute top-11 right-0 z-50 w-72 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-lg"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Groq ZDR 설정 {envKeyLoaded ? '(.env.local 활성)' : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setApiPopoverOpen(false)}
                  className="text-xs text-slate-400 hover:text-slate-700"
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
                className="mb-2 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
              />
              {keyTestMsg && (
                <div className="mb-2 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium text-slate-700">
                  {keyTestMsg}
                </div>
              )}
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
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
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {testingKey ? '...' : '테스트'}
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800"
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
          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          {soundMuted ? '음소거' : '소리 ON'}
        </button>

        <button
          type="button"
          onClick={resetDemoInOneSecond}
          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          초기화
        </button>
      </div>
    </header>
  );
};
