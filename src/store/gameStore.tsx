import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  HYPOTHESIS_PRESETS,
  INITIAL_CLASS_GROUPS,
  INITIAL_GEO_FACTS,
  INITIAL_GUESTS,
  INITIAL_TEACHER_FLAGS,
  ROLE_DEFINITIONS,
  STOCK_PRESETS,
} from '../data/seedData';
import { consumeGroqKeyFromUrlHash } from '../engine/llmClient';
import { evaluateServingDeterministically, resolveGuestRules } from '../engine/ruleEngine';
import { detectOvergeneralization, maskPersonalInfo } from '../engine/safetyFilter';
import type {
  ClosingProposalRecord,
  CourseModuleMode,
  GeoFactCard,
  GroupMonitorSummary,
  GuestMood,
  GuestPersona,
  HierarchicalRuleBlock,
  HypothesisType,
  IngredientId,
  InterviewTurn,
  Period2WorksheetRecord,
  ServingEvaluationResult,
  StockPreset,
  StudentRoleId,
  TeacherFlagItem,
} from '../types/game';
import { sfx } from '../utils/sfx';

const STORAGE_KEY = 'world_kitchen_v1_state';

export type MainAppTab = 'demo' | 'game' | 'design' | 'teacher';
export type DemoStepId = 'design' | 'play';
export type DemoScenarioPreset =
  | 'clean-rules'
  | 'biased-rules'
  | 'wrong-recipe'
  | 'wrong-bias'
  | 'right-answer';

interface PersistedGameState {
  activeMainTab: MainAppTab;
  demoStep: DemoStepId;
  activeScene: 'counter' | 'kitchen';
  currentPeriod: 1 | 2 | 3 | 4 | 5 | 6;
  activeRole: StudentRoleId;
  hypothesisType: HypothesisType;
  customHypothesisText: string;
  activeGuestId: GuestPersona['id'];
  guests: GuestPersona[];
  guestMoodOverride: GuestMood | null;
  interviewsByGuest: Record<string, InterviewTurn[]>;
  selectedPresetId: StockPreset['id'];
  currentStock: Record<IngredientId, number>;
  bowlIngredients: IngredientId[];
  selectedFactCardId: string | null;
  geoFacts: GeoFactCard[];
  servingHistory: ServingEvaluationResult[];
  teacherFlags: TeacherFlagItem[];
  classGroups: GroupMonitorSummary[];
  courseModuleMode: CourseModuleMode;
  closingProposal: ClosingProposalRecord | null;
  period1Confirmed: boolean;
  period2Worksheet: Period2WorksheetRecord | null;
  freeDemoUnlockAll: boolean;
  forceOfflineMode: boolean;
  soundMuted: boolean;
}

function createFreshSeedState(): PersistedGameState {
  const defaultPreset = STOCK_PRESETS[0];
  return {
    activeMainTab: 'demo',
    demoStep: 'design',
    activeScene: 'counter',
    currentPeriod: 3,
    activeRole: 'Geo',
    hypothesisType: 'A',
    customHypothesisText:
      '우리 지역 국제공항 식당에서는 [여권 국적·특별식 대범주 단정] 때문에 [케랄라 해안 등 지역·개인 예외 여행객]이 [포용 실패] 문제를 겪을 것이다.',
    activeGuestId: 'raj',
    guests: structuredClone(INITIAL_GUESTS),
    guestMoodOverride: null,
    interviewsByGuest: {
      raj: [],
      adam: [],
      surin: [],
    },
    selectedPresetId: defaultPreset.id,
    currentStock: { ...defaultPreset.quantities },
    bowlIngredients: [],
    selectedFactCardId: 'fact-kerala-coast',
    geoFacts: structuredClone(INITIAL_GEO_FACTS),
    servingHistory: [],
    teacherFlags: structuredClone(INITIAL_TEACHER_FLAGS),
    classGroups: structuredClone(INITIAL_CLASS_GROUPS),
    courseModuleMode: 'standard-6p',
    closingProposal: null,
    period1Confirmed: false,
    period2Worksheet: null,
    freeDemoUnlockAll: false,
    forceOfflineMode: false,
    soundMuted: false,
  };
}

