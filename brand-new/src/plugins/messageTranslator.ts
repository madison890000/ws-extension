import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_TRANSLATIONS = 'plugin:message-translator:translations';
const MAX_TRANSLATIONS = 100;

type TranslationStatus = 'success' | 'failed';

interface TranslationRecord {
  id: string;
  sourceText: string;
  sourceLang: string;
  targetLang: string;
  translatedText: string;
  status: TranslationStatus;
  createdAt: number;
  updatedAt: number;
}

interface TranslateTextPayload {
  sourceText: string;
  sourceLang: string;
  targetLang: string;
}

interface DeleteTranslationPayload {
  id: string;
}

interface MessageTranslatorStatus {
  enabled: boolean;
  health: string;
  total: number;
  success: number;
  failed: number;
  lastTargetLang: string | null;
}

function parseTranslateTextPayload(payload: unknown): TranslateTextPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('TRANSLATE_TEXT payload must be an object.');
  }

  const sourceText = String((payload as { sourceText?: unknown }).sourceText ?? '').trim();
  const sourceLang = String((payload as { sourceLang?: unknown }).sourceLang ?? '').trim();
  const targetLang = String((payload as { targetLang?: unknown }).targetLang ?? '').trim();

  if (!sourceText) {
    throw new Error('TRANSLATE_TEXT payload `sourceText` must be a non-empty string.');
  }

  if (!sourceLang) {
    throw new Error('TRANSLATE_TEXT payload `sourceLang` must be a non-empty string.');
  }

  if (!targetLang) {
    throw new Error('TRANSLATE_TEXT payload `targetLang` must be a non-empty string.');
  }

  return {
    sourceText,
    sourceLang,
    targetLang
  };
}

function parseDeleteTranslationPayload(payload: unknown): DeleteTranslationPayload {
  if (typeof payload !== 'object' || payload === null || !('id' in payload)) {
    throw new Error('DELETE_TRANSLATION payload must be an object with non-empty `id`.');
  }

  const id = String((payload as { id: unknown }).id ?? '').trim();
  if (!id) {
    throw new Error('DELETE_TRANSLATION payload `id` must be a non-empty string.');
  }

  return { id };
}

async function readTranslations(): Promise<TranslationRecord[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_TRANSLATIONS);
  const value = stored[STORAGE_KEY_TRANSLATIONS];
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((entry) => typeof entry === 'object' && entry !== null) as TranslationRecord[];
}

async function writeTranslations(records: TranslationRecord[]): Promise<void> {
  const normalized = records.slice(-MAX_TRANSLATIONS);
  await chrome.storage.local.set({ [STORAGE_KEY_TRANSLATIONS]: normalized });
}

function buildStatus(records: TranslationRecord[]): MessageTranslatorStatus {
  const success = records.filter((record) => record.status === 'success').length;
  const failed = records.filter((record) => record.status === 'failed').length;

  return {
    enabled: true,
    health: failed > 0 ? 'degraded' : 'healthy',
    total: records.length,
    success,
    failed,
    lastTargetLang: records.length > 0 ? records[records.length - 1].targetLang : null
  };
}

function simulateTranslation(payload: TranslateTextPayload): { translatedText: string; status: TranslationStatus } {
  const shouldFail = payload.targetLang.toLowerCase() === 'xx' || payload.sourceText.includes('[[fail]]');
  if (shouldFail) {
    return {
      translatedText: '',
      status: 'failed'
    };
  }

  const translated = `[${payload.sourceLang}->${payload.targetLang}] ${payload.sourceText}`;
  return {
    translatedText: translated,
    status: 'success'
  };
}

function createTranslationRecord(payload: TranslateTextPayload): TranslationRecord {
  const now = Date.now();
  const simulation = simulateTranslation(payload);

  return {
    id: `mt-${now}-${Math.random().toString(36).slice(2, 8)}`,
    sourceText: payload.sourceText,
    sourceLang: payload.sourceLang,
    targetLang: payload.targetLang,
    translatedText: simulation.translatedText,
    status: simulation.status,
    createdAt: now,
    updatedAt: now
  };
}

export function createMessageTranslatorPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'message-translator',
      title: 'Message Translator',
      category: 'ai'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      const records = await readTranslations();
      const status = buildStatus(records);
      this.state.health = status.health === 'degraded' ? 'degraded' : 'healthy';
      this.state.lastError = undefined;
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        const records = await readTranslations();
        const status = buildStatus(records);
        this.state.health = status.health === 'degraded' ? 'degraded' : 'healthy';
        return status;
      }

      if (command === 'TRANSLATE_TEXT') {
        const parsed = parseTranslateTextPayload(payload);
        const records = await readTranslations();
        const record = createTranslationRecord(parsed);
        const updated = [...records, record].slice(-MAX_TRANSLATIONS);
        await writeTranslations(updated);
        const status = buildStatus(updated);
        this.state.health = status.health === 'degraded' ? 'degraded' : 'healthy';

        return {
          ok: true,
          translation: record,
          summary: status
        };
      }

      if (command === 'LIST_TRANSLATIONS') {
        const records = await readTranslations();
        const items = [...records].reverse();
        return {
          ok: true,
          items,
          summary: buildStatus(records)
        };
      }

      if (command === 'DELETE_TRANSLATION') {
        const parsed = parseDeleteTranslationPayload(payload);
        const records = await readTranslations();
        const next = records.filter((record) => record.id !== parsed.id);
        const deleted = next.length !== records.length;
        if (deleted) {
          await writeTranslations(next);
        }
        const status = buildStatus(next);
        this.state.health = status.health === 'degraded' ? 'degraded' : 'healthy';

        return {
          ok: true,
          deleted,
          id: parsed.id,
          summary: status
        };
      }

      throw new Error(`Unsupported command for message-translator: ${command}`);
    }
  };
}

export const __messageTranslatorInternals = {
  parseTranslateTextPayload,
  parseDeleteTranslationPayload,
  simulateTranslation,
  buildStatus,
  MAX_TRANSLATIONS
};
