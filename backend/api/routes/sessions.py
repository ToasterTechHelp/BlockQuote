"""Session management endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ...db.session import get_db
from ...services.persona_service import PersonaService
from ..schemas import (
    MessageCreate,
    MessageOut,
    MessageThreadOut,
    PersonaCreate,
    PersonaMutationResponse,
    PersonaOut,
    PersonaResponseOut,
    PersonaUpdate,
    ResponseRegenerateRequest,
    ResponseRegenerateResult,
    ScenarioSummaryOut,
    SessionDetailOut,
    SessionMetaOut,
)

router = APIRouter()


@router.get("/", response_model=list[SessionMetaOut])
def list_sessions(db: Session = Depends(get_db)) -> list[SessionMetaOut]:
    service = PersonaService(db)
    sessions = service.list_sessions()
    return [
        SessionMetaOut(
            session_id=session.id,
            city=session.city,
            persona_count=session.persona_count,
            census_tracts=session.census_tracts,
            created_at=session.created_at.isoformat(),
            updated_at=session.updated_at.isoformat(),
        )
        for session in sessions
    ]


@router.get("/{session_id}", response_model=SessionDetailOut)
def get_session_detail(session_id: str, db: Session = Depends(get_db)) -> SessionDetailOut:
    service = PersonaService(db)
    try:
        session_record = service.get_session(session_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    persona_models = service.get_session_personas(session_record)
    response_models = service.get_session_responses(session_record)
    summary_model = service.get_session_summary(session_record)

    personas_payload = [PersonaOut.model_validate(per.__dict__) for per in persona_models]
    responses_payload = [PersonaResponseOut.model_validate(res.__dict__) for res in response_models]
    summary_payload = (
        ScenarioSummaryOut.model_validate(summary_model.__dict__) if summary_model else None
    )

    session_meta = SessionMetaOut(
        session_id=session_record.id,
        city=session_record.city,
        persona_count=session_record.persona_count,
        census_tracts=session_record.census_tracts,
        created_at=session_record.created_at.isoformat(),
        updated_at=session_record.updated_at.isoformat(),
    )

    return SessionDetailOut(
        session=session_meta,
        personas=personas_payload,
        responses=responses_payload,
        summary=summary_payload,
    )


@router.post(
    "/{session_id}/personas",
    response_model=PersonaMutationResponse,
    status_code=201,
)
def add_persona(
    session_id: str,
    payload: PersonaCreate,
    db: Session = Depends(get_db),
) -> PersonaMutationResponse:
    service = PersonaService(db)
    try:
        persona, response, summary = service.add_persona(session_id, payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return PersonaMutationResponse(
        persona=PersonaOut.model_validate(persona.__dict__),
        response=(
            PersonaResponseOut.model_validate(response.__dict__) if response else None
        ),
        summary=ScenarioSummaryOut.model_validate(summary.__dict__) if summary else None,
    )


@router.patch(
    "/{session_id}/personas/{persona_id}",
    response_model=PersonaMutationResponse,
)
def update_persona(
    session_id: str,
    persona_id: str,
    payload: PersonaUpdate,
    db: Session = Depends(get_db),
) -> PersonaMutationResponse:
    updates = payload.to_update_dict()
    if not updates:
        raise HTTPException(status_code=400, detail="No persona fields supplied for update.")

    service = PersonaService(db)
    try:
        persona, response, summary = service.update_persona(session_id, persona_id, updates)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    return PersonaMutationResponse(
        persona=PersonaOut.model_validate(persona.__dict__),
        response=(
            PersonaResponseOut.model_validate(response.__dict__) if response else None
        ),
        summary=ScenarioSummaryOut.model_validate(summary.__dict__) if summary else None,
    )


@router.delete(
    "/{session_id}/personas/{persona_id}",
    response_model=SessionDetailOut,
)
def delete_persona(session_id: str, persona_id: str, db: Session = Depends(get_db)) -> SessionDetailOut:
    service = PersonaService(db)
    try:
        summary = service.delete_persona(session_id, persona_id)
        session_record = service.get_session(session_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    persona_models = service.get_session_personas(session_record)
    response_models = service.get_session_responses(session_record)
    summary_payload = (
        ScenarioSummaryOut.model_validate(summary.__dict__) if summary else None
    )

    personas_payload = [PersonaOut.model_validate(per.__dict__) for per in persona_models]
    responses_payload = [PersonaResponseOut.model_validate(res.__dict__) for res in response_models]

    session_meta = SessionMetaOut(
        session_id=session_record.id,
        city=session_record.city,
        persona_count=session_record.persona_count,
        census_tracts=session_record.census_tracts,
        created_at=session_record.created_at.isoformat(),
        updated_at=session_record.updated_at.isoformat(),
    )

    return SessionDetailOut(
        session=session_meta,
        personas=personas_payload,
        responses=responses_payload,
        summary=summary_payload,
    )


@router.post(
    "/{session_id}/responses/regenerate",
    response_model=ResponseRegenerateResult,
)
def regenerate_responses(
    session_id: str,
    payload: ResponseRegenerateRequest,
    db: Session = Depends(get_db),
) -> ResponseRegenerateResult:
    service = PersonaService(db)
    responses, summary = service.regenerate_responses(
        session_id=session_id,
        persona_ids=payload.persona_ids,
        refresh_summary=payload.refresh_summary,
    )

    response_payload = [PersonaResponseOut.model_validate(res.__dict__) for res in responses]
    summary_payload = (
        ScenarioSummaryOut.model_validate(summary.__dict__) if summary else None
    )
    return ResponseRegenerateResult(responses=response_payload, summary=summary_payload)


@router.get("/{session_id}/messages", response_model=MessageThreadOut)
def list_messages(
    session_id: str,
    persona_id: str | None = None,
    limit: int = 100,
    db: Session = Depends(get_db),
) -> MessageThreadOut:
    service = PersonaService(db)
    try:
        messages = service.get_messages(session_id, persona_id=persona_id, limit=limit)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    payload = [MessageOut.model_validate(item) for item in messages]
    return MessageThreadOut(messages=payload)


@router.post(
    "/{session_id}/messages",
    response_model=MessageThreadOut,
    status_code=201,
)
def send_message(
    session_id: str,
    payload: MessageCreate,
    db: Session = Depends(get_db),
) -> MessageThreadOut:
    service = PersonaService(db)
    try:
        if payload.persona_id:
            user_msg, ai_msg = service.send_persona_message(
                session_id=session_id,
                persona_id=payload.persona_id,
                content=payload.content,
            )
        else:
            user_msg, ai_msg = service.send_summary_message(
                session_id=session_id,
                content=payload.content,
            )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    messages = [
        MessageOut.model_validate(user_msg),
        MessageOut.model_validate(ai_msg),
    ]
    return MessageThreadOut(messages=messages)
