import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsApi, FaqStat, UsageDay } from '../services/api';

export default function AnalyticsPage() {
  const [usage, setUsage] = useState<UsageDay[]>([]);
  const [faqs, setFaqs] = useState<FaqStat[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([analyticsApi.usage(), analyticsApi.faqs()])
      .then(([u, f]) => {
        setUsage(u.items);
        setFaqs(f.items);
      })
      .catch((err) => setError(err.message));
  }, []);

  const chart = usage.map((d) => ({
    date: new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    messages: d.messageCount,
    users: d.activeUsers,
    latency: Math.round(d.avgLatencyMs),
    cost: Number(d.estimatedCostUsd.toFixed(4)),
    tokens: d.promptTokens + d.completionTokens,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold dark:text-white">Analytics</h1>
        <p className="text-ink-500">Usage trends, latency, costs, and frequent questions</p>
      </div>

      {error && <div className="text-red-600">{error}</div>}

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-4 text-lg font-semibold dark:text-white">Daily active users</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="users" stroke="#348f7a" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-lg font-semibold dark:text-white">Token usage & cost</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="tokens" fill="#4eab94" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-lg font-semibold dark:text-white">Avg response latency (ms)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="latency" stroke="#515e76" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-lg font-semibold dark:text-white">Frequently asked questions</h2>
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {faqs.map((faq) => (
              <div
                key={faq.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-ink-200 px-3 py-2 dark:border-ink-700"
              >
                <div className="text-sm dark:text-ink-100">{faq.question}</div>
                <div className="rounded-full bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-800 dark:bg-brand-950/40 dark:text-brand-200">
                  {faq.count}
                </div>
              </div>
            ))}
            {faqs.length === 0 && <div className="text-sm text-ink-500">No FAQ data yet</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
