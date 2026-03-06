import { useEffect, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../shared/types';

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

interface CoreBootstrapStatus {
  runtimeStartedAt: number;
  uptimeMs: number;
  version: string;
  buildStamp: string;
  lastBootstrapAt: number | null;
  bootstrapCount: number;
}

interface MenuUxShellStatus {
  opened: boolean;
  compact: boolean;
  theme: 'dark' | 'light';
  enabled: boolean;
  health: string;
}

interface MessageBroadcastSummary {
  total: number;
  sent: number;
  failed: number;
  dryRun: boolean;
  startedAt: number;
  finishedAt: number;
}

interface MessageBroadcastStatus {
  enabled: boolean;
  health: string;
  lastSummary: MessageBroadcastSummary | null;
}

interface MessageTranslatorStatus {
  enabled: boolean;
  health: string;
  total: number;
  success: number;
  failed: number;
  lastTargetLang: string | null;
}

interface AutomationRulesStatus {
  total: number;
  enabled: number;
  lastUpdatedAt: number | null;
}

interface ContactExportSummary {
  count: number;
  format: 'csv';
  exportedAt: number;
}

interface ContactExportStatus {
  enabled: boolean;
  health: string;
  lastSummary: ContactExportSummary | null;
}

interface GroupManagementStatus {
  groups: number;
  members: number;
  lastUpdatedAt: number | null;
}

interface GroupCommandsStatus {
  commands: number;
  enabled: number;
  runs: number;
}

interface GroupSingleLinkStatus {
  hasLink: boolean;
  updatedAt: number | null;
}

interface GroupCloneStatus {
  enabled: boolean;
  health: string;
  total: number;
  pending: number;
  completed: number;
  failed: number;
  canceled: number;
}

interface AnalyticsDashboardSummary {
  hasSnapshot: boolean;
  pluginCount: number;
  healthyCount: number;
  stoppedCount: number;
  degradedCount: number;
  generatedAt: number | null;
}

interface AnalyticsDashboardStatus {
  latest: {
    pluginCount: number;
    healthyCount: number;
    stoppedCount: number;
    degradedCount: number;
    generatedAt: number;
  } | null;
  summary: AnalyticsDashboardSummary;
}

interface WebhookIntegrationStatus {
  enabled: boolean;
  health: string;
  endpointConfigured: boolean;
  endpoint: string | null;
  queued: number;
  delivered: number;
  failed: number;
  total: number;
}

interface MultimediaToolsStatus {
  enabled: boolean;
  health: string;
  total: number;
  pending: number;
  completed: number;
  failed: number;
}

interface StickerMakerStatus {
  enabled: boolean;
  health: string;
  total: number;
  ready: number;
  failed: number;
  pending: number;
}

interface BackupRestoreStatus {
  enabled: boolean;
  health: string;
  backupCount: number;
  lastBackupAt: number | null;
}

interface ScheduledMessagesStatus {
  enabled: boolean;
  health: string;
  total: number;
  pending: number;
  completed: number;
  canceled: number;
}

interface PostStatusStatus {
  enabled: boolean;
  health: string;
  total: number;
  published: number;
  failed: number;
  lastPublishedAt: number | null;
}

interface VoiceCloningStatus {
  enabled: boolean;
  health: string;
  profiles: number;
  tasks: number;
  pending: number;
  completed: number;
  failed: number;
}

interface AutoUpdateStatus {
  enabled: boolean;
  health: string;
  channel: string;
  currentVersion: string;
  lastStatus: string | null;
  lastCheckedAt: number | null;
  historyCount: number;
}

interface SendToNonContactStatus {
  enabled: boolean;
  health: string;
  total: number;
  sent: number;
  failed: number;
  lastSentAt: number | null;
}

interface PrivateMessageStatus {
  enabled: boolean;
  health: string;
  total: number;
  sent: number;
  failed: number;
  lastSentAt: number | null;
}

interface SyncManagerStatus {
  enabled: boolean;
  intervalMin: number;
  scope: string;
  lastStatus: 'idle' | 'running' | 'success' | 'failed';
  lastRunAt: number | null;
  syncedItems: number;
}

interface ExtensionOptionsSettings {
  privacy: {
    statusDownload: boolean;
    autoRejectCalls: boolean;
    notificationSound: boolean;
    unlimitedDelete: boolean;
    showNameInMessage: boolean;
    hideOnlineStatus: boolean;
    hideTypingStatus: boolean;
    disableReadReceipts: boolean;
    contactOnlineNotify: boolean;
    specificContactNotify: boolean;
  };
  messages: {
    enableTags: boolean;
    enableAutoMessage: boolean;
  };
  theme: {
    current: 'light' | 'dark';
    autoSwitch: boolean;
  };
  language: {
    current: string;
  };
  runtime: {
    timezone: string;
    autoStart: boolean;
    debugMode: boolean;
  };
}

export type InjectState = 'attached' | 'recovered';

interface RuntimeMonitorAppProps {
  injectState: InjectState;
}

function isExtensionContextInvalidatedError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /Extension context invalidated/i.test(message);
}

