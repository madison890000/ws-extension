import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_FLOW = 'plugin:chatbot-flow-builder:flow';
const NODE_LIMIT = 80;
const EDGE_LIMIT = 160;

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

function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function assertNonEmptyString(field: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }

  return value.trim();
}

function assertNumber(_field: string, value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return value;
}

function normalizeNodeType(value: unknown): FlowNodeType {
  if (value === 'message' || value === 'condition' || value === 'action') {
    return value;
  }

  return 'trigger';
}

function normalizeNode(value: unknown): FlowNode | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }

  const raw = value as Partial<FlowNode>;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    return null;
  }

  return {
    id: raw.id,
    type: normalizeNodeType(raw.type),
    label: typeof raw.label === 'string' && raw.label.trim().length > 0 ? raw.label.trim() : 'Untitled node',
    x: assertNumber('x', raw.x, 0),
    y: assertNumber('y', raw.y, 0),
    updatedAt: assertNumber('updatedAt', raw.updatedAt, Date.now())
  };
}

function normalizeEdge(value: unknown): FlowEdge | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }

  const raw = value as Partial<FlowEdge>;
  if (typeof raw.id !== 'string' || raw.id.trim().length === 0) {
    return null;
  }

  if (typeof raw.from !== 'string' || raw.from.trim().length === 0 || typeof raw.to !== 'string' || raw.to.trim().length === 0) {
    return null;
  }

  return {
    id: raw.id,
    from: raw.from,
    to: raw.to,
    label: typeof raw.label === 'string' ? raw.label.trim() : '',
    updatedAt: assertNumber('updatedAt', raw.updatedAt, Date.now())
  };
}

function createDefaultFlow(): ChatbotFlowState {
  const triggerId = createId('node');
  const messageId = createId('node');

  return {
    version: 1,
    updatedAt: Date.now(),
    nodes: [
      {
        id: triggerId,
        type: 'trigger',
        label: 'When message received',
        x: 40,
        y: 60,
        updatedAt: Date.now()
      },
      {
        id: messageId,
        type: 'message',
        label: 'Reply: Thanks for your message!',
        x: 320,
        y: 60,
        updatedAt: Date.now()
      }
    ],
    edges: [
      {
        id: createId('edge'),
        from: triggerId,
        to: messageId,
        label: 'default',
        updatedAt: Date.now()
      }
    ]
  };
}

function normalizeFlow(value: unknown): ChatbotFlowState {
  if (typeof value !== 'object' || value === null) {
    return createDefaultFlow();
  }

  const raw = value as Partial<ChatbotFlowState>;
  const nodes = Array.isArray(raw.nodes)
    ? raw.nodes
      .map((entry) => normalizeNode(entry))
      .filter((entry): entry is FlowNode => entry !== null)
      .slice(0, NODE_LIMIT)
    : [];

  const nodeIdSet = new Set(nodes.map((node) => node.id));
  const edges = Array.isArray(raw.edges)
    ? raw.edges
      .map((entry) => normalizeEdge(entry))
      .filter((entry): entry is FlowEdge => entry !== null && nodeIdSet.has(entry.from) && nodeIdSet.has(entry.to))
      .slice(0, EDGE_LIMIT)
    : [];

  if (nodes.length === 0) {
    return createDefaultFlow();
  }

  return {
    version: typeof raw.version === 'number' ? raw.version : 1,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    nodes,
    edges
  };
}

async function readFlow(): Promise<ChatbotFlowState> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_FLOW);
  return normalizeFlow(stored[STORAGE_KEY_FLOW]);
}

async function writeFlow(flow: ChatbotFlowState): Promise<ChatbotFlowState> {
  const next: ChatbotFlowState = {
    ...flow,
    updatedAt: Date.now(),
    nodes: flow.nodes.slice(0, NODE_LIMIT),
    edges: flow.edges.slice(0, EDGE_LIMIT)
  };

  await chrome.storage.local.set({ [STORAGE_KEY_FLOW]: next });
  return next;
}

function summarize(flow: ChatbotFlowState): {
  nodeCount: number;
  edgeCount: number;
  updatedAt: number;
} {
  return {
    nodeCount: flow.nodes.length,
    edgeCount: flow.edges.length,
    updatedAt: flow.updatedAt
  };
}

