import React from 'react';
import { TopGameHud } from './components/common/TopGameHud';
import { CounterScene } from './components/counter/CounterScene';
import { DesignDashboard } from './components/dashboard/DesignDashboard';
import { KitchenScene } from './components/kitchen/KitchenScene';
import { Period4TimeoutModal } from './components/teacher/Period4TimeoutModal';
import { TeacherDashboardView } from './components/teacher/TeacherDashboardView';
import { GameStoreProvider, useGameStore } from './store/gameStore';

const AppShellInner: React.FC = () => {
  const { activeMainTab, activeScene } = useGameStore();

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-slate-50">
      {/* SVG 손그림 갈색 잉크 필터 (라운지 게임 전용) */}
      <svg width="0" height="0" className="pointer-events-none absolute">
        <defs>
          <filter id="hand-drawn-ink" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* 상단 슬림 내비게이션 바: [라운지 게임 | 설계 대시보드 | 교사 대시보드] */}
      <TopGameHud />

      {/* 메인 콘텐츠 영역 */}
      {activeMainTab === 'game' ? (
        <main className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#26170e] p-3">
          <div className="paper-surface relative flex aspect-[16/10] max-h-full w-full max-w-[1400px] flex-col overflow-hidden rounded-[26px] border-[4px] border-[#4a2e1b] shadow-[0_16px_40px_rgba(0,0,0,0.55)]">
            <div
              className="pointer-events-none absolute inset-0 z-30 opacity-[0.05]"
              style={{
                backgroundImage:
                  'repeating-radial-gradient(circle at 17% 32%, #4a2e1b 0, transparent 1.5px), repeating-radial-gradient(circle at 82% 68%, #754422 0, transparent 1.5px)',
                backgroundSize: '24px 24px',
              }}
            />

            <div className="relative flex-1 overflow-hidden">
              <div
                className="flex h-full w-[200%] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: activeScene === 'counter' ? 'translateX(0%)' : 'translateX(-50%)',
                }}
              >
                <div className="h-full w-1/2 shrink-0">
                  <CounterScene />
                </div>
                <div className="h-full w-1/2 shrink-0">
                  <KitchenScene />
                </div>
              </div>
            </div>
          </div>
        </main>
      ) : activeMainTab === 'design' ? (
        <main className="flex-1 overflow-hidden">
          <DesignDashboard />
        </main>
      ) : (
        <main className="flex-1 overflow-hidden">
          <TeacherDashboardView />
        </main>
      )}

      <Period4TimeoutModal />
    </div>
  );
};

export const App: React.FC = () => (
  <GameStoreProvider>
    <AppShellInner />
  </GameStoreProvider>
);

export default App;
