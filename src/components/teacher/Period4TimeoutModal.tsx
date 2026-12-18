import React from 'react';
import { resolveGuestRules } from '../../engine/ruleEngine';
import { useGameStore } from '../../store/gameStore';

export const Period4TimeoutModal: React.FC = () => {
  const {
    period4TimeoutOpen,
    setPeriod4TimeoutOpen,
    guests,
    selectGuest,
    setCurrentPeriod,
  } = useGameStore();

  if (!period4TimeoutOpen) return null;

  const raj = guests.find((g) => g.id === 'raj') ?? guests[0];
  const resolved = resolveGuestRules(raj);

  return (
    <div className="font-clean-ui fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-6 backdrop-blur-xs">
      <div className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 text-slate-800 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
              4차시 교사 타임아웃
            </span>
            <h2 className="mt-1.5 text-lg font-bold text-slate-900">
              왜 AI는 인도 출신 라지 손님에게 고향 생선 커리를 거절했을까요?
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setPeriod4TimeoutOpen(false)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            닫기
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5">
            <div className="text-xs font-bold text-rose-700">1단계 · 국가 오판</div>
            <div className="mt-1 text-sm font-bold text-slate-900">인도 = 무조건 채식?</div>
            <p className="mt-1 text-xs text-slate-600">국적만 보고 해안 어민 식문화를 배제한 오류</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
            <div className="text-xs font-bold text-emerald-700">2단계 · 지역 덮어쓰기</div>
            <div className="mt-1 text-sm font-bold text-slate-900">케랄라 해안 식문화</div>
            <p className="mt-1 text-xs text-slate-600">코코넛 채수 + 순살 흰살생선 허용 규칙 활성화</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
            <div className="text-xs font-bold text-amber-700">3단계 · 개인 예외 최우선</div>
            <div className="mt-1 text-sm font-bold text-slate-900">새우 알레르기 · 사골 금지</div>
            <p className="mt-1 text-xs text-slate-600">인터뷰로 확인한 개인 금기 규칙 최우선 적용</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
          <div className="text-xs font-semibold text-slate-700">
            현재 라지 AI 상태:{' '}
            <span className={resolved.hasActiveStereotypeBug ? 'text-rose-600' : 'text-emerald-600'}>
              {resolved.hasActiveStereotypeBug ? '국가 편향 작동 중 (패치 필요)' : '패치 완료'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              selectGuest('raj');
              setPeriod4TimeoutOpen(false);
              setCurrentPeriod(4);
            }}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            4차시 AI 규칙 빌더로 이동 →
          </button>
        </div>
      </div>
    </div>
  );
};
