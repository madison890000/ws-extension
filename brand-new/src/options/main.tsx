import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { createRoot } from 'react-dom/client';
import type { ExtensionOptionsSettings } from '../plugins/extensionOptions';
import type { RuntimeRequest, RuntimeResponse } from '../shared/types';

type TabKey = 'privacy' | 'messages' | 'theme' | 'advanced';

const FALLBACK_OPTIONS: ExtensionOptionsSettings = {
  privacy: {
    statusDownload: false,
    autoRejectCalls: false,
    notificationSound: true,
    unlimitedDelete: false,
    showNameInMessage: false,
    hideOnlineStatus: false,
    hideTypingStatus: false,
    disableReadReceipts: false,
    contactOnlineNotify: false,
    specificContactNotify: false
  },
  messages: {
    enableTags: false,
    enableAutoMessage: false
  },
  theme: {
    current: 'light',
    autoSwitch: false
  },
  language: {
    current: 'en'
  },
  runtime: {
    timezone: 'Pacific/Auckland',
    autoStart: true,
    debugMode: false
  }
};

const TAB_LABELS: Array<{ key: TabKey; label: string; note: string }> = [
  { key: 'privacy', label: 'Privacy', note: 'Privacy settings' },
  { key: 'messages', label: 'Messages', note: 'Message settings' },
  { key: 'theme', label: 'Theme', note: 'Theme settings' },
  { key: 'advanced', label: 'Advanced', note: 'Advanced settings' }
];

