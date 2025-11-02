import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createSession,
  fetchMessages,
  fetchSessionDetail,
  fetchSessions,
  sendMessage,
} from './api/client';
import type { Message, PersonaResponse, SessionDetail, SessionMeta } from './types';
import { SessionList } from './components/SessionList';
import { SummaryPanel } from './components/SummaryPanel';
import { PersonaGrid } from './components/PersonaGrid';
import { ChatPanel } from './components/ChatPanel';
import { LoadingState } from './components/LoadingState';
import { ErrorState } from './components/ErrorState';
import { CreateSessionModal } from './components/CreateSessionModal';

function App() {
  const [sessions, setSessions] = useState<SessionMeta[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  const [sessionDetail, setSessionDetail] = useState<SessionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [summaryMessages, setSummaryMessages] = useState<Message[]>([]);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const [personaMessages, setPersonaMessages] = useState<Message[]>([]);
  const [personaMessagesLoading, setPersonaMessagesLoading] = useState(false);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const data = await fetchSessions();
      setSessions(data);
      if (data.length > 0 && !selectedSessionId) {
        setSelectedSessionId(data[0].session_id);
      }
    } catch (error) {
      setSessionsError(error instanceof Error ? error.message : 'Unable to load sessions.');
    } finally {
      setSessionsLoading(false);
    }
  }, [selectedSessionId]);

  const loadSessionDetail = useCallback(
    async (sessionId: string) => {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const detail = await fetchSessionDetail(sessionId);
        setSessionDetail(detail);
        const defaultPersonaId = detail.personas[0]?.persona_id ?? null;
        setSelectedPersonaId((current) => current ?? defaultPersonaId);

        setSummaryLoading(true);
        const messages = await fetchMessages(sessionId);
        setSummaryMessages(messages);
      } catch (error) {
        setDetailError(error instanceof Error ? error.message : 'Unable to load session.');
        setSessionDetail(null);
      } finally {
        setSummaryLoading(false);
        setDetailLoading(false);
      }
    },
    [],
  );

  const loadPersonaMessages = useCallback(
    async (sessionId: string, personaId: string) => {
      setPersonaMessagesLoading(true);
      try {
        const data = await fetchMessages(sessionId, personaId);
        setPersonaMessages(data);
      } catch (error) {
        console.error('Failed to load persona messages', error);
        setPersonaMessages([]);
      } finally {
        setPersonaMessagesLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    if (selectedSessionId) {
      loadSessionDetail(selectedSessionId);
    }
  }, [selectedSessionId, loadSessionDetail]);

  useEffect(() => {
    if (selectedSessionId && selectedPersonaId) {
      loadPersonaMessages(selectedSessionId, selectedPersonaId);
    } else {
      setPersonaMessages([]);
    }
  }, [selectedSessionId, selectedPersonaId, loadPersonaMessages]);

  const handleSelectSession = (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setSessionDetail(null);
    setSummaryMessages([]);
    setPersonaMessages([]);
    setSelectedPersonaId(null);
  };

  const handleSelectPersona = (personaId: string) => {
    setSelectedPersonaId(personaId);
  };

  const handleSendSummaryMessage = async (content: string) => {
    if (!selectedSessionId) return;
    const messages = await sendMessage(selectedSessionId, { content });
    setSummaryMessages((prev) => [...prev, ...messages]);
  };

  const handleSendPersonaMessage = async (content: string) => {
    if (!selectedSessionId || !selectedPersonaId) return;
    const messages = await sendMessage(selectedSessionId, {
      content,
      persona_id: selectedPersonaId,
    });
    setPersonaMessages((prev) => [...prev, ...messages]);
  };

  const personaResponses = useMemo(() => {
    if (!sessionDetail) return {};
    return sessionDetail.responses.reduce<Record<string, PersonaResponse>>((acc, r) => {
      acc[r.persona_id] = r;
      return acc;
    }, {});
  }, [sessionDetail]);

  const handleCreateSession = async ({
    housing_plan,
    persona_count,
    seed,
  }: {
    housing_plan: string;
    persona_count: number;
    seed?: number | null;
  }) => {
    setCreateLoading(true);
    setCreateError(null);
    try {
      const response = await createSession({
        city: 'Jacksonville',
        census_tracts: null,
        persona_count,
        housing_plan,
        seed,
      });
      setShowCreateModal(false);
      await loadSessions();
      if (response.session_id) {
        setSelectedSessionId(response.session_id);
      }
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : 'Unable to create session. Please try again.',
      );
    } finally {
      setCreateLoading(false);
    }
  };

  const currentPersonaName =
    selectedPersonaId && sessionDetail
      ? sessionDetail.personas.find((p) => p.persona_id === selectedPersonaId)?.name ?? null
      : null;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <div className="flex min-h-screen">
        <SessionList
          sessions={sessions}
          selectedSessionId={selectedSessionId}
          onSelect={handleSelectSession}
          loading={sessionsLoading}
          error={sessionsError}
          onCreateNew={() => setShowCreateModal(true)}
        />

        <main className="flex flex-1 flex-col overflow-hidden">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
            <div>
              <h1 className="text-xl font-semibold text-slate-800">BlockQuote Dashboard</h1>
              <p className="text-sm text-slate-500">
                Review personas, reactions, and chat with stakeholders.
              </p>
            </div>
            {selectedSessionId && sessionDetail ? (
              <div className="rounded-full bg-primary-100 px-4 py-1 text-sm font-medium text-primary-700">
                Session {selectedSessionId.slice(0, 8)}
              </div>
            ) : null}
          </header>

          <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-6">
              {detailLoading ? (
                <LoadingState message="Loading session details…" />
              ) : detailError ? (
                <ErrorState title="Unable to load session." description={detailError} />
              ) : sessionDetail ? (
                <>
                  <SummaryPanel
                    summary={sessionDetail.summary}
                    responses={sessionDetail.responses}
                  />
                  <section className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-semibold text-slate-800">Personas</h2>
                      <p className="text-sm text-slate-500">
                        Select a persona to open a conversation.
                      </p>
                    </div>
                    <PersonaGrid
                      personas={sessionDetail.personas}
                      responses={personaResponses}
                      selectedPersonaId={selectedPersonaId}
                      onSelectPersona={handleSelectPersona}
                    />
                  </section>
                </>
              ) : (
                <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  Select a session to view details.
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4 border-t border-slate-200 bg-slate-50 px-4 py-6 lg:w-1/3 lg:border-l lg:border-t-0">
              <ChatPanel
                title="Scenario Agent"
                subtitle="Ask the summary agent for an overview."
                messages={summaryMessages}
                onSend={handleSendSummaryMessage}
                disabled={!selectedSessionId || summaryLoading}
              />
              <ChatPanel
                title="Persona Chat"
                subtitle={
                  selectedPersonaId
                    ? `Talking to ${currentPersonaName ?? 'persona'}`
                    : 'Select a persona to start a conversation.'
                }
                messages={personaMessages}
                onSend={handleSendPersonaMessage}
                disabled={!selectedSessionId || !selectedPersonaId || personaMessagesLoading}
              />
            </div>
          </div>
        </main>
      </div>

      <CreateSessionModal
        open={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setCreateError(null);
        }}
        onCreate={handleCreateSession}
        loading={createLoading}
        error={createError}
      />
    </div>
  );
}

export default App;
