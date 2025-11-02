import { useState } from 'react';

type FormData = {
  city: string;
  housing_plan: string;
  persona_count: number;
  census_tracts: string[];
  seed?: number | null;
};

type Props = {
  loading?: boolean;
  error?: string | null;
  onSubmit: (data: FormData) => void;
  onCancel: () => void;
};

const CITY_OPTIONS = ['Jacksonville'];

export function CreateSessionForm({ loading, error, onSubmit, onCancel }: Props) {
  const [city, setCity] = useState(CITY_OPTIONS[0]);
  const [housingPlan, setHousingPlan] = useState('');
  const [personaCount, setPersonaCount] = useState(25);
  const [censusTracts, setCensusTracts] = useState('');
  const [seed, setSeed] = useState<string>('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!housingPlan.trim()) return;

    const tracts = censusTracts
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);

    onSubmit({
      city,
      housing_plan: housingPlan.trim(),
      persona_count: personaCount || 25,
      census_tracts: tracts,
      seed: seed === '' ? undefined : Number(seed),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-4xl flex-col gap-6 rounded-2xl border border-neutral-200 bg-white p-8 shadow-xl"
    >
      <header>
        <h2 className="text-2xl font-semibold text-neutral-800">Create New Scenario</h2>
        <p className="mt-2 text-sm text-neutral-500">
          Provide a housing plan and optional targeting details. We'll generate personas to match.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="city" className="text-sm font-medium text-neutral-700">
            City
          </label>
          <select
            id="city"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
          >
            {CITY_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <p className="text-xs text-neutral-400">
            Additional cities will be available as data sources expand.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="persona-count" className="text-sm font-medium text-neutral-700">
            Persona Count
          </label>
          <input
            id="persona-count"
            type="number"
            min={5}
            max={100}
            value={personaCount}
            onChange={(event) => setPersonaCount(Number(event.target.value))}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
          />
          <p className="text-xs text-neutral-400">Default is 25 personas.</p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="housing-plan" className="text-sm font-medium text-neutral-700">
          Housing Plan
        </label>
        <textarea
          id="housing-plan"
          value={housingPlan}
          onChange={(event) => setHousingPlan(event.target.value)}
          placeholder="Summarize the proposal: home types, location, rent ranges, amenities, community benefits, etc."
          rows={8}
          required
          className="rounded-lg border border-neutral-300 px-3 py-3 text-sm text-neutral-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
        />
        <p className="text-xs text-neutral-400">
          Richer plans yield more tailored personas and reactions.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="census-tracts" className="text-sm font-medium text-neutral-700">
            Census Tracts (optional)
          </label>
          <textarea
            id="census-tracts"
            value={censusTracts}
            onChange={(event) => setCensusTracts(event.target.value)}
            placeholder="e.g. 12031000100, 12031000200"
            rows={3}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
          />
          <p className="text-xs text-neutral-400">
            Leave blank to auto-detect tracts based on plan location.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="seed" className="text-sm font-medium text-neutral-700">
            Seed (optional)
          </label>
          <input
            id="seed"
            type="number"
            value={seed}
            onChange={(event) => setSeed(event.target.value)}
            className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
          />
          <p className="text-xs text-neutral-400">Use a seed to reproduce persona selection.</p>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-600">
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-600 transition hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-primary-200"
        >
          Back
        </button>
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-primary-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Generating...' : 'Generate Personas'}
        </button>
      </div>
    </form>
  );
}