async function send<T extends RuntimeResponse>(request: RuntimeRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    try {
      chrome.runtime.sendMessage(request, (response: T) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }
        resolve(response);
      });
    } catch (error) {
      reject(error);
    }
  });
}

function formatTime(epochMs: number | null): string {
  if (!epochMs) return 'n/a';
  return new Date(epochMs).toLocaleTimeString();
}

export function RuntimeMonitorApp({ injectState }: RuntimeMonitorAppProps): JSX.Element {
  const [status, setStatus] = useState('loading');
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [plugins, setPlugins] = useState<Array<{ id: string; title: string; health: string }>>([]);
  const [platform, setPlatform] = useState<PlatformIndicatorInfo | null>(null);
  const [numberEnabled, setNumberEnabled] = useState(true);
  const [numberInput, setNumberInput] = useState('');
  const [numberResult, setNumberResult] = useState<NumberCheckerResult | null>(null);
  const [numberError, setNumberError] = useState<string | null>(null);
  const [coreStatus, setCoreStatus] = useState<CoreBootstrapStatus | null>(null);
  const [menuUxStatus, setMenuUxStatus] = useState<MenuUxShellStatus | null>(null);
  const [messageBroadcastStatus, setMessageBroadcastStatus] = useState<MessageBroadcastStatus | null>(null);
  const [messageTranslatorStatus, setMessageTranslatorStatus] = useState<MessageTranslatorStatus | null>(null);
  const [automationRulesStatus, setAutomationRulesStatus] = useState<AutomationRulesStatus | null>(null);
  const [contactExportStatus, setContactExportStatus] = useState<ContactExportStatus | null>(null);
  const [groupManagementStatus, setGroupManagementStatus] = useState<GroupManagementStatus | null>(null);
  const [groupCommandsStatus, setGroupCommandsStatus] = useState<GroupCommandsStatus | null>(null);
  const [groupSingleLinkStatus, setGroupSingleLinkStatus] = useState<GroupSingleLinkStatus | null>(null);
  const [groupCloneStatus, setGroupCloneStatus] = useState<GroupCloneStatus | null>(null);
  const [analyticsDashboardStatus, setAnalyticsDashboardStatus] = useState<AnalyticsDashboardStatus | null>(null);
  const [multimediaToolsStatus, setMultimediaToolsStatus] = useState<MultimediaToolsStatus | null>(null);
  const [stickerMakerStatus, setStickerMakerStatus] = useState<StickerMakerStatus | null>(null);
  const [webhookIntegrationStatus, setWebhookIntegrationStatus] = useState<WebhookIntegrationStatus | null>(null);
  const [extensionOptions, setExtensionOptions] = useState<ExtensionOptionsSettings | null>(null);
  const [backupRestoreStatus, setBackupRestoreStatus] = useState<BackupRestoreStatus | null>(null);
  const [scheduledMessagesStatus, setScheduledMessagesStatus] = useState<ScheduledMessagesStatus | null>(null);
  const [postStatusSummary, setPostStatusSummary] = useState<PostStatusStatus | null>(null);
  const [voiceCloningStatus, setVoiceCloningStatus] = useState<VoiceCloningStatus | null>(null);
  const [autoUpdateStatus, setAutoUpdateStatus] = useState<AutoUpdateStatus | null>(null);
  const [sendToNonContactStatus, setSendToNonContactStatus] = useState<SendToNonContactStatus | null>(null);
  const [privateMessageStatus, setPrivateMessageStatus] = useState<PrivateMessageStatus | null>(null);
  const [syncManagerStatus, setSyncManagerStatus] = useState<SyncManagerStatus | null>(null);

  const refresh = async (): Promise<void> => {
    try {
      const [snapshot, pong, platformInfo, numberStatus, coreBootstrapStatus, menuStatus, broadcastStatus, messageTranslator, automationStatus, contactExport, groupManagement, groupCommands, groupSingleLink, groupClone, analyticsDashboard, multimediaTools, webhookIntegration, extensionOptionsResponse, backupRestoreResponse, scheduledMessagesResponse, postStatusResponse, stickerMakerResponse, voiceCloningResponse, autoUpdateResponse, sendToNonContactResponse, privateMessageResponse, syncManagerResponse] = await Promise.all([
        send<RuntimeResponse>({ type: 'GET_RUNTIME_SNAPSHOT' }),
        send<RuntimeResponse>({ type: 'PING', sentAt: Date.now() }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'platform-indicator',
          command: 'GET_PLATFORM_INFO'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'number-checker',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'core-bootstrap-runtime',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'menu-ux-shell',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'message-broadcast',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'message-translator',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'automation-rules',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'contact-export',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'group-management-tools',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'group-commands',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'group-single-link',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'group-clone',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'analytics-dashboard',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'multimedia-tools',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'webhook-integration',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'extension-options',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'backup-restore-manager',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'scheduled-messages',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'post-status',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'sticker-maker',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'voice-cloning',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'auto-update',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'send-to-non-contact',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'private-message',
          command: 'GET_STATUS'
        }),
        send<RuntimeResponse>({
          type: 'RUN_PLUGIN_COMMAND',
          pluginId: 'sync-manager',
          command: 'GET_STATUS'
        })
      ]);

      if (!snapshot.ok || snapshot.type !== 'RUNTIME_SNAPSHOT') {
        setStatus('runtime unavailable');
        return;
      }

      setStatus('healthy');
      setPlugins(
        snapshot.snapshot.plugins.map((plugin) => ({
          id: plugin.id,
          title: plugin.title,
          health: plugin.health
        }))
      );

      if (pong.ok && pong.type === 'PONG') {
        setPingMs(Math.max(0, pong.receivedAt - pong.sentAt));
      }

      if (platformInfo.ok && platformInfo.type === 'PLUGIN_RESULT') {
        setPlatform(platformInfo.result as PlatformIndicatorInfo);
      }

      if (numberStatus.ok && numberStatus.type === 'PLUGIN_RESULT') {
        const statusResult = numberStatus.result as NumberCheckerStatus;
        setNumberEnabled(statusResult.enabled);
        setNumberResult(null);
        setNumberError(null);
      } else if (!numberStatus.ok) {
        setNumberError(numberStatus.message);
      }

      if (coreBootstrapStatus.ok && coreBootstrapStatus.type === 'PLUGIN_RESULT') {
        setCoreStatus(coreBootstrapStatus.result as CoreBootstrapStatus);
      }

      if (menuStatus.ok && menuStatus.type === 'PLUGIN_RESULT') {
        setMenuUxStatus(menuStatus.result as MenuUxShellStatus);
      }

      if (broadcastStatus.ok && broadcastStatus.type === 'PLUGIN_RESULT') {
        setMessageBroadcastStatus(broadcastStatus.result as MessageBroadcastStatus);
      }

      if (messageTranslator.ok && messageTranslator.type === 'PLUGIN_RESULT') {
        setMessageTranslatorStatus(messageTranslator.result as MessageTranslatorStatus);
      }

      if (automationStatus.ok && automationStatus.type === 'PLUGIN_RESULT') {
        setAutomationRulesStatus(automationStatus.result as AutomationRulesStatus);
      }

      if (contactExport.ok && contactExport.type === 'PLUGIN_RESULT') {
        setContactExportStatus(contactExport.result as ContactExportStatus);
      }

      if (groupManagement.ok && groupManagement.type === 'PLUGIN_RESULT') {
        setGroupManagementStatus(groupManagement.result as GroupManagementStatus);
      }

      if (groupCommands.ok && groupCommands.type === 'PLUGIN_RESULT') {
        setGroupCommandsStatus(groupCommands.result as GroupCommandsStatus);
      }

      if (groupSingleLink.ok && groupSingleLink.type === 'PLUGIN_RESULT') {
        setGroupSingleLinkStatus(groupSingleLink.result as GroupSingleLinkStatus);
      }

      if (groupClone.ok && groupClone.type === 'PLUGIN_RESULT') {
        setGroupCloneStatus(groupClone.result as GroupCloneStatus);
      }

      if (analyticsDashboard.ok && analyticsDashboard.type === 'PLUGIN_RESULT') {
        setAnalyticsDashboardStatus(analyticsDashboard.result as AnalyticsDashboardStatus);
      }

      if (multimediaTools.ok && multimediaTools.type === 'PLUGIN_RESULT') {
        setMultimediaToolsStatus(multimediaTools.result as MultimediaToolsStatus);
      }

      if (webhookIntegration.ok && webhookIntegration.type === 'PLUGIN_RESULT') {
        setWebhookIntegrationStatus(webhookIntegration.result as WebhookIntegrationStatus);
      }

      if (extensionOptionsResponse.ok && extensionOptionsResponse.type === 'PLUGIN_RESULT') {
        const result = extensionOptionsResponse.result as { options?: ExtensionOptionsSettings };
        setExtensionOptions(result.options ?? null);
      }

      if (backupRestoreResponse.ok && backupRestoreResponse.type === 'PLUGIN_RESULT') {
        setBackupRestoreStatus(backupRestoreResponse.result as BackupRestoreStatus);
      }

      if (scheduledMessagesResponse.ok && scheduledMessagesResponse.type === 'PLUGIN_RESULT') {
        setScheduledMessagesStatus(scheduledMessagesResponse.result as ScheduledMessagesStatus);
      }

      if (postStatusResponse.ok && postStatusResponse.type === 'PLUGIN_RESULT') {
        setPostStatusSummary(postStatusResponse.result as PostStatusStatus);
      }

      if (stickerMakerResponse.ok && stickerMakerResponse.type === 'PLUGIN_RESULT') {
        setStickerMakerStatus(stickerMakerResponse.result as StickerMakerStatus);
      }

      if (voiceCloningResponse.ok && voiceCloningResponse.type === 'PLUGIN_RESULT') {
        setVoiceCloningStatus(voiceCloningResponse.result as VoiceCloningStatus);
      }

      if (autoUpdateResponse.ok && autoUpdateResponse.type === 'PLUGIN_RESULT') {
        setAutoUpdateStatus(autoUpdateResponse.result as AutoUpdateStatus);
      }

      if (sendToNonContactResponse.ok && sendToNonContactResponse.type === 'PLUGIN_RESULT') {
        setSendToNonContactStatus(sendToNonContactResponse.result as SendToNonContactStatus);
      }

      if (privateMessageResponse.ok && privateMessageResponse.type === 'PLUGIN_RESULT') {
        setPrivateMessageStatus(privateMessageResponse.result as PrivateMessageStatus);
      }

      if (syncManagerResponse.ok && syncManagerResponse.type === 'PLUGIN_RESULT') {
        setSyncManagerStatus(syncManagerResponse.result as SyncManagerStatus);
      }
    } catch (error) {
      if (isExtensionContextInvalidatedError(error)) {
        setStatus('context invalidated - refresh tab');
        setNumberError('Extension updated/reloaded. Please refresh this tab.');
        return;
      }

      setStatus('runtime error');
      setNumberError(error instanceof Error ? error.message : String(error));
    }
  };

  const runNumberCheck = async (): Promise<void> => {
    try {
      const response = await send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'number-checker',
        command: 'VALIDATE_NUMBER',
        payload: { input: numberInput, defaultCountryCode: '64' }
      });

      if (response.ok && response.type === 'PLUGIN_RESULT') {
        setNumberResult(response.result as NumberCheckerResult);
        setNumberError(null);
        return;
      }

      if (!response.ok) {
        setNumberError(response.message);
      }
    } catch (error) {
      if (isExtensionContextInvalidatedError(error)) {
        setStatus('context invalidated - refresh tab');
        setNumberError('Extension updated/reloaded. Please refresh this tab.');
        return;
      }

      setNumberError(error instanceof Error ? error.message : String(error));
    }
  };

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => {
      void refresh();
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div data-testid="ws-runtime-monitor-panel">
      <div style={{ fontWeight: 700, marginBottom: 8 }} data-testid="ws-runtime-monitor-title">WhatsUp+ Greenfield Runtime</div>
      <div style={{ marginBottom: 4 }} data-testid="ws-runtime-bus-status">Bus status: {status}</div>
      <div style={{ marginBottom: 4 }} data-testid="ws-runtime-inject-state">Inject state: {injectState}</div>
      <div style={{ marginBottom: 8 }} data-testid="ws-runtime-ping">Ping: {pingMs === null ? 'n/a' : `${pingMs} ms`}</div>
      <div style={{ marginBottom: 8, fontSize: 11 }} data-testid="ws-platform-indicator-inline">
        Platform: {platform?.os ?? 'n/a'} / {platform?.arch ?? 'n/a'} ({platform?.enabled ? 'enabled' : 'disabled'})
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-menu-ux-shell-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Menu UX Shell</div>
        <div style={{ fontSize: 11 }}>
          {menuUxStatus
            ? `opened=${menuUxStatus.opened ? 'yes' : 'no'} | compact=${menuUxStatus.compact ? 'yes' : 'no'} | theme=${menuUxStatus.theme}`
            : 'Status: n/a'}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-core-bootstrap-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Core runtime</div>
        <div style={{ fontSize: 11 }}>Version: {coreStatus?.version ?? 'n/a'} ({coreStatus?.buildStamp ?? 'n/a'})</div>
        <div style={{ fontSize: 11 }}>Uptime: {coreStatus ? `${Math.floor(coreStatus.uptimeMs / 1000)}s` : 'n/a'}</div>
        <div style={{ fontSize: 11 }}>Bootstrap count: {coreStatus?.bootstrapCount ?? 'n/a'}</div>
        <div style={{ fontSize: 11 }}>Last bootstrap: {formatTime(coreStatus?.lastBootstrapAt ?? null)}</div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-auto-update-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Auto update</div>
        <div style={{ fontSize: 11 }}>
          channel={autoUpdateStatus?.channel ?? 'n/a'} | currentVersion={autoUpdateStatus?.currentVersion ?? 'n/a'}
        </div>
        <div style={{ fontSize: 11 }}>
          lastStatus={autoUpdateStatus?.lastStatus ?? 'n/a'} | lastCheckedAt={formatTime(autoUpdateStatus?.lastCheckedAt ?? null)}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-message-broadcast-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Message broadcast</div>
        <div style={{ fontSize: 11 }}>
          {messageBroadcastStatus?.lastSummary
            ? `total=${messageBroadcastStatus.lastSummary.total} | sent=${messageBroadcastStatus.lastSummary.sent} | failed=${messageBroadcastStatus.lastSummary.failed} | dryRun=${messageBroadcastStatus.lastSummary.dryRun ? 'yes' : 'no'}`
            : 'No broadcast run yet'}
        </div>
        <div style={{ fontSize: 11 }}>
          Last run: {formatTime(messageBroadcastStatus?.lastSummary?.finishedAt ?? null)}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-message-translator-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Message translator</div>
        <div style={{ fontSize: 11 }}>
          total={messageTranslatorStatus?.total ?? 0} | success={messageTranslatorStatus?.success ?? 0} | failed={messageTranslatorStatus?.failed ?? 0}
        </div>
        <div style={{ fontSize: 11 }}>
          lastTargetLang={messageTranslatorStatus?.lastTargetLang ?? 'n/a'}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-automation-rules-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Automation rules</div>
        <div style={{ fontSize: 11 }}>
          {automationRulesStatus
            ? `rules total=${automationRulesStatus.total} | enabled=${automationRulesStatus.enabled}`
            : 'Status: n/a'}
        </div>
        <div style={{ fontSize: 11 }}>
          Last updated: {formatTime(automationRulesStatus?.lastUpdatedAt ?? null)}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-group-management-tools-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Group management tools</div>
        <div style={{ fontSize: 11 }}>
          Groups: {groupManagementStatus?.groups ?? 0} | Members: {groupManagementStatus?.members ?? 0}
        </div>
        <div style={{ fontSize: 11 }}>
          Last updated: {formatTime(groupManagementStatus?.lastUpdatedAt ?? null)}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-group-commands-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Group commands</div>
        <div style={{ fontSize: 11 }}>
          Commands: {groupCommandsStatus?.commands ?? 0} | Enabled: {groupCommandsStatus?.enabled ?? 0} | Runs: {groupCommandsStatus?.runs ?? 0}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-group-single-link-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Group single link</div>
        <div style={{ fontSize: 11 }}>
          hasLink: {groupSingleLinkStatus?.hasLink ? 'yes' : 'no'}
        </div>
        <div style={{ fontSize: 11 }}>
          Last updated: {formatTime(groupSingleLinkStatus?.updatedAt ?? null)}
        </div>
      </div>
      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-group-clone-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Group clone</div>
        <div style={{ fontSize: 11 }}>
          total={groupCloneStatus?.total ?? 0} | pending={groupCloneStatus?.pending ?? 0}
        </div>
        <div style={{ fontSize: 11 }}>
          completed={groupCloneStatus?.completed ?? 0} | failed={groupCloneStatus?.failed ?? 0} | canceled={groupCloneStatus?.canceled ?? 0}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-analytics-dashboard-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Analytics dashboard</div>
        <div style={{ fontSize: 11 }}>
          healthy={analyticsDashboardStatus?.summary.healthyCount ?? 0} | degraded={analyticsDashboardStatus?.summary.degradedCount ?? 0} | stopped={analyticsDashboardStatus?.summary.stoppedCount ?? 0}
        </div>
        <div style={{ fontSize: 11 }}>
          Generated: {formatTime(analyticsDashboardStatus?.summary.generatedAt ?? null)}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-multimedia-tools-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Multimedia tools</div>
        <div style={{ fontSize: 11 }}>
          total={multimediaToolsStatus?.total ?? 0} | pending={multimediaToolsStatus?.pending ?? 0} | completed={multimediaToolsStatus?.completed ?? 0} | failed={multimediaToolsStatus?.failed ?? 0}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-webhook-integration-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Webhook integration</div>
        <div style={{ fontSize: 11 }}>
          endpoint configured: {webhookIntegrationStatus?.endpointConfigured ? 'yes' : 'no'}
        </div>
        <div style={{ fontSize: 11 }}>
          queued={webhookIntegrationStatus?.queued ?? 0} | delivered={webhookIntegrationStatus?.delivered ?? 0} | failed={webhookIntegrationStatus?.failed ?? 0}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-extension-options-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Extension options</div>
        <div style={{ fontSize: 11 }}>
          language={extensionOptions?.language.current ?? 'n/a'} | autoStart={extensionOptions?.runtime.autoStart ? 'yes' : 'no'} | debugMode={extensionOptions?.runtime.debugMode ? 'on' : 'off'} | theme={extensionOptions?.theme.current ?? 'n/a'}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-backup-restore-manager-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Backup restore manager</div>
        <div style={{ fontSize: 11 }}>
          backups={backupRestoreStatus?.backupCount ?? 0}
        </div>
        <div style={{ fontSize: 11 }}>
          Last backup: {formatTime(backupRestoreStatus?.lastBackupAt ?? null)}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-send-to-non-contact-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Send to non-contact</div>
        <div style={{ fontSize: 11 }}>
          total={sendToNonContactStatus?.total ?? 0} | sent={sendToNonContactStatus?.sent ?? 0} | failed={sendToNonContactStatus?.failed ?? 0}
        </div>
        <div style={{ fontSize: 11 }}>
          Last sent: {formatTime(sendToNonContactStatus?.lastSentAt ?? null)}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-private-message-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Private message</div>
        <div style={{ fontSize: 11 }}>
          total={privateMessageStatus?.total ?? 0} | sent={privateMessageStatus?.sent ?? 0} | failed={privateMessageStatus?.failed ?? 0}
        </div>
        <div style={{ fontSize: 11 }}>
          Last sent: {formatTime(privateMessageStatus?.lastSentAt ?? null)}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-scheduled-messages-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Scheduled messages</div>
        <div style={{ fontSize: 11 }}>
          total={scheduledMessagesStatus?.total ?? 0} | pending={scheduledMessagesStatus?.pending ?? 0} | completed={scheduledMessagesStatus?.completed ?? 0} | canceled={scheduledMessagesStatus?.canceled ?? 0}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-post-status-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Post status</div>
        <div style={{ fontSize: 11 }}>
          total={postStatusSummary?.total ?? 0} | published={postStatusSummary?.published ?? 0} | failed={postStatusSummary?.failed ?? 0}
        </div>
        <div style={{ fontSize: 11 }}>
          Last published: {formatTime(postStatusSummary?.lastPublishedAt ?? null)}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-sticker-maker-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Sticker maker</div>
        <div style={{ fontSize: 11 }}>
          total={stickerMakerStatus?.total ?? 0} | ready={stickerMakerStatus?.ready ?? 0} | failed={stickerMakerStatus?.failed ?? 0}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-voice-cloning-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Voice cloning</div>
        <div style={{ fontSize: 11 }}>
          profiles={voiceCloningStatus?.profiles ?? 0} | tasks={voiceCloningStatus?.tasks ?? 0}
        </div>
        <div style={{ fontSize: 11 }}>
          completed={voiceCloningStatus?.completed ?? 0} | failed={voiceCloningStatus?.failed ?? 0}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-sync-manager-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Sync manager</div>
        <div style={{ fontSize: 11 }}>
          enabled={syncManagerStatus?.enabled ? 'yes' : 'no'} | lastStatus={syncManagerStatus?.lastStatus ?? 'idle'} | syncedItems={syncManagerStatus?.syncedItems ?? 0}
        </div>
        <div style={{ fontSize: 11 }}>
          lastRunAt={formatTime(syncManagerStatus?.lastRunAt ?? null)} | scope={syncManagerStatus?.scope ?? 'n/a'} | intervalMin={syncManagerStatus?.intervalMin ?? 'n/a'}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-contact-export-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Contact export</div>
        <div style={{ fontSize: 11 }}>
          Export count: {contactExportStatus?.lastSummary?.count ?? 0}
        </div>
        <div style={{ fontSize: 11 }}>
          Last export: {formatTime(contactExportStatus?.lastSummary?.exportedAt ?? null)}
        </div>
      </div>

      <div style={{ marginBottom: 8, padding: 8, border: '1px solid #ddd', borderRadius: 6 }} data-testid="ws-number-checker-inline">
        <div style={{ fontWeight: 600, fontSize: 12 }}>Number checker</div>
        <div style={{ fontSize: 11 }}>Enabled: {numberEnabled ? 'yes' : 'no'}</div>
        <input
          data-testid="ws-number-checker-inline-input"
          value={numberInput}
          onChange={(event) => { setNumberInput(event.target.value); setNumberResult(null); }}
          placeholder='e.g. 021 123 4567'
          style={{ marginTop: 6, width: '100%' }}
        />
        <button onClick={() => void runNumberCheck()} style={{ marginTop: 6 }}>Validate</button>
        <div style={{ marginTop: 6, fontSize: 11 }} data-testid="ws-number-checker-inline-result">
          {numberResult ? `${numberResult.isValid ? 'valid' : 'invalid'} / ${numberResult.e164Candidate}` : 'No validation yet'}
        </div>
        {numberError ? <div style={{ marginTop: 4, color: '#b00020', fontSize: 11 }}>{numberError}</div> : null}
      </div>

      <div style={{ maxHeight: 180, overflow: 'auto' }}>
        {plugins.map((plugin) => (
          <div key={plugin.id} style={{ fontSize: 11, marginBottom: 4 }}>
            <strong>{plugin.title}</strong> - {plugin.health}
          </div>
        ))}
      </div>
      <button onClick={() => void refresh()} style={{ marginTop: 8 }}>Refresh</button>
    </div>
  );
}
