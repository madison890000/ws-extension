import type { RuntimeBootstrapController } from '../background/bootstrapController';
import type { RuntimePlugin } from '../shared/types';
import { createAnalyticsDashboardPlugin } from './analyticsDashboard';
import { createAutomationRulesPlugin } from './automationRules';
import { createAutoUpdatePlugin } from './autoUpdate';
import { createChatbotFlowBuilderPlugin } from './chatbotFlowBuilder';
import { createBackupRestoreManagerPlugin } from './backupRestoreManager';
import { createContactExportPlugin } from './contactExport';
import { createExtensionOptionsPlugin } from './extensionOptions';
import { createCoreBootstrapRuntimePlugin } from './coreBootstrapRuntime';
import { createGroupCommandsPlugin } from './groupCommands';
import { createGroupManagementToolsPlugin } from './groupManagementTools';
import { createGroupClonePlugin } from './groupClone';
import { createGroupSingleLinkPlugin } from './groupSingleLink';
import { createMenuUxShellPlugin } from './menuUxShell';
import { createMessageBroadcastPlugin } from './messageBroadcast';
import { createMessageTranslatorPlugin } from './messageTranslator';
import { createMultimediaToolsPlugin } from './multimediaTools';
import { createNumberCheckerPlugin } from './numberChecker';
import { createPlatformIndicatorPlugin } from './platformIndicator';
import { createPrivateMessagePlugin } from './privateMessage';
import { createPostStatusPlugin } from './postStatus';
import { createSendToNonContactPlugin } from './sendToNonContact';
import { createSyncManagerPlugin } from './syncManager';
import { createScheduledMessagesPlugin } from './scheduledMessages';
import { createStickerMakerPlugin } from './stickerMaker';
import { createWebhookIntegrationPlugin } from './webhookIntegration';
import { createVoiceCloningPlugin } from './voiceCloning';

const STUB_FEATURES = [
  ['proxy-network', 'Proxy Network', 'network'],
  ['privacy-manager', 'Privacy Manager', 'privacy'],
    ['ai-assistant', 'AI Assistant', 'ai']
] as const;

function createStubPlugin(id: string, title: string, category: string): RuntimePlugin {
  return {
    meta: { id, title, category },
    state: { enabled: true, health: 'healthy' },
    async init() {
      return;
    },
    async execute(command, payload) {
      return {
        ok: true,
        pluginId: id,
        command,
        payload,
        note: 'Greenfield runtime stub. Implement feature service here.'
      };
    }
  };
}

export function createPluginRegistry(
  controller: RuntimeBootstrapController,
  getPlugins: () => RuntimePlugin[]
): RuntimePlugin[] {
  return [
    createCoreBootstrapRuntimePlugin(controller),
    createMenuUxShellPlugin(),
    createAnalyticsDashboardPlugin(getPlugins),
    createAutomationRulesPlugin(),
    createBackupRestoreManagerPlugin(),
    createAutoUpdatePlugin(),
    createContactExportPlugin(),
    createExtensionOptionsPlugin(),
    createGroupCommandsPlugin(),
    createGroupManagementToolsPlugin(),
    createGroupClonePlugin(),
    createGroupSingleLinkPlugin(),
    createWebhookIntegrationPlugin(),
    createScheduledMessagesPlugin(),
    createPostStatusPlugin(),
    createVoiceCloningPlugin(),
    createStickerMakerPlugin(),
    createSendToNonContactPlugin(),
    createPrivateMessagePlugin(),
    createSyncManagerPlugin(),
    createChatbotFlowBuilderPlugin(),
    ...STUB_FEATURES.map(([id, title, category]) => createStubPlugin(id, title, category)),
    createMessageBroadcastPlugin(),
    createMessageTranslatorPlugin(),
    createMultimediaToolsPlugin(),
    createPlatformIndicatorPlugin(),
    createNumberCheckerPlugin()
  ];
}

export function getPlugin(plugins: RuntimePlugin[], pluginId: string): RuntimePlugin | undefined {
  return plugins.find((plugin) => plugin.meta.id === pluginId);
}


