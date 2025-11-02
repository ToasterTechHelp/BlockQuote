import type {
  CreateSessionPayload,
  Message,
  MessageThread,
  Persona,
  PersonaInput,
  PersonaMutationResult,
  PersonaResponse,
  ResponseRegenerateResult,
  ScenarioSummary,
  SessionDetail,
  SessionMeta,
} from '../types';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? 'http://localhost:8000';

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || `Request failed with status ${response.status}`);
  }
  return response.json();
}

export async function fetchSessions(): Promise<SessionMeta[]> {
  const response = await fetch(`${API_BASE_URL}/api/sessions`);
  return handleResponse<SessionMeta[]>(response);
}

export async function fetchSessionDetail(sessionId: string): Promise<SessionDetail> {
  const response = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}`);
  return handleResponse<SessionDetail>(response);
}

export async function fetchMessages(
  sessionId: string,
  personaId?: string | null,
  limit = 100,
): Promise<Message[]> {
  const params = new URLSearchParams();
  if (personaId) params.set('persona_id', personaId);
  if (limit) params.set('limit', limit.toString());
  const response = await fetch(
    `${API_BASE_URL}/api/sessions/${sessionId}/messages?${params.toString()}`,
  );
  const data = await handleResponse<MessageThread>(response);
  return data.messages;
}

type MessagePayload = {
  content: string;
  persona_id?: string | null;
};

export async function sendMessage(
  sessionId: string,
  payload: MessagePayload,
): Promise<Message[]> {
  const response = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<MessageThread>(response);
  return data.messages;
}

export function getPersonaResponseMap(
  responses: PersonaResponse[],
): Record<string, PersonaResponse> {
  return responses.reduce<Record<string, PersonaResponse>>((acc, response) => {
    acc[response.persona_id] = response;
    return acc;
  }, {});
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export type CreateSessionResponse = {
  session_id: string;
  personas: unknown[];
  responses: unknown[];
  summary: unknown;
};

export async function createSession(
  payload: CreateSessionPayload,
): Promise<CreateSessionResponse> {
  const response = await fetch(`${API_BASE_URL}/api/personas/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  return handleResponse<CreateSessionResponse>(response);
}

type PersonaMutationPayload = PersonaInput;

function mapPersonaMutationResult(data: {
  persona: Persona;
  response?: PersonaResponse | null;
  summary?: ScenarioSummary | null;
}): PersonaMutationResult {
  return {
    persona: data.persona,
    response: data.response ?? null,
    summary: data.summary ?? null,
  };
}

export async function addPersona(
  sessionId: string,
  payload: PersonaMutationPayload,
): Promise<PersonaMutationResult> {
  const response = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}/personas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<{ messages?: never } & PersonaMutationResult>(response);
  return mapPersonaMutationResult(data as PersonaMutationResult);
}

export async function updatePersona(
  sessionId: string,
  personaId: string,
  payload: Partial<PersonaMutationPayload>,
): Promise<PersonaMutationResult> {
  const response = await fetch(
    `${API_BASE_URL}/api/sessions/${sessionId}/personas/${personaId}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  const data = await handleResponse<PersonaMutationResult>(response);
  return mapPersonaMutationResult(data);
}

export async function deletePersona(
  sessionId: string,
  personaId: string,
): Promise<SessionDetail> {
  const response = await fetch(
    `${API_BASE_URL}/api/sessions/${sessionId}/personas/${personaId}`,
    {
      method: 'DELETE',
    },
  );
  return handleResponse<SessionDetail>(response);
}

type ResponseRegeneratePayload = {
  persona_ids?: string[];
  refresh_summary?: boolean;
};

export async function regenerateSessionResponses(
  sessionId: string,
  payload: ResponseRegeneratePayload = { refresh_summary: true },
): Promise<ResponseRegenerateResult> {
  const response = await fetch(
    `${API_BASE_URL}/api/sessions/${sessionId}/responses/regenerate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  return handleResponse<ResponseRegenerateResult>(response);
}
