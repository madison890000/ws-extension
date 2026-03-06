import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { RuntimeDiagnostics, RuntimeRequest, RuntimeResponse } from '../shared/types';
import { MessageBroadcastPanel } from './components/MessageBroadcastPanel';
import { AutomationRulesPanel } from './components/AutomationRulesPanel';
import { ContactExportPanel } from './components/ContactExportPanel';
import { GroupManagementToolsPanel } from './components/GroupManagementToolsPanel';
import { GroupSingleLinkPanel } from './components/GroupSingleLinkPanel';
import { AnalyticsDashboardPanel } from './components/AnalyticsDashboardPanel';
import { MultimediaToolsPanel } from './components/MultimediaToolsPanel';
import { WebhookIntegrationPanel } from './components/WebhookIntegrationPanel';
import { ScheduledMessagesPanel } from './components/ScheduledMessagesPanel';
import { PostStatusPanel } from './components/PostStatusPanel';
import { VoiceCloningPanel } from './components/VoiceCloningPanel';
import { ChatbotFlowBuilderPanel } from './components/ChatbotFlowBuilderPanel';
import { BackupRestoreManagerPanel } from './components/BackupRestoreManagerPanel';

interface PlatformIndicatorInfo {
  enabled: boolean;
  os: string;
  arch: string;
  nacl_arch: string;
}

interface NumberCheckerResult {
  input: string;
  e164Candidate: string;
  isValid: boolean;
  reason: string;
  checkedAt: number;
}

interface NumberCheckerStatus {
  enabled: boolean;
  health: string;
  lastResult: NumberCheckerResult | null;
}

async function send<T extends RuntimeResponse>(request: RuntimeRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(request, (response: T) => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
      resolve(response);
    });
  });
}

