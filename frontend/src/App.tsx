import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  addPersona,
  createSession,
  deletePersona,
  fetchMessages,
  fetchSessionDetail,
  fetchSessions,
  regenerateSessionResponses,
  sendMessage,
  updatePersona,
} from './api/client';
import type {
  Message,
  PersonaInput,
  PersonaResponse,
  SessionDetail,
  SessionMeta,
} from './types';
import { SessionSelectionView } from './views/SessionSelectionView';
import { CreateSessionView } from './views/CreateSessionView';
import { PersonaCurationView } from './views/PersonaCurationView';
import { DashboardView } from './views/DashboardView';

type View = 'sessions' | 'create' | 'curate' | 'dashboard';

function App() {
  const [view, setView] = useState<View>('sessions');

  const [sessions, setSessions] = useState<SessionMeta[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [sessionDetail, setSessionDetail] = useState<SessionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [selectedPersonaId, setSelectedPersonaId] = useState<string | null>(null);

  const [summaryMessages, setSummaryMessages] = useState<Message[]>([]);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [personaMessages, setPersonaMessages] = useState<Message[]>([]);
  const [personaMessagesLoading, setPersonaMessagesLoading] = useState(false);

  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [mutationInFlight, setMutationInFlight] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const data = await fetchSessions();
      setSessions(data);
    } catch (error) {
      setSessionsError(error instanceof Error ? error.message : 'Unable to load sessions.');
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  const loadSessionDetail = useCallback(async (sessionId: string) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const detail = await fetchSessionDetail(sessionId);
      setSessionDetail(detail);
      setSelectedPersonaId((current) => {
        if (current && detail.personas.some((persona) => persona.persona_id === current)) {
          return current;
        }
        return detail.personas[0]?.persona_id ?? null;
      });
    } catch (error) {
      setDetailError(error instanceof Error ? error.message : 'Unable to load session.');
      setSessionDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const loadSummaryThread = useCallback(
    async (sessionId: string) => {
      setSummaryLoading(true);
      try {
        const data = await fetchMessages(sessionId);
        setSummaryMessages(data);
      } catch (error) {
        console.error('Failed to load summary messages', error);
        setSummaryMessages([]);
      } finally {
        setSummaryLoading(false);
      }
    },
    [],
  );

  const loadPersonaThread = useCallback(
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
    if (!selectedSessionId) return;
    if (view === 'curate' || view === 'dashboard') {
      loadSessionDetail(selectedSessionId);
    }
  }, [selectedSessionId, view, loadSessionDetail]);

  useEffect(() => {
    if (!selectedSessionId || view !== 'dashboard') {
      setSummaryMessages([]);
      return;
    }
    loadSummaryThread(selectedSessionId);
  }, [selectedSessionId, view, loadSummaryThread]);

  useEffect(() => {
    if (!selectedSessionId || !selectedPersonaId || view !== 'dashboard') {
      setPersonaMessages([]);
      return;
    }
    loadPersonaThread(selectedSessionId, selectedPersonaId);
  }, [selectedSessionId, selectedPersonaId, view, loadPersonaThread]);

  useEffect(() => {
    if (!sessionDetail) return;
    setSelectedPersonaId((current) => {
      if (current && sessionDetail.personas.some((persona) => persona.persona_id === current)) {
        return current;
      }
      return sessionDetail.personas[0]?.persona_id ?? null;
    });
  }, [sessionDetail]);

  const personaResponses = useMemo(() => {
    if (!sessionDetail) return {};
    return sessionDetail.responses.reduce<Record<string, PersonaResponse>>((acc, response) => {
      acc[response.persona_id] = response;
      return acc;
    }, {});
  }, [sessionDetail]);

  const handleSelectExistingSession = (sessionId: string) => {
    setSelectedSessionId(sessionId);
    setView('dashboard');
  };

  const handleStartCreate = () => {
    setCreateError(null);
    setView('create');
  };

  const handleCreateSession = async ({
    city,
    housing_plan,
    persona_count,
    census_tracts,
  }: {
    city: string;
    housing_plan: string;
    persona_count: number;
    census_tracts: string[];
  }) => {
    setCreateLoading(true);
    setCreateError(null);
    try {
      const payload = {
        city,
        housing_plan,
        persona_count,
        census_tracts: census_tracts.length > 0 ? census_tracts : null,
      };
      const response = await createSession(payload);
      await loadSessions();
      if (!response.session_id) {
        throw new Error('Session ID missing from response.');
      }
      setSelectedSessionId(response.session_id);
      await loadSessionDetail(response.session_id);
      setView('curate');
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : 'Unable to create session.');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleAddPersona = async (payload: PersonaInput) => {
    if (!selectedSessionId) return;
    setMutationInFlight(true);
    setMutationError(null);
    try {
      const result = await addPersona(selectedSessionId, payload);
      setSessionDetail((prev) => {
        if (!prev) return prev;
        const updatedPersonas = [...prev.personas, result.persona];
        const filteredResponses = prev.responses.filter(
          (response) => response.persona_id !== result.persona.persona_id,
        );
        const updatedResponses = result.response
          ? [...filteredResponses, result.response]
          : filteredResponses;
        return {
          ...prev,
          session: {
            ...prev.session,
            persona_count: prev.session.persona_count + 1,
          },
          personas: updatedPersonas,
          responses: updatedResponses,
          summary: result.summary,
        };
      });
      setSelectedPersonaId(result.persona.persona_id);
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : 'Unable to add persona.');
    } finally {
      setMutationInFlight(false);
    }
  };

  const handleUpdatePersona = async (personaId: string, payload: PersonaInput) => {
    if (!selectedSessionId) return;
    setMutationInFlight(true);
    setMutationError(null);
    try {
      const result = await updatePersona(selectedSessionId, personaId, payload);
      setSessionDetail((prev) => {
        if (!prev) return prev;
        const updatedPersonas = prev.personas.map((persona) =>
          persona.persona_id === personaId ? result.persona : persona,
        );
        const filteredResponses = prev.responses.filter(
          (response) => response.persona_id !== result.persona.persona_id,
        );
        const updatedResponses = result.response
          ? [...filteredResponses, result.response]
          : filteredResponses;
        return {
          ...prev,
          personas: updatedPersonas,
          responses: updatedResponses,
          summary: result.summary,
        };
      });
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : 'Unable to update persona.');
    } finally {
      setMutationInFlight(false);
    }
  };

  const handleDeletePersona = async (personaId: string) => {
    if (!selectedSessionId) return;
    setMutationInFlight(true);
    setMutationError(null);
    try {
      const detail = await deletePersona(selectedSessionId, personaId);
      setSessionDetail(detail);
      setSelectedPersonaId((current) => {
        if (current === personaId) {
          return detail.personas[0]?.persona_id ?? null;
        }
        if (current && detail.personas.some((persona) => persona.persona_id === current)) {
          return current;
        }
        return detail.personas[0]?.persona_id ?? null;
      });
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : 'Unable to remove persona.');
    } finally {
      setMutationInFlight(false);
    }
  };

  const handleSendSummaryMessage = async (content: string) => {
    if (!selectedSessionId) return;
    const responses = await sendMessage(selectedSessionId, { content });
    setSummaryMessages((prev) => [...prev, ...responses]);
  };

  const handleSendPersonaMessage = async (content: string) => {
    if (!selectedSessionId || !selectedPersonaId) return;
    const responses = await sendMessage(selectedSessionId, {
      content,
      persona_id: selectedPersonaId,
    });
    setPersonaMessages((prev) => [...prev, ...responses]);
  };

  const handleBackToSessions = () => {
    setView('sessions');
    setSelectedSessionId(null);
    setSessionDetail(null);
    setSummaryMessages([]);
    setPersonaMessages([]);
    setSelectedPersonaId(null);
  };

  const handleContinueToDashboard = useCallback(async () => {
    if (!selectedSessionId) return;
    setMutationInFlight(true);
    setMutationError(null);
    try {
      await regenerateSessionResponses(selectedSessionId, { refresh_summary: true });
      await loadSessionDetail(selectedSessionId);
      setView('dashboard');
    } catch (error) {
      setMutationError(
        error instanceof Error ? error.message : 'Unable to evaluate scenario.',
      );
    } finally {
      setMutationInFlight(false);
    }
  }, [selectedSessionId, loadSessionDetail]);

  if (view === 'sessions') {
    return (
      <SessionSelectionView
        sessions={sessions}
        loading={sessionsLoading}
        error={sessionsError}
        onSelect={handleSelectExistingSession}
        onCreate={handleStartCreate}
      />
    );
  }

  if (view === 'create') {
    return (
      <CreateSessionView
        loading={createLoading}
        error={createError}
        onSubmit={handleCreateSession}
        onCancel={handleBackToSessions}
      />
    );
  }

  if (view === 'curate') {
    return (
      <PersonaCurationView
        sessionDetail={sessionDetail}
        personaResponses={personaResponses}
        loading={detailLoading}
        mutationInFlight={mutationInFlight}
        error={mutationError}
        onAddPersona={handleAddPersona}
        onUpdatePersona={handleUpdatePersona}
        onDeletePersona={handleDeletePersona}
        onBack={handleBackToSessions}
        onContinue={handleContinueToDashboard}
      />
    );
  }

  return (
    <DashboardView
      sessionDetail={sessionDetail}
      personaResponses={personaResponses}
      selectedPersonaId={selectedPersonaId}
      summaryMessages={summaryMessages}
      personaMessages={personaMessages}
      detailLoading={detailLoading}
      detailError={detailError}
      summaryLoading={summaryLoading}
      personaMessagesLoading={personaMessagesLoading}
      onSelectPersona={setSelectedPersonaId}
      onSendSummaryMessage={handleSendSummaryMessage}
      onSendPersonaMessage={handleSendPersonaMessage}
      onBack={handleBackToSessions}
    />
  );
}

export default App;
