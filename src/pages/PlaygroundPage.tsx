import { FormEvent, useState } from 'react';
import { aiApi, PlaygroundResult } from '../services/api';

export default function PlaygroundPage() {
  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const [result, setResult] = useState<PlaygroundResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError('');
    try {
      const response = await aiApi.playground(question, history);
      setResult(response);
      setHistory((prev) => [
        ...prev,
        { role: 'user', content: question },
        { role: 'assistant', content: response.answer },
      ]);
      setQuestion('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Playground request failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold dark:text-white">Testing Playground</h1>
        <p className="text-ink-500">Ask questions and inspect retrieved sources before publishing updates</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="card flex min-h-[520px] flex-col p-5">
          <div className="mb-4 flex-1 space-y-3 overflow-y-auto">
            {history.length === 0 && (
              <div className="text-sm text-ink-500">Ask a question to test RAG responses.</div>
            )}
            {history.map((m, idx) => (
              <div
                key={`${m.role}-${idx}`}
                className={`rounded-xl px-3 py-2 text-sm ${
                  m.role === 'user'
                    ? 'bg-ink-100 dark:bg-ink-800'
                    : 'bg-brand-50 dark:bg-brand-950/40'
                }`}
              >
                <div className="mb-1 text-xs font-semibold uppercase text-ink-500">{m.role}</div>
                <div className="whitespace-pre-wrap dark:text-ink-100">{m.content}</div>
              </div>
            ))}
          </div>

          <form className="flex gap-2" onSubmit={onSubmit}>
            <input
              className="input"
              placeholder="Ask a test question…"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <button className="btn-primary" disabled={loading}>
              {loading ? 'Thinking…' : 'Ask'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setHistory([]);
                setResult(null);
              }}
            >
              Reset
            </button>
          </form>
          {error && <div className="mt-3 text-sm text-red-600">{error}</div>}
        </div>

        <div className="card space-y-4 p-5">
          <h2 className="text-lg font-semibold dark:text-white">Retrieval details</h2>
          {!result && <div className="text-sm text-ink-500">Results will appear here</div>}
          {result && (
            <>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-ink-50 p-3 dark:bg-ink-800">
                  <div className="text-ink-500">Latency</div>
                  <div className="font-semibold dark:text-white">{result.latencyMs} ms</div>
                </div>
                <div className="rounded-xl bg-ink-50 p-3 dark:bg-ink-800">
                  <div className="text-ink-500">Tokens</div>
                  <div className="font-semibold dark:text-white">
                    {result.promptTokens + result.completionTokens}
                  </div>
                </div>
                <div className="rounded-xl bg-ink-50 p-3 dark:bg-ink-800">
                  <div className="text-ink-500">Model</div>
                  <div className="font-semibold dark:text-white">{result.model}</div>
                </div>
                <div className="rounded-xl bg-ink-50 p-3 dark:bg-ink-800">
                  <div className="text-ink-500">Answered</div>
                  <div className="font-semibold dark:text-white">
                    {result.isUnanswered ? 'No' : 'Yes'}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="font-medium dark:text-white">Sources</h3>
                {result.sources.length === 0 && (
                  <div className="text-sm text-ink-500">No sources retrieved</div>
                )}
                {result.sources.map((source, idx) => (
                  <div
                    key={`${source.fileName}-${idx}`}
                    className="rounded-xl border border-ink-200 p-3 text-sm dark:border-ink-700"
                  >
                    <div className="font-medium dark:text-white">
                      {source.fileName}{' '}
                      <span className="text-xs text-ink-500">
                        ({source.score.toFixed(2)} · {source.sourceType})
                      </span>
                    </div>
                    <div className="mt-1 text-ink-600 dark:text-ink-300">{source.excerpt}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
