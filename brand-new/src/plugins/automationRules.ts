import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_RULES = 'plugin:automation-rules:rules';

export interface AutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  trigger: string;
  action: string;
  createdAt: number;
  updatedAt: number;
}

interface UpsertRulePayload {
  rule: Partial<AutomationRule> & {
    name?: unknown;
    trigger?: unknown;
    action?: unknown;
    enabled?: unknown;
    id?: unknown;
  };
}

interface DeleteRulePayload {
  id: string;
}

interface ToggleRulePayload {
  id: string;
  enabled?: boolean;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }
  return value.trim();
}

function assertValidRuleText(field: string, value: unknown): string {
  const text = assertNonEmptyString(field, value);
  if (!/^[a-zA-Z0-9._:-]+$/.test(text)) {
    throw new Error(`${field} contains invalid characters. Allowed: letters, numbers, dot, underscore, colon, hyphen.`);
  }
  return text;
}

function parseUpsertPayload(payload: unknown): UpsertRulePayload {
  if (typeof payload !== 'object' || payload === null || !('rule' in payload)) {
    throw new Error('UPSERT_RULE payload must be an object with `rule`.');
  }

  const rule = (payload as { rule: unknown }).rule;
  if (typeof rule !== 'object' || rule === null) {
    throw new Error('UPSERT_RULE payload `rule` must be an object.');
  }

  return { rule: rule as UpsertRulePayload['rule'] };
}

function parseDeletePayload(payload: unknown): DeleteRulePayload {
  if (typeof payload !== 'object' || payload === null || !('id' in payload)) {
    throw new Error('DELETE_RULE payload must be an object with string `id`.');
  }
  return { id: assertNonEmptyString('id', (payload as { id: unknown }).id) };
}

function parseTogglePayload(payload: unknown): ToggleRulePayload {
  if (typeof payload !== 'object' || payload === null || !('id' in payload)) {
    throw new Error('TOGGLE_RULE payload must be an object with string `id`.');
  }

  const id = assertNonEmptyString('id', (payload as { id: unknown }).id);
  const enabled = (payload as { enabled?: unknown }).enabled;

  if (enabled !== undefined && typeof enabled !== 'boolean') {
    throw new Error('TOGGLE_RULE payload `enabled` must be boolean when provided.');
  }

  return { id, enabled };
}

function normalizeRule(candidate: unknown): AutomationRule | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<AutomationRule>;
  if (
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.enabled !== 'boolean' ||
    typeof value.trigger !== 'string' ||
    typeof value.action !== 'string' ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number'
  ) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    enabled: value.enabled,
    trigger: value.trigger,
    action: value.action,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt
  };
}

async function readRules(): Promise<AutomationRule[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_RULES);
  const value = stored[STORAGE_KEY_RULES];

  if (!Array.isArray(value)) return [];

  return value
    .map((item) => normalizeRule(item))
    .filter((item): item is AutomationRule => item !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

async function writeRules(rules: AutomationRule[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_RULES]: rules });
}

function generateRuleId(): string {
  return `rule_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildStatus(rules: AutomationRule[]): { total: number; enabled: number; lastUpdatedAt: number | null } {
  const total = rules.length;
  const enabled = rules.filter((rule) => rule.enabled).length;
  const lastUpdatedAt = total === 0 ? null : Math.max(...rules.map((rule) => rule.updatedAt));
  return { total, enabled, lastUpdatedAt };
}

export function createAutomationRulesPlugin(): RuntimePlugin {
  const plugin: RuntimePlugin = {
    meta: {
      id: 'automation-rules',
      title: 'Automation Rules',
      category: 'automation'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      plugin.state.enabled = true;
      plugin.state.health = 'healthy';
      plugin.state.lastError = undefined;
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        const rules = await readRules();
        return buildStatus(rules);
      }

      if (command === 'LIST_RULES') {
        const rules = await readRules();
        return {
          rules,
          ...buildStatus(rules)
        };
      }

      if (command === 'UPSERT_RULE') {
        const parsed = parseUpsertPayload(payload);
        const now = Date.now();
        const nextName = assertNonEmptyString('rule.name', parsed.rule.name);
        const nextTrigger = assertValidRuleText('rule.trigger', parsed.rule.trigger);
        const nextAction = assertValidRuleText('rule.action', parsed.rule.action);

        if (parsed.rule.enabled !== undefined && typeof parsed.rule.enabled !== 'boolean') {
          throw new Error('rule.enabled must be boolean when provided.');
        }

        const rules = await readRules();
        const requestedId = parsed.rule.id;
        const normalizedId = typeof requestedId === 'string' && requestedId.trim().length > 0 ? requestedId.trim() : null;
        const existingIndex = normalizedId ? rules.findIndex((rule) => rule.id === normalizedId) : -1;

        let savedRule: AutomationRule;
        if (existingIndex >= 0) {
          const current = rules[existingIndex];
          savedRule = {
            ...current,
            name: nextName,
            trigger: nextTrigger,
            action: nextAction,
            enabled: parsed.rule.enabled ?? current.enabled,
            updatedAt: now
          };
          rules[existingIndex] = savedRule;
        } else {
          savedRule = {
            id: normalizedId ?? generateRuleId(),
            name: nextName,
            enabled: parsed.rule.enabled ?? true,
            trigger: nextTrigger,
            action: nextAction,
            createdAt: now,
            updatedAt: now
          };
          rules.push(savedRule);
        }

        const sortedRules = rules.sort((a, b) => b.updatedAt - a.updatedAt);
        await writeRules(sortedRules);

        return {
          ok: true,
          rule: savedRule,
          ...buildStatus(sortedRules)
        };
      }

      if (command === 'DELETE_RULE') {
        const parsed = parseDeletePayload(payload);
        const rules = await readRules();
        const nextRules = rules.filter((rule) => rule.id !== parsed.id);

        if (nextRules.length === rules.length) {
          throw new Error(`Rule not found: ${parsed.id}`);
        }

        await writeRules(nextRules);
        return {
          ok: true,
          deletedId: parsed.id,
          ...buildStatus(nextRules)
        };
      }

      if (command === 'TOGGLE_RULE') {
        const parsed = parseTogglePayload(payload);
        const rules = await readRules();
        const targetIndex = rules.findIndex((rule) => rule.id === parsed.id);

        if (targetIndex < 0) {
          throw new Error(`Rule not found: ${parsed.id}`);
        }

        const current = rules[targetIndex];
        const nextEnabled = parsed.enabled ?? !current.enabled;
        const updatedRule: AutomationRule = {
          ...current,
          enabled: nextEnabled,
          updatedAt: Date.now()
        };

        rules[targetIndex] = updatedRule;
        const sortedRules = rules.sort((a, b) => b.updatedAt - a.updatedAt);
        await writeRules(sortedRules);

        return {
          ok: true,
          rule: updatedRule,
          ...buildStatus(sortedRules)
        };
      }

      throw new Error(`Unsupported command for automation-rules: ${command}`);
    }
  };

  return plugin;
}

export const __automationRulesInternals = {
  assertNonEmptyString,
  assertValidRuleText,
  parseUpsertPayload,
  parseDeletePayload,
  parseTogglePayload,
  normalizeRule,
  buildStatus
};