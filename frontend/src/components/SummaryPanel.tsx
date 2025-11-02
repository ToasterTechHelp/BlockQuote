import type { ScenarioSummary, PersonaResponse } from '../types';

type Props = {
  summary: ScenarioSummary | null;
  responses: PersonaResponse[];
};

export function SummaryPanel({ summary, responses }: Props) {
  const moveCount = responses.filter((r) => r.decision === 'move').length;
  const stayCount = responses.length - moveCount;

  return (
    <section className="space-y-4 rounded-xl border border-neutral-200 bg-white/95 backdrop-blur p-6 shadow-sm">
      <header className="flex flex-wrap items-center gap-2">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900">Scenario Summary</h2>
          <p className="text-sm text-neutral-500">
            {responses.length} persona reactions / {moveCount} move / {stayCount} stay
          </p>
        </div>
      </header>

      {summary ? (
        <div className="space-y-4 text-sm text-neutral-600">
          {summary.narrative ? (
            <p className="rounded-lg bg-neutral-50 p-4 text-neutral-700">{summary.narrative}</p>
          ) : null}

          {summary.positives.length > 0 ? (
            <div>
              <h3 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">
                Positives
              </h3>
              <ul className="mt-2 space-y-1 text-sm text-emerald-600">
                {summary.positives.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {summary.negatives.length > 0 ? (
            <div>
              <h3 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">
                Risks
              </h3>
              <ul className="mt-2 space-y-1 text-sm text-rose-600">
                {summary.negatives.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-rose-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {summary.recommendations.length > 0 ? (
            <div>
              <h3 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">
                Follow-ups
              </h3>
              <ul className="mt-2 space-y-1 text-sm text-neutral-600">
                {summary.recommendations.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary-500" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-neutral-500">No summary generated yet for this session.</p>
      )}
    </section>
  );
}
