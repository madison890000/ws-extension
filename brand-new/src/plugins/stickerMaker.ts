import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_STICKERS = 'plugin:sticker-maker:stickers';
const STICKER_LIMIT = 100;
const STICKER_SETTLE_MS = 1200;

type StickerStatus = 'pending' | 'ready' | 'failed';

export interface StickerItem {
  id: string;
  name: string;
  source: string;
  type: string;
  status: StickerStatus;
  createdAt: number;
  updatedAt: number;
  preview: string;
}

interface CreateStickerPayload {
  name: string;
  source: string;
  type: string;
}

interface DeleteStickerPayload {
  id: string;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }
  return value.trim();
}

function parseCreatePayload(payload: unknown): CreateStickerPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('CREATE_STICKER payload must be an object.');
  }

  const value = payload as { name?: unknown; source?: unknown; type?: unknown };

  return {
    name: assertNonEmptyString('name', value.name),
    source: assertNonEmptyString('source', value.source),
    type: assertNonEmptyString('type', value.type).toLowerCase()
  };
}

function parseDeletePayload(payload: unknown): DeleteStickerPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('DELETE_STICKER payload must be an object with id.');
  }

  return {
    id: assertNonEmptyString('id', (payload as { id?: unknown }).id)
  };
}

function normalizeSticker(candidate: unknown): StickerItem | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<StickerItem>;
  const validStatus = value.status === 'pending' || value.status === 'ready' || value.status === 'failed';

  if (
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.source !== 'string' ||
    typeof value.type !== 'string' ||
    !validStatus ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number' ||
    typeof value.preview !== 'string'
  ) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    source: value.source,
    type: value.type,
    status: value.status,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
    preview: value.preview
  };
}

async function readStickers(): Promise<StickerItem[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_STICKERS);
  const value = stored[STORAGE_KEY_STICKERS];

  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeSticker(entry))
    .filter((entry): entry is StickerItem => entry !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, STICKER_LIMIT);
}

async function writeStickers(stickers: StickerItem[]): Promise<void> {
  const next = stickers
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, STICKER_LIMIT);
  await chrome.storage.local.set({ [STORAGE_KEY_STICKERS]: next });
}

function summarize(stickers: StickerItem[]): { total: number; ready: number; failed: number; pending: number } {
  return {
    total: stickers.length,
    ready: stickers.filter((sticker) => sticker.status === 'ready').length,
    failed: stickers.filter((sticker) => sticker.status === 'failed').length,
    pending: stickers.filter((sticker) => sticker.status === 'pending').length
  };
}

function shouldFail(sticker: StickerItem): boolean {
  const signal = `${sticker.name} ${sticker.source}`.toLowerCase();
  return signal.includes('[fail]') || signal.includes(' fail ');
}

function makePreview(sticker: Pick<StickerItem, 'id' | 'name' | 'type'>): string {
  const displayName = sticker.name.replace(/\s+/g, ' ').trim();
  const shortName = displayName.length > 48 ? `${displayName.slice(0, 45)}...` : displayName;
  const ext = sticker.type.replace(/[^a-z0-9]/gi, '') || 'webp';
  return `simulated://sticker-maker/${sticker.id}.${ext}?name=${encodeURIComponent(shortName)}`;
}

function settleStickers(stickers: StickerItem[], now: number): { stickers: StickerItem[]; changed: boolean } {
  let changed = false;

  const next = stickers.map((sticker) => {
    if (sticker.status !== 'pending') return sticker;
    if (now - sticker.createdAt < STICKER_SETTLE_MS) return sticker;

    changed = true;
    return {
      ...sticker,
      status: shouldFail(sticker) ? 'failed' : 'ready',
      updatedAt: now
    };
  });

  return { stickers: next, changed };
}

async function loadSettledStickers(): Promise<StickerItem[]> {
  const stickers = await readStickers();
  const settled = settleStickers(stickers, Date.now());

  if (settled.changed) {
    await writeStickers(settled.stickers);
  }

  return settled.stickers;
}

function generateStickerId(): string {
  return `sm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createStickerMakerPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'sticker-maker',
      title: 'Sticker Maker',
      category: 'media'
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
        const stickers = await loadSettledStickers();
        return {
          enabled: true,
          health: 'healthy',
          ...summarize(stickers)
        };
      }

      if (command === 'CREATE_STICKER') {
        const parsed = parseCreatePayload(payload);
        const now = Date.now();

        const sticker: StickerItem = {
          id: generateStickerId(),
          name: parsed.name,
          source: parsed.source,
          type: parsed.type,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
          preview: ''
        };

        sticker.preview = makePreview(sticker);

        const stickers = await loadSettledStickers();
        const next = [sticker, ...stickers].slice(0, STICKER_LIMIT);
        await writeStickers(next);

        return {
          ok: true,
          sticker,
          ...summarize(next)
        };
      }

      if (command === 'LIST_STICKERS') {
        const stickers = await loadSettledStickers();
        return {
          stickers,
          ...summarize(stickers)
        };
      }

      if (command === 'DELETE_STICKER') {
        const parsed = parseDeletePayload(payload);
        const stickers = await loadSettledStickers();
        const next = stickers.filter((sticker) => sticker.id !== parsed.id);

        if (next.length === stickers.length) {
          throw new Error(`Sticker not found: ${parsed.id}`);
        }

        await writeStickers(next);

        return {
          ok: true,
          deletedId: parsed.id,
          ...summarize(next)
        };
      }

      throw new Error(`Unsupported command for sticker-maker: ${command}`);
    }
  };
}

export const __stickerMakerInternals = {
  assertNonEmptyString,
  parseCreatePayload,
  parseDeletePayload,
  normalizeSticker,
  summarize,
  shouldFail,
  makePreview,
  settleStickers
};
