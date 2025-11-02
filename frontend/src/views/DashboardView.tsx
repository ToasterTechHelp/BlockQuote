import { useState } from 'react';
import type { Message, PersonaResponse, SessionDetail } from '../types';
import { SummaryPanel } from '../components/SummaryPanel';
import { ChatPanel } from '../components/ChatPanel';
import { LoadingState } from '../components/LoadingState';
import { ErrorState } from '../components/ErrorState';
import { PersonaMessenger } from '../components/PersonaMessenger';
import { PersonaDecisionChart } from '../components/PersonaDecisionChart';
import { exportScenarioPdf } from '../utils/exportScenarioPdf';

type Props = {
  sessionDetail: SessionDetail | null;
  personaResponses: Record<string, PersonaResponse>;
  selectedPersonaId: string | null;
  summaryMessages: Message[];
  personaMessages: Message[];
  detailLoading: boolean;
  detailError: string | null;
  summaryLoading: boolean;
  personaMessagesLoading: boolean;
  onSelectPersona: (personaId: string) => void;
  onSendSummaryMessage: (content: string) => Promise<void>;
  onSendPersonaMessage: (content: string) => Promise<void>;
  onBack: () => void;
};

export function DashboardView({
  sessionDetail,
  personaResponses,
  selectedPersonaId,
  summaryMessages,
  personaMessages,
  detailLoading,
  detailError,
  summaryLoading,
  personaMessagesLoading,
  onSelectPersona,
  onSendSummaryMessage,
  onSendPersonaMessage,
  onBack,
}: Props) {
  const personas = sessionDetail?.personas ?? [];
  const summary = sessionDetail?.summary ?? null;
  const responsesArray = sessionDetail?.responses ?? [];
  const [sidebarTab, setSidebarTab] = useState<'chat' | 'summary'>('chat');

  return (
    <div className="h-screen bg-neutral-100">
      <div className="flex h-full flex-col lg:flex-row">
        <aside className="hidden lg:flex h-full w-72 flex-col border-r border-neutral-200 bg-white/90">
          <div className="flex h-full flex-col gap-4 overflow-y-auto p-6">
            <div className="flex rounded-full bg-neutral-100 p-1">
              <button
                type="button"
                onClick={() => setSidebarTab('chat')}
                className={`flex-1 rounded-full px-3 py-1 text-sm font-semibold transition ${sidebarTab === 'chat' ? 'bg-white text-neutral-700 shadow' : 'text-neutral-500 hover:text-neutral-700'}`}
              >
                Scenario Agent
              </button>
              <button
                type="button"
                onClick={() => setSidebarTab('summary')}
                className={`flex-1 rounded-full px-3 py-1 text-sm font-semibold transition ${sidebarTab === 'summary' ? 'bg-white text-neutral-700 shadow' : 'text-neutral-500 hover:text-neutral-700'}`}
              >
                Summary
              </button>
            </div>

            {sidebarTab === 'chat' ? (
              <ChatPanel
                title="Scenario Agent"
                subtitle="Ask for highlights or clarifications."
                messages={summaryMessages}
                onSend={onSendSummaryMessage}
                disabled={!sessionDetail || summaryLoading}
              />
            ) : summary ? (
              <SummaryPanel summary={summary} responses={responsesArray} />
            ) : (
              <div className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50 px-4 py-6 text-sm text-neutral-500">
                Select a session to view the scenario summary.
              </div>
            )}
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto px-4 py-6 lg:px-10 lg:py-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={onBack}
              className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-600 transition hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-primary-200"
            >
              Back to Sessions
            </button>
            <button
              type="button"
              onClick={() => {
                if (sessionDetail) {
                  exportScenarioPdf(sessionDetail, personaResponses);
                }
              }}
              disabled={!sessionDetail}
              className="rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-300 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500"
            >
              Download PDF Summary
            </button>
          </div>

          {detailLoading ? (
            <LoadingState message="Loading scenario..." />
          ) : detailError ? (
            <ErrorState title="Unable to load session." description={detailError} />
          ) : sessionDetail ? (
            <PersonaDecisionChart personas={personas} responses={personaResponses} />
          ) : (
            <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
              Select a session to view its dashboard.
            </div>
          )}

          <div className="mt-8 space-y-6 lg:hidden">
            <ChatPanel
              title="Scenario Agent"
              subtitle="Ask for highlights or clarifications."
              messages={summaryMessages}
              onSend={onSendSummaryMessage}
              disabled={!sessionDetail || summaryLoading}
            />
            {summary ? <SummaryPanel summary={summary} responses={responsesArray} /> : null}
            <PersonaMessenger
              personas={personas}
              responses={personaResponses}
              selectedPersonaId={selectedPersonaId}
              messages={personaMessages}
              loadingMessages={personaMessagesLoading}
              onSelectPersona={onSelectPersona}
              onSendMessage={onSendPersonaMessage}
            />
          </div>
        </main>

        <aside className="hidden lg:flex h-full w-[26rem] flex-col border-l border-neutral-200 bg-white/90">
          <div className="h-full overflow-y-auto p-6">
            <PersonaMessenger
              personas={personas}
              responses={personaResponses}
              selectedPersonaId={selectedPersonaId}
              messages={personaMessages}
              loadingMessages={personaMessagesLoading}
              onSelectPersona={onSelectPersona}
              onSendMessage={onSendPersonaMessage}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