function PopupApp(): JSX.Element {
  const [count, setCount] = useState(0);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [diag, setDiag] = useState<RuntimeDiagnostics | null>(null);
  const [platform, setPlatform] = useState<PlatformIndicatorInfo | null>(null);
  const [platformError, setPlatformError] = useState<string | null>(null);

  const [numberInput, setNumberInput] = useState('021 123 4567');
  const [numberResult, setNumberResult] = useState<NumberCheckerResult | null>(null);
  const [numberEnabled, setNumberEnabled] = useState(true);
  const [numberError, setNumberError] = useState<string | null>(null);

  const refresh = async (): Promise<void> => {
    const [snapshot, pong, diagnostics, platformInfo, numberStatus] = await Promise.all([
      send<RuntimeResponse>({ type: 'GET_RUNTIME_SNAPSHOT' }),
      send<RuntimeResponse>({ type: 'PING', sentAt: Date.now() }),
      send<RuntimeResponse>({ type: 'GET_DIAGNOSTICS' }),
      send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'platform-indicator',
        command: 'GET_PLATFORM_INFO'
      }),
      send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'number-checker',
        command: 'GET_STATUS'
      })
    ]);

    if (snapshot.ok && snapshot.type === 'RUNTIME_SNAPSHOT') setCount(snapshot.snapshot.plugins.length);
    if (pong.ok && pong.type === 'PONG') setPingMs(Math.max(0, pong.receivedAt - pong.sentAt));
    if (diagnostics.ok && diagnostics.type === 'DIAGNOSTICS') setDiag(diagnostics.diagnostics);

    if (platformInfo.ok && platformInfo.type === 'PLUGIN_RESULT') {
      setPlatform(platformInfo.result as PlatformIndicatorInfo);
      setPlatformError(null);
    } else if (!platformInfo.ok) {
      setPlatformError(platformInfo.message);
    }

    if (numberStatus.ok && numberStatus.type === 'PLUGIN_RESULT') {
      const status = numberStatus.result as NumberCheckerStatus;
      setNumberEnabled(status.enabled);
      setNumberResult(status.lastResult ?? null);
      setNumberError(null);
    } else if (!numberStatus.ok) {
      setNumberError(numberStatus.message);
    }
  };

  const togglePlatformIndicator = async (): Promise<void> => {
    if (!platform) return;

    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'platform-indicator',
      command: 'SET_ENABLED',
      payload: { enabled: !platform.enabled }
    });

    if (!response.ok) {
      setPlatformError(response.message);
      return;
    }

    await refresh();
  };

  const toggleNumberChecker = async (): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'number-checker',
      command: 'SET_ENABLED',
      payload: { enabled: !numberEnabled }
    });

    if (!response.ok) {
      setNumberError(response.message);
      return;
    }

    await refresh();
  };

  const runNumberCheck = async (): Promise<void> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'number-checker',
      command: 'VALIDATE_NUMBER',
      payload: { input: numberInput, defaultCountryCode: '64' }
    });

    if (!response.ok) {
      setNumberError(response.message);
      return;
    }

    if (response.type === 'PLUGIN_RESULT') {
      setNumberResult(response.result as NumberCheckerResult);
      setNumberError(null);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <main style={{ fontFamily: 'sans-serif', minWidth: 360, padding: 12, lineHeight: 1.4 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>WhatsUp+ Diagnostics</div>
      <div>Active features: {count}</div>
      <div>Runtime ping: {pingMs === null ? 'n/a' : `${pingMs} ms`}</div>
      <div>Version: {diag?.appVersion ?? 'n/a'}</div>
      <div>Build: {diag?.buildStamp ?? 'n/a'}</div>
      <div style={{ fontSize: 11, opacity: 0.8, wordBreak: 'break-all' }}>Ext ID: {diag?.extensionId ?? 'n/a'}</div>

      <hr style={{ margin: '10px 0' }} />
      <div style={{ fontWeight: 600 }}>Platform indicator</div>
      <div data-testid="ws-platform-indicator-enabled">Enabled: {platform?.enabled ? 'yes' : 'no'}</div>
      <div data-testid="ws-platform-indicator-os">OS: {platform?.os ?? 'n/a'}</div>
      <div data-testid="ws-platform-indicator-arch">Arch: {platform?.arch ?? 'n/a'}</div>
      <div data-testid="ws-platform-indicator-nacl">NaCl: {platform?.nacl_arch ?? 'n/a'}</div>
      {platformError ? <div style={{ color: '#b00020' }}>Platform error: {platformError}</div> : null}

      <button onClick={() => void togglePlatformIndicator()} style={{ marginTop: 8 }}>
        {platform?.enabled ? 'Disable' : 'Enable'} platform indicator
      </button>

      <hr style={{ margin: '10px 0' }} />
      <div style={{ fontWeight: 600 }}>Number checker (deterministic)</div>
      <div data-testid="ws-number-checker-enabled">Enabled: {numberEnabled ? 'yes' : 'no'}</div>
      <input
        data-testid="ws-number-checker-input"
        value={numberInput}
        onChange={(event) => setNumberInput(event.target.value)}
        placeholder="Enter phone number"
        style={{ marginTop: 8, width: '100%' }}
      />
      <div style={{ marginTop: 6, fontSize: 11 }} data-testid="ws-number-checker-result">
        Result: {numberResult ? `${numberResult.isValid ? 'valid' : 'invalid'} / ${numberResult.e164Candidate}` : 'n/a'}
      </div>
      <div style={{ fontSize: 11 }} data-testid="ws-number-checker-reason">Reason: {numberResult?.reason ?? 'n/a'}</div>
      {numberError ? <div style={{ color: '#b00020' }}>Number checker error: {numberError}</div> : null}

      <button onClick={() => void toggleNumberChecker()} style={{ marginTop: 8 }}>
        {numberEnabled ? 'Disable' : 'Enable'} number checker
      </button>
      <button onClick={() => void runNumberCheck()} style={{ marginTop: 8, marginLeft: 8 }}>
        Validate number
      </button>
      <button onClick={() => void refresh()} style={{ marginTop: 10, marginLeft: 8 }}>Refresh diagnostics</button>

      <MessageBroadcastPanel send={send} />
      <AutomationRulesPanel send={send} />
      <ContactExportPanel send={send} />
      <GroupManagementToolsPanel send={send} />
      <GroupSingleLinkPanel send={send} />
      <AnalyticsDashboardPanel send={send} />
      <MultimediaToolsPanel send={send} />
      <WebhookIntegrationPanel send={send} />
      <ScheduledMessagesPanel send={send} />
      <PostStatusPanel send={send} />
      <VoiceCloningPanel send={send} />
      <BackupRestoreManagerPanel send={send} />
      <ChatbotFlowBuilderPanel send={send} />
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<PopupApp />);








