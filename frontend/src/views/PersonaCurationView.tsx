import { useMemo, useState } from 'react';
import type { Persona, PersonaInput, PersonaResponse, SessionDetail } from '../types';
import { PersonaGrid } from '../components/PersonaGrid';
import { PersonaFormModal } from '../components/PersonaFormModal';
import { LoadingState } from '../components/LoadingState';

type Props = {
  sessionDetail: SessionDetail | null;
  personaResponses: Record<string, PersonaResponse>;
  loading: boolean;
  mutationInFlight: boolean;
  error: string | null;
  onAddPersona: (payload: PersonaInput) => Promise<void>;
  onUpdatePersona: (personaId: string, payload: PersonaInput) => Promise<void>;
  onDeletePersona: (personaId: string) => Promise<void>;
  onBack: () => void;
  onContinue: () => void;
};

type ModalState =
  | { open: false }
  | { open: true; mode: 'create'; persona?: undefined }
  | { open: true; mode: 'edit'; persona: Persona };

export function PersonaCurationView({
  sessionDetail,
  personaResponses,
  loading,
  mutationInFlight,
  error,
  onAddPersona,
  onUpdatePersona,
  onDeletePersona,
  onBack,
  onContinue,
}: Props) {
  const [modal, setModal] = useState<ModalState>({ open: false });

  const personas = useMemo(() => sessionDetail?.personas ?? [], [sessionDetail]);

  const handleCreateSubmit = async (payload: PersonaInput) => {
    await onAddPersona(payload);
    setModal({ open: false });
  };

  const handleEditSubmit = async (payload: PersonaInput) => {
    if (modal.open && modal.mode === 'edit') {
      await onUpdatePersona(modal.persona.persona_id, payload);
      setModal({ open: false });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-neutral-100">
      <header className="border-b border-neutral-200 bg-white shadow-sm">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-5">
          <div>
            <h1 className="text-2xl font-semibold text-neutral-800">Persona Curation</h1>
            <p className="text-sm text-neutral-500">
              Review, edit, or extend the generated personas before entering the scenario dashboard.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={onBack}
              className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-600 transition hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-primary-200"
            >
              Back
            </button>
            <button
              onClick={onContinue}
              disabled={mutationInFlight}
              className="rounded-md bg-primary-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:cursor-not-allowed disabled:bg-primary-300 disabled:opacity-70"
            >
              {mutationInFlight ? 'Preparing scenario...' : 'Continue to Dashboard'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-6 py-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-neutral-800">
              Personas ({personas.length})
            </h2>
            <p className="text-sm text-neutral-500">
              Edit attributes to correct demographics or add your own custom personas.
            </p>
          </div>
          <button
            onClick={() => setModal({ open: true, mode: 'create' })}
            className="rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-300"
          >
            Add Persona
          </button>
        </div>

        {loading ? (
          <LoadingState message="Preparing personas..." />
        ) : personas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
            No personas found. Add a persona to begin.
          </div>
        ) : (
          <PersonaGrid
            personas={personas}
            responses={personaResponses}
            selectedPersonaId={null}
            onEdit={
              mutationInFlight
                ? undefined
                : (persona) => setModal({ open: true, mode: 'edit', persona })
            }
            onDelete={
              mutationInFlight
                ? undefined
                : (persona) => onDeletePersona(persona.persona_id)
            }
            showActions
          />
        )}

        {error ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
            {error}
          </div>
        ) : null}
      </main>

      <PersonaFormModal
        open={modal.open}
        title={modal.open && modal.mode === 'edit' ? 'Edit Persona' : 'Add Persona'}
        initialPersona={modal.open && modal.mode === 'edit' ? modal.persona : undefined}
        onClose={() => setModal({ open: false })}
        onSubmit={modal.open && modal.mode === 'edit' ? handleEditSubmit : handleCreateSubmit}
        submitting={mutationInFlight}
      />
    </div>
  );
}
