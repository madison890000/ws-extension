import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_COMMANDS = 'plugin:group-commands:commands';
const STORAGE_KEY_RUNS = 'plugin:group-commands:runs';
const COMMAND_LIMIT = 100;
const RUN_LIMIT = 200;

type CommandStatus = 'success' | 'error';

export interface GroupCommandRecord {
  id: string;
  name: string;
  pattern: string;
  enabled: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface GroupCommandRunRecord {
  id: string;
  commandId: string;
  input: string;
  status: CommandStatus;
  output: string;
  runAt: number;
}

interface RegisterCommandPayload {
  name: string;
  pattern: string;
  enabled: boolean;
}

interface RunCommandPayload {
  commandId: string;
  input: string;
}

interface DeleteCommandPayload {
  commandId: string;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function parseOptionalBoolean(value: unknown, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  if (typeof value === 'boolean') return value;
  throw new Error('enabled must be a boolean when provided.');
}

function parseRegisterPayload(payload: unknown): RegisterCommandPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('REGISTER_COMMAND payload must be an object.');
  }

  const source = payload as { name?: unknown; pattern?: unknown; enabled?: unknown };

  return {
    name: assertNonEmptyString('name', source.name),
    pattern: assertNonEmptyString('pattern', source.pattern),
    enabled: parseOptionalBoolean(source.enabled, true)
  };
}

function parseRunPayload(payload: unknown): RunCommandPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('RUN_COMMAND payload must be an object.');
  }

  const source = payload as { commandId?: unknown; input?: unknown };

  return {
    commandId: assertNonEmptyString('commandId', source.commandId),
    input: assertNonEmptyString('input', source.input)
  };
}

function parseDeletePayload(payload: unknown): DeleteCommandPayload {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('DELETE_COMMAND payload must be an object.');
  }

  const source = payload as { commandId?: unknown };

  return {
    commandId: assertNonEmptyString('commandId', source.commandId)
  };
}

function normalizeCommand(candidate: unknown): GroupCommandRecord | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<GroupCommandRecord>;
  if (
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    typeof value.pattern !== 'string' ||
    typeof value.enabled !== 'boolean' ||
    typeof value.createdAt !== 'number' ||
    typeof value.updatedAt !== 'number'
  ) {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    pattern: value.pattern,
    enabled: value.enabled,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt
  };
}

function normalizeRun(candidate: unknown): GroupCommandRunRecord | null {
  if (typeof candidate !== 'object' || candidate === null) return null;

  const value = candidate as Partial<GroupCommandRunRecord>;
  if (
    typeof value.id !== 'string' ||
    typeof value.commandId !== 'string' ||
    typeof value.input !== 'string' ||
    typeof value.status !== 'string' ||
    typeof value.output !== 'string' ||
    typeof value.runAt !== 'number'
  ) {
    return null;
  }

  const validStatus = value.status === 'success' || value.status === 'error';
  if (!validStatus) return null;

  return {
    id: value.id,
    commandId: value.commandId,
    input: value.input,
    status: value.status,
    output: value.output,
    runAt: value.runAt
  };
}

function buildSummary(commands: GroupCommandRecord[], runs: GroupCommandRunRecord[]): { commands: number; enabled: number; runs: number } {
  return {
    commands: commands.length,
    enabled: commands.filter((item) => item.enabled).length,
    runs: runs.length
  };
}

function generateId(prefix: 'cmd' | 'run'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

async function readCommands(): Promise<GroupCommandRecord[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_COMMANDS);
  const value = stored[STORAGE_KEY_COMMANDS];
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeCommand(entry))
    .filter((entry): entry is GroupCommandRecord => entry !== null)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, COMMAND_LIMIT);
}

async function readRuns(): Promise<GroupCommandRunRecord[]> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_RUNS);
  const value = stored[STORAGE_KEY_RUNS];
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeRun(entry))
    .filter((entry): entry is GroupCommandRunRecord => entry !== null)
    .sort((a, b) => b.runAt - a.runAt)
    .slice(0, RUN_LIMIT);
}

async function writeCommands(commands: GroupCommandRecord[]): Promise<void> {
  const next = commands
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, COMMAND_LIMIT);

  await chrome.storage.local.set({ [STORAGE_KEY_COMMANDS]: next });
}

