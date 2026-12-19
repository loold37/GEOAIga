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
    <div className="cozy-scroll h-full w-full overflow-y-auto bg-[#f7ecd8] p-5 text-[#4a2e1b]">
      <div className="mx-auto max-w-6xl space-y-4">
        {/* 상단 타이틀 & 핵심 액션 바 */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-5 py-3.5 shadow-[0_3px_0_rgba(74,46,27,0.18)]">
          <div className="flex items-center gap-2.5">
            <h2 className="font-jua text-lg text-[#4a2e1b]">교사 운영 대시보드</h2>
            <span className="rounded-full border border-[#4a2e1b]/35 bg-[#efe0c4] px-2.5 py-0.5 font-jua text-[11px] text-[#6e472b]">
              과정형 관찰 전용 · AI 성적 미반영
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* 수업 재구성 모드 스위치 */}
            <div className="flex rounded-xl border-2 border-[#4a2e1b] bg-[#efe0c4] p-0.5">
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
                  className={`juice-btn rounded-lg px-2.5 py-1 font-jua text-xs transition ${
                    courseModuleMode === m.id
                      ? 'border border-[#4a2e1b] bg-[#fcf4e4] text-[#4a2e1b] shadow-[0_1.5px_0_#4a2e1b]'
                      : 'text-[#6e472b] hover:bg-[#fcf4e4]/60'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setPeriod4TimeoutOpen(true)}
              className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#f7d479] px-3.5 py-1.5 font-jua text-xs text-[#4a2e1b] shadow-[0_2.5px_0_#4a2e1b]"
            >
              ⏸ 4차시 타임아웃
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] px-3.5 py-1.5 font-jua text-xs text-[#fcf4e4] shadow-[0_2.5px_0_#4a2e1b]"
            >
              CSV 내보내기
            </button>
            <button
              type="button"
              onClick={() => {
                purgeAllLogs();
                setNotice('학생 활동 로그가 초기화되었습니다.');
              }}
              className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#f6d3c5] px-3 py-1.5 font-jua text-xs text-[#7a2815] shadow-[0_2.5px_0_#4a2e1b]"
            >
              로그 파기
            </button>
          </div>
        </div>

        {notice && (
          <div className="flex items-center justify-between rounded-xl border-2 border-[#4a2e1b] bg-[#fff4d6] px-4 py-2 font-jua text-xs text-[#4a2e1b]">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="text-[#754422]">
              ✕
            </button>
          </div>
        )}

        {/* 상단 KPI 4열 */}
        <div className="grid grid-cols-4 gap-3.5">
          {[
            {
              label: '모니터링 모둠',
              value: `${classGroups.length}개 모둠`,
              sub: '실시간 상태 연동',
              accent: 'text-[#4a2e1b]',
            },
            {
              label: '편향·안전 검수 대기',
              value: `${pendingFlags.length}건`,
              sub: '과잉일반화·신고 대사',
              accent: 'text-[#b54926]',
            },
            {
              label: '승인 지리 팩트',
              value: `${approvedFacts.length}건`,
              sub: '교차 출처 2건 검증',
              accent: 'text-[#3f7542]',
            },
            {
              label: '누적 서빙 로그',
              value: `${servingHistory.length}회`,
              sub: '비식별 역할코드 기록',
              accent: 'text-[#3c688c]',
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-4 shadow-[0_3px_0_rgba(74,46,27,0.16)]"
            >
              <p className="font-jua text-xs text-[#754422]">{kpi.label}</p>
              <p className={`mt-1 font-jua text-2xl ${kpi.accent}`}>{kpi.value}</p>
              <p className="mt-0.5 font-gowun text-[11px] font-bold text-[#6e472b]">{kpi.sub}</p>
            </div>
          ))}
        </div>

        {/* 서브 탭 */}
        <div className="flex gap-2">
          {[
            { id: 'groups', label: '학급 모둠 현황' },
            { id: 'flags', label: `편향·신고 검수 (${pendingFlags.length})` },
            { id: 'handover', label: '지리 ↔ 정보 인수인계' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`juice-btn rounded-xl border-2 border-[#4a2e1b] px-4 py-1.5 font-jua text-xs transition ${
                tab === t.id
                  ? 'bg-[#d96b43] text-[#fcf4e4] shadow-[0_2px_0_#4a2e1b]'
                  : 'bg-[#fcf4e4] text-[#5c3b23] hover:bg-[#efe0c4]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 탭 1: 모둠 현황 코지 테이블 */}
        {tab === 'groups' && (
          <div className="overflow-hidden rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] shadow-[0_3px_0_rgba(74,46,27,0.16)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b-2 border-[#4a2e1b]/30 bg-[#efe0c4] font-jua text-[#5c3b23]">
                <tr>
                  <th className="px-4 py-3">모둠</th>
                  <th className="px-4 py-3">선택 가설</th>
                  <th className="px-4 py-3">질문 토큰</th>
                  <th className="px-4 py-3">1인 1예외</th>
                  <th className="px-4 py-3">규칙 패치</th>
                  <th className="px-4 py-3">포용 지수</th>
                  <th className="px-4 py-3">예상 폐기율</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#4a2e1b]/15 font-gowun font-bold">
                {classGroups.map((grp) => (
                  <tr key={grp.groupCode} className="hover:bg-[#f6ead3]/65">
                    <td className="px-4 py-3 font-jua text-sm text-[#4a2e1b]">{grp.groupName}</td>
                    <td className="px-4 py-3 text-[#4a2e1b]">
                      <span className="rounded-md border border-[#4a2e1b]/40 bg-[#f4e2c1] px-2 py-0.5 font-jua text-[11px]">
                        가설 {grp.hypothesisType}
                      </span>{' '}
                      <span className="text-[#6e472b]">
                        {HYPOTHESIS_PRESETS[grp.hypothesisType].expectedProblem}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#4a2e1b]">
                      {grp.tokensUsed} / {grp.tokensMax}
                    </td>
                    <td className="px-4 py-3 text-[#4a2e1b]">
                      {grp.exceptionRulesSubmitted} / 4건
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-lg border px-2.5 py-0.5 font-jua text-[11px] ${
                          grp.patchCompleted
                            ? 'border-[#2f6f3e] bg-[#e5f5e8] text-[#2f6f3e]'
                            : 'border-[#b54926] bg-[#fde6df] text-[#b54926]'
                        }`}
                      >
                        {grp.patchCompleted ? '패치 완료' : '진행 중'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-jua text-sm text-[#3f7542]">{grp.inclusionRate}%</td>
                    <td className="px-4 py-3 font-jua text-sm text-[#b54926]">{grp.wasteRate}%</td>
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
              <div className="rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-8 text-center font-jua text-xs text-[#754422]">
                검수 대기 항목이 없습니다.
              </div>
            ) : (
              teacherFlags.map((flag) => (
                <div
                  key={flag.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-5 py-3.5 shadow-[0_3px_0_rgba(74,46,27,0.16)]"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md border border-[#4a2e1b]/40 bg-[#efe0c4] px-2 py-0.5 font-jua text-[11px] text-[#4a2e1b]">
                        {flag.groupCode} · {flag.roleCode}
                      </span>
                      <span className="rounded-md border border-[#b54926] bg-[#fde6df] px-2 py-0.5 font-jua text-[11px] text-[#b54926]">
                        {flag.kind === 'overgeneralization'
                          ? '과잉일반화'
                          : flag.kind === 'reported_utterance'
                            ? '편향 대사 신고'
                            : '안전 필터 차단'}
                      </span>
                    </div>
                    <p className="font-gowun text-xs font-bold text-[#4a2e1b]">{flag.content}</p>
                    <p className="font-gowun text-[11px] font-bold text-[#754422]">{flag.reason}</p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => updateTeacherFlagStatus(flag.id, 'approved')}
                      className={`juice-btn rounded-xl border-2 border-[#4a2e1b] px-3 py-1.5 font-jua text-xs transition ${
                        flag.status === 'approved'
                          ? 'bg-[#5e8c52] text-[#fcf4e4]'
                          : 'bg-[#fcf4e4] text-[#4a2e1b] hover:bg-[#e5f1dc]'
                      }`}
                    >
                      {flag.status === 'approved' ? '확인됨 ✓' : '확인 승인'}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTeacherFlagStatus(flag.id, 'held_for_ethics')}
                      className={`juice-btn rounded-xl border-2 border-[#4a2e1b] px-3 py-1.5 font-jua text-xs transition ${
                        flag.status === 'held_for_ethics'
                          ? 'bg-[#d96b43] text-[#fcf4e4]'
                          : 'bg-[#f7d479] text-[#4a2e1b]'
                      }`}
                    >
                      {flag.status === 'held_for_ethics' ? '안건 등록됨' : '윤리 토의 상정'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 탭 3: 지리 ↔ 정보 인수인계 */}
        {tab === 'handover' && (
          <div className="space-y-4 rounded-2xl border-2 border-[#4a2e1b] bg-[#fcf4e4] p-5 shadow-[0_3px_0_rgba(74,46,27,0.16)]">
            <div className="flex items-center justify-between border-b-2 border-dashed border-[#4a2e1b]/30 pb-3">
              <h3 className="font-jua text-sm text-[#4a2e1b]">교과 간 차시 인수인계 요약</h3>
              <button
                type="button"
                onClick={handleCopyHandover}
                className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#6e472b] px-3.5 py-1.5 font-jua text-xs text-[#fcf4e4] shadow-[0_2px_0_#4a2e1b]"
              >
                요약 복사
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-2 rounded-xl border-2 border-[#4a2e1b]/35 bg-[#f6ead3] p-4">
                <span className="rounded-md bg-[#5e8c52] px-2.5 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                  지리 교과 (1 · 3 · 6차시)
                </span>
                <ul className="space-y-1.5 pt-1 font-gowun font-bold text-[#4a2e1b]">
                  <li>• 1차시 가설({hypothesisType}): {period1Confirmed ? '확정 완료' : '미확정'}</li>
                  <li>• 3차시 지리 팩트: 승인 {approvedFacts.length}건</li>
                  <li>
                    • 6차시 해결안:{' '}
                    {closingProposal ? closingProposal.solutionOneLiner : '미제출'}
                  </li>
                </ul>
              </div>

              <div className="space-y-2 rounded-xl border-2 border-[#4a2e1b]/35 bg-[#f6ead3] p-4">
                <span className="rounded-md bg-[#3c688c] px-2.5 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                  정보 교과 (2 · 4 · 5차시)
                </span>
                <ul className="space-y-1.5 pt-1 font-gowun font-bold text-[#4a2e1b]">
                  <li>• 2차시 역추적 실습: {period2Worksheet?.passed ? '통과 완료' : '진행 전'}</li>
                  <li>• 4차시 규칙 설계: 국가 &lt; 지역 &lt; 1인 1예외 우선순위 패치</li>
                  <li>• 5차시 윤리 안건: 대기 {pendingFlags.length}건</li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
