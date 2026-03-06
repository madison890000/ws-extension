import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { RuntimeRequest, RuntimeResponse } from '../shared/types';

interface ExtensionOptionsSettings {
  language: string;
  timezone: string;
  autoStart: boolean;
  debugMode: boolean;
}

const FALLBACK_OPTIONS: ExtensionOptionsSettings = {
  language: 'en',
  timezone: 'Pacific/Auckland',
  autoStart: true,
  debugMode: false
};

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

function OptionsApp(): JSX.Element {
  const [form, setForm] = useState<ExtensionOptionsSettings>(FALLBACK_OPTIONS);
  const [status, setStatus] = useState('Loading...');
  const [busy, setBusy] = useState(false);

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

  return (
    <main style={{ fontFamily: 'sans-serif', padding: 16, maxWidth: 540 }}>
      <h1>WhatsUp+ Extension Options</h1>
      <p style={{ color: '#555' }}>Manage persistent extension runtime settings.</p>

      <label style={{ display: 'block', marginBottom: 10 }}>
        <span style={{ display: 'block', marginBottom: 4 }}>Language</span>
        <input
          data-testid='ws-options-language'
          value={form.language}
          onChange={(event) => setForm((prev) => ({ ...prev, language: event.target.value }))}
          placeholder='en'
          style={{ width: '100%' }}
          disabled={busy}
        />
      </label>

      <label style={{ display: 'block', marginBottom: 10 }}>
        <span style={{ display: 'block', marginBottom: 4 }}>Timezone</span>
        <input
          data-testid='ws-options-timezone'
          value={form.timezone}
          onChange={(event) => setForm((prev) => ({ ...prev, timezone: event.target.value }))}
          placeholder='Pacific/Auckland'
          style={{ width: '100%' }}
          disabled={busy}
        />
      </label>

      <label style={{ display: 'block', marginBottom: 8 }}>
        <input
          data-testid='ws-options-autostart'
          type='checkbox'
          checked={form.autoStart}
          onChange={(event) => setForm((prev) => ({ ...prev, autoStart: event.target.checked }))}
          disabled={busy}
        />{' '}
        Auto start runtime services
      </label>

      <label style={{ display: 'block', marginBottom: 14 }}>
        <input
          data-testid='ws-options-debugmode'
          type='checkbox'
          checked={form.debugMode}
          onChange={(event) => setForm((prev) => ({ ...prev, debugMode: event.target.checked }))}
          disabled={busy}
        />{' '}
        Debug mode
      </label>

      <div style={{ display: 'flex', gap: 8 }}>
        <button data-testid='ws-options-save' onClick={() => void saveOptions()} disabled={busy}>Save</button>
        <button data-testid='ws-options-reset' onClick={() => void resetOptions()} disabled={busy}>Reset</button>
        <button data-testid='ws-options-reload' onClick={() => void loadOptions()} disabled={busy}>Reload</button>
      </div>

      <div data-testid='ws-options-status' style={{ marginTop: 12, fontSize: 12, color: '#333' }}>{status}</div>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<OptionsApp />);