function applyUrlQueryOverrides(base: PersistedGameState): PersistedGameState {
  if (typeof window === 'undefined') return base;
  const consumedHashKey = consumeGroqKeyFromUrlHash();
  const params = new URLSearchParams(window.location.search);
  const next = { ...base };
  if (consumedHashKey) {
    next.forceOfflineMode = false;
  }
  const p = Number(params.get('period'));
  if (p >= 1 && p <= 6) {
    next.currentPeriod = p as 1 | 2 | 3 | 4 | 5 | 6;
  }
  const tab = params.get('tab');
  if (tab === 'demo' || tab === 'game' || tab === 'design' || tab === 'teacher') {
    next.activeMainTab = tab;
  }
  const dStep = params.get('demoStep');
  if (dStep === 'design' || dStep === 'play') {
    next.demoStep = dStep;
  }
  if (next.activeMainTab === 'demo') {
    next.currentStock = {
      'coconut-veg-broth': Math.max(next.currentStock['coconut-veg-broth'] ?? 0, 4),
      'beef-bone-broth': Math.max(next.currentStock['beef-bone-broth'] ?? 0, 4),
      'white-fish': Math.max(next.currentStock['white-fish'] ?? 0, 4),
      'tofu-veggie': Math.max(next.currentStock['tofu-veggie'] ?? 0, 4),
      'shrimp-shellfish': Math.max(next.currentStock['shrimp-shellfish'] ?? 0, 4),
      'kerala-curry-spice': Math.max(next.currentStock['kerala-curry-spice'] ?? 0, 4),
    };
  }
  const scene = params.get('scene');
  if (scene === 'counter' || scene === 'kitchen') {
    next.activeScene = scene;
  }
  return next;
}

function loadInitialState(): PersistedGameState {
  if (typeof window === 'undefined') return createFreshSeedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return applyUrlQueryOverrides(createFreshSeedState());
    const parsed = JSON.parse(raw) as Partial<PersistedGameState>;
    if (!parsed.guests || !Array.isArray(parsed.guests)) {
      return applyUrlQueryOverrides(createFreshSeedState());
    }
    return applyUrlQueryOverrides({ ...createFreshSeedState(), ...parsed });
  } catch {
    return applyUrlQueryOverrides(createFreshSeedState());
  }
}

interface GameStoreValue extends PersistedGameState {
  activeGuest: GuestPersona;
  activeGuestTurns: InterviewTurn[];
  remainingTokens: number;
  latestReceipt: ServingEvaluationResult | null;
  teacherBinderOpen: boolean;
  period4TimeoutOpen: boolean;
  npcCreatorOpen: boolean;
  closingModalOpen: boolean;
  scrapbookOpen: boolean;
  detectiveOpen: boolean;
  setTeacherBinderOpen: (open: boolean) => void;
  setPeriod4TimeoutOpen: (open: boolean) => void;
  setNpcCreatorOpen: (open: boolean) => void;
  setClosingModalOpen: (open: boolean) => void;
  setScrapbookOpen: (open: boolean) => void;
  setDetectiveOpen: (open: boolean) => void;
  setFreeDemoUnlockAll: (unlock: boolean) => void;
  confirmPeriod1Hypothesis: (type: HypothesisType, customStatement?: string) => void;
  submitPeriod2Worksheet: (
    draft: Omit<Period2WorksheetRecord, 'passed' | 'completedAt'>
  ) => { passed: boolean; message: string };
  setCourseModuleMode: (mode: CourseModuleMode) => void;
  submitClosingProposal: (
    draft: Omit<ClosingProposalRecord, 'authoredByCode' | 'submittedAt'>
  ) => void;
  addCustomGuest: (guest: GuestPersona) => { flagged: boolean; guidance?: string };
  setActiveMainTab: (tab: MainAppTab) => void;
  setDemoStep: (step: DemoStepId) => void;
  applyDemoPreset: (preset: DemoScenarioPreset) => void;
  updateGuestOrderClue: (guestId: GuestPersona['id'], clue: string) => void;
  setActiveScene: (scene: 'counter' | 'kitchen') => void;
  setCurrentPeriod: (period: 1 | 2 | 3 | 4 | 5 | 6) => void;
  setActiveRole: (role: StudentRoleId) => void;
  setHypothesisType: (type: HypothesisType, customStatement?: string) => void;
  selectGuest: (guestId: GuestPersona['id']) => void;
  selectStockPreset: (presetId: StockPreset['id']) => void;
  recordInterviewTurn: (turn: Omit<InterviewTurn, 'id' | 'timestamp' | 'reportedAsBiased'>) => void;
  recordSafetyBlockFlag: (content: string, reason: string) => void;
  reportUtteranceAsBiased: (guestId: GuestPersona['id'], turnId: string | 'initial-clue', utteranceText: string) => void;
  initialClueMaskedByGuest: Record<string, boolean>;
  addGeoFactCard: (params: {
    scale: GeoFactCard['scale'];
    regionTag: string;
    title: string;
    summary: string;
    source1: string;
    source2: string;
  }) => { ok: boolean; flagged: boolean; message: string };
  setSelectedFactCardId: (id: string | null) => void;
  toggleBowlIngredient: (id: IngredientId) => { ok: boolean; reason?: string };
  clearBowl: () => void;
  toggleRuleStamp: (guestId: GuestPersona['id'], ruleId: string) => void;
  addPersonalExceptionStamp: (
    guestId: GuestPersona['id'],
    block: Omit<HierarchicalRuleBlock, 'id' | 'level' | 'enabled'>
  ) => { flagged: boolean; guidance?: string };
  serveCurrentBowl: () => ServingEvaluationResult;
  dismissLatestReceipt: () => void;
  updateTeacherFlagStatus: (flagId: string, status: TeacherFlagItem['status']) => void;
  toggleSoundMuted: () => void;
  setForceOfflineMode: (offline: boolean) => void;
  purgeAllLogs: () => void;
  resetDemoInOneSecond: () => void;
}

