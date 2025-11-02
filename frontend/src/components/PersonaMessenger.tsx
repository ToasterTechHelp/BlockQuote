import { useEffect, useMemo, useState } from 'react';
import type { Message, Persona, PersonaResponse } from '../types';
import { formatCurrency } from '../api/client';

type Props = {
  personas: Persona[];
  responses: Record<string, PersonaResponse>;
  selectedPersonaId: string | null;
  messages: Message[];
  loadingMessages: boolean;
  onSelectPersona: (personaId: string) => void;
  onSendMessage: (content: string) => Promise<void>;
};

export function PersonaMessenger({
  personas,
  responses,
  selectedPersonaId,
  messages,
  loadingMessages,
  onSelectPersona,
  onSendMessage,
}: Props) {
  const activePersona = useMemo(
    () => personas.find((persona) => persona.persona_id === selectedPersonaId) ?? null,
    [personas, selectedPersonaId],
  );

  const [draft, setDraft] = useState('');
  const isDisabled = !activePersona || loadingMessages;
  const activeResponse = activePersona ? responses[activePersona.persona_id] : undefined;

  useEffect(() => {
    setDraft('');
  }, [activePersona?.persona_id]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activePersona) return;
    const trimmed = draft.trim();
    if (!trimmed) return;
    await onSendMessage(trimmed);
    setDraft('');
  };

  return (
    <div className="flex h-full w-full flex-col gap-4">
      <section className="rounded-xl border border-neutral-200 bg-white shadow-sm">
        <header className="border-b border-neutral-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-neutral-700 uppercase tracking-wide">
            Personas
          </h2>
        </header>
        <div className="max-h-64 overflow-y-auto">
          {personas.length === 0 ? (
            <p className="px-4 py-6 text-sm text-neutral-500">
              No personas available. Add personas in the previous step.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {personas.map((persona) => {
                const response = responses[persona.persona_id];
                const isActive = persona.persona_id === selectedPersonaId;
                return (
                  <li key={persona.persona_id}>
                    <button
                      onClick={() => onSelectPersona(persona.persona_id)}
                      className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition ${
                        isActive ? 'bg-primary-50 text-primary-700' : 'hover:bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold">{persona.name}</span>
                        {response ? (
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                              response.decision === 'move'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                                : 'border-rose-200 bg-rose-50 text-rose-600'
                            }`}
                          >
                            {response.decision}
                          </span>
                        ) : null}
                      </div>
                      <span className="text-xs text-neutral-400">
                        {persona.age} / {persona.gender} / {persona.race}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section className="flex flex-1 flex-col rounded-xl border border-neutral-200 bg-white shadow-sm">
        {!activePersona ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-sm text-neutral-500">
            <p>Select a persona to view details and start a conversation.</p>
          </div>
        ) : (
          <>
            <header className="space-y-4 border-b border-neutral-200 px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold text-neutral-800">{activePersona.name}</h3>
                    {activeResponse ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${
                          activeResponse.decision === 'move'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {activeResponse.decision}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-neutral-500">
                    {activePersona.neighborhood_history}
                  </p>
                </div>
                <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-500">
                  <div className="font-semibold uppercase text-neutral-400">Financial Snapshot</div>
                  <p className="mt-1">
                    Income {formatCurrency(activePersona.household_income)}
                  </p>
                  <p>Housing cost {formatCurrency(activePersona.housing_costs)}</p>
                </div>
              </div>
              <div className="grid gap-3 text-sm text-neutral-600 sm:grid-cols-2">
                {[
                  { label: 'Age', value: `${activePersona.age}` },
                  { label: 'Gender', value: activePersona.gender },
                  { label: 'Race', value: activePersona.race },
                  { label: 'Education', value: activePersona.education },
                  { label: 'Marital Status', value: activePersona.marital_status },
                  { label: 'Children', value: activePersona.children.toString() },
                ].map((item) => (
                  <div key={item.label} className="rounded-md bg-neutral-50 px-3 py-2">
                    <p className="text-xs font-semibold uppercase text-neutral-400">{item.label}</p>
                    <p className="mt-1 text-neutral-700">{item.value || 'N/A'}</p>
                  </div>
                ))}
              </div>
              <div className="grid gap-3 text-sm text-neutral-600 sm:grid-cols-2">
                <div className="rounded-md border border-neutral-200 bg-white px-3 py-3">
                  <p className="text-xs font-semibold uppercase text-neutral-400">Household</p>
                  <p className="mt-1 text-neutral-700">{activePersona.household_composition}</p>
                </div>
                <div className="rounded-md border border-neutral-200 bg-white px-3 py-3">
                  <p className="text-xs font-semibold uppercase text-neutral-400">Community Role</p>
                  <p className="mt-1 text-neutral-700">{activePersona.civic_engagement}</p>
                </div>
                <div className="rounded-md border border-neutral-200 bg-white px-3 py-3 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase text-neutral-400">Primary Concerns</p>
                  <p className="mt-1 text-neutral-700">
                    {activePersona.primary_concerns.length
                      ? activePersona.primary_concerns.join(', ')
                      : 'N/A'}
                  </p>
                </div>
                <div className="rounded-md border border-neutral-200 bg-white px-3 py-3 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase text-neutral-400">Goals</p>
                  <p className="mt-1 text-neutral-700">
                    {activePersona.goals.length ? activePersona.goals.join(', ') : 'N/A'}
                  </p>
                </div>
              </div>
              {activeResponse?.rationale ? (
                <div className="rounded-lg border border-primary-100 bg-primary-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase text-primary-600">Decision Rationale</p>
                  <p className="mt-2 text-sm text-neutral-700 whitespace-pre-line">
                    {activeResponse.rationale}
                  </p>
                </div>
              ) : null}
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto bg-neutral-50 px-4 py-4">
              {messages.length === 0 ? (
                <p className="text-sm text-neutral-500">
                  No conversation yet. Ask about their reaction to the plan.
                </p>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`max-w-[80%] rounded-lg px-3 py-2 text-sm shadow-sm ${
                      message.sender_type === 'user'
                        ? 'ml-auto bg-primary-500 text-white'
                        : 'bg-white text-neutral-700'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                    <p
                      className={`mt-1 text-[10px] uppercase tracking-wide ${
                        message.sender_type === 'user' ? 'text-white/70' : 'text-neutral-400'
                      }`}
                    >
                      {message.sender_type}
                    </p>
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={handleSubmit}
              className="border-t border-neutral-200 p-4"
            >
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Send a message..."
                rows={3}
                disabled={isDisabled}
                className="w-full resize-none rounded-lg border border-neutral-300 px-3 py-2 text-sm text-neutral-700 placeholder:text-neutral-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 disabled:bg-neutral-100"
              />
              <div className="mt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={isDisabled}
                  className="rounded-md bg-primary-500 px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loadingMessages ? 'Sending...' : 'Send'}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
