import React from 'react';
import { TopGameHud } from './components/common/TopGameHud';
import { CounterScene } from './components/counter/CounterScene';
import { GameStoreProvider, useGameStore } from './store/gameStore';

const GameStageInner: React.FC = () => {
  const { activeScene, setActiveScene, teacherBinderOpen, setTeacherBinderOpen } = useGameStore();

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

            {/* 우측 패널 (-50%): 화면 2 — 2단계 승인 후 주방 6구 바트 & 스탬프 규칙북 연결 영역 */}
            <div className="kraft-surface flex h-full w-1/2 shrink-0 flex-col items-center justify-center p-8 text-center">
              <div className="paper-surface ink-border max-w-lg rounded-3xl p-7">
                <span className="rounded-lg bg-[#d96b43] px-3 py-1 font-jua text-xs text-[#fcf4e4]">
                  STAGE 2 준비 영역
                </span>
                <h2 className="mt-3 font-jua text-2xl text-[#4a2e1b]">
                  주방 6구 바트 조리대 &amp; 크래프트 스탬프 규칙북
                </h2>
                <p className="mt-2 font-gowun text-sm leading-relaxed text-[#5c3b23]">
                  2단계 브리핑 확인 즉시 이곳에 스테인리스 6구 바트 조리대, 김 파티클·투하 모션, 고무도장 &lsquo;쿵!&rsquo; NPC 규칙 패치 공방, 종이 영수증 정산 모달이 개장합니다.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveScene('counter')}
                  className="juice-btn mt-5 rounded-2xl border-2 border-[#4a2e1b] bg-[#e6a93e] px-5 py-2.5 font-jua text-sm text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
                >
                  ← 환승 카운터로 돌아가기
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 화면 3(교사 클립보드 바인더) 3단계 연결 전 안내 모달 */}
        {teacherBinderOpen && (
          <div
            className="absolute inset-0 z-50 flex items-center justify-center bg-[#241409]/60 p-6 backdrop-blur-[2px]"
            onClick={() => setTeacherBinderOpen(false)}
          >
            <div
              className="paper-surface ink-border max-w-md rounded-3xl p-6 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="rounded-md bg-[#6e472b] px-2.5 py-0.5 font-jua text-xs text-[#fcf4e4]">
                STAGE 3 구현 예정
              </span>
              <h3 className="mt-2 font-jua text-xl text-[#4a2e1b]">교사용 원목 클립보드 &amp; 인수인계 바인더</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#5c3b23]">
                현재 카운터 인터뷰 및 수첩에서 발생하는 과잉일반화·신고 플래그가 정상 수집 중이며, 3단계 브리핑 확인 후 원목 클립보드 UI로 연결됩니다.
              </p>
              <button
                type="button"
                onClick={() => setTeacherBinderOpen(false)}
                className="juice-btn mt-4 rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] px-4 py-2 font-jua text-xs text-[#fcf4e4]"
              >
                닫기
              </button>
            </div>
          </div>
        )}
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
