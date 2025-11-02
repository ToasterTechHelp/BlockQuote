import { useState } from 'react';

type Props = {
  open: boolean;
  onClose: () => void;
  onCreate: (data: { housing_plan: string; persona_count: number; seed?: number | null }) => Promise<void>;
  loading?: boolean;
  error?: string | null;
};

const DEFAULT_PLAN_HINT =
  'Summarize the housing plan here. Include home types, estimated rents, location, key amenities, and community investments.';

export function CreateSessionModal({ open, onClose, onCreate, loading, error }: Props) {
  const [housingPlan, setHousingPlan] = useState('');
  const [personaCount, setPersonaCount] = useState(25);
  const [seed, setSeed] = useState<number | ''>('');

  if (!open) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!housingPlan.trim()) return;
    await onCreate({
      housing_plan: housingPlan.trim(),
      persona_count: personaCount || 25,
      seed: seed === '' ? undefined : Number(seed),
    });
    setHousingPlan('');
    setPersonaCount(25);
    setSeed('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-8">
      <div className="relative w-full max-w-2xl rounded-xl bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Create New Session</h2>
            <p className="text-sm text-slate-500">
              Generate fresh personas and reactions for a housing plan.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary-400"
          >
            <span className="sr-only">Close</span>
            ×
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label htmlFor="city" className="block text-sm font-medium text-slate-700">
              City
            </label>
            <input
              id="city"
              value="Jacksonville"
              disabled
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-600"
            />
            <p className="mt-1 text-xs text-slate-400">
              Only Jacksonville is available for now.
            </p>
          </div>

          <div>
            <label htmlFor="housing-plan" className="block text-sm font-medium text-slate-700">
              Housing Plan
            </label>
            <textarea
              id="housing-plan"
              value={housingPlan}
              onChange={(event) => setHousingPlan(event.target.value)}
              placeholder={DEFAULT_PLAN_HINT}
              required
              rows={6}
              className="mt-1 w-full resize-vertical rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-200"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="persona-count" className="block text-sm font-medium text-slate-700">
                Persona Count
              </label>
              <input
                id="persona-count"
                type="number"
                min={5}
                max={100}
                value={personaCount}
                onChange={(event) => setPersonaCount(Number(event.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-200"
              />
              <p className="mt-1 text-xs text-slate-400">
                Defaults to 25 personas if left unchanged.
              </p>
            </div>

            <div>
              <label htmlFor="seed" className="block text-sm font-medium text-slate-700">
                Seed (optional)
              </label>
              <input
                id="seed"
                type="number"
                value={seed}
                onChange={(event) => setSeed(event.target.value === '' ? '' : Number(event.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-200"
              />
              <p className="mt-1 text-xs text-slate-400">
                Use a seed to reproduce persona outputs.
              </p>
            </div>
          </div>

          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-600">
              {error}
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-primary-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-md bg-primary-500 px-4 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Creating…' : 'Create Session'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
