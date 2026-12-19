import React from 'react';
import { TopGameHud } from './components/common/TopGameHud';
import { CounterScene } from './components/counter/CounterScene';
import { DesignDashboard } from './components/dashboard/DesignDashboard';
import { DemoShowcaseView } from './components/demo/DemoShowcaseView';
import { KitchenScene } from './components/kitchen/KitchenScene';
import { Period4TimeoutModal } from './components/teacher/Period4TimeoutModal';
import { TeacherDashboardView } from './components/teacher/TeacherDashboardView';
import { GameStoreProvider, useGameStore } from './store/gameStore';

const AppShellInner: React.FC = () => {
  const { activeMainTab, activeScene } = useGameStore();

  return (
    <main className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-[#26170e] p-2.5 sm:p-4">
      {/* SVG 손그림 갈색 잉크 필터 */}
      <svg width="0" height="0" className="pointer-events-none absolute">
        <defs>
          <filter id="hand-drawn-ink" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* 게임·설계·교사 뷰를 하나로 감싸는 다크 우드 액자형 16:10 코지 프레임 */}
      <div className="paper-surface relative flex aspect-[16/10] max-h-full w-full max-w-[1440px] flex-col overflow-hidden rounded-[26px] border-[4px] border-[#4a2e1b] shadow-[0_16px_40px_rgba(0,0,0,0.55)]">
        {/* 은은한 수채화 종이 질감 오버레이 */}
        <div
          className="pointer-events-none absolute inset-0 z-30 opacity-[0.045]"
          style={{
            backgroundImage:
              'repeating-radial-gradient(circle at 17% 32%, #4a2e1b 0, transparent 1.5px), repeating-radial-gradient(circle at 82% 68%, #754422 0, transparent 1.5px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* 상단 코지 통합 내비게이션 바 */}
        <TopGameHud />

        {/* 메인 콘텐츠 영역 */}
        <div className="relative flex-1 overflow-hidden">
          {activeMainTab === 'demo' ? (
            <DemoShowcaseView />
          ) : activeMainTab === 'game' ? (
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
          ) : activeMainTab === 'design' ? (
            <DesignDashboard />
          ) : (
            <TeacherDashboardView />
          )}
        </div>

        <Period4TimeoutModal />
      </div>
    </main>
  );
};

export const App: React.FC = () => (
  <GameStoreProvider>
    <AppShellInner />
  </GameStoreProvider>
);

export default App;
