import { useEffect, useMemo, useState } from 'react';
import type { RuntimeRequest, RuntimeResponse } from '../../shared/types';
import { FeaturePanel } from './FeaturePanel';

type FlowNodeType = 'trigger' | 'message' | 'condition' | 'action';

interface FlowNode {
  id: string;
  type: FlowNodeType;
  label: string;
  x: number;
  y: number;
  updatedAt: number;
}

interface FlowEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  updatedAt: number;
}

interface ChatbotFlowState {
  version: number;
  updatedAt: number;
  nodes: FlowNode[];
  edges: FlowEdge[];
}

interface ChatbotFlowStatus {
  enabled: boolean;
  health: string;
  nodeCount: number;
  edgeCount: number;
  updatedAt: number;
  flow: ChatbotFlowState;
}

interface ChatbotFlowBuilderPanelProps {
  send: <T extends RuntimeResponse>(request: RuntimeRequest) => Promise<T>;
}

function formatTime(epochMs: number): string {
  return new Date(epochMs).toLocaleString();
}

export function ChatbotFlowBuilderPanel({ send }: ChatbotFlowBuilderPanelProps): JSX.Element {
  const [status, setStatus] = useState<ChatbotFlowStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [nodeLabel, setNodeLabel] = useState('');
  const [nodeType, setNodeType] = useState<FlowNodeType>('message');
  const [edgeFrom, setEdgeFrom] = useState('');
  const [edgeTo, setEdgeTo] = useState('');
  const [edgeLabel, setEdgeLabel] = useState('');

  const sortedNodes = useMemo(() => {
    if (!status) return [];
    return [...status.flow.nodes].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [status]);

  const sortedEdges = useMemo(() => {
    if (!status) return [];
    return [...status.flow.edges].sort((a, b) => b.updatedAt - a.updatedAt);
  }, [status]);

  const run = async (command: string, payload?: unknown): Promise<ChatbotFlowStatus | null> => {
    const response = await send<RuntimeResponse>({
      type: 'RUN_PLUGIN_COMMAND',
      pluginId: 'chatbot-flow-builder',
      command,
      payload
    });

    if (!response.ok) {
      setError(response.message);
      return null;
    }

    if (response.type === 'PLUGIN_RESULT') {
      const result = response.result as Partial<ChatbotFlowStatus>;
      if (result.flow) {
        const next: ChatbotFlowStatus = {
          enabled: true,
          health: 'healthy',
          nodeCount: typeof result.nodeCount === 'number' ? result.nodeCount : result.flow.nodes.length,
          edgeCount: typeof result.edgeCount === 'number' ? result.edgeCount : result.flow.edges.length,
          updatedAt: typeof result.updatedAt === 'number' ? result.updatedAt : result.flow.updatedAt,
          flow: result.flow
        };

        setStatus(next);
        setError(null);
        return next;
      }
    }

    return null;
  };

  useEffect(() => {
    void run('GET_STATUS');
  }, []);

  const createNode = async (): Promise<void> => {
    if (!nodeLabel.trim()) {
      setError('Node label is required.');
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const next = await run('UPSERT_NODE', {
        type: nodeType,
        label: nodeLabel.trim(),
        x: 120,
        y: 120
      });

      if (next) {
        setNodeLabel('');
        setMessage('Node added.');
      }
    } finally {
      setBusy(false);
    }
  };

  const connectNodes = async (): Promise<void> => {
    if (!edgeFrom || !edgeTo) {
      setError('Please select from/to nodes first.');
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const next = await run('UPSERT_EDGE', {
        from: edgeFrom,
        to: edgeTo,
        label: edgeLabel.trim()
      });

      if (next) {
        setEdgeLabel('');
        setMessage('Connection saved.');
      }
    } finally {
      setBusy(false);
    }
  };

  const resetTemplate = async (): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try {
      const next = await run('RESET_TEMPLATE');
      if (next) {
        setMessage('Flow reset to default template.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <FeaturePanel
      title="Chatbot Flow Builder"
      subtitle="Legacy-style flow authoring baseline: node list, connection wiring, reset template"
      testId="ws-chatbot-flow-builder-panel"
    >
      <div style={{ fontSize: 11, lineHeight: 1.5 }}>
        nodes={status?.nodeCount ?? 0} | edges={status?.edgeCount ?? 0} | updated={status ? formatTime(status.updatedAt) : 'n/a'}
      </div>

      <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 8 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Create node</div>
          <input
            value={nodeLabel}
            onChange={(event) => setNodeLabel(event.target.value)}
            placeholder="Node label"
            style={{ width: '100%' }}
          />
          <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center' }}>
            <select value={nodeType} onChange={(event) => setNodeType(event.target.value as FlowNodeType)}>
              <option value="trigger">Trigger</option>
              <option value="message">Message</option>
              <option value="condition">Condition</option>
              <option value="action">Action</option>
            </select>
            <button disabled={busy} onClick={() => { void createNode(); }}>Add node</button>
            <button disabled={busy} onClick={() => { void resetTemplate(); }}>Reset template</button>
          </div>
        </div>

        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 8 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>Connect nodes</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <label style={{ fontSize: 11 }}>
              From
              <select value={edgeFrom} onChange={(event) => setEdgeFrom(event.target.value)} style={{ width: '100%', display: 'block', marginTop: 4 }}>
                <option value="">Select</option>
                {sortedNodes.map((node) => <option key={node.id} value={node.id}>{node.label}</option>)}
              </select>
            </label>
            <label style={{ fontSize: 11 }}>
              To
              <select value={edgeTo} onChange={(event) => setEdgeTo(event.target.value)} style={{ width: '100%', display: 'block', marginTop: 4 }}>
                <option value="">Select</option>
                {sortedNodes.map((node) => <option key={node.id} value={node.id}>{node.label}</option>)}
              </select>
            </label>
          </div>
          <input
            value={edgeLabel}
            onChange={(event) => setEdgeLabel(event.target.value)}
            placeholder="Connection label (optional)"
            style={{ width: '100%', marginTop: 6 }}
          />
          <button disabled={busy} onClick={() => { void connectNodes(); }} style={{ marginTop: 6 }}>Save connection</button>
        </div>
      </div>

      <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 6, maxHeight: 140, overflow: 'auto' }}>
          <div style={{ fontWeight: 600, fontSize: 11, marginBottom: 4 }}>Nodes</div>
          {sortedNodes.length ? sortedNodes.map((node) => (
            <div key={node.id} style={{ fontSize: 11, marginBottom: 6, borderBottom: '1px dashed #eee', paddingBottom: 4 }}>
              <div>{node.label} ({node.type})</div>
              <div style={{ opacity: 0.7 }}>id: {node.id}</div>
              <button
                disabled={busy}
                onClick={() => { void run('DELETE_NODE', { id: node.id }); }}
                style={{ marginTop: 4 }}
              >
                Delete node
              </button>
            </div>
          )) : <div style={{ fontSize: 11, opacity: 0.7 }}>No nodes yet</div>}
        </div>

        <div style={{ border: '1px solid #eee', borderRadius: 6, padding: 6, maxHeight: 140, overflow: 'auto' }}>
          <div style={{ fontWeight: 600, fontSize: 11, marginBottom: 4 }}>Connections</div>
          {sortedEdges.length ? sortedEdges.map((edge) => (
            <div key={edge.id} style={{ fontSize: 11, marginBottom: 6, borderBottom: '1px dashed #eee', paddingBottom: 4 }}>
              <div>{edge.from} → {edge.to} {edge.label ? `(${edge.label})` : ''}</div>
              <button
                disabled={busy}
                onClick={() => { void run('DELETE_EDGE', { id: edge.id }); }}
                style={{ marginTop: 4 }}
              >
                Delete edge
              </button>
            </div>
          )) : <div style={{ fontSize: 11, opacity: 0.7 }}>No connections yet</div>}
        </div>
      </div>

      {message ? <div style={{ color: '#0a7d22', marginTop: 8, fontSize: 11 }}>{message}</div> : null}
      {error ? <div style={{ color: '#b00020', marginTop: 8, fontSize: 11 }}>{error}</div> : null}
    </FeaturePanel>
  );
}