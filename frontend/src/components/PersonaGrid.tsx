import type { Persona, PersonaResponse } from '../types';
import { formatCurrency } from '../api/client';

type Props = {
  personas: Persona[];
  responses: Record<string, PersonaResponse | undefined>;
  selectedPersonaId: string | null;
  onSelectPersona: (personaId: string) => void;
};

const decisionStyles: Record<string, string> = {
  move: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  stay: 'text-rose-600 bg-rose-50 border-rose-100',
};

export function PersonaGrid({
  personas,
  responses,
  selectedPersonaId,
  onSelectPersona,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {personas.map((persona) => {
        const response = responses[persona.persona_id];
        const isSelected = persona.persona_id === selectedPersonaId;
        return (
          <button
            key={persona.persona_id}
            onClick={() => onSelectPersona(persona.persona_id)}
            className={`flex h-full flex-col rounded-xl border p-4 text-left shadow-sm transition ${
              isSelected
                ? 'border-primary-400 ring-2 ring-primary-200'
                : 'border-slate-200 hover:border-primary-200'
            } bg-white`}
          >
            <header className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-800">{persona.name}</h3>
                <p className="text-sm text-slate-500">
                  {persona.age} · {persona.race} · {persona.gender}
                </p>
              </div>
              {response ? (
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${
                    decisionStyles[response.decision]
                  }`}
                >
                  {response.decision === 'move' ? 'Move' : 'Stay'}
                </span>
              ) : null}
            </header>
            <p className="text-sm text-slate-600">
              <span className="font-medium">Occupation:</span> {persona.occupation}
            </p>
            <p className="text-sm text-slate-600">
              <span className="font-medium">Household:</span> {persona.household_composition}
            </p>
            <p className="text-sm text-slate-600">
              <span className="font-medium">Income:</span> {formatCurrency(persona.household_income)} ·{' '}
              <span className="font-medium">Housing cost:</span> {formatCurrency(persona.housing_costs)}
            </p>
            {response ? (
              <p className="mt-3 max-h-20 overflow-hidden text-ellipsis text-sm text-slate-500">
                {response.rationale}
              </p>
            ) : null}
            <div className="mt-auto pt-4">
              <div className="flex flex-wrap gap-1">
                {persona.primary_concerns.slice(0, 3).map((concern) => (
                  <span
                    key={concern}
                    className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500"
                  >
                    {concern}
                  </span>
                ))}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
