import { FormEvent, useEffect, useState } from 'react';
import { aiApi, AIConfig } from '../services/api';

const defaults: AIConfig = {
  name: 'default',
  model: 'gpt-4o-mini',
  systemInstructions: '',
  responseStyle: 'professional',
  temperature: 0.3,
  maxTokens: 2048,
  retrievalTopK: 6,
  retrievalThreshold: 0.35,
  fallbackResponse:
    "I don't have enough information in our knowledge base to answer that accurately. Please contact support for more help.",
  language: 'en',
  includeSources: true,
  maxContextTokens: 6000,
  isActive: true,
};

export default function AIConfigPage() {
  const [form, setForm] = useState<AIConfig>(defaults);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    aiApi
      .active()
      .then((config) => {
        if (config) setForm({ ...defaults, ...config });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const saved = await aiApi.save(form);
      setForm({ ...defaults, ...saved });
      setMessage('AI configuration saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  }

  if (loading) return <div className="text-ink-500">Loading configuration…</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold dark:text-white">AI Configuration</h1>
        <p className="text-ink-500">Model, instructions, retrieval, and fallback behavior</p>
      </div>

      {message && (
        <div className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800 dark:bg-brand-950/40 dark:text-brand-200">
          {message}
        </div>
      )}
      {error && <div className="text-red-600">{error}</div>}

      <form className="card grid gap-4 p-5 md:grid-cols-2" onSubmit={onSubmit}>
        <div>
          <label className="label">Model</label>
          <select
            className="input"
            value={form.model}
            onChange={(e) => setForm({ ...form, model: e.target.value })}
          >
            <option value="gpt-4o-mini">gpt-4o-mini</option>
            <option value="gpt-4o">gpt-4o</option>
            <option value="gpt-4.1-mini">gpt-4.1-mini</option>
            <option value="gpt-4.1">gpt-4.1</option>
          </select>
        </div>
        <div>
          <label className="label">Response style</label>
          <input
            className="input"
            value={form.responseStyle}
            onChange={(e) => setForm({ ...form, responseStyle: e.target.value })}
          />
        </div>
        <div className="md:col-span-2">
          <label className="label">System instructions</label>
          <textarea
            className="input min-h-40"
            value={form.systemInstructions}
            onChange={(e) => setForm({ ...form, systemInstructions: e.target.value })}
            required
          />
        </div>
        <div>
          <label className="label">Temperature ({form.temperature})</label>
          <input
            className="input"
            type="range"
            min={0}
            max={2}
            step={0.1}
            value={form.temperature}
            onChange={(e) => setForm({ ...form, temperature: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="label">Max tokens</label>
          <input
            className="input"
            type="number"
            value={form.maxTokens}
            onChange={(e) => setForm({ ...form, maxTokens: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="label">Retrieval top K</label>
          <input
            className="input"
            type="number"
            value={form.retrievalTopK}
            onChange={(e) => setForm({ ...form, retrievalTopK: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="label">Relevance threshold</label>
          <input
            className="input"
            type="number"
            step="0.01"
            value={form.retrievalThreshold}
            onChange={(e) => setForm({ ...form, retrievalThreshold: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="label">Language</label>
          <input
            className="input"
            value={form.language}
            onChange={(e) => setForm({ ...form, language: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Max context tokens</label>
          <input
            className="input"
            type="number"
            value={form.maxContextTokens}
            onChange={(e) => setForm({ ...form, maxContextTokens: Number(e.target.value) })}
          />
        </div>
        <div className="md:col-span-2">
          <label className="label">Fallback response</label>
          <textarea
            className="input min-h-24"
            value={form.fallbackResponse}
            onChange={(e) => setForm({ ...form, fallbackResponse: e.target.value })}
          />
        </div>
        <label className="flex items-center gap-2 text-sm dark:text-ink-200">
          <input
            type="checkbox"
            checked={form.includeSources}
            onChange={(e) => setForm({ ...form, includeSources: e.target.checked })}
          />
          Include source references in answers
        </label>
        <div className="md:col-span-2">
          <button className="btn-primary">Save configuration</button>
        </div>
      </form>
    </div>
  );
}
