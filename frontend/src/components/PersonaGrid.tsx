import type { Persona, PersonaResponse } from '../types';
import { formatCurrency } from '../api/client';

type Props = {
  personas: Persona[];
  responses: Record<string, PersonaResponse | undefined>;
  selectedPersonaId?: string | null;
  onSelectPersona?: (personaId: string) => void;
  onEdit?: (persona: Persona) => void;
  onDelete?: (persona: Persona) => void;
  showActions?: boolean;
};

const decisionStyles: Record<string, string> = {
  move: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  stay: 'text-rose-600 bg-rose-50 border-rose-100',
};

export function PersonaGrid({
  personas,
  responses,
  selectedPersonaId = null,
  onSelectPersona,
  onEdit,
  onDelete,
  showActions = false,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {personas.map((persona) => {
        const response = responses[persona.persona_id];
        const isSelected = persona.persona_id === selectedPersonaId;
        const selectable = typeof onSelectPersona === 'function';

        return (
          <div
            key={persona.persona_id}
            className={`flex h-full flex-col rounded-xl border p-4 text-left shadow-sm transition ${
              selectable
                ? isSelected
                  ? 'border-primary-400 ring-2 ring-primary-200'
                  : 'border-neutral-200 hover:border-primary-200'
                : 'border-neutral-200'
            } bg-white`}
            onClick={
              selectable ? () => onSelectPersona?.(persona.persona_id) : undefined
            }
            role={selectable ? 'button' : undefined}
          >
            <header className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-neutral-800">{persona.name}</h3>
                <p className="text-sm text-neutral-500">
                  {persona.age} / {persona.race} / {persona.gender}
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
            <p className="text-sm text-neutral-600">
              <span className="font-medium">Occupation:</span> {persona.occupation}
            </p>
            <p className="text-sm text-neutral-600">
              <span className="font-medium">Household:</span> {persona.household_composition}
            </p>
            <p className="text-sm text-neutral-600">
              <span className="font-medium">Income:</span>{' '}
              {formatCurrency(persona.household_income)} /{' '}
              <span className="font-medium">Housing cost:</span>{' '}
              {formatCurrency(persona.housing_costs)}
            </p>
            {response ? (
              <p className="mt-3 max-h-20 overflow-hidden text-ellipsis text-sm text-neutral-500">{response.rationale}</p>
            ) : null}
            <div className="mt-auto pt-4">
              <div className="flex flex-wrap gap-1">
                {persona.primary_concerns.slice(0, 3).map((concern) => (
                  <span
                    key={concern}
                    className="rounded-full bg-neutral-100 px-2 py-1 text-xs text-neutral-500"
                  >
                    {concern}
                  </span>
                ))}
              </div>
            </div>
            {showActions ? (
              <div className="mt-4 flex flex-wrap justify-end gap-2 pt-4 border-t border-neutral-200">
                {onEdit ? (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onEdit(persona);
                    }}
                    className="rounded-md border border-neutral-300 px-3 py-1 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-primary-200"
                  >
                    Edit
                  </button>
                ) : null}
                {onDelete ? (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDelete(persona);
                    }}
                    className="rounded-md border border-rose-300 px-3 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-200"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