async function writeRuns(runs: GroupCommandRunRecord[]): Promise<void> {
  const next = runs
    .sort((a, b) => b.runAt - a.runAt)
    .slice(0, RUN_LIMIT);

  await chrome.storage.local.set({ [STORAGE_KEY_RUNS]: next });
}

function executeLocalCommand(command: GroupCommandRecord, input: string): { status: CommandStatus; output: string } {
  try {
    const regex = new RegExp(command.pattern, 'i');
    const matched = regex.test(input);

    if (!matched) {
      return {
        status: 'error',
        output: `Input does not match pattern: ${command.pattern}`
      };
    }

    return {
      status: 'success',
      output: `Command '${command.name}' matched input.`
    };
  } catch (error) {
    return {
      status: 'error',
      output: error instanceof Error ? `Invalid command pattern: ${error.message}` : 'Invalid command pattern.'
    };
  }
}

export function createGroupCommandsPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'group-commands',
      title: 'Group Commands',
      category: 'groups'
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
        const [commands, runs] = await Promise.all([readCommands(), readRuns()]);
        return {
          enabled: true,
          health: 'healthy',
          commandLimit: COMMAND_LIMIT,
          runLimit: RUN_LIMIT,
          ...buildSummary(commands, runs)
        };
      }

      if (command === 'REGISTER_COMMAND') {
        const parsed = parseRegisterPayload(payload);
        const commands = await readCommands();

        if (commands.length >= COMMAND_LIMIT) {
          throw new Error(`Command limit reached (${COMMAND_LIMIT}).`);
        }

        const now = Date.now();
        const record: GroupCommandRecord = {
          id: generateId('cmd'),
          name: parsed.name,
          pattern: parsed.pattern,
          enabled: parsed.enabled,
          createdAt: now,
          updatedAt: now
        };

        const nextCommands = [record, ...commands].slice(0, COMMAND_LIMIT);
        await writeCommands(nextCommands);

        const runs = await readRuns();
        return {
          ok: true,
          command: record,
          ...buildSummary(nextCommands, runs)
        };
      }

      if (command === 'LIST_COMMANDS') {
        const [commands, runs] = await Promise.all([readCommands(), readRuns()]);
        return {
          commands,
          ...buildSummary(commands, runs)
        };
      }

      if (command === 'RUN_COMMAND') {
        const parsed = parseRunPayload(payload);
        const [commands, runs] = await Promise.all([readCommands(), readRuns()]);
        const target = commands.find((item) => item.id === parsed.commandId);

        if (!target) {
          throw new Error(`Command not found: ${parsed.commandId}`);
        }

        if (!target.enabled) {
          throw new Error(`Command disabled: ${parsed.commandId}`);
        }

        const execution = executeLocalCommand(target, parsed.input);
        const runAt = Date.now();
        const runRecord: GroupCommandRunRecord = {
          id: generateId('run'),
          commandId: target.id,
          input: parsed.input,
          status: execution.status,
          output: execution.output,
          runAt
        };

        const nextRuns = [runRecord, ...runs].slice(0, RUN_LIMIT);
        await writeRuns(nextRuns);

        const updatedCommands = commands.map((item) =>
          item.id === target.id
            ? {
                ...item,
                updatedAt: runAt
              }
            : item
        );
        await writeCommands(updatedCommands);

        return {
          ok: true,
          run: runRecord,
          output: execution.output,
          ...buildSummary(updatedCommands, nextRuns)
        };
      }

      if (command === 'DELETE_COMMAND') {
        const parsed = parseDeletePayload(payload);
        const [commands, runs] = await Promise.all([readCommands(), readRuns()]);
        const nextCommands = commands.filter((item) => item.id !== parsed.commandId);

        if (nextCommands.length === commands.length) {
          throw new Error(`Command not found: ${parsed.commandId}`);
        }

        const nextRuns = runs.filter((run) => run.commandId !== parsed.commandId).slice(0, RUN_LIMIT);
        await Promise.all([writeCommands(nextCommands), writeRuns(nextRuns)]);

        return {
          ok: true,
          deletedId: parsed.commandId,
          ...buildSummary(nextCommands, nextRuns)
        };
      }

      throw new Error(`Unsupported command for group-commands: ${command}`);
    }
  };
}

export const __groupCommandsInternals = {
  assertNonEmptyString,
  parseRegisterPayload,
  parseRunPayload,
  parseDeletePayload,
  normalizeCommand,
  normalizeRun,
  buildSummary,
  executeLocalCommand
};
