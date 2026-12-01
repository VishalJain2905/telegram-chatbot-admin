import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './contexts/AuthContext';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/LoginPage';
import OverviewPage from './pages/OverviewPage';
import KnowledgePage from './pages/KnowledgePage';
import ChatsPage from './pages/ChatsPage';
import AIConfigPage from './pages/AIConfigPage';
import AnalyticsPage from './pages/AnalyticsPage';
import PlaygroundPage from './pages/PlaygroundPage';
import PersonalTelegramPage from './pages/PersonalTelegramPage';

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-ink-500">
        Loading…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <Protected>
            <DashboardLayout />
          </Protected>
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="knowledge" element={<KnowledgePage />} />
        <Route path="chats" element={<ChatsPage />} />
        <Route path="ai" element={<AIConfigPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="playground" element={<PlaygroundPage />} />
        <Route path="personal-telegram" element={<PersonalTelegramPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
