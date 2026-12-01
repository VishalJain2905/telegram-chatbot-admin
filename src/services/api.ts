// Prefer same-origin (Vercel /api rewrite → Render). Set VITE_API_URL only to hit API directly.
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: unknown
  ) {
    super(message);
  }
}

function getToken(): string | null {
  return localStorage.getItem('token');
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error || 'Request failed', response.status, data.details);
  }
  return data as T;
}

export const authApi = {
  login: (email: string, password: string) =>
    api<{ token: string; user: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => api<AdminUser>('/api/auth/me'),
};

export const analyticsApi = {
  overview: () => api<OverviewStats>('/api/analytics/overview'),
  faqs: () => api<{ items: FaqStat[] }>('/api/analytics/faqs'),
  usage: () => api<{ items: UsageDay[] }>('/api/analytics/usage'),
};

export const knowledgeApi = {
  documents: (params?: { search?: string; page?: number }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.page) q.set('page', String(params.page));
    return api<{ items: KnowledgeDocument[]; total: number }>(
      `/api/knowledge/documents?${q.toString()}`
    );
  },
  upload: (file: File, category?: string, sourceType?: string) => {
    const form = new FormData();
    form.append('file', file);
    if (category) form.append('category', category);
    if (sourceType) form.append('sourceType', sourceType);
    return api<KnowledgeDocument>('/api/knowledge/documents/upload', {
      method: 'POST',
      body: form,
    });
  },
  reindex: (id: string) =>
    api(`/api/knowledge/documents/${id}/reindex`, { method: 'POST' }),
  remove: (id: string) =>
    api(`/api/knowledge/documents/${id}`, { method: 'DELETE' }),
  jobs: () => api<{ items: IngestionJob[] }>('/api/knowledge/jobs'),
  websites: () => api<{ items: WebsiteSource[] }>('/api/knowledge/websites'),
  addWebsite: (body: Record<string, unknown>) =>
    api('/api/knowledge/websites', { method: 'POST', body: JSON.stringify(body) }),
  syncWebsite: (id: string) =>
    api(`/api/knowledge/websites/${id}/sync`, { method: 'POST' }),
  deleteWebsite: (id: string) =>
    api(`/api/knowledge/websites/${id}`, { method: 'DELETE' }),
  databases: () => api<{ items: DatabaseConnection[] }>('/api/knowledge/databases'),
  addDatabase: (body: Record<string, unknown>) =>
    api('/api/knowledge/databases', { method: 'POST', body: JSON.stringify(body) }),
  syncDatabase: (id: string) =>
    api(`/api/knowledge/databases/${id}/sync`, { method: 'POST' }),
  deleteDatabase: (id: string) =>
    api(`/api/knowledge/databases/${id}`, { method: 'DELETE' }),
};

export const chatsApi = {
  users: (search?: string) =>
    api<{ items: TelegramUser[] }>(
      `/api/chats/users${search ? `?search=${encodeURIComponent(search)}` : ''}`
    ),
  conversations: (page = 1) =>
    api<{ items: Conversation[]; total: number }>(`/api/chats/conversations?page=${page}`),
  conversation: (id: string) => api<ConversationDetail>(`/api/chats/conversations/${id}`),
  unanswered: () => api<{ items: Message[] }>('/api/chats/unanswered'),
  feedback: (body: Record<string, unknown>) =>
    api('/api/chats/feedback', { method: 'POST', body: JSON.stringify(body) }),
};

export const aiApi = {
  active: () => api<AIConfig | null>('/api/ai/active'),
  save: (body: Partial<AIConfig>) =>
    api<AIConfig>('/api/ai', { method: 'PUT', body: JSON.stringify(body) }),
  playground: (question: string, history: Array<{ role: 'user' | 'assistant'; content: string }> = []) =>
    api<PlaygroundResult>('/api/ai/playground', {
      method: 'POST',
      body: JSON.stringify({ question, history }),
    }),
};

