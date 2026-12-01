import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Link2,
  Pause,
  Play,
  RefreshCw,
  ShieldOff,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  PersonalTelegramAccount,
  PersonalTelegramChat,
  PersonalTelegramJob,
  PersonalTelegramKnowledgeItem,
  personalTelegramApi,
} from '../services/api';

function StatusPill({ value }: { value: string }) {
  const color =
    value === 'CONNECTED' || value === 'COMPLETED' || value === 'RUNNING'
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
      : value === 'FAILED' || value === 'ERROR' || value === 'DISCONNECTED'
        ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>{value}</span>;
}

export default function PersonalTelegramPage() {
  const [account, setAccount] = useState<PersonalTelegramAccount | null>(null);
  const [connected, setConnected] = useState(false);
  const [chats, setChats] = useState<PersonalTelegramChat[]>([]);
  const [jobs, setJobs] = useState<PersonalTelegramJob[]>([]);
  const [knowledge, setKnowledge] = useState<PersonalTelegramKnowledgeItem[]>([]);
  const [search, setSearch] = useState('');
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
  const [autoIndex, setAutoIndex] = useState(false);

  const selectedIds = useMemo(
    () => chats.filter((c) => c.isSelected && !c.isExcluded).map((c) => c.id),
    [chats]
  );

  async function refresh() {
    const status = await personalTelegramApi.status();
    setConnected(status.connected);
    setAccount(status.account);
    if (status.account?.id) setAccountId(status.account.id);

    if (status.connected) {
      const [c, j, k] = await Promise.all([
        personalTelegramApi.chats({ search }),
        personalTelegramApi.jobs(),
        personalTelegramApi.knowledge(),
      ]);
      setChats(c.items);
      setJobs(j.items);
      setKnowledge(k.items);
    } else {
      setChats([]);
      setJobs([]);
      setKnowledge([]);
    }
  }

  useEffect(() => {
    refresh().catch((err) => setError(err.message));
    const t = setInterval(() => {
      if (connected) {
        personalTelegramApi.jobs().then((j) => setJobs(j.items)).catch(() => undefined);
      }
    }, 4000);
    return () => clearInterval(t);
  }, [connected]);

  async function onStartConnect(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await personalTelegramApi.startConnect({
        apiId: Number(apiId),
        apiHash,
        phone,
      });
      setAccountId(result.accountId);
      setNeeds2fa(false);
      setMessage(result.message);
      setApiHash(''); // clear sensitive field from UI state after send
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connect failed');
    } finally {
      setBusy(false);
    }
  }

  async function onVerifyOtp(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await personalTelegramApi.verifyOtp({ accountId, code: otp });
      setOtp('');
      setNeeds2fa(!!result.requires2FA);
      setMessage(result.message);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP failed');
    } finally {
      setBusy(false);
    }
  }

  async function onVerify2FA(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await personalTelegramApi.verify2FA({ accountId, password: password2fa });
      setPassword2fa('');
      setNeeds2fa(false);
      setMessage(result.message);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : '2FA failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-ink-900 dark:text-white">
          Personal Telegram
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          Connect your <strong>personal</strong> Telegram account. When AI Auto-Reply is ON, anyone
          who DMs that account gets answers from your knowledge base — replies are sent as you
          (not the Bot API bot).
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

      {/* A. Account Connection */}
      <section className="rounded-2xl border border-ink-200 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Account Connection</h2>
          {account && <StatusPill value={account.authStatus} />}
        </div>

        {connected && account ? (
          <div className="space-y-3 text-sm">
            <div>
              Connected as{' '}
              <strong>
                {account.firstName || ''} {account.lastName || ''}
              </strong>{' '}
              {account.username ? `(@${account.username})` : ''} — {account.phone}
            </div>
            <div className="text-ink-500">
              Telegram user id: {account.telegramUserId || '—'} · Live sync:{' '}
              {account.liveSyncEnabled ? 'on' : 'off'}
              {account.lastSyncAt ? ` · Last sync ${new Date(account.lastSyncAt).toLocaleString()}` : ''}
            </div>
            <button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await personalTelegramApi.disconnect();
                  setMessage('Disconnected personal Telegram account.');
                  await refresh();
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Disconnect failed');
                } finally {
                  setBusy(false);
                }
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white"
            >
              <ShieldOff size={16} /> Disconnect
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-ink-500">
              Get <code>api_id</code> and <code>api_hash</code> from{' '}
              <a
                className="text-brand-700 underline"
                href="https://my.telegram.org/"
                target="_blank"
                rel="noreferrer"
              >
                my.telegram.org
              </a>
              . OTP and 2FA passwords are never stored.
            </p>
            <form onSubmit={onStartConnect} className="grid gap-3 md:grid-cols-3">
              <input
                className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                placeholder="API ID (e.g. 25421290)"
                value={apiId}
                onChange={(e) => setApiId(e.target.value.replace(/^TELEGRAM_API_ID\s*=\s*/i, ''))}
                required
              />
              <input
                className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                placeholder="API Hash only (no TELEGRAM_API_HASH=)"
                type="password"
                value={apiHash}
                onChange={(e) =>
                  setApiHash(e.target.value.replace(/^TELEGRAM_API_HASH\s*=\s*/i, '').trim())
                }
                required
              />
              <input
                className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                placeholder="Phone +919993746976"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
              <button
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white md:col-span-3"
              >
                <Link2 size={16} /> Request OTP
              </button>
            </form>

            {accountId && !needs2fa && (
              <form onSubmit={onVerifyOtp} className="flex flex-wrap gap-3">
                <input
                  className="min-w-[200px] flex-1 rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                  placeholder="OTP code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                />
                <button
                  disabled={busy}
                  className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-ink-900"
                >
                  Verify OTP
                </button>
              </form>
            )}

            {needs2fa && (
              <form onSubmit={onVerify2FA} className="flex flex-wrap gap-3">
                <input
                  className="min-w-[200px] flex-1 rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                  placeholder="Two-step password"
                  type="password"
                  value={password2fa}
                  onChange={(e) => setPassword2fa(e.target.value)}
                  required
                />
                <button
                  disabled={busy}
                  className="rounded-xl bg-ink-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-ink-900"
                >
                  Verify 2FA
                </button>
              </form>
            )}
          </div>
        )}
      </section>

      {connected && (
        <>
          {/* B. Chat Selection */}
          <section className="rounded-2xl border border-ink-200 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Chat Selection</h2>
              <div className="flex flex-wrap gap-2">
                <input
                  className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                  placeholder="Search chats"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button
                  className="inline-flex items-center gap-2 rounded-xl border border-ink-200 px-3 py-2 text-sm dark:border-ink-700"
                  onClick={() => refresh().catch((err) => setError(err.message))}
                >
                  <RefreshCw size={14} /> Reload
                </button>
                <button
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3 py-2 text-sm text-white"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const result = await personalTelegramApi.refreshChats();
                      setChats(result.items);
                      setMessage(`Loaded ${result.items.length} conversations.`);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Refresh failed');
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
                className="rounded-lg border border-ink-200 px-3 py-1.5 dark:border-ink-700"
                onClick={async () => {
                  const ids = chats.filter((c) => !c.isExcluded).map((c) => c.id);
                  const result = await personalTelegramApi.bulkSelect(ids, true);
                  setChats(result.items);
                }}
              >
                Select all
              </button>
              <button
                className="rounded-lg border border-ink-200 px-3 py-1.5 dark:border-ink-700"
                onClick={async () => {
                  const ids = chats.map((c) => c.id);
                  const result = await personalTelegramApi.bulkSelect(ids, false);
                  setChats(result.items);
                }}
              >
                Clear selection
              </button>
              <span className="self-center text-ink-500">{selectedIds.length} selected</span>
            </div>

            <div className="max-h-[420px] overflow-auto rounded-xl border border-ink-100 dark:border-ink-800">
              <table className="min-w-full text-left text-sm">
                <thead className="sticky top-0 bg-ink-50 text-xs uppercase text-ink-500 dark:bg-ink-950">
                  <tr>
                    <th className="px-3 py-2">Select</th>
                    <th className="px-3 py-2">Title</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">AI reply</th>
                    <th className="px-3 py-2">KB Sync</th>
                    <th className="px-3 py-2">Exclude</th>
                    <th className="px-3 py-2">Imported</th>
                  </tr>
                </thead>
                <tbody>
                  {chats
                    .filter(
                      (c) =>
                        !search ||
                        (c.title || '').toLowerCase().includes(search.toLowerCase()) ||
                        (c.username || '').toLowerCase().includes(search.toLowerCase())
                    )
                    .map((chat) => (
                      <tr key={chat.id} className="border-t border-ink-100 dark:border-ink-800">
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            checked={chat.isSelected}
                            disabled={chat.isExcluded}
                            onChange={async (e) => {
                              await personalTelegramApi.updateChat(chat.id, {
                                isSelected: e.target.checked,
                              });
                              await refresh();
                            }}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-medium">{chat.title || chat.telegramChatId}</div>
                          {chat.username && (
                            <div className="text-xs text-ink-500">@{chat.username}</div>
                          )}
                        </td>
                        <td className="px-3 py-2">{chat.chatType}</td>
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            checked={!!chat.autoReplyEnabled}
                            disabled={chat.isExcluded}
                            title="Used when scope = selected"
                            onChange={async (e) => {
                              await personalTelegramApi.updateChat(chat.id, {
                                autoReplyEnabled: e.target.checked,
                              });
                              await refresh();
                            }}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            checked={chat.syncEnabled}
                            disabled={chat.isExcluded}
                            onChange={async (e) => {
                              await personalTelegramApi.updateChat(chat.id, {
                                syncEnabled: e.target.checked,
                                isSelected: e.target.checked ? true : chat.isSelected,
                              });
                              await refresh();
                            }}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            checked={chat.isExcluded}
                            onChange={async (e) => {
                              await personalTelegramApi.updateChat(chat.id, {
                                isExcluded: e.target.checked,
                              });
                              await refresh();
                            }}
                          />
                        </td>
                        <td className="px-3 py-2">{chat.importedMessageCount || 0}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* C. Historical Import */}
          <section className="rounded-2xl border border-ink-200 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
            <h2 className="mb-4 text-lg font-semibold">Historical Import</h2>
            <div className="grid gap-3 md:grid-cols-4">
              <input
                type="date"
                className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
              <input
                type="date"
                className="rounded-xl border border-ink-200 bg-transparent px-3 py-2 text-sm dark:border-ink-700"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={autoIndex}
                  onChange={(e) => setAutoIndex(e.target.checked)}
                />
                Auto-index after import (skips review)
              </label>
              <button
                disabled={busy || selectedIds.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                onClick={async () => {
                  setBusy(true);
                  try {
                    const result = await personalTelegramApi.startImport({
                      chatIds: selectedIds,
                      dateFrom: dateFrom || undefined,
                      dateTo: dateTo || undefined,
                      autoIndex,
                    });
                    setMessage(`Import job ${result.id} started.`);
                    await refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Import failed');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Upload size={16} /> Start import
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-xl border border-ink-100 p-3 text-sm dark:border-ink-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusPill value={job.status} />
                      <span className="font-medium">{job.kind}</span>
                      <span className="text-ink-500">
                        {job.processedItems}/{job.totalItems} · {job.progress}%
                      </span>
                    </div>
                    <div className="flex gap-2">
                      {(job.status === 'RUNNING' || job.status === 'QUEUED') && (
                        <button
                          className="inline-flex items-center gap-1 rounded-lg border px-2 py-1"
                          onClick={() => personalTelegramApi.pauseJob(job.id).then(refresh)}
                        >
                          <Pause size={14} /> Pause
                        </button>
                      )}
                      {job.status === 'PAUSED' && (
                        <button
                          className="inline-flex items-center gap-1 rounded-lg border px-2 py-1"
                          onClick={() => personalTelegramApi.resumeJob(job.id).then(refresh)}
                        >
                          <Play size={14} /> Resume
                        </button>
                      )}
                    </div>
                  </div>
                  {job.errorMessage && (
                    <div className="mt-2 text-red-600">{job.errorMessage}</div>
                  )}
                  {!!job.logs?.length && (
                    <pre className="mt-2 max-h-28 overflow-auto rounded-lg bg-ink-50 p-2 text-xs dark:bg-ink-950">
                      {job.logs.slice(-8).join('\n')}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* D. AI Auto-Reply (personal account) */}
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 dark:border-emerald-900 dark:bg-emerald-950/20">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">AI Auto-Reply (Personal Account)</h2>
              {account?.autoReplyEnabled ? (
                <StatusPill value="CONNECTED" />
              ) : (
                <StatusPill value="DISCONNECTED" />
              )}
            </div>
            <p className="mb-4 text-sm text-ink-600 dark:text-ink-300">
              Jab koi is personal number pe <strong>DM</strong> kare, AI knowledge base se jawab
              dega aur <strong>usi personal account se</strong> reply bhejega.
              <br />
              <strong>Private DMs only</strong> = saare personal chats (AI REPLY column ki zaroorat
              nahi). Groups/channels (<code>-100…</code>) is scope me skip hote hain. Render free
              tier soye to replies ruk sakte hain — service wake/live rakho.
            </p>
            <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
              <label className="flex items-center gap-2">
                Scope
                <select
                  className="rounded-lg border border-ink-200 bg-white px-2 py-1 dark:border-ink-700 dark:bg-ink-900"
                  id="auto-reply-scope"
                  defaultValue={account?.autoReplyScope || 'private'}
                >
                  <option value="private">Private DMs only</option>
                  <option value="selected">Only chats marked Auto-reply</option>
                  <option value="all_incoming">All incoming (except excluded)</option>
                </select>
              </label>
              <span className="text-ink-500">
                Status: {account?.autoReplyEnabled ? 'ON' : 'OFF'}
                {account?.liveSyncEnabled ? ' · listener running' : ''}
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const scopeEl = document.getElementById(
                      'auto-reply-scope'
                    ) as HTMLSelectElement | null;
                    const scope = (scopeEl?.value || 'private') as
                      | 'private'
                      | 'selected'
                      | 'all_incoming';
                    const result = await personalTelegramApi.setAutoReply({
                      enabled: true,
                      scope,
                    });
                    setMessage(result.message || 'AI auto-reply enabled.');
                    await refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Failed to enable auto-reply');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Turn ON AI auto-reply
              </button>
              <button
                className="rounded-xl border border-ink-200 px-4 py-2 text-sm dark:border-ink-700"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    const result = await personalTelegramApi.setAutoReply({ enabled: false });
                    setMessage(result.message || 'AI auto-reply disabled.');
                    await refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Failed to disable');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Turn OFF
              </button>
              <button
                className="rounded-xl border border-ink-200 px-4 py-2 text-sm dark:border-ink-700"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await personalTelegramApi.stopSync();
                    setMessage('Listener stopped (auto-reply + sync).');
                    await refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Stop failed');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Stop listener
              </button>
            </div>
          </section>

          {/* E. Knowledge Management */}
          <section className="rounded-2xl border border-ink-200 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Knowledge Management</h2>
              <button
                className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                disabled={selectedIds.length === 0 || busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await personalTelegramApi.indexChats(selectedIds);
                    setMessage('Selected chats approved and indexed into RAG.');
                    await refresh();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Index failed');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Approve & index selected
              </button>
            </div>
            <div className="overflow-auto rounded-xl border border-ink-100 dark:border-ink-800">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-ink-50 text-xs uppercase text-ink-500 dark:bg-ink-950">
                  <tr>
                    <th className="px-3 py-2">Chat</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Chunks</th>
                    <th className="px-3 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {knowledge.map((item) => (
                    <tr key={item.chatId} className="border-t border-ink-100 dark:border-ink-800">
                      <td className="px-3 py-2">{item.title}</td>
                      <td className="px-3 py-2">
                        <StatusPill value={item.indexStatus || item.documentStatus || 'PENDING'} />
                      </td>
                      <td className="px-3 py-2">{item.chunkCount || 0}</td>
                      <td className="px-3 py-2">
                        <button
                          className="inline-flex items-center gap-1 text-red-600"
                          onClick={async () => {
                            await personalTelegramApi.deleteKnowledge(item.chatId);
                            await refresh();
                          }}
                        >
                          <Trash2 size={14} /> Remove from KB
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!knowledge.length && (
                    <tr>
                      <td className="px-3 py-4 text-ink-500" colSpan={4}>
                        No indexed personal Telegram chats yet. Import, review/approve, then index.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
