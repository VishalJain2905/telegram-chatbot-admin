import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Database,
  MessageSquare,
  Users,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsApi, OverviewStats } from '../services/api';

function StatCard({
  label,
  value,
  icon: Icon,
  hint,
}: {
  label: string;
  value: string | number;
  icon: typeof Users;
  hint?: string;
}) {
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="text-sm text-ink-500">{label}</div>
        <div className="rounded-xl bg-brand-50 p-2 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200">
          <Icon size={18} />
        </div>
      </div>
      <div className="font-display text-3xl font-semibold dark:text-white">{value}</div>
      {hint && <div className="mt-1 text-xs text-ink-500">{hint}</div>}
    </div>
  );
}

export default function OverviewPage() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi
      .overview()
      .then(setStats)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-ink-500">Loading overview…</div>;
  if (error) return <div className="text-red-600">{error}</div>;
  if (!stats) return null;

  const chartData = stats.daily.map((d) => ({
    date: new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    messages: d.messageCount,
    users: d.activeUsers,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold dark:text-white">Overview</h1>
        <p className="text-ink-500">Live snapshot of bot usage and knowledge health</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Telegram users" value={stats.totalUsers} icon={Users} />
        <StatCard label="Conversations" value={stats.totalConversations} icon={MessageSquare} />
        <StatCard label="Messages" value={stats.totalMessages} icon={Zap} />
        <StatCard
          label="Knowledge base"
          value={stats.knowledgeDocs}
          icon={Database}
          hint={`${stats.knowledgeChunks} vector chunks`}
        />
        <StatCard
          label="AI requests"
          value={stats.aiUsage.aiRequestCount}
          icon={Zap}
          hint={`~$${stats.aiUsage.estimatedCostUsd.toFixed(4)} estimated`}
        />
        <StatCard label="Failed ingestions" value={stats.failedJobs} icon={AlertTriangle} />
      </div>

      <div className="card p-5">
        <h2 className="mb-4 text-lg font-semibold dark:text-white">Message volume</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="msg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#348f7a" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#348f7a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Area type="monotone" dataKey="messages" stroke="#348f7a" fill="url(#msg)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
