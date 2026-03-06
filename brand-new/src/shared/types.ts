export type PluginHealth = 'healthy' | 'degraded' | 'stopped';

export interface PluginMeta {
  id: string;
  title: string;
  category: string;
}

export interface PluginRuntimeState {
  enabled: boolean;
  health: PluginHealth;
  lastError?: string;
}

export interface RuntimePlugin {
  meta: PluginMeta;
  state: PluginRuntimeState;
  init(): Promise<void>;
  execute(command: string, payload?: unknown): Promise<unknown>;
}

export interface RuntimeSnapshot {
  generatedAt: number;
  plugins: Array<PluginMeta & PluginRuntimeState>;
}

export interface RuntimeDiagnostics {
  extensionId: string;
  appVersion: string;
  buildStamp: string;
  runtimeStartedAt: number;
  now: number;
}

export type RuntimeRequest =
  | { type: 'PING'; sentAt: number }
  | { type: 'GET_RUNTIME_SNAPSHOT' }
  | { type: 'GET_DIAGNOSTICS' }
  | { type: 'RUN_PLUGIN_COMMAND'; pluginId: string; command: string; payload?: unknown };

export type RuntimeResponse =
  | { ok: true; type: 'PONG'; sentAt: number; receivedAt: number }
  | { ok: true; type: 'RUNTIME_SNAPSHOT'; snapshot: RuntimeSnapshot }
  | { ok: true; type: 'DIAGNOSTICS'; diagnostics: RuntimeDiagnostics }
  | { ok: true; type: 'PLUGIN_RESULT'; pluginId: string; command: string; result: unknown }
  | { ok: false; type: 'ERROR'; message: string };
