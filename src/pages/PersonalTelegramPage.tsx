import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CheckSquare,
  Link2,
  Loader2,
  MessageSquare,
  Pause,
  Play,
  RefreshCw,
  ShieldOff,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  PersonalTelegramAccount,
  PersonalTelegramChat,
  PersonalTelegramJob,
  PersonalTelegramKnowledgeItem,
  PersonalTelegramPreviewMessage,
  personalTelegramApi,
} from '../services/api';

type TabId =
  | 'connection'
  | 'all'
  | 'selected'
  | 'processing'
  | 'synced'
  | 'settings';

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'connection', label: 'Telegram Connection' },
  { id: 'all', label: 'All Chats' },
  { id: 'selected', label: 'Selected Chats' },
  { id: 'processing', label: 'Knowledge Processing' },
  { id: 'synced', label: 'Previously Synced' },
  { id: 'settings', label: 'Sync Settings' },
];

function StatusPill({ value }: { value: string }) {
  const color =
    value === 'CONNECTED' || value === 'COMPLETED' || value === 'RUNNING' || value === 'ON'
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
      : value === 'FAILED' || value === 'ERROR' || value === 'DISCONNECTED' || value === 'OFF'
        ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>{value}</span>;
}

function Avatar({ title }: { title?: string }) {
  const letter = (title || '?').trim().charAt(0).toUpperCase();
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800 dark:bg-brand-900/50 dark:text-brand-200">
      {letter}
    </div>
  );
}

