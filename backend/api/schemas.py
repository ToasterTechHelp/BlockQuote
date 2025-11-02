"""Pydantic schemas shared across API routes."""

from __future__ import annotations

from typing import Any, List, Optional

from pydantic import BaseModel, Field


class PersonaOut(BaseModel):
    persona_id: str
    name: str
    age: int
    gender: str
    race: str
    education: str
    household_income: float
    housing_costs: float
    marital_status: str
    children: int
    occupation: str
    household_composition: str
    neighborhood_history: str
    civic_engagement: str
    primary_concerns: List[str]
    goals: List[str]
    traits: List[str]
    metadata: dict[str, Any] = Field(default_factory=dict)


class PersonaResponseOut(BaseModel):
    persona_id: str
    decision: str
    confidence: float
    rationale: str
    follow_up_questions: List[str]
    suggested_incentives: List[str]
    metadata: dict[str, Any] = Field(default_factory=dict)


class ScenarioSummaryOut(BaseModel):
    session_id: str
    positives: List[str]
    negatives: List[str]
    recommendations: List[str]
    risk_score: Optional[float] = None
    narrative: Optional[str] = None


class SessionMetaOut(BaseModel):
    session_id: str
    city: str
    persona_count: int
    census_tracts: List[str] | None
    created_at: str
    updated_at: str


class SessionDetailOut(BaseModel):
    session: SessionMetaOut
    personas: List[PersonaOut]
    responses: List[PersonaResponseOut]
    summary: ScenarioSummaryOut | None


class MessageOut(BaseModel):
    id: str
    session_id: str
    persona_id: Optional[str] = None
    sender_type: str
    content: str
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: str


class MessageCreate(BaseModel):
    content: str
    persona_id: Optional[str] = None


class MessageThreadOut(BaseModel):
    messages: List[MessageOut]


class PersonaCreate(BaseModel):
    persona_id: Optional[str] = None
    name: str
    age: int
    gender: str
    race: str
    education: str
    household_income: float
    housing_costs: float
    marital_status: str
    children: int
    occupation: str
    household_composition: str
    neighborhood_history: str
    civic_engagement: str
    primary_concerns: List[str]
    goals: List[str]
    traits: List[str]
    metadata: Optional[dict[str, Any]] = None


class PersonaUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    race: Optional[str] = None
    education: Optional[str] = None
    household_income: Optional[float] = None
    housing_costs: Optional[float] = None
    marital_status: Optional[str] = None
    children: Optional[int] = None
    occupation: Optional[str] = None
    household_composition: Optional[str] = None
    neighborhood_history: Optional[str] = None
    civic_engagement: Optional[str] = None
    primary_concerns: Optional[List[str]] = None
    goals: Optional[List[str]] = None
    traits: Optional[List[str]] = None
    metadata: Optional[dict[str, Any]] = None

    def to_update_dict(self) -> dict[str, Any]:
        return {key: value for key, value in self.model_dump().items() if value is not None}


class PersonaMutationResponse(BaseModel):
    persona: PersonaOut
    response: PersonaResponseOut | None = None
    summary: ScenarioSummaryOut | None = None


class ResponseRegenerateRequest(BaseModel):
    persona_ids: Optional[List[str]] = None
    refresh_summary: bool = True


class ResponseRegenerateResult(BaseModel):
    responses: List[PersonaResponseOut]
    summary: ScenarioSummaryOut | None
