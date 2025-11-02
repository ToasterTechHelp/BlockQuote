import { CreateSessionForm } from '../components/CreateSessionForm';

type Props = {
  loading: boolean;
  error: string | null;
  onSubmit: (data: {
    city: string;
    housing_plan: string;
    persona_count: number;
    census_tracts: string[];
    seed?: number | null;
  }) => void;
  onCancel: () => void;
};

export function CreateSessionView({ loading, error, onSubmit, onCancel }: Props) {
  return (
    <div className="flex min-h-screen flex-col bg-neutral-100">
      <header className="border-b border-neutral-200 bg-white shadow-sm">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-semibold text-neutral-800">New Scenario</h1>
            <p className="text-sm text-neutral-500">
              Outline the housing plan to generate representative personas.
            </p>
          </div>
          <button
            onClick={onCancel}
            className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-600 transition hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-primary-200"
          >
            Back to Sessions
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-8">
        <CreateSessionForm loading={loading} error={error} onSubmit={onSubmit} onCancel={onCancel} />
      </main>
    </div>
  );
}
