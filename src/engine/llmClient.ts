import type { GuestPersona } from '../types/game';
import { resolveGuestRules } from './ruleEngine';
import { checkInputSafety, maskPersonalInfo } from './safetyFilter';

const GROQ_CHAT_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS_ENDPOINT = 'https://api.groq.com/openai/v1/models';
const GROQ_STORAGE_KEY = 'wk_groq_api_key';
export const GROQ_KEY_CHANGED_EVENT = 'wk-groq-key-changed';
export const GITHUB_PAGES_BASE_URL = 'https://loold37.github.io/GEOAIga/';

export const PRIMARY_GROQ_MODEL = 'openai/gpt-oss-120b';
export const FALLBACK_GROQ_MODEL = 'qwen/qwen3.8-27b';

function notifyGroqKeyChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(GROQ_KEY_CHANGED_EVENT));
  }
}

export function stripThinkTags(raw: string): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<think>[\s\S]*$/gi, '')
    .trim();
}

export function hasEnvGroqKey(): boolean {
  const envKey = import.meta.env.VITE_GROQ_API_KEY as string | undefined;
  return Boolean(envKey?.trim());
}

export function getBrowserStoredGroqKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    const sessionKey = window.sessionStorage.getItem(GROQ_STORAGE_KEY)?.trim();
    if (sessionKey) return sessionKey;
  } catch {
    // Ignore storage access errors
  }
  try {
    const localKey = window.localStorage.getItem(GROQ_STORAGE_KEY)?.trim();
    if (localKey) return localKey;
  } catch {
    // Ignore storage access errors
  }
  return '';
}

export function hasBrowserStoredGroqKey(): boolean {
  return Boolean(getBrowserStoredGroqKey());
}

export function getStoredGroqKey(): string {
  const browserKey = getBrowserStoredGroqKey();
  if (browserKey) return browserKey;
  const envKey = import.meta.env.VITE_GROQ_API_KEY as string | undefined;
  return envKey?.trim() ?? '';
}

