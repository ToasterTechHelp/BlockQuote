import { useMemo, useState } from 'react';
import type { Persona, PersonaResponse } from '../types';

type Props = {
  personas: Persona[];
  responses: Record<string, PersonaResponse>;
};

type ChartField = 'gender' | 'race' | 'education' | 'marital_status' | 'age_group';

const FIELD_OPTIONS: { value: ChartField; label: string }[] = [
  { value: 'gender', label: 'Gender' },
  { value: 'race', label: 'Race / Ethnicity' },
  { value: 'education', label: 'Education' },
  { value: 'marital_status', label: 'Marital Status' },
  { value: 'age_group', label: 'Age Group' },
];

function getAgeGroup(age: number): string {
  if (age < 25) return 'Under 25';
  if (age < 35) return '25-34';
  if (age < 45) return '35-44';
  if (age < 55) return '45-54';
  if (age < 65) return '55-64';
  return '65+';
}

type CategoryItem = {
  label: string;
  move: number;
  stay: number;
};

export function PersonaDecisionChart({ personas, responses }: Props) {
  const [field, setField] = useState<ChartField>('gender');

  const categories = useMemo<CategoryItem[]>(() => {
    const map = new Map<string, CategoryItem>();

    personas.forEach((persona) => {
      const response = responses[persona.persona_id];
      if (!response) return;

      let key: string | undefined;
      switch (field) {
        case 'gender':
          key = persona.gender;
          break;
        case 'race':
          key = persona.race;
          break;
        case 'education':
          key = persona.education;
          break;
        case 'marital_status':
          key = persona.marital_status;
          break;
        case 'age_group':
          key = getAgeGroup(persona.age);
          break;
        default:
          key = undefined;
      }

      const label = key && key.trim() ? key : 'Unknown';
      if (!map.has(label)) {
        map.set(label, { label, move: 0, stay: 0 });
      }
      const bucket = map.get(label)!;
      if (response.decision === 'move') {
        bucket.move += 1;
      } else {
        bucket.stay += 1;
      }
    });

    return Array.from(map.values()).sort((a, b) => b.move + b.stay - (a.move + a.stay));
  }, [field, personas, responses]);

  return (
    <section className="space-y-4 rounded-xl border border-neutral-200 bg-white/95 backdrop-blur p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900">Persona Decisions</h2>
          <p className="text-sm text-neutral-500">
            Compare move vs. stay decisions across a selected demographic.
          </p>
        </div>
        <select
          value={field}
          onChange={(event) => setField(event.target.value as ChartField)}
          className="rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
        >
          {FIELD_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {categories.length === 0 ? (
        <p className="rounded-lg bg-neutral-50 px-4 py-3 text-sm text-neutral-500">
          No persona decisions available for charting yet.
        </p>
      ) : (
        <div className="space-y-4">
          {categories.map((item) => {
            const total = item.move + item.stay;
            const movePercent = total ? (item.move / total) * 100 : 0;
            const stayPercent = total ? (item.stay / total) * 100 : 0;

            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex flex-col">
                    <span className="font-medium text-neutral-700">{item.label}</span>
                    <span className="text-xs text-neutral-400">{total} personas</span>
                  </div>
                  <span className="text-xs font-medium text-neutral-500">
                    {item.move} move / {item.stay} stay
                  </span>
                </div>
                <div className="h-9 overflow-hidden rounded-full border border-neutral-200 bg-neutral-100">
                  <div
                    className="flex h-full w-full"
                  >
                    {item.move > 0 ? (
                      <div
                        className="flex flex-1 items-center justify-center bg-emerald-500 px-2 text-xs font-semibold text-white transition-all"
                        style={{ flexBasis: 0, flexGrow: item.move }}
                      >
                        {`${movePercent.toFixed(0)}% move`}
                      </div>
                    ) : null}
                    {item.stay > 0 ? (
                      <div
                        className="flex flex-1 items-center justify-center bg-rose-500 px-2 text-xs font-semibold text-white transition-all"
                        style={{ flexBasis: 0, flexGrow: item.stay }}
                      >
                        {`${stayPercent.toFixed(0)}% stay`}
                      </div>
                    ) : null}
                    {item.move === 0 && item.stay === 0 ? (
                      <div className="flex w-full items-center justify-center text-xs font-semibold text-neutral-500">
                        No responses yet
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
