import type { RuntimePlugin } from '../shared/types';

const WHATSAPP_URL_PATTERN = 'https://web.whatsapp.com/*';
const CONTENT_SCRIPT_FILE = 'assets/content.js';

export interface RuntimeBootstrapStatus {
  runtimeStartedAt: number;
  uptimeMs: number;
  version: string;
  buildStamp: string;
  lastBootstrapAt: number | null;
  bootstrapCount: number;
  inFlight: boolean;
}

export interface RuntimeBootstrapResult {
  startedAt: number;
  finishedAt: number;
  durationMs: number;
  bootstrapCount: number;
}

export interface RuntimeBootstrapController {
  runBootstrap(reason: string): Promise<RuntimeBootstrapResult>;
  getStatus(): RuntimeBootstrapStatus;
}

interface CreateBootstrapControllerOptions {
  runtimeStartedAt: number;
  version: string;
  buildStamp: string;
  getPlugins: () => RuntimePlugin[];
}

async function injectContentScriptIntoOpenWhatsAppTabs(): Promise<void> {
  const tabs = await chrome.tabs.query({ url: [WHATSAPP_URL_PATTERN] });
  if (!tabs.length) return;

  await Promise.all(
    tabs
      .filter((tab) => typeof tab.id === 'number')
      .map(async (tab) => {
        try {
          await chrome.scripting.executeScript({
            target: { tabId: tab.id as number, allFrames: false },
            files: [CONTENT_SCRIPT_FILE]
          });
        } catch {
          // Tab may be in transient state; declarative content script remains as fallback.
        }
      })
  );
}

async function initPlugins(plugins: RuntimePlugin[]): Promise<void> {
  for (const plugin of plugins) {
    try {
      await plugin.init();
      plugin.state.health = plugin.state.enabled ? 'healthy' : 'stopped';
      plugin.state.lastError = undefined;
    } catch (error) {
      plugin.state.health = 'degraded';
      plugin.state.lastError = error instanceof Error ? error.message : String(error);
    }
  }
}

export function createRuntimeBootstrapController(options: CreateBootstrapControllerOptions): RuntimeBootstrapController {
  let lastBootstrapAt: number | null = null;
  let bootstrapCount = 0;
  let inFlight: Promise<RuntimeBootstrapResult> | null = null;

  const runBootstrap = async (): Promise<RuntimeBootstrapResult> => {
    const startedAt = Date.now();
    const plugins = options.getPlugins();

    await initPlugins(plugins);
    await injectContentScriptIntoOpenWhatsAppTabs();

    const finishedAt = Date.now();
    bootstrapCount += 1;
    lastBootstrapAt = finishedAt;

    return {
      startedAt,
      finishedAt,
      durationMs: finishedAt - startedAt,
      bootstrapCount
    };
  };

  return {
    runBootstrap(_reason: string) {
      if (inFlight) return inFlight;

      inFlight = runBootstrap().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
    getStatus() {
      return {
        runtimeStartedAt: options.runtimeStartedAt,
        uptimeMs: Date.now() - options.runtimeStartedAt,
        version: options.version,
        buildStamp: options.buildStamp,
        lastBootstrapAt,
        bootstrapCount,
        inFlight: inFlight !== null
      };
    }
  };
}