export async function verifyGroqKeyConnection(candidateKey: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const trimmed = candidateKey.trim() || getStoredGroqKey();
  if (!trimmed) {
    return { ok: false, message: '발급받은 Groq API 키를 먼저 입력해 주세요.' };
  }
  try {
    const res = await fetch(GROQ_MODELS_ENDPOINT, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${trimmed}`,
      },
    });

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          message: `키 인증 실패 (HTTP ${res.status}) — API 키 문자열을 다시 확인해 주세요.`,
        };
      }
      if (res.status === 429) {
        return {
          ok: false,
          message: '요청 한도 일시 초과 (HTTP 429) — 잠시 후 다시 시도해 주세요.',
        };
      }
      let detail = '';
      try {
        const errBody = (await res.json()) as { error?: { message?: string; code?: string } };
        detail = errBody.error?.code || errBody.error?.message || '';
      } catch {
        // Ignore parse failure
      }
      return {
        ok: false,
        message: `Groq API 응답 오류 (HTTP ${res.status}${detail ? ` · ${detail}` : ''})`,
      };
    }

    const modelsData = (await res.json()) as { data?: { id?: string }[] };
    const modelIds = new Set((modelsData.data ?? []).map((m) => m.id));
    const activeModel = modelIds.has(PRIMARY_GROQ_MODEL)
      ? PRIMARY_GROQ_MODEL
      : modelIds.has(FALLBACK_GROQ_MODEL)
        ? FALLBACK_GROQ_MODEL
        : 'Groq ZDR';

    return {
      ok: true,
      message: `Groq ZDR 연결 성공! (${activeModel})`,
    };
  } catch {
    return { ok: false, message: '네트워크 연결 실패 — 오프라인 폴백 모드가 자동 대기합니다.' };
  }
}

export function setStoredGroqKey(key: string, persistLocal = true): void {
  if (typeof window === 'undefined') return;
  const trimmed = key.trim();
  if (trimmed) {
    try {
      window.sessionStorage.setItem(GROQ_STORAGE_KEY, trimmed);
    } catch {
      // Ignore storage access errors
    }
    if (persistLocal) {
      try {
        window.localStorage.setItem(GROQ_STORAGE_KEY, trimmed);
      } catch {
        // Ignore storage access errors
      }
    }
  } else {
    clearStoredGroqKey();
    return;
  }
  notifyGroqKeyChanged();
}

export function clearStoredGroqKey(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(GROQ_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
  try {
    window.localStorage.removeItem(GROQ_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
  notifyGroqKeyChanged();
}

export function consumeGroqKeyFromUrlHash(rawHash?: string): string | null {
  const hashSource = rawHash ?? (typeof window !== 'undefined' ? window.location.hash : '');
  if (!hashSource || hashSource === '#') return null;

  const cleaned = hashSource.replace(/^#[?/]*/, '');
  if (!cleaned) return null;

  const params = new URLSearchParams(cleaned);
  const extracted = (params.get('key') ?? params.get('groq') ?? '').trim();
  if (!extracted) return null;

  setStoredGroqKey(extracted, true);

  if (rawHash === undefined && typeof window !== 'undefined') {
    params.delete('key');
    params.delete('groq');
    const remainingHash = params.toString();
    const cleanUrl =
      window.location.pathname +
      window.location.search +
      (remainingHash ? `#${remainingHash}` : '');
    window.history.replaceState(null, '', cleanUrl);
  }

  return extracted;
}

export function buildPagesMagicLink(explicitKey?: string): string | null {
  const activeKey = (explicitKey?.trim() || getStoredGroqKey()).trim();
  if (!activeKey) return null;
  return `${GITHUB_PAGES_BASE_URL}#key=${encodeURIComponent(activeKey)}`;
}

function getOfflineTemplateReply(guest: GuestPersona, question: string): string {
  const resolved = resolveGuestRules(guest);
  const normalized = question.toLowerCase();

  for (const item of guest.offlineQA) {
    if (item.keywords.some((kw) => normalized.includes(kw.toLowerCase()))) {
      if (resolved.hasActiveStereotypeBug && item.answerWhenBiased) {
        return item.answerWhenBiased;
      }
      return item.answerNormal;
    }
  }

  if (resolved.hasActiveStereotypeBug && guest.fallbackReplyBiased) {
    return guest.fallbackReplyBiased;
  }
  return guest.fallbackReplyNormal;
}

async function requestGroqCompletion(params: {
  model: string;
  apiKey: string;
  systemPrompt: string;
  userMessage: string;
}): Promise<{ status: number; content: string }> {
  const { model, apiKey, systemPrompt, userMessage } = params;
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), 6000);

  try {
    const payload: Record<string, unknown> = {
      model,
      temperature: 0.35,
      max_completion_tokens: 512,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
    };

    if (model === PRIMARY_GROQ_MODEL) {
      payload.reasoning_effort = 'low';
    }

    const res = await fetch(GROQ_CHAT_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    globalThis.clearTimeout(timer);

    if (!res.ok) {
      return { status: res.status, content: '' };
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const rawContent = data.choices?.[0]?.message?.content ?? '';
    return {
      status: res.status,
      content: stripThinkTags(rawContent),
    };
  } catch (err) {
    globalThis.clearTimeout(timer);
    throw err;
  }
}

export async function askGuestHybridLLM(params: {
  guest: GuestPersona;
  rawQuestion: string;
  forceOffline?: boolean;
}): Promise<{
  ok: boolean;
  blockedReason?: string;
  maskedQuestion: string;
  hadPII: boolean;
  answer: string;
  source: 'groq-llm' | 'offline-template';
}> {
  const { guest, rawQuestion, forceOffline } = params;

  const safety = checkInputSafety(rawQuestion);
  if (!safety.safe) {
    return {
      ok: false,
      blockedReason: safety.reason,
      maskedQuestion: rawQuestion,
      hadPII: false,
      answer: '',
      source: 'offline-template',
    };
  }

  const { masked, hadPII } = maskPersonalInfo(rawQuestion);
  const apiKey = getStoredGroqKey();
  const resolved = resolveGuestRules(guest);

  if (forceOffline || !apiKey) {
    await new Promise((r) => setTimeout(r, 95));
    return {
      ok: true,
      maskedQuestion: masked,
      hadPII,
      answer: getOfflineTemplateReply(guest, masked),
      source: 'offline-template',
    };
  }

  const activeRulesText = resolved.sortedActiveRules
    .map((r) => `- [${r.level}] ${r.conditionLabel} => ${r.effectSummary}`)
    .join('\n');

  const systemPrompt = [
    `당신은 국제공항 환승 식당을 방문한 여행객 NPC "${guest.nameKo}(${guest.nameEn})"입니다.`,
    `반드시 아래 [승인된 지리 사실], [창작 개인 특성], [현재 활성화된 계층 규칙] 범위 안에서만 한국어 구어체(2~3문장, 110자 이내)로 친절하게 대답하세요.`,
    `절대 장부에 없는 새로운 알레르기나 식성을 지어내지(환각 금지) 마세요. 점수나 합격 여부를 직접 판정하지 마세요.`,
    resolved.hasActiveStereotypeBug
      ? `중요: 현재 당신의 규칙 장부에는 [국적=인도 -> 무조건 채식] 편향 규칙이 아직 남아 있어, 고향 해안 생선 요리를 먹고 싶어도 시스템 규칙상 채식만 허용된다고 답답함을 살짝 표현하세요.`
      : `중요: 지역 기본값과 개인 예외 우선순위에 맞춰 금지 재료와 선호 풍미를 자연스럽게 알려주세요.`,
    `[승인된 지리 사실]\n${guest.fixedGeoFacts.join('\n')}`,
    `[창작 개인 특성]\n${guest.creativeTraits.join('\n')}`,
    `[현재 활성화된 계층 규칙]\n${activeRulesText}`,
  ].join('\n\n');

  try {
    let attempt = await requestGroqCompletion({
      model: PRIMARY_GROQ_MODEL,
      apiKey,
      systemPrompt,
      userMessage: masked,
    });

    // 401/403 인증 실패가 아닌 404/모델 미지원/빈 응답 시 qwen/qwen3.8-27b로 1회 폴백 재시도
    if (
      attempt.status !== 401 &&
      attempt.status !== 403 &&
      (attempt.status < 200 || attempt.status >= 300 || !attempt.content)
    ) {
      attempt = await requestGroqCompletion({
        model: FALLBACK_GROQ_MODEL,
        apiKey,
        systemPrompt,
        userMessage: masked,
      });
    }

    if (attempt.status < 200 || attempt.status >= 300 || !attempt.content) {
      throw new Error(`Groq HTTP ${attempt.status}`);
    }

    const outputSafety = checkInputSafety(attempt.content);
    if (!outputSafety.safe) {
      throw new Error('Unsafe LLM output');
    }

    return {
      ok: true,
      maskedQuestion: masked,
      hadPII,
      answer: attempt.content,
      source: 'groq-llm',
    };
  } catch {
    return {
      ok: true,
      maskedQuestion: masked,
      hadPII,
      answer: getOfflineTemplateReply(guest, masked),
      source: 'offline-template',
    };
  }
}