export function createChatbotFlowBuilderPlugin(): RuntimePlugin {
  return {
    meta: {
      id: 'chatbot-flow-builder',
      title: 'Chatbot Flow Builder',
      category: 'automation'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      const flow = await readFlow();
      await writeFlow(flow);
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        const flow = await readFlow();
        return {
          enabled: true,
          health: 'healthy' as const,
          flow,
          ...summarize(flow)
        };
      }

      if (command === 'RESET_TEMPLATE') {
        const flow = await writeFlow(createDefaultFlow());
        return {
          ok: true,
          flow,
          ...summarize(flow)
        };
      }

      if (command === 'UPSERT_NODE') {
        if (typeof payload !== 'object' || payload === null) {
          throw new Error('UPSERT_NODE payload must be an object.');
        }

        const id = typeof (payload as { id?: unknown }).id === 'string'
          ? assertNonEmptyString('id', (payload as { id?: unknown }).id)
          : createId('node');

        const label = assertNonEmptyString('label', (payload as { label?: unknown }).label);
        const type = normalizeNodeType((payload as { type?: unknown }).type);
        const x = assertNumber('x', (payload as { x?: unknown }).x, 0);
        const y = assertNumber('y', (payload as { y?: unknown }).y, 0);

        const flow = await readFlow();
        const node: FlowNode = {
          id,
          label,
          type,
          x,
          y,
          updatedAt: Date.now()
        };

        const index = flow.nodes.findIndex((entry) => entry.id === id);
        const nodes = [...flow.nodes];
        if (index >= 0) {
          nodes[index] = node;
        } else {
          nodes.push(node);
        }

        const nextFlow = await writeFlow({
          ...flow,
          nodes
        });

        return {
          ok: true,
          flow: nextFlow,
          node,
          ...summarize(nextFlow)
        };
      }

      if (command === 'DELETE_NODE') {
        if (typeof payload !== 'object' || payload === null || !(payload as { id?: unknown }).id) {
          throw new Error('DELETE_NODE payload must include id.');
        }

        const id = assertNonEmptyString('id', (payload as { id: unknown }).id);
        const flow = await readFlow();
        const nodes = flow.nodes.filter((node) => node.id !== id);

        if (nodes.length === flow.nodes.length) {
          throw new Error(`Node not found: ${id}`);
        }

        const edges = flow.edges.filter((edge) => edge.from !== id && edge.to !== id);
        const nextFlow = await writeFlow({ ...flow, nodes, edges });

        return {
          ok: true,
          deletedNodeId: id,
          flow: nextFlow,
          ...summarize(nextFlow)
        };
      }

      if (command === 'UPSERT_EDGE') {
        if (typeof payload !== 'object' || payload === null) {
          throw new Error('UPSERT_EDGE payload must be an object.');
        }

        const from = assertNonEmptyString('from', (payload as { from?: unknown }).from);
        const to = assertNonEmptyString('to', (payload as { to?: unknown }).to);
        const label = typeof (payload as { label?: unknown }).label === 'string'
          ? ((payload as { label?: string }).label ?? '').trim()
          : '';
        const id = typeof (payload as { id?: unknown }).id === 'string'
          ? assertNonEmptyString('id', (payload as { id: unknown }).id)
          : createId('edge');

        const flow = await readFlow();
        const nodeIds = new Set(flow.nodes.map((node) => node.id));
        if (!nodeIds.has(from) || !nodeIds.has(to)) {
          throw new Error('Both from/to nodes must exist.');
        }

        const edge: FlowEdge = {
          id,
          from,
          to,
          label,
          updatedAt: Date.now()
        };

        const index = flow.edges.findIndex((entry) => entry.id === id);
        const edges = [...flow.edges];
        if (index >= 0) {
          edges[index] = edge;
        } else {
          edges.push(edge);
        }

        const nextFlow = await writeFlow({ ...flow, edges });

        return {
          ok: true,
          flow: nextFlow,
          edge,
          ...summarize(nextFlow)
        };
      }

      if (command === 'DELETE_EDGE') {
        if (typeof payload !== 'object' || payload === null || !(payload as { id?: unknown }).id) {
          throw new Error('DELETE_EDGE payload must include id.');
        }

        const id = assertNonEmptyString('id', (payload as { id: unknown }).id);
        const flow = await readFlow();
        const edges = flow.edges.filter((edge) => edge.id !== id);

        if (edges.length === flow.edges.length) {
          throw new Error(`Edge not found: ${id}`);
        }

        const nextFlow = await writeFlow({ ...flow, edges });

        return {
          ok: true,
          deletedEdgeId: id,
          flow: nextFlow,
          ...summarize(nextFlow)
        };
      }

      throw new Error(`Unsupported command for chatbot-flow-builder: ${command}`);
    }
  };
}

export const __chatbotFlowBuilderInternals = {
  NODE_LIMIT,
  EDGE_LIMIT,
  normalizeNode,
  normalizeEdge,
  normalizeFlow,
  summarize
};