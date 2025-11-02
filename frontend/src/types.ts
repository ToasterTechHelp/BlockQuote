export type SessionMeta = {
  session_id: string;
  city: string;
  persona_count: number;
  census_tracts: string[] | null;
  created_at: string;
  updated_at: string;
};

export type Persona = {
  persona_id: string;
  name: string;
  age: number;
  gender: string;
  race: string;
  education: string;
  household_income: number;
  housing_costs: number;
  marital_status: string;
  children: number;
  occupation: string;
  household_composition: string;
  neighborhood_history: string;
  civic_engagement: string;
  primary_concerns: string[];
  goals: string[];
  traits: string[];
  metadata: Record<string, unknown>;
};

export type PersonaResponse = {
  persona_id: string;
  decision: 'move' | 'stay';
  confidence: number;
  rationale: string;
  follow_up_questions: string[];
  suggested_incentives: string[];
  metadata: Record<string, unknown>;
};

export type ScenarioSummary = {
  session_id: string;
  positives: string[];
  negatives: string[];
  recommendations: string[];
  risk_score?: number | null;
  narrative?: string | null;
};

export type SessionDetail = {
  session: SessionMeta;
  personas: Persona[];
  responses: PersonaResponse[];
  summary: ScenarioSummary | null;
};

export type Message = {
  id: string;
  session_id: string;
  persona_id?: string | null;
  sender_type: string;
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type MessageThread = {
  messages: Message[];
};

export type CreateSessionPayload = {
  city: string;
  census_tracts?: string[] | null;
  persona_count?: number;
  housing_plan: string;
};

export type PersonaInput = {
  name: string;
  age: number;
  gender: string;
  race: string;
  education: string;
  household_income: number;
  housing_costs: number;
  marital_status: string;
  children: number;
  occupation: string;
  household_composition: string;
  neighborhood_history: string;
  civic_engagement: string;
  primary_concerns: string[];
  goals: string[];
  traits: string[];
  metadata?: Record<string, unknown>;
};

export type PersonaMutationResult = {
  persona: Persona;
  response: PersonaResponse | null;
  summary: ScenarioSummary | null;
};

export type ResponseRegenerateResult = {
  responses: PersonaResponse[];
  summary: ScenarioSummary | null;
};
