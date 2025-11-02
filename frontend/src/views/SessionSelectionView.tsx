import type { SessionMeta } from '../types';
import { SessionList } from '../components/SessionList';

type Props = {
  sessions: SessionMeta[];
  loading: boolean;
  error: string | null;
  onSelect: (sessionId: string) => void;
  onCreate: () => void;
};

export function SessionSelectionView({ sessions, loading, error, onSelect, onCreate }: Props) {
  return (
    <div className="flex min-h-screen w-full flex-col bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-semibold text-neutral-900">BlockQuote Sessions</h1>
            <p className="text-sm text-neutral-500">
              Choose a previous analysis or create a new housing plan scenario.
            </p>
          </div>
          <button
            onClick={onCreate}
            className="rounded-md bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-200"
          >
            New Session
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-8">
        <div className="rounded-2xl border border-neutral-200 bg-white/95 shadow-sm backdrop-blur">
          <SessionList
            sessions={sessions}
            selectedSessionId={null}
            onSelect={onSelect}
            loading={loading}
            error={error}
          />
        </div>
      </main>
    </div>
  );
}
