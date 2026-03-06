import { useEffect, useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

type RunStatus = 'matched' | 'executed' | 'failed';

interface RuleStats {
  matched: number;
  executed: number;
  failed: number;
  lastRunAt: number | null;
}

interface AutomationRule {
  id: string;
  name: string;
  enabled: boolean;
  trigger: string;
  action: string;
  createdAt: number;
  updatedAt: number;
  stats: RuleStats;
}

interface RuleRunLog {
  id: string;
  ruleId: string;
  ruleName: string;
  triggerText: string;
  actionText: string;
  message: string;
  status: RunStatus;
  executedAt: number;
}

interface AutomationRulesStatus {
  total: number;
  enabled: number;
  lastUpdatedAt: number | null;
  stats: RuleStats;
  rules: AutomationRule[];
  runLogs: RuleRunLog[];
}

interface RuleFormState {
  id: string | null;
  name: string;
  trigger: string;
  action: string;
  enabled: boolean;
}

interface AutomationRulesPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

const initialForm: RuleFormState = {
  id: null,
  name: '',
  trigger: '',
  action: '',
  enabled: true
};

function formatTime(timestamp: number | null): string {
  if (!timestamp) return 'n/a';
  return new Date(timestamp).toLocaleString();
}

export function AutomationRulesPanel({ send }: AutomationRulesPanelProps): JSX.Element {
  const [status, setStatus] = useState<AutomationRulesStatus | null>(null);
  const [form, setForm] = useState<RuleFormState>(initialForm);
  const [testMessage, setTestMessage] = useState('Incoming message contains trigger text.');
  const [selectedRuleId, setSelectedRuleId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const runPluginCommand = async (command: string, payload?: unknown): Promise<AutomationRulesStatus | null> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'automation-rules',
      command,
      payload
    });

    if (response.ok && response.type === 'PLUGIN_RESULT') {
      const next = response.result as AutomationRulesStatus;
      setStatus(next);
      setError(null);
      return next;
    }

    if (!response.ok) {
      setError(response.message);
    }

    return null;
  };

  const refresh = async (): Promise<void> => {
    await runPluginCommand('GET_STATUS');
  };

  useEffect(() => {
    void refresh();
  }, []);

  useEffect(() => {
    if (!status?.rules.length) {
      setSelectedRuleId('');
      return;
    }

    if (!selectedRuleId || !status.rules.some((rule) => rule.id === selectedRuleId)) {
      setSelectedRuleId(status.rules[0].id);
    }
  }, [status, selectedRuleId]);

  const sortedRules = useMemo(() => {
    return [...(status?.rules ?? [])].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [status]);

  const upsertRule = async (): Promise<void> => {
    if (!form.name.trim() || !form.trigger.trim() || !form.action.trim()) {
      setError('Name, trigger, and action are required.');
      return;
    }

    setIsBusy(true);
    try {
      const next = await runPluginCommand('UPSERT_RULE', {
        rule: {
          id: form.id,
          name: form.name,
          trigger: form.trigger,
          action: form.action,
          enabled: form.enabled
        }
      });

      if (next) {
        setForm(initialForm);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const editRule = (rule: AutomationRule): void => {
    setForm({
      id: rule.id,
      name: rule.name,
      trigger: rule.trigger,
      action: rule.action,
      enabled: rule.enabled
    });
  };

  const deleteRule = async (id: string): Promise<void> => {
    setIsBusy(true);
    try {
      await runPluginCommand('DELETE_RULE', { id });
      if (form.id === id) {
        setForm(initialForm);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const toggleRule = async (id: string, enabled: boolean): Promise<void> => {
    setIsBusy(true);
    try {
      await runPluginCommand('TOGGLE_RULE', { id, enabled: !enabled });
    } finally {
      setIsBusy(false);
    }
  };

  const triggerSelectedRule = async (): Promise<void> => {
    if (!selectedRuleId) {
      setError('Select a rule to run mock trigger.');
      return;
    }

    setIsBusy(true);
    try {
      await runPluginCommand('TRIGGER_RULE', { id: selectedRuleId, message: testMessage });
    } finally {
      setIsBusy(false);
    }
  };

  const clearLogs = async (): Promise<void> => {
    setIsBusy(true);
    try {
      await runPluginCommand('CLEAR_RUN_LOGS');
    } finally {
      setIsBusy(false);
    }
  };

  const aggregate = status?.stats ?? { matched: 0, executed: 0, failed: 0, lastRunAt: null };

  return (
    <FeaturePanel
      title="Automation Rules"
      subtitle="Legacy-aligned flow: rule CRUD -> enable/disable -> trigger test -> run logs/statistics"
      testId="ws-automation-rules-panel"
    >
      <div style={{ display: 'grid', gap: 8 }}>
        <label style={{ fontSize: 12, fontWeight: 600 }}>Rule name</label>
        <input value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} placeholder="Auto reply: pricing" />

        <label style={{ fontSize: 12, fontWeight: 600 }}>Trigger text / key</label>
        <input value={form.trigger} onChange={(event) => setForm((prev) => ({ ...prev, trigger: event.target.value }))} placeholder="price" />

        <label style={{ fontSize: 12, fontWeight: 600 }}>Action text / key</label>
        <input value={form.action} onChange={(event) => setForm((prev) => ({ ...prev, action: event.target.value }))} placeholder="send_price_card" />

        <label style={{ fontSize: 12 }}>
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(event) => setForm((prev) => ({ ...prev, enabled: event.target.checked }))}
            style={{ marginRight: 6 }}
          />
          Rule enabled
        </label>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <button disabled={isBusy} onClick={() => { void upsertRule(); }}>{form.id ? 'Update rule' : 'Create rule'}</button>
        <button disabled={isBusy || !form.id} onClick={() => setForm(initialForm)}>Reset form</button>
        <button disabled={isBusy} onClick={() => { void refresh(); }}>Refresh</button>
      </div>

      <div style={{ marginTop: 10, fontSize: 11, lineHeight: 1.6 }}>
        Rules: total={status?.total ?? 0} | enabled={status?.enabled ?? 0} | last update={formatTime(status?.lastUpdatedAt ?? null)}
        <br />
        Runs: matched={aggregate.matched} | executed={aggregate.executed} | failed={aggregate.failed} | last run={formatTime(aggregate.lastRunAt)}
      </div>

      <div style={{ marginTop: 8, maxHeight: 160, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
        {sortedRules.length
          ? sortedRules.map((rule) => (
            <div key={rule.id} style={{ fontSize: 11, marginBottom: 6, borderBottom: '1px dashed #eee', paddingBottom: 6 }}>
              <div style={{ fontWeight: 600 }}>{rule.name} {rule.enabled ? '✅' : '⏸️'}</div>
              <div>trigger: {rule.trigger}</div>
              <div>action: {rule.action}</div>
              <div>stats: m={rule.stats.matched} / ok={rule.stats.executed} / fail={rule.stats.failed}</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <button disabled={isBusy} onClick={() => editRule(rule)}>Edit</button>
                <button disabled={isBusy} onClick={() => { void toggleRule(rule.id, rule.enabled); }}>{rule.enabled ? 'Disable' : 'Enable'}</button>
                <button disabled={isBusy} onClick={() => { void deleteRule(rule.id); }}>Delete</button>
              </div>
            </div>
          ))
          : <div style={{ fontSize: 11, opacity: 0.7 }}>No automation rule yet</div>}
      </div>

      <hr style={{ margin: '10px 0' }} />
      <div style={{ fontSize: 12, fontWeight: 600 }}>Trigger simulation (mock)</div>
      <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
        <select value={selectedRuleId} onChange={(event) => setSelectedRuleId(event.target.value)} style={{ flex: 1, minWidth: 180 }}>
          {(status?.rules ?? []).map((rule) => (
            <option key={rule.id} value={rule.id}>{rule.name}</option>
          ))}
        </select>
        <button disabled={isBusy || !selectedRuleId} onClick={() => { void triggerSelectedRule(); }}>Run selected rule</button>
      </div>
      <textarea
        value={testMessage}
        onChange={(event) => setTestMessage(event.target.value)}
        style={{ width: '100%', minHeight: 50, marginTop: 6 }}
        placeholder="Mock incoming message"
      />

      <div style={{ marginTop: 8, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button disabled={isBusy || !(status?.runLogs?.length)} onClick={() => { void clearLogs(); }}>Clear run logs</button>
      </div>

      <div style={{ marginTop: 8, maxHeight: 140, overflow: 'auto', border: '1px solid #eee', borderRadius: 6, padding: 6 }}>
        {status?.runLogs?.length
          ? status.runLogs.map((log) => (
            <div key={log.id} style={{ fontSize: 11, marginBottom: 4 }}>
              [{new Date(log.executedAt).toLocaleTimeString()}] {log.ruleName} - {log.status} - {log.message}
            </div>
          ))
          : <div style={{ fontSize: 11, opacity: 0.7 }}>No run logs</div>}
      </div>

      {error ? <div style={{ color: '#b00020', marginTop: 8, fontSize: 11 }}>{error}</div> : null}
    </FeaturePanel>
  );
}