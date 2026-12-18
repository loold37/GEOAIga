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
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-[3px] border-[#4a2e1b] bg-[#f4dfbe] px-4 py-2.5 shadow-[0_4px_0_#4a2e1b]">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 shrink-0">
              <CutoutImage
                src="/assets/prop-wooden-clipboard.webp"
                alt="교사용 원목 클립보드"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#4a2e1b] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                  교사 보조 클립보드 &amp; 인수인계 바인더
                </span>
                <span className="font-gaegu text-sm font-bold text-[#9f2b1e]">
                  ★ AI 자동 채점·성적 산출 절대 금지 (과정형 관찰 전용)
                </span>
              </div>
              <h2 className="font-jua text-lg text-[#4a2e1b]">
                세계시민과 지리(1·3·6차시) × 인공지능 기초(2·4·5차시) 교대 수업 차트
              </h2>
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
              className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#e6a93e] px-3.5 py-1.5 font-jua text-xs text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
            >
              ⏸ 4차시 교사 타임아웃 발동
            </button>
            <button
              type="button"
              onClick={() => setTeacherBinderOpen(false)}
              className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#fcf4e4] px-3 py-1.5 font-jua text-xs text-[#4a2e1b] shadow-[0_3px_0_#4a2e1b]"
            >
              학생 게임으로 복귀 ✕
            </button>
          </div>
        </div>

        {/* 우측/상단 색지 인덱스 탭 4종 */}
        <div className="flex gap-1.5 px-2">
          {[
            { id: 'groups', label: '① 학급 모둠 현황 차트', color: 'bg-[#fcf4e4]' },
            {
              id: 'flags',
              label: `② 편향·신고 검수 대기열 (${pendingFlags.length})`,
              color: 'bg-[#fde5dc]',
            },
            { id: 'handover', label: '③ 지리→정보 자동 인수인계 카드', color: 'bg-[#e3efd9]' },
            { id: 'csv', label: '④ 평가 윤리 & 비식별 CSV·파기', color: 'bg-[#f7e8c6]' },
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

          {/* 탭 ②: 과잉일반화·신고 대사 고무도장 승인/윤리 안건 대기열 */}
          {activeTab === 'flags' && (
            <div className="space-y-2.5">
              <div className="rounded-xl border-2 border-[#b93829]/50 bg-[#fde8e4] px-3.5 py-2 text-xs font-bold text-[#8d2519]">
                빨간 색연필 점검표: 학생이 입력한 과잉일반화 어구(&ldquo;모든/항상/절대&rdquo;) 및 AI 편향 의심 `[신고/점검]` 대사가 실시간으로 모입니다. 도장을 찍어 승인하거나 `[12인기03-04]` 인공지능 윤리 토의 안건으로 전환하세요.
              </div>

              {teacherFlags.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#4a2e1b]/30 p-8 text-center font-jua text-sm text-[#6e472b]">
                  현재 대기 중인 점검 플래그가 없습니다.
                </div>
              ) : (
                teacherFlags.map((flag) => (
                  <div
                    key={flag.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#4a2e1b] bg-white p-3.5"
                  >
                    <div className="max-w-2xl space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#4a2e1b] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                          {flag.roleCode} ({flag.period}차시)
                        </span>
                        <span className="rounded border border-[#b93829] bg-[#fde8e4] px-2 py-0.5 font-jua text-[11px] text-[#b93829]">
                          {flag.kind === 'overgeneralization'
                            ? '과잉일반화 감지'
                            : flag.kind === 'reported_utterance'
                            ? '학생 편향 신고 대사'
                            : '안전 필터 차단'}
                        </span>
                        <span className="text-[11px] text-[#6e472b]">{flag.timestamp}</span>
                      </div>
                      <p className="font-jua text-sm text-[#4a2e1b]">{flag.content}</p>
                      <p className="font-gaegu text-sm font-bold text-[#b93829]">
                        ✎ 교사 메모: {flag.reason}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateTeacherFlagStatus(flag.id, 'approved')}
                        className={`juice-btn rounded-xl border-2 px-3 py-1.5 font-jua text-xs ${
                          flag.status === 'approved'
                            ? 'border-[#2f6f3e] bg-[#2f6f3e] text-[#fcf4e4]'
                            : 'border-[#2f6f3e] bg-[#e5f5e8] text-[#2f6f3e]'
                        }`}
                      >
                        {flag.status === 'approved' ? '수정 승인됨 ✓' : '수정 확인 승인 쾅!'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateTeacherFlagStatus(flag.id, 'held_for_ethics')}
                        className={`juice-btn rounded-xl border-2 px-3 py-1.5 font-jua text-xs ${
                          flag.status === 'held_for_ethics'
                            ? 'border-[#b93829] bg-[#b93829] text-[#fcf4e4]'
                            : 'border-[#b93829] bg-[#fde8e4] text-[#b93829]'
                        }`}
                      >
                        {flag.status === 'held_for_ethics' ? '윤리 안건 상정됨' : '윤리 토의 상정 쾅!'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 탭 ③: 지리 교사 → 정보 교사 차시 교대 자동 인수인계 차트 */}
          {activeTab === 'handover' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-2xl border-2 border-[#4a2e1b] bg-[#e5f0dc] px-4 py-3">
                <div>
                  <span className="rounded bg-[#35532d] px-2 py-0.5 font-jua text-[11px] text-[#fcf4e4]">
                    단독 교대 입실형 융합 수업 핵심 장치
                  </span>
                  <h3 className="mt-1 font-jua text-base text-[#2b4424]">
                    3차시(세계시민과 지리) → 4차시(인공지능 기초·정보) 자동 인수인계서
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleCopyHandover}
                  className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] px-3.5 py-2 font-jua text-xs text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
                >
                  인수인계 차트 복사하기
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="rounded-2xl border-2 border-[#4a2e1b] bg-white p-4">
                  <h4 className="font-jua text-sm text-[#5e8c52]">
                    [지리 교사 인계 완료] 1~3차시 학급 탐구 산출물
                  </h4>
                  <ul className="mt-2 space-y-2 text-xs leading-relaxed text-[#4a2e1b]">
                    <li>
                      • <strong>3반-A모둠 수립 가설({hypothesisType}):</strong> {customHypothesisText}
                    </li>
                    <li>
                      • <strong>학급 공용 DB 승인 지리 팩트:</strong> 총 {approvedFacts.length}건 검증 완료 (
                      {approvedFacts.map((f) => f.regionTag).join(' · ')})
                    </li>
                    <li>
                      • <strong>Day 1 운영 관찰:</strong> 여권 국적 코드(IND/GBR)만 보고 메뉴를 고를 때 해안 어식 문화 및 숨은 육수 오판이 집중 발생함
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl border-2 border-[#4a2e1b] bg-white p-4">
                  <h4 className="font-jua text-sm text-[#d96b43]">
                    [정보 교사 인수 사항] 4~5차시 규칙 공방 지도 포인트
                  </h4>
                  <ul className="mt-2 space-y-2 text-xs leading-relaxed text-[#4a2e1b]">
                    <li>
                      • <strong>노코드 디버깅 목표:</strong> `국가 기본값 &lt; 지역 기본값 &lt; 개인 예외` 계층 우선순위 스탬프 패치 실습
                    </li>
                    <li>
                      • <strong>1인 1예외 규칙 확인:</strong> 모둠원 4인이 각자 역할 코드(`Gate/Geo/Chef/Eco`)로 예외 도장을 1개씩 설계하도록 안내
                    </li>
                    <li>
                      • <strong>윤리·환각 토의 안건({pendingFlags.length}건):</strong> 학생이 신고한 편향 대사 및 과잉일반화 플래그를 수업 도입 3분 토의 자료로 활용
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* 탭 ④: AI 성적 산출 금지 원칙 & 비식별 CSV 내보내기 · 학기 말 일괄 파기 */}
          {activeTab === 'csv' && (
            <div className="space-y-3">
              <div className="rounded-2xl border-[3px] border-[#b93829] bg-[#fde8e4] p-4">
                <h3 className="font-jua text-base text-[#9f2b1e]">
                  교육 평가 윤리 및 개인정보 보호 가드레일 (필수 준수)
                </h3>
                <ul className="mt-1.5 space-y-1 text-xs font-bold leading-relaxed text-[#5c231b]">
                  <li>
                    1. 본 웹게임의 포용·폐기·지리 근거 점수 및 AI 로그를 활용해 학생 성적·등급을 자동 산출하는 것을 엄격히 금지합니다 (`gradedInCourse: false`).
                  </li>
                  <li>
                    2. 학생 실명·학번·연락처는 입력 즉시 정규식으로 마스킹되며, 모든 기록은 `3반-A모둠-Gate` 형식의 순환 역할 코드로만 저장됩니다.
                  </li>
                  <li>
                    3. Groq API 연동 시 무학습(Zero Data Retention) 엔드포인트만 호출하며, 수업 종료 시 아래 버튼으로 브라우저 내 로그를 즉시 일괄 파기합니다.
                  </li>
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#4a2e1b] bg-white p-4">
                <div className="text-xs text-[#4a2e1b]">
                  <p className="font-jua text-sm">
                    현재 보관 중인 비식별 세션 기록: 서빙 정산 {servingHistory.length}건 · 점검 플래그{' '}
                    {teacherFlags.length}건
                  </p>
                  <p className="mt-0.5 text-[#6e472b]">
                    내보낸 CSV 파일은 6차시 교사 직접 루브릭 관찰 및 피드백 참고용으로만 활용하세요.
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportAnonymizedCsv}
                    className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#5e8c52] px-4 py-2 font-jua text-xs text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
                  >
                    비식별 관찰 로그 CSV 다운로드
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      purgeAllLogs();
                      setBannerNotice('수업 종료 후 모든 인터뷰·정산·플래그 로그가 브라우저에서 일괄 파기되었습니다.');
                    }}
                    className="juice-btn rounded-xl border-2 border-[#4a2e1b] bg-[#b93829] px-4 py-2 font-jua text-xs text-[#fcf4e4] shadow-[0_3px_0_#4a2e1b]"
                  >
                    전체 로그 일괄 파기 도장 쾅!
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
