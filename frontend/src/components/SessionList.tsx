import type { SessionMeta } from '../types';
import { formatDate } from '../api/client';

type Props = {
  sessions: SessionMeta[];
  selectedSessionId: string | null;
  onSelect: (sessionId: string) => void;
  loading?: boolean;
  error?: string | null;
};

export function SessionList({
  sessions,
  selectedSessionId,
  onSelect,
  loading,
  error,
}: Props) {
  if (loading) {
    return <div className="px-4 py-6 text-sm text-neutral-500">Loading sessions...</div>;
  }

  if (error) {
    return (
      <div className="px-4 py-6 text-sm text-rose-600">
        {error}
        <br />
        <span className="text-neutral-400">Refresh to try again.</span>
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="px-4 py-6 text-sm text-neutral-500">
        No sessions yet. Generate one to get started.
      </div>
    );
  }

  return (
    <ul className="divide-y divide-neutral-100">
      {sessions.map((session) => {
        const isActive = session.session_id === selectedSessionId;
        return (
          <li key={session.session_id}>
            <button
              onClick={() => onSelect(session.session_id)}
              className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition ${
                isActive
                  ? 'bg-primary-50 text-primary-700'
                  : 'hover:bg-neutral-100 text-neutral-600'
              }`}
            >
              <span className="text-sm font-semibold">{session.city}</span>
              <span className="text-xs text-neutral-400">
                {session.persona_count} personas / {formatDate(session.created_at)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
