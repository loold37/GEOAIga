export type HypothesisType = 'A' | 'B' | 'C' | 'D';

export type StudentRoleId = 'Gate' | 'Geo' | 'Chef' | 'Eco';

export type CourseModuleMode = 'standard-6p' | 'compact-3p' | 'geo-only' | 'info-only';

export type ProposalStampId = 'menu-broth-icon' | 'shared-local-base' | 'scale-precheck';

export interface ClosingProposalRecord {
  selectedStamps: ProposalStampId[];
  solutionOneLiner: string;
  aiLimitationNote: string;
  authoredByCode: string;
  submittedAt: string;
}

export interface Period2WorksheetRecord {
  clue1Scale: RuleScaleLevel;
  clue2Scale: RuleScaleLevel;
  clue3Scale: RuleScaleLevel;
  finalBrothDecision: 'forbid-beef' | 'allow-beef';
  passed: boolean;
  completedAt: string;
}

export type RuleScaleLevel = 'nation_default' | 'region_default' | 'personal_exception';

export type GuestMood = 'default' | 'happy' | 'troubled';

export type IngredientId =
  | 'coconut-veg-broth'
  | 'beef-bone-broth'
  | 'white-fish'
  | 'tofu-veggie'
  | 'shrimp-shellfish'
  | 'kerala-curry-spice';

export type IngredientCategory = 'broth' | 'protein' | 'seasoning';

export interface IngredientItem {
  id: IngredientId;
  name: string;
  shortName: string;
  category: IngredientCategory;
  isSharedLocalBase: boolean;
  perishabilityWeight: number;
  dietaryTags: {
    containsBeef: boolean;
    containsPork: boolean;
    containsFish: boolean;
    containsShellfish: boolean;
    isVegetarian: boolean;
    isHalalFriendly: boolean;
  };
  hiddenIngredientNote: string;
  description: string;
  colorHex: string;
}

export interface StockPreset {
  id: 'eco-shared' | 'balanced-standard' | 'overstock-diverse';
  name: string;
  subtitle: string;
  quantities: Record<IngredientId, number>;
  ecoNote: string;
}

export interface GeoFactCard {
  id: string;
  scale: '국가·제도' | '지역' | '이주·개인' | '환경·조리';
  regionTag: string;
  title: string;
  summary: string;
  sources: [string, string];
  status: 'approved' | 'flagged' | 'pending';
  flagReason?: string;
  authoredByRole?: string;
  linkedGuestIds: string[];
}

export interface HierarchicalRuleBlock {
  id: string;
  level: RuleScaleLevel;
  conditionLabel: string;
  effectSummary: string;
  authoredByCode: string;
  enabled: boolean;
  isStereotypeBug?: boolean;
  allowFish?: boolean;
  allowShellfish?: boolean;
  allowBeefBroth?: boolean;
  requireVegetarianOnly?: boolean;
  preferredIngredients?: IngredientId[];
  forbiddenIngredients?: IngredientId[];
}

export interface GuestPersona {
  id: string;
  isCustom?: boolean;
  nameKo: string;
  nameEn: string;
  ageGroup: string;
  passportCode: string;
  nationalityLabel: string;
  birthOrResidence: string;
  departureAirport: string;
  transitAirport: string;
  arrivalAirport: string;
  flightNo: string;
  boardingGate: string;
  iataMealNote: string;
  targetHypothesis: HypothesisType;
  sprites: Record<GuestMood, string>;
  fixedGeoFacts: string[];
  creativeTraits: string[];
  initialOrderClue: string;
  patchedOrderClue: string;
  rules: HierarchicalRuleBlock[];
  offlineQA: {
    keywords: string[];
    answerWhenBiased?: string;
    answerNormal: string;
  }[];
  fallbackReplyBiased?: string;
  fallbackReplyNormal: string;
  recommendedFactCardIds: string[];
}

export interface InterviewTurn {
  id: string;
  question: string;
  maskedQuestion: string;
  answer: string;
  source: 'groq-llm' | 'offline-template';
  timestamp: string;
  reportedAsBiased: boolean;
  reportReason?: string;
}

export interface RuleReasoningLine {
  step: number;
  scaleBadge: string;
  ruleLabel: string;
  verdict: 'pass' | 'override' | 'violation' | 'bonus';
  detail: string;
}

export interface ServingEvaluationResult {
  id: string;
  guestId: GuestPersona['id'];
  guestName: string;
  selectedIngredients: IngredientId[];
  selectedFactCardId: string | null;
  inclusionScore: number;
  wasteReductionScore: number;
  geoEvidenceScore: number;
  passedInclusion: boolean;
  triggeredStereotypeBug?: boolean;
  unusedStockUnits: number;
  sharedBaseUsed: boolean;
  reasoningLines: RuleReasoningLine[];
  guestReactionLine: string;
  guestMood: GuestMood;
  gradedInCourse: false;
  timestamp: string;
}

export interface TeacherFlagItem {
  id: string;
  groupCode: string;
  roleCode: string;
  kind: 'overgeneralization' | 'reported_utterance' | 'blocked_input';
  content: string;
  reason: string;
  status: 'pending' | 'approved' | 'held_for_ethics';
  period: number;
  timestamp: string;
}

export interface GroupMonitorSummary {
  groupCode: string;
  groupName: string;
  hypothesisType: HypothesisType;
  hypothesisStatement: string;
  currentPeriod: number;
  tokensUsed: number;
  tokensMax: number;
  factSheetApproved: boolean;
  exceptionRulesSubmitted: number;
  patchCompleted: boolean;
  inclusionRate: number;
  wasteRate: number;
}
