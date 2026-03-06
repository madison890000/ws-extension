import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_RULES = 'plugin:automation-rules:rules';
const STORAGE_KEY_RUN_LOGS = 'plugin:automation-rules:run-logs';
const STORAGE_KEY_STATS = 'plugin:automation-rules:stats';
const MAX_RUN_LOGS = 100;

type AutomationRunStatus = 'matched' | 'executed' | 'failed';

interface AutomationRuleStats {
  matched: number;
  executed: number;
  failed: number;
  lastRunAt: number | null;
}

export interface AutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  trigger: string;
  action: string;
  createdAt: number;
  updatedAt: number;
}

interface RuleRunLog {
  id: string;
  ruleId: string;
  ruleName: string;
  triggerText: string;
  actionText: string;
  message: string;
  status: AutomationRunStatus;
  executedAt: number;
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

interface TriggerRulePayload {
  id: string;
  message?: unknown;
  forceFail?: unknown;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }
  return value.trim();
}

function assertValidRuleText(field: string, value: unknown): string {
  const text = assertNonEmptyString(field, value);
  if (!/^[a-zA-Z0-9._:\-\s]+$/.test(text)) {
    throw new Error(`${field} contains invalid characters. Allowed: letters, numbers, spaces, dot, underscore, colon, hyphen.`);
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

function parseTriggerRulePayload(payload: unknown): TriggerRulePayload {
  if (typeof payload !== 'object' || payload === null || !('id' in payload)) {
    throw new Error('TRIGGER_RULE payload must be an object with string `id`.');
  }

  const id = assertNonEmptyString('id', (payload as { id: unknown }).id);
  const message = (payload as { message?: unknown }).message;
  const forceFail = (payload as { forceFail?: unknown }).forceFail;

  if (message !== undefined && typeof message !== 'string') {
    throw new Error('TRIGGER_RULE payload `message` must be string when provided.');
  }

  if (forceFail !== undefined && typeof forceFail !== 'boolean') {
    throw new Error('TRIGGER_RULE payload `forceFail` must be boolean when provided.');
  }

  return { id, message, forceFail };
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

function normalizeRunLog(candidate: unknown): RuleRunLog | null {
  if (typeof candidate !== 'object' || candidate === null) return null;
  const value = candidate as Partial<RuleRunLog>;
  if (
    typeof value.id !== 'string' ||
    typeof value.ruleId !== 'string' ||
    typeof value.ruleName !== 'string' ||
    typeof value.triggerText !== 'string' ||
    typeof value.actionText !== 'string' ||
    typeof value.message !== 'string' ||
    typeof value.status !== 'string' ||
    typeof value.executedAt !== 'number'
  ) {
    return null;
  }

  if (value.status !== 'matched' && value.status !== 'executed' && value.status !== 'failed') {
    return null;
  }

  return {
    id: value.id,
    ruleId: value.ruleId,
    ruleName: value.ruleName,
    triggerText: value.triggerText,
    actionText: value.actionText,
    message: value.message,
    status: value.status,
    executedAt: value.executedAt
  };
}

function normalizeStatsEntry(candidate: unknown): AutomationRuleStats | null {
  if (typeof candidate !== 'object' || candidate === null) return null;
  const value = candidate as Partial<AutomationRuleStats>;
  if (
    typeof value.matched !== 'number' ||
    typeof value.executed !== 'number' ||
    typeof value.failed !== 'number' ||
    (value.lastRunAt !== null && typeof value.lastRunAt !== 'number')
  ) {
    return null;
  }

  return {
    matched: value.matched,
    executed: value.executed,
    failed: value.failed,
    lastRunAt: value.lastRunAt
  };
}

function emptyStats(): AutomationRuleStats {
  return {
    matched: 0,
    executed: 0,
    failed: 0,
    lastRunAt: null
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

async function readRunLogs(): Promise<RuleRunLog[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_RUN_LOGS);
  const value = stored[STORAGE_KEY_RUN_LOGS];

  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeRunLog(entry))
    .filter((entry): entry is RuleRunLog => entry !== null)
    .sort((a, b) => b.executedAt - a.executedAt)
    .slice(0, MAX_RUN_LOGS);
}

async function writeRunLogs(logs: RuleRunLog[]): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_RUN_LOGS]: logs.slice(0, MAX_RUN_LOGS) });
}

async function readStatsMap(): Promise<Record<string, AutomationRuleStats>> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_STATS);
  const value = stored[STORAGE_KEY_STATS];
  if (typeof value !== 'object' || value === null) {
    return {};
  }

  const map: Record<string, AutomationRuleStats> = {};
  for (const [ruleId, entry] of Object.entries(value as Record<string, unknown>)) {
    const normalized = normalizeStatsEntry(entry);
    if (normalized) {
      map[ruleId] = normalized;
    }
  }

  return map;
}

