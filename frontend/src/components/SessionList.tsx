import type { SessionMeta } from '../types';
import { formatDate } from '../api/client';

type Props = {
  sessions: SessionMeta[];
  selectedSessionId: string | null;
  onSelect: (sessionId: string) => void;
  onCreateNew?: () => void;
  loading?: boolean;
  error?: string | null;
};

export function SessionList({
  sessions,
  selectedSessionId,
  onSelect,
  onCreateNew,
  loading,
  error,
}: Props) {
  return (
    <aside className="flex h-full w-72 flex-col border-r border-slate-200 bg-white">
      <div className="flex items-center justify-between px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide">
            Sessions
          </h2>
          <p className="text-xs text-slate-400">Recent persona analyses</p>
        </div>
        {onCreateNew ? (
          <button
            onClick={onCreateNew}
            className="rounded-md bg-primary-500 px-2.5 py-1 text-xs font-semibold text-white shadow-sm hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-400"
          >
            New
          </button>
        ) : null}
      </div>
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="px-4 py-6 text-sm text-slate-500">Loading sessions…</div>
        ) : error ? (
          <div className="px-4 py-6 text-sm text-rose-600">
            {error}
            <br />
            <span className="text-slate-400">Refresh to try again.</span>
          </div>
        ) : sessions.length === 0 ? (
          <div className="px-4 py-6 text-sm text-slate-500">
            No sessions yet. Generate one to get started.
          </div>
        ) : (
          <ul className="space-y-1 px-2 pb-4">
            {sessions.map((session) => {
              const isActive = session.session_id === selectedSessionId;
              return (
                <li key={session.session_id}>
                  <button
                    onClick={() => onSelect(session.session_id)}
                    className={`w-full rounded-md px-3 py-2 text-left transition-colors ${
                      isActive
                        ? 'bg-primary-50 text-primary-700 border border-primary-200'
                        : 'hover:bg-slate-100 text-slate-600 border border-transparent'
                    }`}
                  >
                    <p className="text-sm font-semibold truncate">{session.city}</p>
                    <p className="text-xs text-slate-400">
                      {session.persona_count} personas · {formatDate(session.created_at)}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
