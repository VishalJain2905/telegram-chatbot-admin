import { FormEvent, useEffect, useState } from 'react';
import { RefreshCw, Trash2, Upload } from 'lucide-react';
import {
  DatabaseConnection,
  IngestionJob,
  KnowledgeDocument,
  WebsiteSource,
  knowledgeApi,
} from '../services/api';

function StatusBadge({ status }: { status: string }) {
  const color =
    status === 'COMPLETED'
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
      : status === 'FAILED'
        ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300';
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>{status}</span>;
}

export default function KnowledgePage() {
  const [docs, setDocs] = useState<KnowledgeDocument[]>([]);
  const [jobs, setJobs] = useState<IngestionJob[]>([]);
  const [websites, setWebsites] = useState<WebsiteSource[]>([]);
  const [databases, setDatabases] = useState<DatabaseConnection[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('general');
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [dbForm, setDbForm] = useState({
    name: '',
    type: 'POSTGRESQL',
    host: 'localhost',
    port: '5432',
    database: '',
    username: '',
    password: '',
    connectionUri: '',
    selectedTables: '',
  });

  async function refresh() {
    const [d, j, w, db] = await Promise.all([
      knowledgeApi.documents({ search }),
      knowledgeApi.jobs(),
      knowledgeApi.websites(),
      knowledgeApi.databases(),
    ]);
    setDocs(d.items);
    setJobs(j.items);
    setWebsites(w.items);
    setDatabases(db.items);
  }

  useEffect(() => {
    refresh().catch((err) => setError(err.message));
  }, []);

  async function onUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fileInput = form.elements.namedItem('file') as HTMLInputElement;
    const file = fileInput.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      await knowledgeApi.upload(file, category, 'DOCUMENT');
      setMessage(`Uploaded ${file.name}. Indexing queued.`);
      form.reset();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function onChatImport(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fileInput = form.elements.namedItem('chatFile') as HTMLInputElement;
    const file = fileInput.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await knowledgeApi.upload(file, 'chat-history', 'CHAT_HISTORY');
      setMessage('Chat history import queued.');
      form.reset();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setUploading(false);
    }
  }

  async function addWebsite(e: FormEvent) {
    e.preventDefault();
    try {
      await knowledgeApi.addWebsite({ url: websiteUrl, maxPages: 30, crawlDepth: 2 });
      setWebsiteUrl('');
      setMessage('Website crawl queued.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add website');
    }
  }

  async function addDatabase(e: FormEvent) {
    e.preventDefault();
    try {
      await knowledgeApi.addDatabase({
        name: dbForm.name,
        type: dbForm.type,
        host: dbForm.host || undefined,
        port: dbForm.port ? Number(dbForm.port) : undefined,
        database: dbForm.database || undefined,
        username: dbForm.username || undefined,
        password: dbForm.password || undefined,
        connectionUri: dbForm.connectionUri || undefined,
        selectedTables: dbForm.selectedTables
          ? dbForm.selectedTables.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
      });
      setMessage('Database sync queued.');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add database');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold dark:text-white">Knowledge</h1>
        <p className="text-ink-500">Upload documents, import chats, crawl sites, and sync databases</p>
      </div>

      {message && (
        <div className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800 dark:bg-brand-950/40 dark:text-brand-200">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        <form className="card space-y-4 p-5" onSubmit={onUpload}>
          <h2 className="text-lg font-semibold dark:text-white">Upload documents</h2>
          <div>
            <label className="label">Category</label>
            <input className="input" value={category} onChange={(e) => setCategory(e.target.value)} />
          </div>
          <div>
            <label className="label">File (PDF, DOCX, TXT, MD, CSV, XLSX)</label>
            <input className="input" type="file" name="file" required />
          </div>
          <button className="btn-primary" disabled={uploading}>
            <Upload size={16} /> {uploading ? 'Uploading…' : 'Upload & index'}
          </button>
        </form>

        <form className="card space-y-4 p-5" onSubmit={onChatImport}>
          <h2 className="text-lg font-semibold dark:text-white">Import chat history</h2>
          <p className="text-sm text-ink-500">
            Telegram / WhatsApp exports, support transcripts, or Q&A JSON/TXT files
          </p>
          <input className="input" type="file" name="chatFile" required />
          <button className="btn-primary" disabled={uploading}>
            Import chat history
          </button>
        </form>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <form className="card space-y-4 p-5" onSubmit={addWebsite}>
          <h2 className="text-lg font-semibold dark:text-white">Website sync</h2>
          <input
            className="input"
            placeholder="https://example.com/docs"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            required
          />
          <button className="btn-primary">Add & crawl</button>
          <div className="space-y-2">
            {websites.map((w) => (
              <div key={w.id} className="flex items-center justify-between rounded-xl border border-ink-200 p-3 dark:border-ink-700">
                <div>
                  <div className="font-medium dark:text-white">{w.name || w.url}</div>
                  <div className="text-xs text-ink-500">
                    {w.pageCount} pages · <StatusBadge status={w.lastSyncStatus} />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="button" className="btn-secondary" onClick={() => knowledgeApi.syncWebsite(w.id).then(refresh)}>
                    <RefreshCw size={14} />
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => knowledgeApi.deleteWebsite(w.id).then(refresh)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </form>

        <form className="card space-y-3 p-5" onSubmit={addDatabase}>
          <h2 className="text-lg font-semibold dark:text-white">Database connector</h2>
          <input className="input" placeholder="Connection name" value={dbForm.name} onChange={(e) => setDbForm({ ...dbForm, name: e.target.value })} required />
          <select className="input" value={dbForm.type} onChange={(e) => setDbForm({ ...dbForm, type: e.target.value })}>
            <option value="POSTGRESQL">External PostgreSQL</option>
            <option value="MYSQL">External MySQL</option>
          </select>
          <input className="input" placeholder="Host" value={dbForm.host} onChange={(e) => setDbForm({ ...dbForm, host: e.target.value })} />
          <input className="input" placeholder="Port" value={dbForm.port} onChange={(e) => setDbForm({ ...dbForm, port: e.target.value })} />
          <input className="input" placeholder="Database" value={dbForm.database} onChange={(e) => setDbForm({ ...dbForm, database: e.target.value })} />
          <input className="input" placeholder="Username" value={dbForm.username} onChange={(e) => setDbForm({ ...dbForm, username: e.target.value })} />
          <input className="input" type="password" placeholder="Password" value={dbForm.password} onChange={(e) => setDbForm({ ...dbForm, password: e.target.value })} />
          <input className="input" placeholder="Or Postgres connection URI" value={dbForm.connectionUri} onChange={(e) => setDbForm({ ...dbForm, connectionUri: e.target.value })} />
          <input className="input" placeholder="Tables (comma-separated)" value={dbForm.selectedTables} onChange={(e) => setDbForm({ ...dbForm, selectedTables: e.target.value })} />
          <button className="btn-primary">Connect & sync (read-only)</button>
          <div className="space-y-2 pt-2">
            {databases.map((db) => (
              <div key={db.id} className="flex items-center justify-between rounded-xl border border-ink-200 p-3 dark:border-ink-700">
                <div>
                  <div className="font-medium dark:text-white">{db.name}</div>
                  <div className="text-xs text-ink-500">{db.type} · <StatusBadge status={db.lastSyncStatus} /></div>
                </div>
                <div className="flex gap-2">
                  <button type="button" className="btn-secondary" onClick={() => knowledgeApi.syncDatabase(db.id).then(refresh)}>
                    <RefreshCw size={14} />
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => knowledgeApi.deleteDatabase(db.id).then(refresh)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </form>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 p-4 dark:border-ink-700">
          <h2 className="text-lg font-semibold dark:text-white">Indexed documents</h2>
          <div className="flex gap-2">
            <input
              className="input max-w-xs"
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="btn-secondary" onClick={() => refresh()}>
              Search
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-ink-50 text-left dark:bg-ink-900">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Chunks</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {docs.map((doc) => (
                <tr key={doc.id} className="border-t border-ink-100 dark:border-ink-800">
                  <td className="px-4 py-3 dark:text-white">{doc.originalName}</td>
                  <td className="px-4 py-3">{doc.sourceType}</td>
                  <td className="px-4 py-3"><StatusBadge status={doc.status} /></td>
                  <td className="px-4 py-3">{doc.chunkCount}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button className="btn-secondary" onClick={() => knowledgeApi.reindex(doc.id).then(refresh)}>
                        <RefreshCw size={14} />
                      </button>
                      <button className="btn-secondary" onClick={() => knowledgeApi.remove(doc.id).then(refresh)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="mb-3 text-lg font-semibold dark:text-white">Recent ingestion jobs</h2>
        <div className="space-y-2">
          {jobs.slice(0, 10).map((job) => (
            <div key={job.id} className="flex items-center justify-between rounded-xl border border-ink-200 px-3 py-2 dark:border-ink-700">
              <div className="text-sm">
                <span className="font-medium dark:text-white">{job.type}</span>
                <span className="text-ink-500">
                  {' '}
                  · {job.document?.originalName || job.website?.url || job.dbConn?.name || job.id}
                </span>
              </div>
              <StatusBadge status={job.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