export default function PersonalTelegramPage() {
  const [tab, setTab] = useState<TabId>('connection');
  const [account, setAccount] = useState<PersonalTelegramAccount | null>(null);
  const [connected, setConnected] = useState(false);
  const [chats, setChats] = useState<PersonalTelegramChat[]>([]);
  const [selectedCount, setSelectedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [jobs, setJobs] = useState<PersonalTelegramJob[]>([]);
  const [knowledge, setKnowledge] = useState<PersonalTelegramKnowledgeItem[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [importFilter, setImportFilter] = useState<'all' | 'imported' | 'new'>('all');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [apiId, setApiId] = useState('');
  const [apiHash, setApiHash] = useState('');
  const [phone, setPhone] = useState('');
  const [accountId, setAccountId] = useState('');
  const [otp, setOtp] = useState('');
  const [password2fa, setPassword2fa] = useState('');
  const [needs2fa, setNeeds2fa] = useState(false);

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [autoIndex, setAutoIndex] = useState(true);
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [previewChat, setPreviewChat] = useState<PersonalTelegramChat | null>(null);
  const [previewMsgs, setPreviewMsgs] = useState<PersonalTelegramPreviewMessage[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);

  const selectedChats = useMemo(
    () => chats.filter((c) => c.isSelected && !c.isExcluded),
    [chats]
  );

  async function refresh() {
    const status = await personalTelegramApi.status();
    setConnected(status.connected);
    setAccount(status.account);
    if (status.account?.id) setAccountId(status.account.id);

    if (status.connected) {
      const [c, j, k] = await Promise.all([
        personalTelegramApi.chats({
          search,
          chatType: typeFilter === 'ALL' ? undefined : typeFilter,
          importedOnly: importFilter === 'imported' || undefined,
          notImportedOnly: importFilter === 'new' || undefined,
        }),
        personalTelegramApi.jobs(),
        personalTelegramApi.knowledge(),
      ]);
      setChats(c.items);
      setSelectedCount(c.selectedCount ?? c.items.filter((x) => x.isSelected).length);
      setTotalCount(c.totalCount ?? c.items.length);
      setJobs(j.items);
      setKnowledge(k.items);
    } else {
      setChats([]);
      setJobs([]);
      setKnowledge([]);
      setSelectedCount(0);
      setTotalCount(0);
    }
  }

  useEffect(() => {
    refresh().catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!connected) return;
    refresh().catch((err) => setError(err.message));
  }, [search, typeFilter, importFilter, connected]);

  useEffect(() => {
    if (!connected) return;
    const t = setInterval(() => {
      personalTelegramApi.jobs().then((j) => setJobs(j.items)).catch(() => undefined);
    }, 3500);
    return () => clearInterval(t);
  }, [connected]);

  async function openPreview(chat: PersonalTelegramChat) {
    setPreviewChat(chat);
    setPreviewLoading(true);
    try {
      const result = await personalTelegramApi.previewChat(chat.id);
      setPreviewMsgs(result.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed');
      setPreviewMsgs([]);
    } finally {
      setPreviewLoading(false);
    }
  }

  async function toggleSelect(chat: PersonalTelegramChat, selected: boolean) {
    await personalTelegramApi.updateChat(chat.id, { isSelected: selected });
    await refresh();
  }

  async function onStartConnect(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await personalTelegramApi.startConnect({
        apiId: Number(apiId),
        apiHash,
        phone,
      });
      setAccountId(result.accountId);
      setNeeds2fa(false);
      setMessage(result.message);
      setApiHash('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connect failed');
    } finally {
      setBusy(false);
    }
  }

  const activeJob = jobs.find((j) => ['RUNNING', 'QUEUED', 'PAUSED'].includes(j.status));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-ink-900 dark:text-white">
          Personal Telegram · Knowledge Training
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          Connect your personal account, select chats, review consent, and train the existing RAG
          knowledge base. Auto-reply and Bot API remain separate features.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-ink-200 pb-2 dark:border-ink-700">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
              tab === t.id
                ? 'bg-brand-600 text-white'
                : 'bg-ink-100 text-ink-700 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-200'
            }`}
          >
            {t.label}
            {t.id === 'selected' ? ` (${selectedCount})` : ''}
          </button>
        ))}
      </div>

      {/* 1. Connection */}
      {tab === 'connection' && (
        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Telegram Connection</h2>
            {account && <StatusPill value={account.authStatus} />}
          </div>
          {connected && account ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <Avatar title={account.firstName || account.username || undefined} />
                <div>
                  <div className="font-medium">
                    {account.firstName} {account.lastName}{' '}
                    {account.username ? `(@${account.username})` : ''}
                  </div>
                  <div className="text-ink-500">
                    {account.phone} · id {account.telegramUserId}
                  </div>
                  <div className="text-ink-500">
                    Live sync: {account.liveSyncEnabled ? 'on' : 'off'} · Auto-reply:{' '}
                    {account.autoReplyEnabled ? 'on' : 'off'}
                  </div>
                </div>
              </div>
              <button
                disabled={busy}
                className="btn bg-red-600 text-white"
                onClick={async () => {
                  setBusy(true);
                  try {
                    await personalTelegramApi.disconnect();
                    setMessage('Disconnected.');
                    await refresh();
                    setTab('connection');
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Disconnect failed');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <ShieldOff size={16} /> Disconnect
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-ink-500">
                Get <code>api_id</code> / <code>api_hash</code> from{' '}
                <a className="underline" href="https://my.telegram.org/" target="_blank" rel="noreferrer">
                  my.telegram.org
                </a>
                . OTP/2FA are never stored.
              </p>
              <form onSubmit={onStartConnect} className="grid gap-3 md:grid-cols-3">
                <input
                  className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                  placeholder="API ID"
                  value={apiId}
                  onChange={(e) => setApiId(e.target.value.replace(/^TELEGRAM_API_ID\s*=\s*/i, ''))}
                  required
                />
                <input
                  className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                  placeholder="API Hash only"
                  type="password"
                  value={apiHash}
                  onChange={(e) =>
                    setApiHash(e.target.value.replace(/^TELEGRAM_API_HASH\s*=\s*/i, '').trim())
                  }
                  required
                />
                <input
                  className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                  placeholder="Phone +91…"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
                <button disabled={busy} className="btn-primary md:col-span-3">
                  <Link2 size={16} /> Request OTP
                </button>
              </form>
              {accountId && !needs2fa && (
                <form
                  className="flex gap-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setBusy(true);
                    try {
                      const result = await personalTelegramApi.verifyOtp({ accountId, code: otp });
                      setOtp('');
                      setNeeds2fa(!!result.requires2FA);
                      setMessage(result.message);
                      await refresh();
                      if (result.authStatus === 'CONNECTED') setTab('all');
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'OTP failed');
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <input
                    className="flex-1 rounded-xl border px-3 py-2 text-sm dark:border-ink-700"
                    placeholder="OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                  />
                  <button className="btn-primary">Verify OTP</button>
                </form>
              )}
              {needs2fa && (
                <form
                  className="flex gap-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setBusy(true);
                    try {
                      const result = await personalTelegramApi.verify2FA({
                        accountId,
                        password: password2fa,
                      });
                      setPassword2fa('');
                      setNeeds2fa(false);
                      setMessage(result.message);
                      await refresh();
                      setTab('all');
                    } catch (err) {
                      setError(err instanceof Error ? err.message : '2FA failed');
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <input
                    type="password"
                    className="flex-1 rounded-xl border px-3 py-2 text-sm dark:border-ink-700"
                    placeholder="2FA password"
                    value={password2fa}
                    onChange={(e) => setPassword2fa(e.target.value)}
                    required
                  />
                  <button className="btn-primary">Verify 2FA</button>
                </form>
              )}
            </div>
          )}
        </section>
      )}

      {/* 2 + 3. All / Selected chats */}
      {(tab === 'all' || tab === 'selected') && connected && (
        <section className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                {tab === 'selected' ? 'Selected Chats' : 'All Chats'}
              </h2>
              <p className="text-sm text-ink-500">
                Selected Chats: <strong>{selectedCount}</strong> / {totalCount}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                placeholder="Search chats"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="ALL">All types</option>
                <option value="PRIVATE">Personal</option>
                <option value="GROUP">Groups</option>
                <option value="SUPERGROUP">Supergroups</option>
                <option value="CHANNEL">Channels</option>
              </select>
              <select
                className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                value={importFilter}
                onChange={(e) => setImportFilter(e.target.value as 'all' | 'imported' | 'new')}
              >
                <option value="all">All import states</option>
                <option value="imported">Previously imported</option>
                <option value="new">Not imported</option>
              </select>
              <button className="btn border dark:border-ink-700" onClick={() => refresh()}>
                <RefreshCw size={14} /> Reload
              </button>
              <button
                className="btn-primary"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const result = await personalTelegramApi.refreshChats();
                    setChats(result.items);
                    setMessage(`Synced ${result.items.length} conversations.`);
                    await refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Sync failed');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Sync dialog list
              </button>
            </div>
          </div>

          <div className="mb-3 flex flex-wrap gap-2 text-sm">
            <button
              className="rounded-lg border px-3 py-1.5 dark:border-ink-700"
              onClick={async () => {
                const ids = chats.filter((c) => !c.isExcluded).map((c) => c.id);
                await personalTelegramApi.bulkSelect(ids, true);
                await refresh();
              }}
            >
              <span className="inline-flex items-center gap-1">
                <CheckSquare size={14} /> Select all visible
              </span>
            </button>
            <button
              className="rounded-lg border px-3 py-1.5 dark:border-ink-700"
              onClick={async () => {
                const ids = chats.map((c) => c.id);
                await personalTelegramApi.bulkSelect(ids, false);
                await refresh();
              }}
            >
              <span className="inline-flex items-center gap-1">
                <Square size={14} /> Clear selection
              </span>
            </button>
            {selectedCount > 0 && (
              <button className="btn-primary" onClick={() => setTab('processing')}>
                Continue to Knowledge Processing →
              </button>
            )}
          </div>

          <div className="max-h-[560px] space-y-2 overflow-auto">
            {(tab === 'selected' ? selectedChats : chats).map((chat) => (
              <div
                key={chat.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition hover:border-brand-400 dark:border-ink-700 ${
                  chat.isSelected ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/20' : ''
                }`}
                onClick={() => openPreview(chat)}
              >
                <input
                  type="checkbox"
                  className="mt-3"
                  checked={chat.isSelected}
                  disabled={chat.isExcluded}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => toggleSelect(chat, e.target.checked)}
                />
                <Avatar title={chat.title} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{chat.title || chat.telegramChatId}</span>
                    <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[11px] dark:bg-ink-800">
                      {chat.chatType}
                    </span>
                    {chat.alreadyImported && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-700">
                        Imported
                      </span>
                    )}
                    {chat.consentGranted && (
                      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] text-sky-700">
                        Consent
                      </span>
                    )}
                  </div>
                  <div className="truncate text-sm text-ink-500">
                    {chat.lastMessagePreview || 'No preview'}
                  </div>
                  <div className="mt-1 text-xs text-ink-400">
                    {chat.lastActivityAt
                      ? new Date(chat.lastActivityAt).toLocaleString()
                      : '—'}{' '}
                    · msgs {chat.importedMessageCount || 0}
                    {chat.username ? ` · @${chat.username}` : ''}
                  </div>
                </div>
                <MessageSquare size={16} className="mt-3 text-ink-400" />
              </div>
            ))}
            {(tab === 'selected' ? selectedChats : chats).length === 0 && (
              <div className="rounded-xl border border-dashed p-8 text-center text-sm text-ink-500 dark:border-ink-700">
                {tab === 'selected'
                  ? 'No chats selected yet. Open All Chats and tick checkboxes.'
                  : 'No chats loaded. Click Sync dialog list.'}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. Knowledge Processing */}
      {tab === 'processing' && connected && (
        <section className="space-y-5">
          <div className="card p-5">
            <h2 className="mb-2 text-lg font-semibold">Training Configuration</h2>
            <p className="mb-4 text-sm text-ink-500">
              Selected: <strong>{selectedCount}</strong> chat(s). Uses existing RAG / embeddings —
              no model fine-tune.
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="text-sm">
                From date
                <input
                  type="date"
                  className="mt-1 w-full rounded-xl border px-3 py-2 dark:border-ink-700"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </label>
              <label className="text-sm">
                To date
                <input
                  type="date"
                  className="mt-1 w-full rounded-xl border px-3 py-2 dark:border-ink-700"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </label>
            </div>
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={autoIndex}
                onChange={(e) => setAutoIndex(e.target.checked)}
              />
              Auto-index approved chats into vector knowledge base after import
            </label>
            <label className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-900 dark:bg-amber-950/30">
              <input
                type="checkbox"
                className="mt-1"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
              />
              <span>
                I confirm all required participants gave explicit, informed, ongoing consent for AI
                knowledge use of these chats. Content without permission will not be processed.
              </span>
            </label>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                className="btn border dark:border-ink-700"
                disabled={busy || selectedChats.length === 0}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await personalTelegramApi.recordConsent(selectedChats.map((c) => c.id));
                    setMessage('Consent recorded for selected chats.');
                    await refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Consent failed');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Grant consent on selected
              </button>
              <button
                className="btn-primary text-base"
                disabled={busy || selectedChats.length === 0 || !consentAccepted}
                onClick={async () => {
                  if (
                    !window.confirm(
                      `Start AI knowledge processing for ${selectedChats.length} chat(s)?`
                    )
                  )
                    return;
                  setBusy(true);
                  try {
                    await personalTelegramApi.recordConsent(selectedChats.map((c) => c.id));
                    const result = await personalTelegramApi.startImport({
                      chatIds: selectedChats.map((c) => c.id),
                      dateFrom: dateFrom || undefined,
                      dateTo: dateTo || undefined,
                      autoIndex,
                      consentAccepted: true,
                    });
                    setMessage(`Processing job ${result.id} started.`);
                    await refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Processing failed');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Start AI Knowledge Processing
              </button>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="mb-4 text-lg font-semibold">Training Progress</h2>
            {activeJob ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusPill value={activeJob.status} />
                    <span className="text-sm">
                      {activeJob.processedItems}/{activeJob.totalItems} chats · {activeJob.progress}%
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {(activeJob.status === 'RUNNING' || activeJob.status === 'QUEUED') && (
                      <button
                        className="btn border text-sm dark:border-ink-700"
                        onClick={() => personalTelegramApi.pauseJob(activeJob.id).then(refresh)}
                      >
                        <Pause size={14} /> Pause
                      </button>
                    )}
                    {activeJob.status === 'PAUSED' && (
                      <button
                        className="btn border text-sm dark:border-ink-700"
                        onClick={() => personalTelegramApi.resumeJob(activeJob.id).then(refresh)}
                      >
                        <Play size={14} /> Resume
                      </button>
                    )}
                    {!['COMPLETED', 'CANCELLED', 'FAILED'].includes(activeJob.status) && (
                      <button
                        className="btn border text-sm text-red-600 dark:border-ink-700"
                        onClick={() => {
                          if (window.confirm('Cancel this job?')) {
                            personalTelegramApi.cancelJob(activeJob.id).then(refresh);
                          }
                        }}
                      >
                        <Ban size={14} /> Cancel
                      </button>
                    )}
                  </div>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
                  <div
                    className="h-full bg-brand-600 transition-all"
                    style={{ width: `${activeJob.progress || 0}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
                  <div className="rounded-xl border p-3 dark:border-ink-700">
                    Success: {activeJob.successCount || 0}
                  </div>
                  <div className="rounded-xl border p-3 dark:border-ink-700">
                    Failed: {activeJob.failCount || 0}
                  </div>
                  <div className="rounded-xl border p-3 dark:border-ink-700">
                    Total: {activeJob.totalItems}
                  </div>
                  <div className="rounded-xl border p-3 dark:border-ink-700">
                    Done: {activeJob.processedItems}
                  </div>
                </div>
                {!!activeJob.logs?.length && (
                  <pre className="max-h-40 overflow-auto rounded-xl bg-ink-50 p-3 text-xs dark:bg-ink-950">
                    {activeJob.logs.slice(-12).join('\n')}
                  </pre>
                )}
              </div>
            ) : (
              <p className="text-sm text-ink-500">No active processing job.</p>
            )}

            <div className="mt-6 space-y-2">
              <h3 className="text-sm font-semibold">Recent jobs</h3>
              {jobs.slice(0, 8).map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm dark:border-ink-700"
                >
                  <span>
                    {job.kind} · {job.processedItems}/{job.totalItems}
                  </span>
                  <StatusPill value={job.status} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Previously synced */}
      {tab === 'synced' && connected && (
        <section className="card p-5">
          <h2 className="mb-4 text-lg font-semibold">Previously Synced Chats</h2>
          <div className="overflow-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-ink-50 text-xs uppercase text-ink-500 dark:bg-ink-950">
                <tr>
                  <th className="px-3 py-2">Chat</th>
                  <th className="px-3 py-2">Messages</th>
                  <th className="px-3 py-2">Chunks</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Knowledge ID</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {knowledge.map((item) => (
                  <tr key={item.chatId} className="border-t dark:border-ink-800">
                    <td className="px-3 py-2">{item.title}</td>
                    <td className="px-3 py-2">{item.importedMessageCount || 0}</td>
                    <td className="px-3 py-2">{item.chunkCount || 0}</td>
                    <td className="px-3 py-2">
                      <StatusPill value={item.indexStatus || item.documentStatus || 'PENDING'} />
                    </td>
                    <td className="px-3 py-2 font-mono text-xs">{item.documentId || '—'}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-2">
                        <button
                          className="text-brand-700 underline"
                          onClick={() =>
                            personalTelegramApi.indexChats([item.chatId], true).then(refresh)
                          }
                        >
                          Re-index
                        </button>
                        <button
                          className="inline-flex items-center gap-1 text-red-600"
                          onClick={async () => {
                            if (!window.confirm('Remove this chat from knowledge base?')) return;
                            await personalTelegramApi.deleteKnowledge(item.chatId);
                            await refresh();
                          }}
                        >
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!knowledge.length && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-ink-500">
                      No indexed personal Telegram chats yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 6. Sync settings + auto-reply */}
      {tab === 'settings' && connected && (
        <section className="space-y-5">
          <div className="card border-emerald-200 p-5 dark:border-emerald-900">
            <h2 className="mb-2 text-lg font-semibold">AI Auto-Reply (Personal Account)</h2>
            <p className="mb-4 text-sm text-ink-500">
              Incoming DMs get RAG answers sent as your personal account (human persona + delay).
            </p>
            <div className="flex flex-wrap gap-3">
              <select
                id="auto-reply-scope"
                className="rounded-xl border px-3 py-2 text-sm dark:border-ink-700"
                defaultValue={account?.autoReplyScope || 'private'}
              >
                <option value="private">Private DMs only</option>
                <option value="selected">Only chats marked AI reply</option>
                <option value="all_incoming">All incoming except excluded</option>
              </select>
              <button
                className="btn bg-emerald-600 text-white"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const scopeEl = document.getElementById(
                      'auto-reply-scope'
                    ) as HTMLSelectElement | null;
                    const result = await personalTelegramApi.setAutoReply({
                      enabled: true,
                      scope: (scopeEl?.value || 'private') as
                        | 'private'
                        | 'selected'
                        | 'all_incoming',
                    });
                    setMessage(result.message || 'Auto-reply ON');
                    await refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Failed');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Turn ON AI auto-reply
              </button>
              <button
                className="btn border dark:border-ink-700"
                onClick={async () => {
                  await personalTelegramApi.setAutoReply({ enabled: false });
                  await refresh();
                }}
              >
                Turn OFF
              </button>
              <button
                className="btn border dark:border-ink-700"
                onClick={async () => {
                  await personalTelegramApi.stopSync();
                  await refresh();
                }}
              >
                Stop listener
              </button>
            </div>
            <p className="mt-3 text-sm text-ink-500">
              Status: {account?.autoReplyEnabled ? 'ON' : 'OFF'}
              {account?.liveSyncEnabled ? ' · listener running' : ''}
            </p>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 text-lg font-semibold">Per-chat continuous sync</h2>
            <p className="mb-3 text-sm text-ink-500">
              Enable KB Sync on chats in All Chats to import new messages into knowledge over time.
            </p>
            <div className="space-y-2">
              {chats
                .filter((c) => c.syncEnabled)
                .map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm dark:border-ink-700"
                  >
                    <span>{c.title}</span>
                    <button
                      className="text-red-600"
                      onClick={() =>
                        personalTelegramApi
                          .updateChat(c.id, { syncEnabled: false })
                          .then(refresh)
                      }
                    >
                      Disable
                    </button>
                  </div>
                ))}
              {!chats.some((c) => c.syncEnabled) && (
                <p className="text-sm text-ink-500">No chats have KB Sync enabled.</p>
              )}
            </div>
          </div>
        </section>
      )}

      {!connected && tab !== 'connection' && (
        <div className="card p-8 text-center text-sm text-ink-500">
          Connect a personal Telegram account first.
          <div className="mt-3">
            <button className="btn-primary" onClick={() => setTab('connection')}>
              Go to Connection
            </button>
          </div>
        </div>
      )}

      {/* Preview drawer */}
      {previewChat && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl dark:bg-ink-950">
            <div className="flex items-center justify-between border-b p-4 dark:border-ink-800">
              <div>
                <div className="font-semibold">{previewChat.title}</div>
                <div className="text-xs text-ink-500">
                  {previewChat.chatType} · preview before training
                </div>
              </div>
              <button onClick={() => setPreviewChat(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-auto p-4">
              {previewLoading && (
                <div className="flex items-center gap-2 text-sm text-ink-500">
                  <Loader2 className="animate-spin" size={16} /> Loading messages…
                </div>
              )}
              {!previewLoading &&
                previewMsgs.map((m) => (
                  <div key={m.id} className="rounded-xl border p-3 text-sm dark:border-ink-800">
                    <div className="mb-1 flex justify-between text-xs text-ink-400">
                      <span>{m.senderName || m.senderId || 'Unknown'}</span>
                      <span>
                        {m.messageDate ? new Date(m.messageDate).toLocaleString() : ''}
                      </span>
                    </div>
                    <div>{m.text || (m.hasMedia ? `[${m.mediaType || 'media'}]` : '')}</div>
                  </div>
                ))}
              {!previewLoading && !previewMsgs.length && (
                <p className="text-sm text-ink-500">No messages available to preview.</p>
              )}
            </div>
            <div className="flex gap-2 border-t p-4 dark:border-ink-800">
              <button
                className="btn-primary flex-1"
                onClick={async () => {
                  await personalTelegramApi.updateChat(previewChat.id, { isSelected: true });
                  await refresh();
                  setMessage(`Selected ${previewChat.title}`);
                }}
              >
                Select for training
              </button>
              <button
                className="btn border flex-1 dark:border-ink-700"
                onClick={async () => {
                  await personalTelegramApi.recordConsent([previewChat.id]);
                  await refresh();
                  setMessage('Consent granted for this chat.');
                }}
              >
                Grant consent
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