async function writeStatsMap(statsMap: Record<string, AutomationRuleStats>): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_STATS]: statsMap });
}

function generateRuleId(): string {
  return `rule_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function generateRunId(): string {
  return `run_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildStatus(rules: AutomationRule[]): { total: number; enabled: number; lastUpdatedAt: number | null } {
  const total = rules.length;
  const enabled = rules.filter((rule) => rule.enabled).length;
  const lastUpdatedAt = total === 0 ? null : Math.max(...rules.map((rule) => rule.updatedAt));
  return { total, enabled, lastUpdatedAt };
}

function aggregateStats(statsMap: Record<string, AutomationRuleStats>): AutomationRuleStats {
  return Object.values(statsMap).reduce(
    (acc, item) => ({
      matched: acc.matched + item.matched,
      executed: acc.executed + item.executed,
      failed: acc.failed + item.failed,
      lastRunAt: [acc.lastRunAt, item.lastRunAt].filter((value): value is number => typeof value === 'number').sort((a, b) => b - a)[0] ?? null
    }),
    emptyStats()
  );
}

async function composeResult(rules: AutomationRule[]) {
  const [runLogs, statsMap] = await Promise.all([readRunLogs(), readStatsMap()]);

  const rulesWithStats = rules.map((rule) => ({
    ...rule,
    stats: statsMap[rule.id] ?? emptyStats()
  }));

  return {
    rules: rulesWithStats,
    runLogs,
    stats: aggregateStats(statsMap),
    ...buildStatus(rules)
  };
}

async function runRule(rules: AutomationRule[], payload: TriggerRulePayload) {
  const rule = rules.find((entry) => entry.id === payload.id);
  if (!rule) {
    throw new Error(`Rule not found: ${payload.id}`);
  }

  if (!rule.enabled) {
    throw new Error(`Rule is disabled: ${payload.id}`);
  }

  const runMessage = typeof payload.message === 'string' && payload.message.trim().length > 0
    ? payload.message.trim()
    : `Incoming message contains trigger: ${rule.trigger}`;

  const shouldFail = payload.forceFail ?? (rule.action.toLowerCase().includes('fail') || runMessage.toLowerCase().includes('fail')); 
  const status: AutomationRunStatus = shouldFail ? 'failed' : 'executed';
  const executedAt = Date.now();

  const logEntry: RuleRunLog = {
    id: generateRunId(),
    ruleId: rule.id,
    ruleName: rule.name,
    triggerText: rule.trigger,
    actionText: rule.action,
    message: runMessage,
    status,
    executedAt
  };

  const [runLogs, statsMap] = await Promise.all([readRunLogs(), readStatsMap()]);
  const nextLogs = [logEntry, ...runLogs].slice(0, MAX_RUN_LOGS);

  const currentStats = statsMap[rule.id] ?? emptyStats();
  statsMap[rule.id] = {
    matched: currentStats.matched + 1,
    executed: currentStats.executed + (status === 'executed' ? 1 : 0),
    failed: currentStats.failed + (status === 'failed' ? 1 : 0),
    lastRunAt: executedAt
  };

  await Promise.all([writeRunLogs(nextLogs), writeStatsMap(statsMap)]);

  return {
    ok: true,
    run: logEntry,
    ...(await composeResult(rules))
  };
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
        return composeResult(rules);
      }

      if (command === 'LIST_RULES') {
        const rules = await readRules();
        return composeResult(rules);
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
          ...(await composeResult(sortedRules))
        };
      }

      if (command === 'DELETE_RULE') {
        const parsed = parseDeletePayload(payload);
        const rules = await readRules();
        const nextRules = rules.filter((rule) => rule.id !== parsed.id);

        if (nextRules.length === rules.length) {
          throw new Error(`Rule not found: ${parsed.id}`);
        }

        const [statsMap] = await Promise.all([readStatsMap()]);
        delete statsMap[parsed.id];

        await Promise.all([writeRules(nextRules), writeStatsMap(statsMap)]);

        return {
          ok: true,
          deletedId: parsed.id,
          ...(await composeResult(nextRules))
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
          ...(await composeResult(sortedRules))
        };
      }

      if (command === 'TRIGGER_RULE') {
        const rules = await readRules();
        const parsed = parseTriggerRulePayload(payload);
        return runRule(rules, parsed);
      }

      if (command === 'CLEAR_RUN_LOGS') {
        await writeRunLogs([]);
        const rules = await readRules();
        return {
          ok: true,
          ...(await composeResult(rules))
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
  parseTriggerRulePayload,
  normalizeRule,
  normalizeRunLog,
  normalizeStatsEntry,
  buildStatus,
  aggregateStats,
  emptyStats
};