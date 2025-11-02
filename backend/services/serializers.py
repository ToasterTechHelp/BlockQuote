"""Conversion helpers between ORM records and persona dataclasses."""

from __future__ import annotations

from ..persona_generation.schema import Persona, PersonaResponse, ScenarioSummary
from ..db.models import (
    PersonaRecord,
    PersonaResponseRecord,
    ScenarioSummaryRecord,
    PersonaMessageRecord,
)


def to_persona_record(session_id: str, persona: Persona) -> PersonaRecord:
    return PersonaRecord(
        session_id=session_id,
        external_id=persona.persona_id,
        name=persona.name,
        age=persona.age,
        gender=persona.gender,
        race=persona.race,
        education=persona.education,
        household_income=float(persona.household_income),
        housing_costs=float(persona.housing_costs),
        marital_status=persona.marital_status,
        children=persona.children,
        occupation=persona.occupation,
        household_composition=persona.household_composition,
        neighborhood_history=persona.neighborhood_history,
        civic_engagement=persona.civic_engagement,
        primary_concerns=list(persona.primary_concerns),
        goals=list(persona.goals),
        traits=list(persona.traits),
        attributes=dict(persona.metadata or {}),
    )


def to_persona_response_record(persona_record_id: str, response: PersonaResponse) -> PersonaResponseRecord:
    return PersonaResponseRecord(
        persona_id=persona_record_id,
        decision=response.decision,
        confidence=float(response.confidence),
        rationale=response.rationale,
        follow_up_questions=list(response.follow_up_questions),
        suggested_incentives=list(response.suggested_incentives),
        decision_metadata=dict(response.metadata or {}),
    )


def to_summary_record(session_id: str, summary: ScenarioSummary) -> ScenarioSummaryRecord:
    return ScenarioSummaryRecord(
        session_id=session_id,
        positives=list(summary.positives),
        negatives=list(summary.negatives),
        recommendations=list(summary.recommendations),
        risk_score=summary.risk_score,
        narrative=summary.narrative,
    )


def persona_from_record(record: PersonaRecord) -> Persona:
    return Persona(
        persona_id=record.external_id,
        name=record.name,
        age=record.age,
        gender=record.gender,
        race=record.race,
        education=record.education,
        household_income=record.household_income,
        housing_costs=record.housing_costs,
        marital_status=record.marital_status,
        children=record.children,
        occupation=record.occupation,
        household_composition=record.household_composition,
        neighborhood_history=record.neighborhood_history,
        civic_engagement=record.civic_engagement,
        primary_concerns=list(record.primary_concerns or []),
        goals=list(record.goals or []),
        traits=list(record.traits or []),
        metadata=dict(record.attributes or {}),
    )


def persona_response_from_record(
    persona_external_id: str, record: PersonaResponseRecord
) -> PersonaResponse:
    return PersonaResponse(
        persona_id=persona_external_id,
        decision=record.decision,
        confidence=record.confidence,
        rationale=record.rationale,
        follow_up_questions=list(record.follow_up_questions or []),
        suggested_incentives=list(record.suggested_incentives or []),
        metadata=dict(record.decision_metadata or {}),
    )


def summary_from_record(record: ScenarioSummaryRecord) -> ScenarioSummary:
    return ScenarioSummary(
        session_id=record.session_id,
        positives=list(record.positives or []),
        negatives=list(record.negatives or []),
        recommendations=list(record.recommendations or []),
        risk_score=record.risk_score,
        narrative=record.narrative,
    )


def message_from_record(record: PersonaMessageRecord) -> dict:
    metadata = record.message_metadata or {}
    return {
        "id": record.id,
        "session_id": record.session_id,
        "persona_id": metadata.get("persona_external_id"),
        "sender_type": record.sender_type,
        "content": record.content,
        "metadata": metadata,
        "created_at": record.created_at.isoformat(),
    }
