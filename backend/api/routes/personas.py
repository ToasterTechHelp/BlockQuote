"""Persona-related API endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from ...db.session import get_db
from ...services.persona_service import PersonaService
from ..schemas import PersonaOut, PersonaResponseOut, ScenarioSummaryOut


class PersonaGenerationRequest(BaseModel):
    city: str = Field(default="Jacksonville")
    census_tracts: list[str] | None = None
    persona_count: int = Field(default=25, ge=1, le=100)
    housing_plan: str
    seed: int | None = Field(default=None, description="Optional deterministic seed for reproducibility.")


class PersonaGenerationResponse(BaseModel):
    session_id: str
    personas: list[PersonaOut]
    responses: list[PersonaResponseOut] = Field(default_factory=list)
    summary: ScenarioSummaryOut | None = None


router = APIRouter()


@router.post("/generate", response_model=PersonaGenerationResponse)
def generate_personas(
    payload: PersonaGenerationRequest,
    db: Session = Depends(get_db),
) -> PersonaGenerationResponse:
    service = PersonaService(db)
    try:
        session_record, personas, responses, summary = service.create_session(
            city=payload.city,
            census_tracts=payload.census_tracts,
            persona_count=payload.persona_count,
            housing_plan=payload.housing_plan,
            seed=payload.seed,
        )
    except ValueError as exc:  # pragma: no cover - simple validation path
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    persona_payload = [PersonaOut.model_validate(per.__dict__) for per in personas]
    response_payload = [
        PersonaResponseOut.model_validate(res.__dict__) for res in responses
    ] if responses else []
    summary_payload = (
        ScenarioSummaryOut.model_validate(summary.__dict__) if summary else None
    )

    return PersonaGenerationResponse(
        session_id=session_record.id,
        personas=persona_payload,
        responses=response_payload,
        summary=summary_payload,
    )
