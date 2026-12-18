import React, { useState } from 'react';
import { HYPOTHESIS_PRESETS, ROLE_DEFINITIONS } from '../../data/seedData';
import { useGameStore } from '../../store/gameStore';

export const TeacherDashboardView: React.FC = () => {
  const {
    setPeriod4TimeoutOpen,
    currentPeriod,
    activeRole,
    customHypothesisText,
    hypothesisType,
    period1Confirmed,
    period2Worksheet,
    courseModuleMode,
    setCourseModuleMode,
    closingProposal,
    classGroups,
    teacherFlags,
    updateTeacherFlagStatus,
    geoFacts,
    servingHistory,
    interviewsByGuest,
    purgeAllLogs,
  } = useGameStore();

  const [tab, setTab] = useState<'groups' | 'flags' | 'handover'>('groups');
  const [notice, setNotice] = useState<string | null>(null);

  const approvedFacts = geoFacts.filter((f) => f.status === 'approved');
  const pendingFlags = teacherFlags.filter(
    (f) => f.status === 'pending' || f.status === 'held_for_ethics'
  );

  const handleExportCsv = () => {
    const header = [
      '구분',
      '모둠코드',
      '역할코드',
      '차시',
      '가설',
      '대상',
      '기록(PII마스킹)',
      '포용지수(비채점)',
      '폐기감축(비채점)',
      '지리근거(비채점)',
      '시각',
    ];
    const rows: string[][] = [];

    for (const [guestId, turns] of Object.entries(interviewsByGuest)) {
      for (const t of turns) {
        rows.push([
          '인터뷰',
          '3반-A모둠',
          ROLE_DEFINITIONS[activeRole].codeSuffix,
          `${currentPeriod}차시`,
          `가설${hypothesisType}`,
          guestId,
          t.maskedQuestion.replace(/"/g, '""'),
          '-',
          '-',
          '-',
          t.timestamp,
        ]);
      }
    }

    for (const s of servingHistory) {
      rows.push([
        '서빙검증',
        '3반-A모둠',
        ROLE_DEFINITIONS[activeRole].codeSuffix,
        `${currentPeriod}차시`,
        `가설${hypothesisType}`,
        s.guestName,
        `재료:${s.selectedIngredients.join('+')} / 팩트:${s.selectedFactCardId ?? '미선택'}`,
        String(s.inclusionScore),
        String(s.wasteReductionScore),
        String(s.geoEvidenceScore),
        s.timestamp,
      ]);
    }

    if (period2Worksheet) {
      rows.push([
        '2차시역추적',
        '3반-A모둠',
        ROLE_DEFINITIONS[activeRole].codeSuffix,
        '2차시',
        `가설${hypothesisType}`,
        '아담',
        `통과:${period2Worksheet.passed ? 'Y' : 'N'}`,
        '-',
        '-',
        '-',
        period2Worksheet.completedAt,
      ]);
    }

    if (closingProposal) {
      rows.push([
        '6차시해결안',
        '3반-A모둠',
        closingProposal.authoredByCode,
        '6차시',
        `가설${hypothesisType}`,
        closingProposal.selectedStamps.join('+'),
        `${closingProposal.solutionOneLiner} | ${closingProposal.aiLimitationNote}`.replace(
          /"/g,
          '""'
        ),
        '-',
        '-',
        '-',
        closingProposal.submittedAt,
      ]);
    }

    const csv =
      '\uFEFF' +
      [header, ...rows]
        .map((r) => r.map((cell) => `"${cell}"`).join(','))
        .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `world-kitchen-observation-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('비식별 관찰 CSV 파일을 내려받았습니다.');
  };

  const handleCopyHandover = async () => {
    const text = `[World Kitchen 지리→정보 인수인계]
- 1차시 가설(${hypothesisType}): ${customHypothesisText} (${period1Confirmed ? '확정' : '작성 중'})
- 2차시 규칙 역추적: ${period2Worksheet?.passed ? '통과' : '대기'}
- 3차시 승인 지리 팩트: ${approvedFacts.length}건
- 윤리 점검 안건: ${pendingFlags.length}건`;
    try {
      await navigator.clipboard.writeText(text);
      setNotice('차시 인수인계 요약이 클립보드에 복사되었습니다.');
    } catch {
      setNotice('인수인계 요약을 확인했습니다.');
    }
  };

  return (
    <div className="font-clean-ui h-full w-full overflow-y-auto bg-slate-50 p-6 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* 상단 타이틀 & 핵심 액션 바 */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">교사 운영 대시보드</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                과정형 관찰 전용 · AI 성적 산출 미반영
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* 수업 재구성 모드 스위치 */}
            <div className="flex rounded-xl bg-slate-100 p-1">
              {(
                [
                  { id: 'standard-6p', label: '6차시 표준' },
                  { id: 'compact-3p', label: '3차시 축약' },
                  { id: 'geo-only', label: '지리 단독' },
                  { id: 'info-only', label: '정보 단독' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCourseModuleMode(m.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    courseModuleMode === m.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPeriod4TimeoutOpen(true)}
              className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-amber-600"
            >
              ⏸ 4차시 타임아웃
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              CSV 내보내기
            </button>
            <button
              type="button"
              onClick={() => {
                purgeAllLogs();
                setNotice('학생 활동 로그가 초기화되었습니다.');
              }}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              로그 파기
            </button>
          </div>
        </div>

        {notice && (
          <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-medium text-indigo-900">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-indigo-500">
              ✕
            </button>
          </div>
        )}

        {/* 상단 KPI 4열 */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: '모니터링 모둠', value: `${classGroups.length}개 모둠`, sub: '실시간 상태 연동' },
            {
              label: '편향·안전 검수 대기',
              value: `${pendingFlags.length}건`,
              sub: '과잉일반화·신고 대사',
            },
            { label: '승인 지리 팩트', value: `${approvedFacts.length}건`, sub: '교차 출처 2건 검증' },
            { label: '누적 서빙 로그', value: `${servingHistory.length}회`, sub: '비식별 역할코드 기록' },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{kpi.value}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">{kpi.sub}</p>
            </div>
          ))}
        </div>

        {/* 서브 탭 */}
        <div className="flex gap-2 border-b border-slate-200">
          {[
            { id: 'groups', label: '학급 모둠 현황' },
            { id: 'flags', label: `편향·신고 검수 (${pendingFlags.length})` },
            { id: 'handover', label: '지리 ↔ 정보 인수인계' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`border-b-2 px-4 py-2.5 text-xs font-bold transition ${
                tab === t.id
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 탭 1: 모둠 현황 깔끔한 데이터 테이블 */}
        {tab === 'groups' && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">모둠</th>
                  <th className="px-4 py-3 font-semibold">선택 가설</th>
                  <th className="px-4 py-3 font-semibold">질문 토큰</th>
                  <th className="px-4 py-3 font-semibold">1인 1예외</th>
                  <th className="px-4 py-3 font-semibold">규칙 패치</th>
                  <th className="px-4 py-3 font-semibold">포용 지수</th>
                  <th className="px-4 py-3 font-semibold">예상 폐기율</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classGroups.map((grp) => (
                  <tr key={grp.groupCode} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {grp.groupName}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold">
                        가설 {grp.hypothesisType}
                      </span>{' '}
                      <span className="text-slate-500">
                        {HYPOTHESIS_PRESETS[grp.hypothesisType].expectedProblem}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-700">
                      {grp.tokensUsed} / {grp.tokensMax}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-700">
                      {grp.exceptionRulesSubmitted} / 4건
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          grp.patchCompleted
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {grp.patchCompleted ? '패치 완료' : '진행 중'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900">{grp.inclusionRate}%</td>
                    <td className="px-4 py-3.5 font-medium text-slate-600">{grp.wasteRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 탭 2: 편향·신고 검수 큐 */}
        {tab === 'flags' && (
          <div className="space-y-2.5">
            {teacherFlags.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
                검수 대기 항목이 없습니다.
              </div>
            ) : (
              teacherFlags.map((flag) => (
                <div
                  key={flag.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {flag.groupCode} · {flag.roleCode}
                      </span>
                      <span className="rounded bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                        {flag.kind === 'overgeneralization'
                          ? '과잉일반화'
                          : flag.kind === 'reported_utterance'
                            ? '편향 대사 신고'
                            : '안전 필터 차단'}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-slate-900">{flag.content}</p>
                    <p className="text-[11px] text-slate-500">{flag.reason}</p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => updateTeacherFlagStatus(flag.id, 'approved')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        flag.status === 'approved'
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {flag.status === 'approved' ? '확인됨 ✓' : '확인 승인'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTeacherFlagStatus(flag.id, 'held_for_ethics')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        flag.status === 'held_for_ethics'
                          ? 'bg-amber-600 text-white'
                          : 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                      }`}
                    >
                      {flag.status === 'held_for_ethics' ? '토의 안건 등록됨' : '윤리 토의 상정'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 탭 3: 지리 ↔ 정보 인수인계 */}
        {tab === 'handover' && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">교과 간 차시 인수인계 요약</h3>
              <button
                type="button"
                onClick={handleCopyHandover}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                요약 복사
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-2 rounded-xl bg-slate-50 p-4">
                <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  지리 교과 (1 · 3 · 6차시)
                </span>
                <ul className="space-y-1.5 pt-1 text-slate-700">
                  <li>
                    • <strong>1차시 가설({hypothesisType}):</strong>{' '}
                    {period1Confirmed ? '확정 완료' : '미확정'}
                  </li>
                  <li>
                    • <strong>3차시 지리 팩트:</strong> 승인 {approvedFacts.length}건
                  </li>
                  <li>
                    • <strong>6차시 해결안:</strong>{' '}
                    {closingProposal ? closingProposal.solutionOneLiner : '미제출'}
                  </li>
                </ul>
              </div>

              <div className="space-y-2 rounded-xl bg-slate-50 p-4">
                <span className="rounded bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                  정보 교과 (2 · 4 · 5차시)
                </span>
                <ul className="space-y-1.5 pt-1 text-slate-700">
                  <li>
                    • <strong>2차시 역추적 실습:</strong>{' '}
                    {period2Worksheet?.passed ? '통과 완료' : '진행 전'}
                  </li>
                  <li>
                    • <strong>4차시 규칙 설계:</strong> 국가 &lt; 지역 &lt; 1인 1예외 우선순위 패치
                  </li>
                  <li>
                    • <strong>5차시 윤리 안건:</strong> 대기 {pendingFlags.length}건
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