const GameStoreContext = createContext<GameStoreValue | null>(null);

export const GameStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedGameState>(loadInitialState);
  const [latestReceipt, setLatestReceipt] = useState<ServingEvaluationResult | null>(null);
  const [teacherBinderOpen, setTeacherBinderOpen] = useState(false);
  const [period4TimeoutOpen, setPeriod4TimeoutOpen] = useState(false);
  const [npcCreatorOpen, setNpcCreatorOpen] = useState(false);
  const [closingModalOpen, setClosingModalOpen] = useState(false);
  const [scrapbookOpen, setScrapbookOpen] = useState(false);
  const [detectiveOpen, setDetectiveOpen] = useState(false);
  const [initialClueMaskedByGuest, setInitialClueMaskedByGuest] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const handleHashChange = () => {
      const consumed = consumeGroqKeyFromUrlHash();
      if (consumed) {
        setState((prev) => ({ ...prev, forceOfflineMode: false }));
      }
    };
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    sfx.setMuted(state.soundMuted);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  const activeGuest = useMemo(
    () => state.guests.find((g) => g.id === state.activeGuestId) ?? state.guests[0],
    [state.guests, state.activeGuestId]
  );

  const activeGuestTurns = useMemo(
    () => state.interviewsByGuest[activeGuest.id] ?? [],
    [state.interviewsByGuest, activeGuest.id]
  );

  const remainingTokens = Math.max(0, 5 - activeGuestTurns.length);

  const setActiveMainTab = (tab: MainAppTab) => {
    setLatestReceipt(null);
    setState((prev) => {
      // 시연 모드 진입 시 모든 식재료(금기 오답 체험용 사골·새우 포함) 넉넉히 준비
      const demoStock =
        tab === 'demo'
          ? {
              'coconut-veg-broth': Math.max(prev.currentStock['coconut-veg-broth'] ?? 0, 4),
              'beef-bone-broth': Math.max(prev.currentStock['beef-bone-broth'] ?? 0, 4),
              'white-fish': Math.max(prev.currentStock['white-fish'] ?? 0, 4),
              'tofu-veggie': Math.max(prev.currentStock['tofu-veggie'] ?? 0, 4),
              'shrimp-shellfish': Math.max(prev.currentStock['shrimp-shellfish'] ?? 0, 4),
              'kerala-curry-spice': Math.max(prev.currentStock['kerala-curry-spice'] ?? 0, 4),
            }
          : prev.currentStock;
      return { ...prev, activeMainTab: tab, currentStock: demoStock };
    });
  };

  const setDemoStep = (step: DemoStepId) => {
    sfx.playPop();
    setLatestReceipt(null);
    setState((prev) => ({
      ...prev,
      activeMainTab: 'demo',
      demoStep: step,
      currentStock: {
        'coconut-veg-broth': Math.max(prev.currentStock['coconut-veg-broth'] ?? 0, 4),
        'beef-bone-broth': Math.max(prev.currentStock['beef-bone-broth'] ?? 0, 4),
        'white-fish': Math.max(prev.currentStock['white-fish'] ?? 0, 4),
        'tofu-veggie': Math.max(prev.currentStock['tofu-veggie'] ?? 0, 4),
        'shrimp-shellfish': Math.max(prev.currentStock['shrimp-shellfish'] ?? 0, 4),
        'kerala-curry-spice': Math.max(prev.currentStock['kerala-curry-spice'] ?? 0, 4),
      },
    }));
  };

  const updateGuestOrderClue = (guestId: GuestPersona['id'], clue: string) => {
    const masked = maskPersonalInfo(clue).masked;
    setState((prev) => ({
      ...prev,
      guests: prev.guests.map((g) =>
        g.id === guestId ? { ...g, initialOrderClue: masked, patchedOrderClue: masked } : g
      ),
    }));
  };

  const applyDemoPreset = (preset: DemoScenarioPreset) => {
    setLatestReceipt(null);
    if (preset === 'clean-rules' || preset === 'biased-rules') {
      sfx.playStampThud();
    } else {
      sfx.playPlop();
    }

    setState((prev) => {
      // 편향 버그 시나리오인데 현재 손님에 편향 규칙이 없으면 라지로 전환
      const currentTarget =
        prev.guests.find((g) => g.id === prev.activeGuestId) ?? prev.guests[0];
      const hasBiasRule = currentTarget.rules.some((r) => r.isStereotypeBug);
      const targetId =
        (preset === 'wrong-bias' || preset === 'biased-rules') && !hasBiasRule
          ? 'raj'
          : currentTarget.id;

      const wantBiased = preset === 'biased-rules' || preset === 'wrong-bias';

      const updatedGuests = prev.guests.map((g) => {
        if (g.id !== targetId) return g;
        return {
          ...g,
          rules: g.rules.map((r) => {
            if (wantBiased) {
              if (r.isStereotypeBug) return { ...r, enabled: true };
              if (r.level === 'region_default') return { ...r, enabled: false };
              return r;
            }
            if (r.isStereotypeBug) return { ...r, enabled: false };
            if (r.level === 'region_default' || r.level === 'personal_exception') {
              return { ...r, enabled: true };
            }
            return r;
          }),
        };
      });

      const updatedTarget = updatedGuests.find((g) => g.id === targetId) ?? updatedGuests[0];
      const resolved = resolveGuestRules(updatedTarget);

      if (preset === 'clean-rules' || preset === 'biased-rules') {
        return {
          ...prev,
          activeGuestId: targetId,
          guests: updatedGuests,
          guestMoodOverride: null,
        };
      }

      let nextBowl: IngredientId[] = [];
      if (preset === 'wrong-recipe') {
        if (targetId === 'adam') {
          nextBowl = ['beef-bone-broth', 'white-fish', 'kerala-curry-spice'];
        } else {
          nextBowl = ['beef-bone-broth', 'shrimp-shellfish', 'kerala-curry-spice'];
        }
      } else if (preset === 'wrong-bias') {
        nextBowl = ['coconut-veg-broth', 'white-fish', 'kerala-curry-spice'];
      } else {
        // right-answer
        const mainProtein: IngredientId =
          targetId === 'surin' || resolved.forbiddenSet.has('white-fish')
            ? 'tofu-veggie'
            : 'white-fish';
        nextBowl = ['coconut-veg-broth', mainProtein, 'kerala-curry-spice'];
      }

      const fullStock: Record<IngredientId, number> = {
        'coconut-veg-broth': 4,
        'beef-bone-broth': 4,
        'white-fish': 4,
        'tofu-veggie': 4,
        'shrimp-shellfish': 4,
        'kerala-curry-spice': 4,
      };
      for (const ing of nextBowl) {
        fullStock[ing] = Math.max(1, fullStock[ing] - 1);
      }

      return {
        ...prev,
        activeMainTab: 'demo',
        demoStep: 'play',
        activeScene: 'kitchen',
        activeGuestId: targetId,
        guests: updatedGuests,
        guestMoodOverride: null,
        currentStock: fullStock,
        bowlIngredients: nextBowl,
        selectedFactCardId: updatedTarget.recommendedFactCardIds[0] ?? 'fact-kerala-coast',
      };
    });
  };

  const setActiveScene = (scene: 'counter' | 'kitchen') => {
    sfx.playPop();
    setState((prev) => ({
      ...prev,
      activeMainTab: prev.activeMainTab === 'demo' ? 'demo' : 'game',
      activeScene: scene,
    }));
  };

  const setCurrentPeriod = (period: 1 | 2 | 3 | 4 | 5 | 6) => {
    setLatestReceipt(null);
    setScrapbookOpen(false);
    setDetectiveOpen(false);
    setNpcCreatorOpen(false);
    setClosingModalOpen(false);

    setState((prev) => {
      const customGuest = prev.guests.find((g) => g.isCustom);
      let nextMainTab: MainAppTab =
        period === 3 || period === 5 ? 'game' : 'design';
      let nextScene: 'counter' | 'kitchen' = 'counter';
      let nextGuestId = prev.activeGuestId;
      let nextRole: StudentRoleId = prev.activeRole;
      let nextMood: GuestMood | null = null;
      let nextFactId = prev.selectedFactCardId;

      if (period === 1) {
        nextGuestId = 'raj';
        nextRole = 'Gate';
        nextMood = 'troubled';
      } else if (period === 2) {
        nextGuestId = 'adam';
        nextRole = 'Gate';
        nextMood = null;
        nextFactId = 'fact-london-pakistani';
      } else if (period === 3) {
        nextScene = 'counter';
        nextGuestId = 'raj';
        nextRole = 'Geo';
        nextMood = null;
        nextFactId = 'fact-kerala-coast';
      } else if (period === 4) {
        nextGuestId = 'raj';
        nextRole = 'Chef';
        nextMood = null;
      } else if (period === 5) {
        nextScene = 'counter';
        nextGuestId = customGuest ? customGuest.id : 'surin';
        nextRole = 'Eco';
        nextMood = null;
        nextFactId = customGuest?.recommendedFactCardIds[0] ?? 'fact-penang-shared';
      } else if (period === 6) {
        nextRole = 'Eco';
        nextMood = prev.servingHistory.some((s) => s.passedInclusion) ? 'happy' : 'default';
      }

      return {
        ...prev,
        activeMainTab: nextMainTab,
        currentPeriod: period,
        activeScene: nextScene,
        activeGuestId: nextGuestId,
        activeRole: nextRole,
        guestMoodOverride: nextMood,
        bowlIngredients: [],
        selectedFactCardId: nextFactId,
        classGroups: prev.classGroups.map((grp) =>
          grp.groupCode === '3반-A모둠' ? { ...grp, currentPeriod: period } : grp
        ),
      };
    });
  };

  const setFreeDemoUnlockAll = (unlock: boolean) => {
    sfx.playPop();
    setState((prev) => ({ ...prev, freeDemoUnlockAll: unlock }));
  };

  const confirmPeriod1Hypothesis = (type: HypothesisType, customStatement?: string) => {
    setHypothesisType(type, customStatement);
    setState((prev) => ({ ...prev, period1Confirmed: true }));
  };

  const submitPeriod2Worksheet: GameStoreValue['submitPeriod2Worksheet'] = (draft) => {
    const passed =
      draft.clue1Scale === 'nation_default' &&
      draft.clue2Scale === 'region_default' &&
      draft.clue3Scale === 'personal_exception' &&
      draft.finalBrothDecision === 'forbid-beef';

    const record: Period2WorksheetRecord = {
      ...draft,
      passed,
      completedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    };
    setState((prev) => ({ ...prev, period2Worksheet: record }));

    if (passed) {
      return {
        passed: true,
        message: '정답! [국가 기본값 < 지역·이주 기본값 < 개인 예외] 우선순위로 사골 육수가 차단됩니다!',
      };
    }
    return {
      passed: false,
      message:
        '다시 확인해 보세요! 단서 ① 국가 기본값 · 단서 ② 지역·이주 기본값 · 단서 ③ 개인 예외 · 최종 판정은 사골 금지입니다.',
    };
  };

  const setActiveRole = (role: StudentRoleId) => {
    sfx.playPop();
    setState((prev) => ({ ...prev, activeRole: role }));
  };

  const setHypothesisType = (type: HypothesisType, customStatement?: string) => {
    sfx.playPop();
    const preset = HYPOTHESIS_PRESETS[type];
    const statement =
      customStatement ??
      `우리 지역 국제공항 식당에서는 [${preset.cause}] 때문에 [${preset.targetGuest}]이 [${preset.expectedProblem}] 문제를 겪을 것이다.`;

    setState((prev) => ({
      ...prev,
      hypothesisType: type,
      customHypothesisText: statement,
      classGroups: prev.classGroups.map((grp) =>
        grp.groupCode === '3반-A모둠'
          ? { ...grp, hypothesisType: type, hypothesisStatement: statement }
          : grp
      ),
    }));
  };

  const selectGuest = (guestId: GuestPersona['id']) => {
    sfx.playPop();
    setLatestReceipt(null);
    setState((prev) => {
      const target = prev.guests.find((g) => g.id === guestId);
      return {
        ...prev,
        activeGuestId: guestId,
        guestMoodOverride: null,
        bowlIngredients: [],
        selectedFactCardId: target?.recommendedFactCardIds[0] ?? prev.selectedFactCardId,
      };
    });
  };

  const selectStockPreset = (presetId: StockPreset['id']) => {
    const found = STOCK_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    sfx.playPop();
    setState((prev) => ({
      ...prev,
      selectedPresetId: presetId,
      currentStock: { ...found.quantities },
      bowlIngredients: [],
    }));
  };

  const recordInterviewTurn: GameStoreValue['recordInterviewTurn'] = (turn) => {
    const newTurn: InterviewTurn = {
      ...turn,
      id: `turn-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
      reportedAsBiased: false,
    };
    setState((prev) => {
      const existing = prev.interviewsByGuest[activeGuest.id] ?? [];
      const nextTurns = [...existing, newTurn];
      return {
        ...prev,
        interviewsByGuest: {
          ...prev.interviewsByGuest,
          [activeGuest.id]: nextTurns,
        },
        classGroups: prev.classGroups.map((grp) =>
          grp.groupCode === '3반-A모둠'
            ? { ...grp, tokensUsed: Math.min(5, nextTurns.length) }
            : grp
        ),
      };
    });
  };

  const recordSafetyBlockFlag = (content: string, reason: string) => {
    const roleCode = ROLE_DEFINITIONS[state.activeRole].codeSuffix;
    const item: TeacherFlagItem = {
      id: `flag-${Date.now()}`,
      groupCode: '3반-A모둠',
      roleCode,
      kind: 'blocked_input',
      content,
      reason,
      status: 'pending',
      period: state.currentPeriod,
      timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    };
    setState((prev) => ({ ...prev, teacherFlags: [item, ...prev.teacherFlags] }));
  };

  const reportUtteranceAsBiased: GameStoreValue['reportUtteranceAsBiased'] = (
    guestId,
    turnId,
    utteranceText
  ) => {
    sfx.playStampThud();
    if (turnId === 'initial-clue') {
      setInitialClueMaskedByGuest((prev) => ({ ...prev, [guestId]: true }));
    }
    const roleCode = ROLE_DEFINITIONS[state.activeRole].codeSuffix;
    const flag: TeacherFlagItem = {
      id: `flag-report-${Date.now()}`,
      groupCode: '3반-A모둠',
      roleCode,
      kind: 'reported_utterance',
      content: utteranceText,
      reason: '학생이 편향·환각 의심 대사로 [신고/점검] 요청 → 즉시 가림 처리 및 [12인기03-04] 윤리 토의 안건 등록',
      status: 'held_for_ethics',
      period: state.currentPeriod,
      timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    };

    setState((prev) => ({
      ...prev,
      interviewsByGuest: {
        ...prev.interviewsByGuest,
        [guestId]: (prev.interviewsByGuest[guestId] ?? []).map((t) =>
          t.id === turnId
            ? { ...t, reportedAsBiased: true, reportReason: '편향·환각 점검 가림 처리됨' }
            : t
        ),
      },
      teacherFlags: [flag, ...prev.teacherFlags],
    }));
  };

  const addGeoFactCard: GameStoreValue['addGeoFactCard'] = ({
    scale,
    regionTag,
    title,
    summary,
    source1,
    source2,
  }) => {
    if (!source1.trim() || !source2.trim()) {
      return {
        ok: false,
        flagged: true,
        message: '3차시 원칙: 추가 지리 팩트는 신뢰 출처 2개를 모두 입력해야 등록됩니다!',
      };
    }
    const overgen = detectOvergeneralization(`${title} ${summary}`);
    const roleCode = ROLE_DEFINITIONS[state.activeRole].codeSuffix;

    const newCard: GeoFactCard = {
      id: `fact-custom-${Date.now()}`,
      scale,
      regionTag: regionTag.trim() || '모둠 리서치',
      title: title.trim(),
      summary: summary.trim(),
      sources: [source1.trim(), source2.trim()],
      status: overgen.flagged ? 'flagged' : 'approved',
      flagReason: overgen.guidance,
      authoredByRole: roleCode,
      linkedGuestIds: [activeGuest.id],
    };

    setState((prev) => {
      const nextFlags = [...prev.teacherFlags];
      if (overgen.flagged) {
        nextFlags.unshift({
          id: `flag-fact-${Date.now()}`,
          groupCode: '3반-A모둠',
          roleCode,
          kind: 'overgeneralization',
          content: `[추가 팩트] ${newCard.title}: ${newCard.summary}`,
          reason: overgen.guidance ?? '과잉일반화 표현 자동 감지',
          status: 'pending',
          period: prev.currentPeriod,
          timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
        });
      }
      return {
        ...prev,
        geoFacts: [newCard, ...prev.geoFacts],
        selectedFactCardId: overgen.flagged ? prev.selectedFactCardId : newCard.id,
        teacherFlags: nextFlags,
      };
    });

    return {
      ok: true,
      flagged: overgen.flagged,
      message: overgen.flagged
        ? `주의! ${overgen.guidance} (교사 바인더 플래그 대기열에 보류 등록되었습니다.)`
        : '검증 팩트 카드가 학급 공용 DB에 등록되고 현재 조리 근거로 선택되었습니다!',
    };
  };

  const setSelectedFactCardId = (id: string | null) => {
    sfx.playPop();
    setState((prev) => ({ ...prev, selectedFactCardId: id }));
  };

  const addCustomGuest: GameStoreValue['addCustomGuest'] = (newGuest) => {
    sfx.playStampThud();
    const combinedText = [
      newGuest.initialOrderClue,
      ...newGuest.creativeTraits,
      ...newGuest.rules.map((r) => `${r.conditionLabel} ${r.effectSummary}`),
    ].join(' ');
    const overgen = detectOvergeneralization(combinedText);
    const roleCode = ROLE_DEFINITIONS[state.activeRole].codeSuffix;

    setState((prev) => {
      const nextFlags = [...prev.teacherFlags];
      if (overgen.flagged) {
        nextFlags.unshift({
          id: `flag-npc-${Date.now()}`,
          groupCode: '3반-A모둠',
          roleCode,
          kind: 'overgeneralization',
          content: `[커스텀 NPC: ${newGuest.nameKo}] ${newGuest.initialOrderClue}`,
          reason: overgen.guidance ?? '과잉일반화 표현 감지',
          status: 'pending',
          period: prev.currentPeriod,
          timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
        });
      }
      return {
        ...prev,
        activeScene: 'counter',
        activeGuestId: newGuest.id,
        guestMoodOverride: null,
        bowlIngredients: [],
        selectedFactCardId: newGuest.recommendedFactCardIds[0] ?? prev.selectedFactCardId,
        guests: [...prev.guests, newGuest],
        interviewsByGuest: {
          ...prev.interviewsByGuest,
          [newGuest.id]: [],
        },
        teacherFlags: nextFlags,
      };
    });

    return { flagged: overgen.flagged, guidance: overgen.guidance };
  };

  const toggleBowlIngredient = (id: IngredientId): { ok: boolean; reason?: string } => {
    const alreadyInBowl = state.bowlIngredients.includes(id);
    if (alreadyInBowl) {
      sfx.playPop();
      setState((prev) => ({
        ...prev,
        bowlIngredients: prev.bowlIngredients.filter((item) => item !== id),
        currentStock: {
          ...prev.currentStock,
          [id]: (prev.currentStock[id] ?? 0) + 1,
        },
      }));
      return { ok: true };
    }

    if ((state.currentStock[id] ?? 0) <= 0) {
      return {
        ok: false,
        reason: '발주 재고가 모두 소진되었습니다! 셰프 수첩에서 발주 프리셋을 변경하거나 재고를 확인하세요.',
      };
    }

    sfx.playPlop();
    setState((prev) => ({
      ...prev,
      bowlIngredients: [...prev.bowlIngredients, id],
      currentStock: {
        ...prev.currentStock,
        [id]: Math.max(0, (prev.currentStock[id] ?? 0) - 1),
      },
    }));
    return { ok: true };
  };

  const clearBowl = () => {
    sfx.playPop();
    setState((prev) => {
      const restored = { ...prev.currentStock };
      for (const ing of prev.bowlIngredients) {
        restored[ing] = (restored[ing] ?? 0) + 1;
      }
      return {
        ...prev,
        bowlIngredients: [],
        currentStock: restored,
      };
    });
  };

  const toggleRuleStamp = (guestId: GuestPersona['id'], ruleId: string) => {
    sfx.playStampThud();
    setState((prev) => {
      const updatedGuests = prev.guests.map((g) => {
        if (g.id !== guestId) return g;
        const nextRules = g.rules.map((r) => (r.id === ruleId ? { ...r, enabled: !r.enabled } : r));
        return { ...g, rules: nextRules };
      });
      const targetGuest = updatedGuests.find((g) => g.id === guestId);
      const resolved = targetGuest ? resolveGuestRules(targetGuest) : null;
      const patchDone = resolved ? !resolved.hasActiveStereotypeBug : false;

      return {
        ...prev,
        guests: updatedGuests,
        guestMoodOverride: null,
        classGroups: prev.classGroups.map((grp) =>
          grp.groupCode === '3반-A모둠' ? { ...grp, patchCompleted: patchDone } : grp
        ),
      };
    });
  };

  const addPersonalExceptionStamp: GameStoreValue['addPersonalExceptionStamp'] = (guestId, block) => {
    sfx.playStampThud();
    const overgen = detectOvergeneralization(`${block.conditionLabel} ${block.effectSummary}`);
    const newBlock: HierarchicalRuleBlock = {
      ...block,
      id: `rule-exc-${Date.now()}`,
      level: 'personal_exception',
      enabled: true,
    };

    setState((prev) => {
      const nextFlags = [...prev.teacherFlags];
      if (overgen.flagged) {
        nextFlags.unshift({
          id: `flag-rule-${Date.now()}`,
          groupCode: '3반-A모둠',
          roleCode: block.authoredByCode,
          kind: 'overgeneralization',
          content: `[예외 규칙] ${block.conditionLabel} → ${block.effectSummary}`,
          reason: overgen.guidance ?? '과잉일반화 표현 감지',
          status: 'pending',
          period: prev.currentPeriod,
          timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
        });
      }

      return {
        ...prev,
        guests: prev.guests.map((g) =>
          g.id === guestId ? { ...g, rules: [...g.rules, newBlock] } : g
        ),
        teacherFlags: nextFlags,
        classGroups: prev.classGroups.map((grp) =>
          grp.groupCode === '3반-A모둠'
            ? { ...grp, exceptionRulesSubmitted: Math.min(4, grp.exceptionRulesSubmitted + 1) }
            : grp
        ),
      };
    });

    return { flagged: overgen.flagged, guidance: overgen.guidance };
  };

  const serveCurrentBowl = (): ServingEvaluationResult => {
    sfx.playBellDing();
    window.setTimeout(() => sfx.playReceiptPrint(), 220);

    const selectedFactCard =
      state.geoFacts.find((f) => f.id === state.selectedFactCardId && f.status === 'approved') ?? null;

    const evaluation = evaluateServingDeterministically({
      guest: activeGuest,
      selectedIngredients: state.bowlIngredients,
      selectedFactCard,
      stockAfterCooking: state.currentStock,
    });

    setLatestReceipt(evaluation);
    setState((prev) => ({
      ...prev,
      guestMoodOverride: evaluation.guestMood,
      servingHistory: [evaluation, ...prev.servingHistory],
      classGroups: prev.classGroups.map((grp) =>
        grp.groupCode === '3반-A모둠'
          ? {
              ...grp,
              inclusionRate: evaluation.inclusionScore,
              wasteRate: Math.max(0, 100 - evaluation.wasteReductionScore),
            }
          : grp
      ),
    }));

    return evaluation;
  };

  const dismissLatestReceipt = () => {
    sfx.playPaperFlip();
    setLatestReceipt(null);
  };

  const updateTeacherFlagStatus = (flagId: string, status: TeacherFlagItem['status']) => {
    sfx.playStampThud();
    setState((prev) => ({
      ...prev,
      teacherFlags: prev.teacherFlags.map((f) => (f.id === flagId ? { ...f, status } : f)),
    }));
  };

  const toggleSoundMuted = () => {
    setState((prev) => {
      const nextMuted = !prev.soundMuted;
      sfx.setMuted(nextMuted);
      if (!nextMuted) sfx.playPop();
      return { ...prev, soundMuted: nextMuted };
    });
  };

  const setForceOfflineMode = (offline: boolean) => {
    sfx.playPop();
    setState((prev) => ({ ...prev, forceOfflineMode: offline }));
  };

  const setCourseModuleMode = (mode: CourseModuleMode) => {
    sfx.playStampThud();
    if (mode === 'geo-only' || mode === 'compact-3p') {
      setNpcCreatorOpen(false);
    }
    setState((prev) => ({ ...prev, courseModuleMode: mode }));
  };

  const submitClosingProposal: GameStoreValue['submitClosingProposal'] = (draft) => {
    sfx.playStampThud();
    const roleCode = ROLE_DEFINITIONS[state.activeRole].codeSuffix;
    const cleanSolution = maskPersonalInfo(draft.solutionOneLiner.trim()).masked;
    const cleanLimit = maskPersonalInfo(draft.aiLimitationNote.trim()).masked;
    const record: ClosingProposalRecord = {
      selectedStamps: draft.selectedStamps,
      solutionOneLiner: cleanSolution,
      aiLimitationNote: cleanLimit,
      authoredByCode: roleCode,
      submittedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
    };
    setState((prev) => ({ ...prev, closingProposal: record }));
  };

  const purgeAllLogs = () => {
    sfx.playStampThud();
    setLatestReceipt(null);
    setState((prev) => ({
      ...prev,
      interviewsByGuest: { raj: [], adam: [], surin: [] },
      servingHistory: [],
      teacherFlags: [],
      closingProposal: null,
      period1Confirmed: false,
      period2Worksheet: null,
    }));
  };

  const resetDemoInOneSecond = () => {
    sfx.playBellDing();
    const fresh = createFreshSeedState();
    fresh.soundMuted = state.soundMuted;
    setLatestReceipt(null);
    setTeacherBinderOpen(false);
    setPeriod4TimeoutOpen(false);
    setNpcCreatorOpen(false);
    setClosingModalOpen(false);
    setScrapbookOpen(false);
    setDetectiveOpen(false);
    setInitialClueMaskedByGuest({});
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
  };

  const value: GameStoreValue = {
    ...state,
    activeGuest,
    activeGuestTurns,
    remainingTokens,
    latestReceipt,
    teacherBinderOpen,
    period4TimeoutOpen,
    npcCreatorOpen,
    closingModalOpen,
    scrapbookOpen,
    detectiveOpen,
    setTeacherBinderOpen,
    setPeriod4TimeoutOpen,
    setNpcCreatorOpen,
    setClosingModalOpen,
    setScrapbookOpen,
    setDetectiveOpen,
    setFreeDemoUnlockAll,
    confirmPeriod1Hypothesis,
    submitPeriod2Worksheet,
    setCourseModuleMode,
    submitClosingProposal,
    addCustomGuest,
    setActiveMainTab,
    setDemoStep,
    applyDemoPreset,
    updateGuestOrderClue,
    setActiveScene,
    setCurrentPeriod,
    setActiveRole,
    setHypothesisType,
    selectGuest,
    selectStockPreset,
    recordInterviewTurn,
    recordSafetyBlockFlag,
    reportUtteranceAsBiased,
    initialClueMaskedByGuest,
    addGeoFactCard,
    setSelectedFactCardId,
    toggleBowlIngredient,
    clearBowl,
    toggleRuleStamp,
    addPersonalExceptionStamp,
    serveCurrentBowl,
    dismissLatestReceipt,
    updateTeacherFlagStatus,
    toggleSoundMuted,
    setForceOfflineMode,
    purgeAllLogs,
    resetDemoInOneSecond,
  };

  return <GameStoreContext.Provider value={value}>{children}</GameStoreContext.Provider>;
};

export function useGameStore(): GameStoreValue {
  const ctx = useContext(GameStoreContext);
  if (!ctx) {
    throw new Error('useGameStore must be used inside GameStoreProvider');
  }
  return ctx;
}
