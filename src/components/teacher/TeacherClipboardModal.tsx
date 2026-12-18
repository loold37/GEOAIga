import React, { useState } from 'react';
import { HYPOTHESIS_PRESETS, ROLE_DEFINITIONS } from '../../data/seedData';
import { useGameStore } from '../../store/gameStore';
import { sfx } from '../../utils/sfx';
import { CutoutImage } from '../common/CutoutImage';

export const TeacherClipboardModal: React.FC = () => {
  const {
    teacherBinderOpen,
    setTeacherBinderOpen,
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

  const [activeTab, setActiveTab] = useState<'groups' | 'flags' | 'handover' | 'csv'>('groups');
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  if (!teacherBinderOpen) return null;

  const approvedFacts = geoFacts.filter((f) => f.status === 'approved');
  const pendingFlags = teacherFlags.filter(
    (f) => f.status === 'pending' || f.status === 'held_for_ethics'
  );

  const handleExportAnonymizedCsv = () => {
    sfx.playPaperFlip();
    const header = [
      '구분',
      '모둠코드',
      '역할코드(실명제외)',
      '차시',
      '가설유형',
      '대상손님_또는_유형',
      '핵심기록(PII마스킹)',
      '포용지수(성적미반영)',
      '폐기감축지수(성적미반영)',
      '지리근거지수(성적미반영)',
      '시각',
    ];

    const rows: string[][] = [];

    for (const [guestId, turns] of Object.entries(interviewsByGuest)) {
      for (const t of turns) {
        rows.push([
          '인터뷰질문',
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
        '서빙검증(비채점)',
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

    for (const f of teacherFlags) {
      rows.push([
        `윤리점검(${f.kind})`,
        f.groupCode,
        f.roleCode,
        `${f.period}차시`,
        `가설${hypothesisType}`,
        f.status,
        `${f.content} (${f.reason})`.replace(/"/g, '""'),
        '-',
        '-',
        '-',
        f.timestamp,
      ]);
    }

    if (period2Worksheet) {
      rows.push([
        '2차시규칙역추적(개인)',
        '3반-A모둠',
        ROLE_DEFINITIONS[activeRole].codeSuffix,
        '2차시',
        `가설${hypothesisType}`,
        '아담(Adam)',
        `통과:${period2Worksheet.passed ? 'Y' : 'N'} | 육수판단:${period2Worksheet.finalBrothDecision}`.replace(
          /"/g,
          '""'
        ),
        '-',
        '-',
        '-',
        period2Worksheet.completedAt,
      ]);
    }

    if (closingProposal) {
      rows.push([
        '6차시해결안·AI성찰',
        '3반-A모둠',
        closingProposal.authoredByCode,
        '6차시',
        `가설${hypothesisType}`,
        closingProposal.selectedStamps.join('+'),
        `해결안:${closingProposal.solutionOneLiner} | AI한계:${closingProposal.aiLimitationNote}`.replace(
          /"/g,
          '""'
        ),
        '-',
        '-',
        '-',
        closingProposal.submittedAt,
      ]);
    }

    if (rows.length === 0) {
      rows.push([
        '초기샘플',
        '3반-A모둠',
        '3반-A모둠-Gate',
        `${currentPeriod}차시`,
        `가설${hypothesisType}`,
        '라지 나이르',
        '비식별 과정형 관찰 로그 준비됨 (성적 자동산출 금지)',
        '-',
        '-',
        '-',
        '준비완료',
      ]);
    }

    const csvText =
      '\uFEFF' +
      [header, ...rows]
        .map((cols) => cols.map((c) => `"${c}"`).join(','))
        .join('\n');

    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `world-kitchen-비식별관찰로그-${currentPeriod}차시.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setBannerNotice('역할 코드 기준 비식별 과정형 관찰 로그(.csv)를 내보냈습니다. (실명·학번 미포함)');
  };

  const handleCopyHandover = async () => {
    sfx.playStampThud();
    const summaryText = [
      '[World Kitchen 3차시(지리) → 4차시(정보) 자동 인수인계 차트]',
      `- 대표 모둠 가설(${hypothesisType}): ${customHypothesisText}`,
      `- 학급 공용 DB 승인 지리 팩트: ${approvedFacts.length}건 (${approvedFacts
        .slice(0, 3)
        .map((f) => f.regionTag)
        .join(', ')})`,
      `- 윤리·과잉일반화 점검 대기 안건: ${pendingFlags.length}건`,
      '- 4차시 정보 수업 중점 지도: 라지(IND/코치) 국가 채식 편향 도장을 지역·개인 예외 도장으로 덮어쓰기 실습',
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setBannerNotice('지리 → 정보 교사 차시 인수인계 요약문이 클립보드에 복사되었습니다!');
    } catch {
      setBannerNotice('인수인계 차트가 준비되었습니다!');
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#1e1108]/70 p-4 backdrop-blur-[2px]"
      onClick={() => setTeacherBinderOpen(false)}
    >
      {/* 원목 클립보드 보드 프레임 */}
      <div
        className="animate-receipt-up relative flex h-[90%] w-full max-w-5xl flex-col rounded-[28px] border-[4px] border-[#4a2e1b] p-4 shadow-[0_18px_42px_rgba(0,0,0,0.6)]"
        style={{
          background:
            'repeating-linear-gradient(90deg, rgba(52,28,12,0.08) 0px, rgba(52,28,12,0.08) 42px, transparent 42px, transparent 84px), linear-gradient(180deg, #9a6034 0%, #7c4923 65%, #633819 100%)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 황동 메탈 클립 장식 & 교사 액션 바 */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-[#4a2e1b] bg-[#f4dfbe] px-4 py-2 shadow-[0_4px_0_#4a2e1b]">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 shrink-0">
              <CutoutImage
                src="/assets/prop-wooden-clipboard.webp"
                alt="교사용 원목 클립보드"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h2 className="font-jua text-base text-[#4a2e1b]">교사 보조 클립보드 · 차시 인수인계 차트</h2>
              <p className="font-gaegu text-xs font-bold text-[#9f2b1e]">
                * 과정형 관찰 전용 (AI 자동 성적 산출 금지)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                sfx.playBellDing();
                setTeacherBinderOpen(false);
                setPeriod4TimeoutOpen(true);
              }}
              className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#e6a93e] px-3 py-1 font-jua text-xs text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
            >
              ⏸ 4차시 타임아웃
            </button>
            <button
              type="button"
              onClick={() => setTeacherBinderOpen(false)}
              className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3 py-1 font-jua text-xs text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
            >
              닫기 ✕
            </button>
          </div>
        </div>

        {/* 상단 색지 인덱스 탭 4종 */}
        <div className="flex gap-1.5 px-2">
          {[
            { id: 'groups', label: '① 모둠 현황', color: 'bg-[#fcf4e4]' },
            {
              id: 'flags',
              label: `② 편향·신고 (${pendingFlags.length})`,
              color: 'bg-[#fde5dc]',
            },
            { id: 'handover', label: '③ 지리→정보 인수인계', color: 'bg-[#e3efd9]' },
            { id: 'csv', label: '④ 비식별 CSV · 파기', color: 'bg-[#f7e8c6]' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                sfx.playPaperFlip();
                setActiveTab(t.id as typeof activeTab);
              }}
              className={`juice-btn rounded-t-2xl border-[2.5px] border-b-0 border-[#4a2e1b] px-3.5 py-1.5 font-jua text-xs transition ${
                activeTab === t.id
                  ? `${t.color} translate-y-[2px] text-[#4a2e1b]`
                  : 'bg-[#c9a378] text-[#4a2e1b]/80'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 클립보드 종이 내지 */}
        <div className="paper-surface cozy-scroll flex-1 overflow-y-auto rounded-2xl border-[3px] border-[#4a2e1b] p-4">
          {bannerNotice && (
            <div className="mb-3 flex items-center justify-between rounded-xl border-2 border-[#4a2e1b] bg-[#fff3cd] px-3 py-2 text-xs font-bold text-[#4a2e1b]">
              <span>{bannerNotice}</span>
              <button
                type="button"
                onClick={() => setBannerNotice(null)}
                className="font-jua text-xs text-[#754422]"
              >
                ✕
              </button>
            </div>
          )}

          {/* 탭 ①: 학급 4개 모둠 실시간 차트 */}
          {activeTab === 'groups' && (
            <div className="grid grid-cols-2 gap-3">
              {classGroups.map((grp) => (
                <div
                  key={grp.groupCode}
                  className="relative rounded-2xl border-2 border-[#4a2e1b] bg-white p-3.5 shadow-[0_3px_0_rgba(74,46,27,0.18)]"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#4a2e1b]/30 pb-2">
                    <div>
                      <span className="rounded bg-[#4a2e1b] px-2 py-0.5 font-jua text-xs text-[#fcf4e4]">
                        {grp.groupCode}
                      </span>
                      <span className="ml-2 font-jua text-sm text-[#4a2e1b]">{grp.groupName}</span>
                    </div>
                    <span className="rounded-lg border border-[#4a2e1b] bg-[#f5e6c8] px-2 py-0.5 font-jua text-xs text-[#6e3f1d]">
                      가설 {grp.hypothesisType} · {HYPOTHESIS_PRESETS[grp.hypothesisType].shortTitle.slice(3)}
                    </span>
                  </div>

                  <p className="mt-2 rounded-xl bg-[#fcf4e4] p-2 font-gaegu text-sm font-bold text-[#4a2e1b]">
                    &ldquo;{grp.hypothesisStatement}&rdquo;
                  </p>

                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-center text-[11px]">
                    <div className="rounded-lg border border-[#4a2e1b]/30 bg-[#f8f3e9] p-1.5">
                      <p className="font-jua text-[#6e472b]">질문 토큰 사용</p>
                      <p className="font-jua text-sm text-[#4a2e1b]">
                        {grp.tokensUsed} / {grp.tokensMax}개
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#4a2e1b]/30 bg-[#f8f3e9] p-1.5">
                      <p className="font-jua text-[#6e472b]">1인 1예외 도장</p>
                      <p className="font-jua text-sm text-[#4a2e1b]">
                        {grp.exceptionRulesSubmitted} / 4개
                      </p>
                    </div>
                    <div className="rounded-lg border border-[#4a2e1b]/30 bg-[#f8f3e9] p-1.5">
                      <p className="font-jua text-[#6e472b]">스탬프 패치</p>
                      <p
                        className={`font-jua text-sm ${
                          grp.patchCompleted ? 'text-[#2f6f3e]' : 'text-[#b93829]'
                        }`}
                      >
                        {grp.patchCompleted ? '패치 완료!' : '디버깅 중'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-xs font-bold text-[#5c3b23]">
                    <span>참고 포용 지수: {grp.inclusionRate}%</span>
                    <span>마감 예상 폐기율: {grp.wasteRate}%</span>
                    <span className="font-gaegu text-[#9f2b1e]">*비채점 과정 지표</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 탭 ②: 과잉일반화·신고 대사 검수 */}
          {activeTab === 'flags' && (
            <div className="space-y-2.5">
              {teacherFlags.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#4a2e1b]/30 p-8 text-center font-jua text-sm text-[#6e472b]">
                  대기 중인 점검 항목이 없습니다.
                </div>
              ) : (
                teacherFlags.map((flag) => (
                  <div
                    key={flag.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#4a2e1b] bg-white p-3"
                  >
                    <div className="max-w-xl space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#4a2e1b] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                          {flag.roleCode}
                        </span>
                        <span className="rounded border border-[#b93829] bg-[#fde8e4] px-2 py-0.5 font-jua text-[11px] text-[#b93829]">
                          {flag.kind === 'overgeneralization'
                            ? '과잉일반화'
                            : flag.kind === 'reported_utterance'
                            ? '편향 신고'
                            : '안전 차단'}
                        </span>
                      </div>
                      <p className="font-jua text-xs text-[#4a2e1b]">{flag.content}</p>
                      <p className="font-gaegu text-xs font-bold text-[#b93829]">✎ {flag.reason}</p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateTeacherFlagStatus(flag.id, 'approved')}
                        className={`juice-btn rounded-xl border-2 px-2.5 py-1 font-jua text-xs ${
                          flag.status === 'approved'
                            ? 'border-[#2f6f3e] bg-[#2f6f3e] text-[#fcf4e4]'
                            : 'border-[#2f6f3e] bg-[#e5f5e8] text-[#2f6f3e]'
                        }`}
                      >
                        {flag.status === 'approved' ? '승인됨 ✓' : '승인 쾅!'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateTeacherFlagStatus(flag.id, 'held_for_ethics')}
                        className={`juice-btn rounded-xl border-2 px-2.5 py-1 font-jua text-xs ${
                          flag.status === 'held_for_ethics'
                            ? 'border-[#b93829] bg-[#b93829] text-[#fcf4e4]'
                            : 'border-[#b93829] bg-[#fde8e4] text-[#b93829]'
                        }`}
                      >
                        {flag.status === 'held_for_ethics' ? '안건 상정됨' : '윤리 안건'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 탭 ③: 지리 → 정보 자동 인수인계 & 학교 여건별 수업 모형 스위치 */}
          {activeTab === 'handover' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#4a2e1b] bg-[#f7ebd2] px-4 py-2.5">
                <span className="font-jua text-xs text-[#4a2e1b]">학교 여건별 수업 재구성 모형</span>
                <div className="flex items-center gap-1.5">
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
                      className={`juice-btn rounded-xl border-2 border-[#4a2e1b] px-2.5 py-1 font-jua text-xs ${
                        courseModuleMode === m.id
                          ? 'bg-[#4a2e1b] text-[#fcf4e4]'
                          : 'bg-[#fcf4e4] text-[#4a2e1b]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border-2 border-[#4a2e1b] bg-[#e5f0dc] px-4 py-2.5">
                <h3 className="font-jua text-sm text-[#2b4424]">
                  3차시(지리) → 4차시(정보) 인수인계 요약
                </h3>
                <button
                  type="button"
                  onClick={handleCopyHandover}
                  className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] px-3 py-1.5 font-jua text-xs text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
                >
                  요약 복사
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border-2 border-[#4a2e1b] bg-white p-3.5">
                  <h4 className="font-jua text-sm text-[#5e8c52]">지리 수업 산출물 (1~3차시)</h4>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#4a2e1b]">
                    <li>
                      • <strong>1차시 가설({hypothesisType}):</strong> {customHypothesisText}{' '}
                      <span className="font-jua text-[#2f6f3e]">
                        {period1Confirmed ? '[도장 확정됨]' : '[미확정]'}
                      </span>
                    </li>
                    <li>
                      • <strong>2차시 아담 역추적:</strong>{' '}
                      {period2Worksheet?.passed ? '통과 완료 ✓' : '실습 대기 중'}
                    </li>
                    <li>• <strong>3차시 승인 지리 팩트:</strong> {approvedFacts.length}건</li>
                  </ul>
                </div>

                <div className="rounded-2xl border-2 border-[#4a2e1b] bg-white p-3.5">
                  <h4 className="font-jua text-sm text-[#d96b43]">정보 수업 과제 (4~5차시)</h4>
                  <ul className="mt-2 space-y-1.5 text-xs text-[#4a2e1b]">
                    <li>• <strong>스탬프 패치:</strong> 국가 &lt; 지역 &lt; 개인 예외 우선순위 적용</li>
                    <li>• <strong>1인 1예외:</strong> 역할 코드별 개인 예외 도장 설계</li>
                    <li>• <strong>윤리 안건:</strong> 대기 {pendingFlags.length}건 도입 토의</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* 탭 ④: 비식별 CSV & 일괄 파기 */}
          {activeTab === 'csv' && (
            <div className="space-y-3">
              <div className="rounded-2xl border-2 border-[#b93829] bg-[#fde8e4] p-3.5 text-xs font-bold text-[#5c231b]">
                • AI 점수 성적 미반영 (`gradedInCourse: false`) · 실명/연락처 자동 마스킹 · Groq ZDR 무학습
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#4a2e1b] bg-white p-4">
                <p className="font-jua text-sm text-[#4a2e1b]">
                  비식별 기록: 서빙 {servingHistory.length}건 · 플래그 {teacherFlags.length}건 · 해결안{' '}
                  {closingProposal ? '1건' : '0건'}
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportAnonymizedCsv}
                    className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] px-3.5 py-1.5 font-jua text-xs text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
                  >
                    CSV 다운로드
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      purgeAllLogs();
                      setBannerNotice('모든 로그가 일괄 파기되었습니다.');
                    }}
                    className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#b93829] px-3.5 py-1.5 font-jua text-xs text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
                  >
                    일괄 파기 쾅!
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
