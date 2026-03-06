import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_SEND_RECORDS = 'plugin:send-to-non-contact:records';
const RECORD_LIMIT = 200;

type SendRecordStatus = 'sent' | 'failed';

export interface SendToNonContactRecord {
  id: string;
  phone: string;
  message: string;
  status: SendRecordStatus;
  createdAt: number;
  updatedAt: number;
  sentAt: number | null;
  error: string | null;
}

interface SendPayload {
  phone: string;
  message: string;
  simulateFailure: boolean;
}

interface DeletePayload {
  id: string;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function normalizePhone(value: unknown): string {
  const raw = assertNonEmptyString('phone', value);
  const cleaned = raw.replace(/[^\d+]/g, '');
  const digits = cleaned.replace(/\+/g, '');
  const withPlus = cleaned.includes('+');
  const normalized = withPlus ? `+${digits}` : digits;

  if (normalized.length === 0) {
    throw new Error('phone must include at least one digit after normalization.');
  }

  return normalized;
}

function parseSendPayload(payload: unknown): SendPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('SEND_TO_NON_CONTACT payload must be an object.');
  }

  const message = assertNonEmptyString('message', (payload as { message?: unknown }).message);
  const phone = normalizePhone((payload as { phone?: unknown }).phone);
  const simulateFailure = (payload as { simulateFailure?: unknown }).simulateFailure === true;

  return {
    phone,
    message,
    simulateFailure
  };
}

function parseDeletePayload(payload: unknown): DeletePayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('DELETE_SEND_RECORD payload must be an object with id.');
  }

  return {
    id: assertNonEmptyString('id', (payload as { id?: unknown }).id)
  };
}

function normalizeRecord(candidate: unknown): SendToNonContactRecord | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<SendToNonContactRecord>;
  const validStatus = value.status === 'sent' || value.status === 'failed';

  if (
    typeof value.id !== 'string' ||
    typeof value.phone !== 'string' ||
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
    phone: value.phone,
    message: value.message,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    sentAt: value.sentAt,
    error: value.error
  };
}

async function readRecords(): Promise<SendToNonContactRecord[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_SEND_RECORDS);
  const value = stored[STORAGE_KEY_SEND_RECORDS];
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeRecord(entry))
    .filter((entry): entry is SendToNonContactRecord => entry !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, RECORD_LIMIT);
}

async function writeRecords(records: SendToNonContactRecord[]): Promise<void> {
  const next = records
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, RECORD_LIMIT);

  await chrome.storage.local.set({ [STORAGE_KEY_SEND_RECORDS]: next });
}

function summarize(records: SendToNonContactRecord[]): { total: number; sent: number; failed: number; lastSentAt: number | null } {
  const sentRecords = records.filter((record) => record.status === 'sent' && typeof record.sentAt === 'number');
  return {
    total: records.length,
    sent: sentRecords.length,
    failed: records.filter((record) => record.status === 'failed').length,
    lastSentAt: sentRecords.length > 0 ? Math.max(...sentRecords.map((record) => record.sentAt as number)) : null
  };
}

function generateRecordId(): string {
  return `ncs_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function shouldFailSend(payload: SendPayload): boolean {
  if (payload.simulateFailure) {
    return true;
  }

  return /\[fail\]/i.test(payload.message);
}

export function createSendToNonContactPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'send-to-non-contact',
      title: 'Send to Non Contact',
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
          limit: RECORD_LIMIT,
          ...summarize(records)
        };
      }

      if (command === 'SEND_TO_NON_CONTACT') {
        const parsed = parseSendPayload(payload);
        const records = await readRecords();
        const now = Date.now();

        const failed = shouldFailSend(parsed);
        const record: SendToNonContactRecord = {
          id: generateRecordId(),
          phone: parsed.phone,
          message: parsed.message,
          status: failed ? 'failed' : 'sent',
          createdAt: now,
          updatedAt: now,
          sentAt: failed ? null : now,
          error: failed ? 'Simulated local send failure.' : null
        };

        const nextRecords = [record, ...records].slice(0, RECORD_LIMIT);
        await writeRecords(nextRecords);

        return {
          ok: true,
          record,
          ...summarize(nextRecords)
        };
      }

      if (command === 'LIST_SEND_RECORDS') {
        const records = await readRecords();
        return {
          records,
          ...summarize(records)
        };
      }

      if (command === 'DELETE_SEND_RECORD') {
        const parsed = parseDeletePayload(payload);
        const records = await readRecords();
        const target = records.find((record) => record.id === parsed.id);

        if (!target) {
          throw new Error(`Send record not found: ${parsed.id}`);
        }

        const nextRecords = records.filter((record) => record.id !== parsed.id);
        await writeRecords(nextRecords);

        return {
          ok: true,
          deletedId: parsed.id,
          ...summarize(nextRecords)
        };
      }

      throw new Error(`Unsupported command for send-to-non-contact: ${command}`);
    }
  };
}

export const __sendToNonContactInternals = {
  assertNonEmptyString,
  normalizePhone,
  parseSendPayload,
  parseDeletePayload,
  normalizeRecord,
  summarize,
  shouldFailSend
};
