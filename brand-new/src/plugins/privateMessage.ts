import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_PRIVATE_MESSAGES = 'plugin:private-message:records';
const PRIVATE_MESSAGE_RECORD_LIMIT = 200;

type PrivateMessageStatus = 'sent' | 'failed';

export interface PrivateMessageRecord {
  id: string;
  targetId: string;
  message: string;
  status: PrivateMessageStatus;
  createdAt: number;
  updatedAt: number;
  sentAt: number | null;
  error: string | null;
}

interface SendPrivateMessagePayload {
  targetId: string;
  message: string;
  simulateFailure: boolean;
}

interface DeletePrivateMessagePayload {
  id: string;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function parseSendPrivateMessagePayload(payload: unknown): SendPrivateMessagePayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('SEND_PRIVATE_MESSAGE payload must be an object.');
  }

  return {
    targetId: assertNonEmptyString('targetId', (payload as { targetId?: unknown }).targetId),
    message: assertNonEmptyString('message', (payload as { message?: unknown }).message),
    simulateFailure: (payload as { simulateFailure?: unknown }).simulateFailure === true
  };
}

function parseDeletePrivateMessagePayload(payload: unknown): DeletePrivateMessagePayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('DELETE_PRIVATE_MESSAGE payload must be an object with id.');
  }

  return {
    id: assertNonEmptyString('id', (payload as { id?: unknown }).id)
  };
}

function normalizeRecord(candidate: unknown): PrivateMessageRecord | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<PrivateMessageRecord>;
  const validStatus = value.status === 'sent' || value.status === 'failed';

  if (
    typeof value.id !== 'string' ||
    typeof value.targetId !== 'string' ||
    typeof value.message !== 'string' ||
    !validStatus ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number' ||
    !(typeof value.sentAt === 'number' || value.sentAt === null) ||
    !(typeof value.error === 'string' || value.error === null)
  ) {
    return null;
  }

  return {
    id: value.id,
    targetId: value.targetId,
    message: value.message,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    sentAt: value.sentAt,
    error: value.error
  };
}

async function readRecords(): Promise<PrivateMessageRecord[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_PRIVATE_MESSAGES);
  const value = stored[STORAGE_KEY_PRIVATE_MESSAGES];
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeRecord(entry))
    .filter((entry): entry is PrivateMessageRecord => entry !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, PRIVATE_MESSAGE_RECORD_LIMIT);
}

async function writeRecords(records: PrivateMessageRecord[]): Promise<void> {
  const next = records
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, PRIVATE_MESSAGE_RECORD_LIMIT);

  await chrome.storage.local.set({ [STORAGE_KEY_PRIVATE_MESSAGES]: next });
}

function summarize(records: PrivateMessageRecord[]): {
  total: number;
  sent: number;
  failed: number;
  lastSentAt: number | null;
} {
  const sentRecords = records.filter((record) => record.status === 'sent' && typeof record.sentAt === 'number');

  return {
    total: records.length,
    sent: sentRecords.length,
    failed: records.filter((record) => record.status === 'failed').length,
    lastSentAt: sentRecords.length > 0 ? Math.max(...sentRecords.map((record) => record.sentAt as number)) : null
  };
}

function shouldFailSend(payload: SendPrivateMessagePayload): boolean {
  if (payload.simulateFailure) {
    return true;
  }

  return /\[fail\]/i.test(payload.message);
}

function generateRecordId(): string {
  return `pm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createPrivateMessagePlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'private-message',
      title: 'Private Message',
      category: 'messaging'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      return;
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        const records = await readRecords();
        return {
          enabled: true,
          health: 'healthy',
          limit: PRIVATE_MESSAGE_RECORD_LIMIT,
          ...summarize(records)
        };
      }

      if (command === 'SEND_PRIVATE_MESSAGE') {
        const parsed = parseSendPrivateMessagePayload(payload);
        const records = await readRecords();
        const now = Date.now();
        const failed = shouldFailSend(parsed);

        const record: PrivateMessageRecord = {
          id: generateRecordId(),
          targetId: parsed.targetId,
          message: parsed.message,
          status: failed ? 'failed' : 'sent',
          createdAt: now,
          updatedAt: now,
          sentAt: failed ? null : now,
          error: failed ? 'Simulated local send failure.' : null
        };

        const nextRecords = [record, ...records].slice(0, PRIVATE_MESSAGE_RECORD_LIMIT);
        await writeRecords(nextRecords);

        return {
          ok: true,
          record,
          ...summarize(nextRecords)
        };
      }

      if (command === 'LIST_PRIVATE_MESSAGES') {
        const records = await readRecords();
        return {
          records,
          ...summarize(records)
        };
      }

      if (command === 'DELETE_PRIVATE_MESSAGE') {
        const parsed = parseDeletePrivateMessagePayload(payload);
        const records = await readRecords();
        const target = records.find((record) => record.id === parsed.id);

        if (!target) {
          throw new Error(`Private message record not found: ${parsed.id}`);
        }

        const nextRecords = records.filter((record) => record.id !== parsed.id);
        await writeRecords(nextRecords);

        return {
          ok: true,
          deletedId: parsed.id,
          ...summarize(nextRecords)
        };
      }

      throw new Error(`Unsupported command for private-message: ${command}`);
    }
  };
}

export const __privateMessageInternals = {
  assertNonEmptyString,
  parseSendPrivateMessagePayload,
  parseDeletePrivateMessagePayload,
  normalizeRecord,
  summarize,
  shouldFailSend
};