export const personalTelegramApi = {
  status: () =>
    api<{
      connected: boolean;
      account: PersonalTelegramAccount | null;
      credentialsHint: { needApiId: boolean; needApiHash: boolean; docs: string };
    }>('/api/personal-telegram/status'),
  startConnect: (body: { apiId: number; apiHash: string; phone: string }) =>
    api<{ accountId: string; authStatus: string; message: string }>(
      '/api/personal-telegram/connect/start',
      { method: 'POST', body: JSON.stringify(body) }
    ),
  verifyOtp: (body: { accountId: string; code: string }) =>
    api<{
      accountId: string;
      authStatus: string;
      requires2FA?: boolean;
      message: string;
      account?: PersonalTelegramAccount;
    }>('/api/personal-telegram/connect/verify-otp', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  verify2FA: (body: { accountId: string; password: string }) =>
    api<{ accountId: string; authStatus: string; account?: PersonalTelegramAccount; message: string }>(
      '/api/personal-telegram/connect/verify-2fa',
      { method: 'POST', body: JSON.stringify(body) }
    ),
  disconnect: () =>
    api('/api/personal-telegram/disconnect', { method: 'POST', body: JSON.stringify({}) }),
  refreshChats: () =>
    api<{ items: PersonalTelegramChat[]; selectedCount?: number; totalCount?: number }>(
      '/api/personal-telegram/chats/refresh',
      { method: 'POST', body: JSON.stringify({}) }
    ),
  chats: (params?: {
    search?: string;
    selectedOnly?: boolean;
    chatType?: string;
    importedOnly?: boolean;
    notImportedOnly?: boolean;
  }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.selectedOnly) q.set('selectedOnly', 'true');
    if (params?.chatType) q.set('chatType', params.chatType);
    if (params?.importedOnly) q.set('importedOnly', 'true');
    if (params?.notImportedOnly) q.set('notImportedOnly', 'true');
    return api<{
      items: PersonalTelegramChat[];
      selectedCount: number;
      totalCount: number;
    }>(`/api/personal-telegram/chats?${q}`);
  },
  previewChat: (chatId: string, limit = 40) =>
    api<{
      chat: PersonalTelegramChat;
      source: string;
      items: PersonalTelegramPreviewMessage[];
    }>(`/api/personal-telegram/chats/${chatId}/preview?limit=${limit}`),
  updateChat: (
    chatId: string,
    body: {
      isSelected?: boolean;
      isExcluded?: boolean;
      syncEnabled?: boolean;
      autoReplyEnabled?: boolean;
      reviewApproved?: boolean;
      consentGranted?: boolean;
    }
  ) =>
    api(`/api/personal-telegram/chats/${chatId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  bulkSelect: (chatIds: string[], selected: boolean) =>
    api<{ items: PersonalTelegramChat[]; selectedCount?: number; totalCount?: number }>(
      '/api/personal-telegram/chats/bulk-select',
      { method: 'POST', body: JSON.stringify({ chatIds, selected }) }
    ),
  recordConsent: (chatIds: string[], statement?: string) =>
    api('/api/personal-telegram/consent', {
      method: 'POST',
      body: JSON.stringify({ chatIds, statement }),
    }),
  revokeConsent: (chatIds: string[]) =>
    api('/api/personal-telegram/consent/revoke', {
      method: 'POST',
      body: JSON.stringify({ chatIds }),
    }),
  startImport: (body: {
    chatIds?: string[];
    dateFrom?: string;
    dateTo?: string;
    autoIndex?: boolean;
    consentAccepted?: boolean;
  }) =>
    api<{ id: string; status: string; totalItems?: number }>('/api/personal-telegram/import', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  jobs: () => api<{ items: PersonalTelegramJob[] }>('/api/personal-telegram/jobs'),
  pauseJob: (jobId: string) =>
    api(`/api/personal-telegram/jobs/${jobId}/pause`, { method: 'POST', body: JSON.stringify({}) }),
  resumeJob: (jobId: string) =>
    api(`/api/personal-telegram/jobs/${jobId}/resume`, { method: 'POST', body: JSON.stringify({}) }),
  cancelJob: (jobId: string) =>
    api(`/api/personal-telegram/jobs/${jobId}/cancel`, { method: 'POST', body: JSON.stringify({}) }),
  startSync: () =>
    api('/api/personal-telegram/sync/start', { method: 'POST', body: JSON.stringify({}) }),
  stopSync: () =>
    api('/api/personal-telegram/sync/stop', { method: 'POST', body: JSON.stringify({}) }),
  setAutoReply: (body: {
    enabled: boolean;
    scope?: 'private' | 'selected' | 'all_incoming';
  }) =>
    api<{
      autoReplyEnabled: boolean;
      autoReplyScope: string;
      listenerRunning?: boolean;
      message?: string;
    }>('/api/personal-telegram/auto-reply', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  knowledge: () =>
    api<{ items: PersonalTelegramKnowledgeItem[] }>('/api/personal-telegram/knowledge'),
  indexChats: (chatIds: string[], force = false) =>
    api('/api/personal-telegram/knowledge/index', {
      method: 'POST',
      body: JSON.stringify({ chatIds, force }),
    }),
  deleteKnowledge: (chatId: string) =>
    api(`/api/personal-telegram/knowledge/${chatId}`, { method: 'DELETE' }),
  importHistory: () =>
    api<{ items: Array<Record<string, unknown>> }>('/api/personal-telegram/import-history'),
};

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface OverviewStats {
  totalUsers: number;
  totalConversations: number;
  totalMessages: number;
  knowledgeDocs: number;
  knowledgeChunks: number;
  failedJobs: number;
  unanswered: number;
  aiUsage: {
    promptTokens: number;
    completionTokens: number;
    estimatedCostUsd: number;
    aiRequestCount: number;
  };
  daily: UsageDay[];
}

export interface UsageDay {
  date: string;
  activeUsers: number;
  messageCount: number;
  aiRequestCount: number;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsd: number;
  avgLatencyMs: number;
  unansweredCount: number;
}

export interface FaqStat {
  id: string;
  question: string;
  count: number;
  lastAskedAt: string;
}

export interface KnowledgeDocument {
  id: string;
  originalName: string;
  sourceType: string;
  category?: string | null;
  status: string;
  chunkCount: number;
  version: number;
  errorMessage?: string | null;
  uploadedAt: string;
  lastIndexedAt?: string | null;
}

export interface IngestionJob {
  id: string;
  type: string;
  status: string;
  progress: number;
  errorMessage?: string | null;
  createdAt: string;
  document?: { originalName: string } | null;
  website?: { url: string } | null;
  dbConn?: { name: string } | null;
}

export interface WebsiteSource {
  id: string;
  url: string;
  name?: string | null;
  maxPages: number;
  crawlDepth: number;
  lastSyncStatus: string;
  pageCount: number;
  lastCrawledAt?: string | null;
}

export interface DatabaseConnection {
  id: string;
  name: string;
  type: string;
  host?: string | null;
  database?: string | null;
  lastSyncStatus: string;
  lastSyncedAt?: string | null;
  selectedTables: string[];
  selectedCollections: string[];
}

export interface TelegramUser {
  id: string;
  telegramId: string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  isBlocked: boolean;
  _count?: { conversations: number };
}

export interface Conversation {
  id: string;
  chatId: string;
  sessionId: string;
  isActive: boolean;
  lastMessageAt: string;
  messageCount: number;
  telegramUser: TelegramUser;
  messages: Array<{ content: string; role: string }>;
}

export interface Message {
  id: string;
  role: string;
  content: string;
  createdAt: string;
  isUnanswered?: boolean;
  latencyMs?: number | null;
  sources?: unknown;
  conversation?: Conversation;
}

export interface ConversationDetail extends Conversation {
  messages: Message[];
}

export interface AIConfig {
  id?: string;
  name: string;
  model: string;
  systemInstructions: string;
  responseStyle: string;
  temperature: number;
  maxTokens: number;
  retrievalTopK: number;
  retrievalThreshold: number;
  fallbackResponse: string;
  language: string;
  includeSources: boolean;
  maxContextTokens: number;
  isActive: boolean;
}

export interface PlaygroundResult {
  answer: string;
  sources: Array<{ fileName: string; score: number; sourceType: string; excerpt: string }>;
  isUnanswered: boolean;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  model: string;
}

export interface PersonalTelegramAccount {
  id: string;
  phone: string;
  authStatus: string;
  telegramUserId?: string | null;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  liveSyncEnabled?: boolean;
  autoReplyEnabled?: boolean;
  autoReplyScope?: string;
  lastSyncAt?: string | null;
  connectedAt?: string | null;
  lastError?: string | null;
}

export interface PersonalTelegramChat {
  id: string;
  telegramChatId: string;
  title?: string;
  username?: string;
  chatType: string;
  isSelected: boolean;
  isExcluded: boolean;
  syncEnabled: boolean;
  autoReplyEnabled?: boolean;
  importedMessageCount: number;
  lastSyncedMessageId?: string;
  knowledgeDocumentId?: string | null;
  indexStatus?: string;
  reviewApproved?: boolean;
  consentGranted?: boolean;
  lastImportedAt?: string;
  lastActivityAt?: string;
  lastMessagePreview?: string;
  unreadCount?: number;
  photoUrl?: string | null;
  alreadyImported?: boolean;
}

export interface PersonalTelegramPreviewMessage {
  id: string;
  telegramMessageId: string;
  senderId?: string;
  senderName?: string;
  text?: string;
  hasMedia?: boolean;
  mediaType?: string;
  messageDate?: string;
  indexed?: boolean;
}

export interface PersonalTelegramJob {
  id: string;
  kind: string;
  status: string;
  progress: number;
  totalItems: number;
  processedItems: number;
  successCount?: number;
  failCount?: number;
  errorMessage?: string;
  logs?: string[];
  dateFrom?: string;
  dateTo?: string;
  autoIndex?: boolean;
  startedAt?: string;
  completedAt?: string;
  createdAt?: string;
}

export interface PersonalTelegramKnowledgeItem {
  chatId: string;
  title?: string;
  chatType?: string;
  documentId?: string | null;
  indexStatus?: string;
  reviewApproved?: boolean;
  importedMessageCount?: number;
  documentStatus?: string | null;
  chunkCount?: number;
}
