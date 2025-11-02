import { useEffect, useMemo, useState } from 'react';
import type { Persona, PersonaInput } from '../types';

type Props = {
  open: boolean;
  title: string;
  initialPersona?: Persona;
  onClose: () => void;
  onSubmit: (data: PersonaInput) => Promise<void>;
  submitting?: boolean;
};

const DEFAULT_PERSONA: PersonaInput = {
  name: '',
  age: 35,
  gender: 'Female',
  race: 'White',
  education: "Bachelor's Degree",
  household_income: 65000,
  housing_costs: 1600,
  marital_status: 'Single',
  children: 0,
  occupation: 'Community advocate',
  household_composition: 'Lives alone in a two-bedroom apartment.',
  neighborhood_history: 'Has lived in the neighborhood for 8 years.',
  civic_engagement: 'Volunteers at the local community center twice a month.',
  primary_concerns: ['Keeping rent stable', 'Maintaining community services'],
  goals: ['Build emergency savings', 'Support neighborhood improvements'],
  traits: ['community-minded', 'pragmatic', 'optimistic'],
  metadata: {},
};

function personaToInput(persona: Persona): PersonaInput {
  return {
    name: persona.name,
    age: persona.age,
    gender: persona.gender,
    race: persona.race,
    education: persona.education,
    household_income: persona.household_income,
    housing_costs: persona.housing_costs,
    marital_status: persona.marital_status,
    children: persona.children,
    occupation: persona.occupation,
    household_composition: persona.household_composition,
    neighborhood_history: persona.neighborhood_history,
    civic_engagement: persona.civic_engagement,
    primary_concerns: persona.primary_concerns,
    goals: persona.goals,
    traits: persona.traits,
    metadata: persona.metadata,
  };
}

export function PersonaFormModal({
  open,
  title,
  initialPersona,
  onClose,
  onSubmit,
  submitting,
}: Props) {
  const defaultValues = useMemo(
    () => (initialPersona ? personaToInput(initialPersona) : DEFAULT_PERSONA),
    [initialPersona],
  );

  const [formState, setFormState] = useState<PersonaInput>(defaultValues);

  useEffect(() => {
    setFormState(defaultValues);
  }, [defaultValues]);

  if (!open) return null;

  const handleTextChange =
    (field: keyof PersonaInput) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setFormState((prev) => ({
        ...prev,
        [field]:
          field === 'age' ||
          field === 'children' ||
          field === 'household_income' ||
          field === 'housing_costs'
            ? Number(value)
            : value,
      }));
    };

  const handleArrayChange =
    (field: 'primary_concerns' | 'goals' | 'traits') =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const value = event.target.value;
      setFormState((prev) => ({
        ...prev,
        [field]: value
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
      }));
    };

  const joinArray = (values: string[] | undefined) => (values ? values.join(', ') : '');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit(formState);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 px-4 py-8">
      <div className="relative w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <h3 className="text-lg font-semibold text-neutral-800">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-2 py-1 text-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-primary-200"
          >
            <span className="sr-only">Close</span>
            &times;
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          className="max-h-[70vh] space-y-4 overflow-y-auto px-6 py-5"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextField
              label="Name"
              value={formState.name}
              onChange={handleTextChange('name')}
              required
            />
            <NumberField
              label="Age"
              value={formState.age}
              onChange={handleTextChange('age')}
              min={18}
              required
            />
            <TextField
              label="Gender"
              value={formState.gender}
              onChange={handleTextChange('gender')}
              required
            />
            <TextField
              label="Race/Ethnicity"
              value={formState.race}
              onChange={handleTextChange('race')}
              required
            />
            <TextField
              label="Education"
              value={formState.education}
              onChange={handleTextChange('education')}
              required
            />
            <TextField
              label="Occupation"
              value={formState.occupation}
              onChange={handleTextChange('occupation')}
              required
            />
            <NumberField
              label="Household Income (annual USD)"
              value={formState.household_income}
              onChange={handleTextChange('household_income')}
              min={0}
              required
            />
            <NumberField
              label="Housing Costs (monthly USD)"
              value={formState.housing_costs}
              onChange={handleTextChange('housing_costs')}
              min={0}
              required
            />
            <TextField
              label="Marital Status"
              value={formState.marital_status}
              onChange={handleTextChange('marital_status')}
              required
            />
            <NumberField
              label="Children"
              value={formState.children}
              onChange={handleTextChange('children')}
              min={0}
              required
            />
          </div>

          <TextareaField
            label="Household Composition"
            rows={2}
            value={formState.household_composition}
            onChange={handleTextChange('household_composition')}
            required
          />

          <TextareaField
            label="Neighborhood History"
            rows={2}
            value={formState.neighborhood_history}
            onChange={handleTextChange('neighborhood_history')}
            required
          />

          <TextareaField
            label="Civic Engagement"
            rows={2}
            value={formState.civic_engagement}
            onChange={handleTextChange('civic_engagement')}
            required
          />

          <TextareaField
            label="Primary Concerns (comma separated)"
            rows={2}
            value={joinArray(formState.primary_concerns)}
            onChange={handleArrayChange('primary_concerns')}
          />

          <TextareaField
            label="Goals (comma separated)"
            rows={2}
            value={joinArray(formState.goals)}
            onChange={handleArrayChange('goals')}
          />

          <TextareaField
            label="Traits (comma separated)"
            rows={2}
            value={joinArray(formState.traits)}
            onChange={handleArrayChange('traits')}
          />

          <footer className="sticky bottom-0 flex justify-end gap-3 border-t border-neutral-200 bg-white pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-600 transition hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-primary-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-primary-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Persona'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

type TextFieldProps = {
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
};

function TextField({ label, value, onChange, required }: TextFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-neutral-700">{label}</label>
      <input
        value={value}
        onChange={onChange}
        required={required}
        className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
      />
    </div>
  );
}

type NumberFieldProps = {
  label: string;
  value: number;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  min?: number;
  required?: boolean;
};

function NumberField({ label, value, onChange, min, required }: NumberFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-neutral-700">{label}</label>
      <input
        type="number"
        value={value}
        min={min}
        onChange={onChange}
        required={required}
        className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
      />
    </div>
  );
}

type TextareaFieldProps = {
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLTextAreaElement>) => void;
  rows?: number;
  required?: boolean;
};

function TextareaField({ label, value, onChange, rows = 3, required }: TextareaFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-neutral-700">{label}</label>
      <textarea
        value={value}
        onChange={onChange}
        rows={rows}
        required={required}
        className="rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200"
      />
    </div>
  );
}
