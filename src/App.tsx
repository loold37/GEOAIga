import React from 'react';
import { TopGameHud } from './components/common/TopGameHud';
import { CounterScene } from './components/counter/CounterScene';
import { KitchenScene } from './components/kitchen/KitchenScene';
import { NpcCreatorModal } from './components/studio/NpcCreatorModal';
import { Period4TimeoutModal } from './components/teacher/Period4TimeoutModal';
import { TeacherClipboardModal } from './components/teacher/TeacherClipboardModal';
import { GameStoreProvider, useGameStore } from './store/gameStore';

const GameStageInner: React.FC = () => {
  const { activeScene } = useGameStore();

  return (
    <main className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-[#26170e] p-2 sm:p-4">
      {/* SVG 손그림 갈색 잉크 미세 흔들림 & 수채화 종이 그레인 필터 정의 (Anti-AI-Slop) */}
      <svg width="0" height="0" className="pointer-events-none absolute">
        <defs>
          <filter id="hand-drawn-ink" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* 16:10 고정 비율 무스크롤 코지 웹게임 스테이지 */}
      <div className="paper-surface relative flex aspect-[16/10] max-h-[95vh] w-full max-w-[1440px] flex-col overflow-hidden rounded-[26px] border-[4px] border-[#4a2e1b] shadow-[0_16px_40px_rgba(0,0,0,0.55)]">
        {/* 수채화 종이 그레인 오버레이 (6% 저투명도) */}
        <div
          className="pointer-events-none absolute inset-0 z-30 opacity-[0.055]"
          style={{
            backgroundImage:
              'repeating-radial-gradient(circle at 17% 32%, #4a2e1b 0, transparent 1.5px), repeating-radial-gradient(circle at 82% 68%, #754422 0, transparent 1.5px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* 상단 코지 게임 HUD */}
        <TopGameHud />

        {/* 가로 카메라 슬라이드 월드 (카운터 씬 ↔ 주방·스탬프 규칙북 씬) */}
        <div className="relative flex-1 overflow-hidden">
          <div
            className="flex h-full w-[200%] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: activeScene === 'counter' ? 'translateX(0%)' : 'translateX(-50%)',
            }}
          >
            {/* 좌측 패널 (0%): 화면 1 — 환승 라운지 카운터 손님 맞이 & 인터뷰 씬 */}
            <div className="h-full w-1/2 shrink-0">
              <CounterScene />
            </div>

            {/* 우측 패널 (-50%): 화면 2 — 주방 6구 바트 조리대 & 크래프트 스탬프 규칙북 */}
            <div className="h-full w-1/2 shrink-0">
              <KitchenScene />
            </div>
          </div>
        </div>

        {/* 모달들: AI 손님 설계 수첩 + 교사용 클립보드 + 4차시 타임아웃 */}
        <NpcCreatorModal />
        <TeacherClipboardModal />
        <Period4TimeoutModal />
      </div>
    </main>
  );
};

export const App: React.FC = () => (
  <GameStoreProvider>
    <GameStageInner />
  </GameStoreProvider>
);

export default App;