function send<T extends RuntimeResponse>(request: RuntimeRequest): Promise<T> {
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

function ToggleRow({
  checked,
  onChange,
  title,
  desc,
  testId,
  disabled
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  title: string;
  desc: string;
  testId: string;
  disabled: boolean;
}): JSX.Element {
  return (
    <label style={{ display: 'block', marginBottom: 14, border: '1px solid #e6e6e6', borderRadius: 8, padding: 10, background: '#fff' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input data-testid={testId} type='checkbox' checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
        <span style={{ fontWeight: 600 }}>{title}</span>
      </div>
      <div style={{ color: '#666', fontSize: 12, marginTop: 4, marginLeft: 23 }}>{desc}</div>
    </label>
  );
}

function OptionsApp(): JSX.Element {
  const [form, setForm] = useState<ExtensionOptionsSettings>(FALLBACK_OPTIONS);
  const [status, setStatus] = useState('Loading...');
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('privacy');

  const languageOptions = useMemo(
    () => [
      { value: 'en', label: 'English' },
      { value: 'pt', label: 'Portuguese' },
      { value: 'es', label: 'Spanish' },
      { value: 'fr', label: 'French' },
      { value: 'zh_CN', label: 'Simplified Chinese' },
      { value: 'auto', label: 'Auto Detect' }
    ],
    []
  );

  const loadOptions = async (): Promise<void> => {
    setBusy(true);
    setStatus('Loading...');
    try {
      const response = await send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'extension-options',
        command: 'GET_OPTIONS'
      });

      if (response.ok && response.type === 'PLUGIN_RESULT') {
        const result = response.result as { options?: ExtensionOptionsSettings };
        setForm(result.options ?? FALLBACK_OPTIONS);
        setStatus('Options loaded.');
      } else {
        setStatus(response.ok ? 'Unexpected response.' : response.message);
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void loadOptions();
  }, []);

  const saveOptions = async (): Promise<void> => {
    setBusy(true);
    setStatus('Saving...');
    try {
      const response = await send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'extension-options',
        command: 'SET_OPTIONS',
        payload: form
      });

      if (response.ok && response.type === 'PLUGIN_RESULT') {
        const result = response.result as { options?: ExtensionOptionsSettings };
        if (result.options) {
          setForm(result.options);
        }
        setStatus('Saved.');
      } else {
        setStatus(response.ok ? 'Unexpected response.' : response.message);
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  const resetOptions = async (): Promise<void> => {
    setBusy(true);
    setStatus('Resetting...');
    try {
      const response = await send<RuntimeResponse>({
        type: 'RUN_PLUGIN_COMMAND',
        pluginId: 'extension-options',
        command: 'RESET_OPTIONS'
      });

      if (response.ok && response.type === 'PLUGIN_RESULT') {
        const result = response.result as { options?: ExtensionOptionsSettings };
        setForm(result.options ?? FALLBACK_OPTIONS);
        setStatus('Reset to defaults.');
      } else {
        setStatus(response.ok ? 'Unexpected response.' : response.message);
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  };

  const exportConfig = (): void => {
    const payload = JSON.stringify({ version: '1.0', exportedAt: Date.now(), options: form }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `whatsup-extension-options-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    setStatus('Exported options JSON.');
  };

  const onImportConfig = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { options?: ExtensionOptionsSettings } | ExtensionOptionsSettings;
      const imported = 'options' in parsed ? parsed.options : parsed;
      if (!imported) {
        throw new Error('Invalid import file: options missing.');
      }
      setForm(imported);
      setStatus('Imported locally. Click Save to persist.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally {
      event.target.value = '';
    }
  };

  return (
    <main style={{ fontFamily: 'Segoe UI, sans-serif', margin: '0 auto', padding: 16, maxWidth: 820, background: '#f5f6f8' }}>
      <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid #d7dbe0', background: '#fff' }}>
        <header style={{ background: 'linear-gradient(135deg, #25d366 0%, #128c7e 100%)', color: '#fff', padding: '16px 20px' }}>
          <h1 style={{ margin: 0, fontSize: 22 }}>WhatsUp+ Extension Options</h1>
          <p style={{ margin: '6px 0 0', opacity: 0.92, fontSize: 13 }}>Legacy-style settings center (Feature 09: Extension Options)</p>
        </header>

        <nav style={{ display: 'flex', gap: 6, padding: 10, borderBottom: '1px solid #eceff3', background: '#f8f9fb' }}>
          {TAB_LABELS.map((tab) => (
            <button
              key={tab.key}
              data-testid={`ws-options-tab-${tab.key}`}
              type='button'
              onClick={() => setActiveTab(tab.key)}
              style={{
                border: 'none',
                borderBottom: activeTab === tab.key ? '2px solid #25d366' : '2px solid transparent',
                background: 'transparent',
                color: activeTab === tab.key ? '#128c7e' : '#667085',
                padding: '8px 10px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {tab.label} <span style={{ fontSize: 11, opacity: 0.8 }}>({tab.note})</span>
            </button>
          ))}
        </nav>

        <section style={{ padding: 16, minHeight: 380, background: '#fcfdff' }}>
          {activeTab === 'privacy' && (
            <>
              <ToggleRow checked={form.privacy.statusDownload} onChange={(next) => setForm((prev) => ({ ...prev, privacy: { ...prev.privacy, statusDownload: next } }))} title='Enable status download' desc='Allow quick status download actions.' testId='ws-options-privacy-status-download' disabled={busy} />
              <ToggleRow checked={form.privacy.autoRejectCalls} onChange={(next) => setForm((prev) => ({ ...prev, privacy: { ...prev.privacy, autoRejectCalls: next } }))} title='Auto reject calls' desc='Reject incoming calls automatically.' testId='ws-options-privacy-auto-reject-calls' disabled={busy} />
              <ToggleRow checked={form.privacy.notificationSound} onChange={(next) => setForm((prev) => ({ ...prev, privacy: { ...prev.privacy, notificationSound: next } }))} title='Notification sound' desc='Play sound alerts for module events.' testId='ws-options-privacy-notification-sound' disabled={busy} />
              <ToggleRow checked={form.privacy.unlimitedDelete} onChange={(next) => setForm((prev) => ({ ...prev, privacy: { ...prev.privacy, unlimitedDelete: next } }))} title='Unlimited delete messages' desc='Enable legacy unlimited delete behavior.' testId='ws-options-privacy-unlimited-delete' disabled={busy} />
              <ToggleRow checked={form.privacy.showNameInMessage} onChange={(next) => setForm((prev) => ({ ...prev, privacy: { ...prev.privacy, showNameInMessage: next } }))} title='Show name at message start' desc='Append sender name at message beginning.' testId='ws-options-privacy-show-name' disabled={busy} />
              <ToggleRow checked={form.privacy.hideOnlineStatus} onChange={(next) => setForm((prev) => ({ ...prev, privacy: { ...prev.privacy, hideOnlineStatus: next } }))} title='Hide online status' desc='Privacy mask for online presence.' testId='ws-options-privacy-hide-online' disabled={busy} />
              <ToggleRow checked={form.privacy.hideTypingStatus} onChange={(next) => setForm((prev) => ({ ...prev, privacy: { ...prev.privacy, hideTypingStatus: next } }))} title='Hide typing status' desc='Privacy mask for typing indicators.' testId='ws-options-privacy-hide-typing' disabled={busy} />
              <ToggleRow checked={form.privacy.disableReadReceipts} onChange={(next) => setForm((prev) => ({ ...prev, privacy: { ...prev.privacy, disableReadReceipts: next } }))} title='Disable read receipts' desc='Prevent blue-tick read receipts.' testId='ws-options-privacy-disable-receipts' disabled={busy} />
              <ToggleRow checked={form.privacy.contactOnlineNotify} onChange={(next) => setForm((prev) => ({ ...prev, privacy: { ...prev.privacy, contactOnlineNotify: next } }))} title='Contact online/offline notify' desc='Trigger contact status notifications.' testId='ws-options-privacy-contact-notify' disabled={busy} />
              <ToggleRow checked={form.privacy.specificContactNotify} onChange={(next) => setForm((prev) => ({ ...prev, privacy: { ...prev.privacy, specificContactNotify: next } }))} title='Specific contact notify' desc='Enable selected-contact status notification.' testId='ws-options-privacy-specific-contact-notify' disabled={busy} />
            </>
          )}

          {activeTab === 'messages' && (
            <>
              <ToggleRow checked={form.messages.enableTags} onChange={(next) => setForm((prev) => ({ ...prev, messages: { ...prev.messages, enableTags: next } }))} title='Enable message tags' desc='Turn on legacy message tagging support.' testId='ws-options-messages-enable-tags' disabled={busy} />
              <ToggleRow checked={form.messages.enableAutoMessage} onChange={(next) => setForm((prev) => ({ ...prev, messages: { ...prev.messages, enableAutoMessage: next } }))} title='Enable auto message' desc='Allow auto-message related automation.' testId='ws-options-messages-enable-auto' disabled={busy} />
            </>
          )}

          {activeTab === 'theme' && (
            <>
              <label style={{ display: 'block', marginBottom: 14 }}>
                <span style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>Current Theme</span>
                <select
                  data-testid='ws-options-theme-current'
                  value={form.theme.current}
                  disabled={busy}
                  onChange={(event) => setForm((prev) => ({ ...prev, theme: { ...prev.theme, current: event.target.value === 'dark' ? 'dark' : 'light' } }))}
                  style={{ minWidth: 220, padding: '8px 10px', borderRadius: 8, border: '1px solid #ccd2da' }}
                >
                  <option value='light'>Light</option>
                  <option value='dark'>Dark</option>
                </select>
              </label>
              <ToggleRow checked={form.theme.autoSwitch} onChange={(next) => setForm((prev) => ({ ...prev, theme: { ...prev.theme, autoSwitch: next } }))} title='Auto theme switch' desc='Use system theme automatically.' testId='ws-options-theme-auto-switch' disabled={busy} />
            </>
          )}

          {activeTab === 'advanced' && (
            <>
              <label style={{ display: 'block', marginBottom: 14 }}>
                <span style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>Language</span>
                <select
                  data-testid='ws-options-language'
                  value={form.language.current}
                  disabled={busy}
                  onChange={(event) => setForm((prev) => ({ ...prev, language: { current: event.target.value } }))}
                  style={{ minWidth: 260, padding: '8px 10px', borderRadius: 8, border: '1px solid #ccd2da' }}
                >
                  {languageOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'block', marginBottom: 14 }}>
                <span style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>Timezone</span>
                <input
                  data-testid='ws-options-timezone'
                  value={form.runtime.timezone}
                  onChange={(event) => setForm((prev) => ({ ...prev, runtime: { ...prev.runtime, timezone: event.target.value } }))}
                  disabled={busy}
                  style={{ width: 320, padding: '8px 10px', borderRadius: 8, border: '1px solid #ccd2da' }}
                />
              </label>

              <ToggleRow checked={form.runtime.autoStart} onChange={(next) => setForm((prev) => ({ ...prev, runtime: { ...prev.runtime, autoStart: next } }))} title='Auto start runtime services' desc='Boot plugin runtime automatically.' testId='ws-options-runtime-autostart' disabled={busy} />
              <ToggleRow checked={form.runtime.debugMode} onChange={(next) => setForm((prev) => ({ ...prev, runtime: { ...prev.runtime, debugMode: next } }))} title='Debug mode' desc='Enable verbose diagnostics for runtime.' testId='ws-options-runtime-debugmode' disabled={busy} />

              <div style={{ marginTop: 20, padding: 12, border: '1px dashed #9fb5d1', borderRadius: 10, background: '#f7fbff' }}>
                <div style={{ fontWeight: 600, marginBottom: 8 }}>Backup / Import</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button data-testid='ws-options-export' type='button' onClick={exportConfig} disabled={busy}>Export Config</button>
                  <label style={{ border: '1px solid #ccd2da', borderRadius: 6, padding: '5px 9px', background: '#fff', cursor: 'pointer' }}>
                    Import Config
                    <input data-testid='ws-options-import' type='file' accept='.json,application/json' style={{ display: 'none' }} onChange={(event) => void onImportConfig(event)} disabled={busy} />
                  </label>
                </div>
              </div>
            </>
          )}
        </section>

        <footer style={{ borderTop: '1px solid #eceff3', background: '#f8f9fb', padding: 12 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button data-testid='ws-options-save' onClick={() => void saveOptions()} disabled={busy}>Save</button>
            <button data-testid='ws-options-reset' onClick={() => void resetOptions()} disabled={busy}>Reset</button>
            <button data-testid='ws-options-reload' onClick={() => void loadOptions()} disabled={busy}>Reload</button>
            <span data-testid='ws-options-status' style={{ marginLeft: 8, fontSize: 12, color: '#334155' }}>{status}</span>
          </div>
        </footer>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<OptionsApp />);
