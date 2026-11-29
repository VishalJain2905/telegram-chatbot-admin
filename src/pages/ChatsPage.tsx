import { useEffect, useState } from 'react';
import { chatsApi, Conversation, ConversationDetail, Message, TelegramUser } from '../services/api';

export default function ChatsPage() {
  const [users, setUsers] = useState<TelegramUser[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [unanswered, setUnanswered] = useState<Message[]>([]);
  const [selected, setSelected] = useState<ConversationDetail | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const [u, c, ua] = await Promise.all([
      chatsApi.users(search || undefined),
      chatsApi.conversations(),
      chatsApi.unanswered(),
    ]);
    setUsers(u.items);
    setConversations(c.items);
    setUnanswered(ua.items);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function openConversation(id: string) {
    const detail = await chatsApi.conversation(id);
    setSelected(detail);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold dark:text-white">Chats</h1>
        <p className="text-ink-500">Monitor Telegram conversations and unanswered questions</p>
      </div>

      {error && <div className="text-red-600">{error}</div>}

      <div className="grid gap-4 xl:grid-cols-[280px_1fr_320px]">
        <div className="card p-4">
          <div className="mb-3 flex gap-2">
            <input
              className="input"
              placeholder="Search users"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="btn-secondary" onClick={() => load()}>
              Go
            </button>
          </div>
          <div className="max-h-[70vh] space-y-2 overflow-y-auto">
            {users.map((user) => (
              <div key={user.id} className="rounded-xl border border-ink-200 p-3 dark:border-ink-700">
                <div className="font-medium dark:text-white">
                  {user.firstName || user.username || user.telegramId}
                </div>
                <div className="text-xs text-ink-500">
                  @{user.username || 'n/a'} · {user._count?.conversations || 0} chats
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-4">
          <h2 className="mb-3 text-lg font-semibold dark:text-white">Conversations</h2>
          <div className="mb-4 max-h-56 space-y-2 overflow-y-auto">
            {conversations.map((c) => (
              <button
                key={c.id}
                className="block w-full rounded-xl border border-ink-200 p-3 text-left hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800"
                onClick={() => openConversation(c.id)}
              >
                <div className="font-medium dark:text-white">
                  {c.telegramUser.firstName || c.telegramUser.username || c.telegramUser.telegramId}
                </div>
                <div className="truncate text-xs text-ink-500">
                  {c.messages[0]?.content || 'No messages'}
                </div>
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-ink-200 p-4 dark:border-ink-700">
            <h3 className="mb-3 font-semibold dark:text-white">Message history</h3>
            {!selected && <div className="text-sm text-ink-500">Select a conversation</div>}
            {selected && (
              <div className="max-h-[45vh] space-y-3 overflow-y-auto">
                {selected.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl px-3 py-2 text-sm ${
                      m.role === 'USER'
                        ? 'bg-ink-100 dark:bg-ink-800'
                        : 'bg-brand-50 dark:bg-brand-950/40'
                    }`}
                  >
                    <div className="mb-1 text-xs font-semibold uppercase text-ink-500">{m.role}</div>
                    <div className="whitespace-pre-wrap dark:text-ink-100">{m.content}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card p-4">
          <h2 className="mb-3 text-lg font-semibold dark:text-white">Unanswered</h2>
          <div className="space-y-2">
            {unanswered.map((m) => (
              <div key={m.id} className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm dark:border-amber-900 dark:bg-amber-950/30">
                <div className="line-clamp-4 dark:text-ink-100">{m.content}</div>
                <button
                  className="btn-secondary mt-2"
                  onClick={() =>
                    chatsApi.feedback({
                      messageId: m.id,
                      conversationId: m.conversation?.id,
                      comment: 'Reviewed unanswered question',
                      isHelpful: false,
                    })
                  }
                >
                  Mark reviewed
                </button>
              </div>
            ))}
            {unanswered.length === 0 && (
              <div className="text-sm text-ink-500">No unanswered questions flagged</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
