"""Service layer coordinating persona generation, persistence, and edits."""

from __future__ import annotations

import logging
from typing import Dict, List, Optional, Sequence, Tuple

from sqlalchemy.orm import Session

from ..clients.openai_client import OpenAIClient, get_openai_client
from ..config import get_settings
from ..census_loader import CensusTract, load_tracts, select_default_tracts
from ..db.models import PersonaRecord, ScenarioSession, PersonaMessageRecord
from ..persona_generation.mock_generator import generate_mock_personas
from ..persona_generation.mock_responses import (
    generate_persona_responses as mock_generate_persona_responses,
    synthesize_summary as mock_synthesize_summary,
)
from ..persona_generation.mock_chat import (
    generate_persona_reply as mock_generate_persona_reply,
    generate_summary_reply as mock_generate_summary_reply,
)
from ..persona_generation.schema import Persona, PersonaResponse, ScenarioSummary
from .serializers import (
    persona_from_record,
    persona_response_from_record,
    summary_from_record,
    to_persona_record,
    to_persona_response_record,
    to_summary_record,
    message_from_record,
)

logger = logging.getLogger(__name__)

DEFAULT_CITY = "Jacksonville"
PERSONA_MUTABLE_FIELDS = {
    "name",
    "age",
    "gender",
    "race",
    "education",
    "household_income",
    "housing_costs",
    "marital_status",
    "children",
    "occupation",
    "household_composition",
    "neighborhood_history",
    "civic_engagement",
    "primary_concerns",
    "goals",
    "traits",
    "metadata",
}


class PersonaService:
    """Handles persona generation pipelines and persistence."""

    def __init__(self, db: Session, openai_client: Optional[OpenAIClient] = None):
        self.db = db
        self.settings = get_settings()
        self.openai_client = openai_client or self._init_openai_client()

    # ------------------------------------------------------------------
    # Session lifecycle
    # ------------------------------------------------------------------
    def create_session(
        self,
        *,
        city: str,
        census_tracts: Sequence[str] | None,
        persona_count: int,
        housing_plan: str,
        seed: int | None = None,
    ) -> Tuple[ScenarioSession, List[Persona], List[PersonaResponse], Optional[ScenarioSummary]]:
        if city != DEFAULT_CITY:
            raise ValueError(f"City '{city}' unsupported. Only {DEFAULT_CITY} is available.")

        tracts = self._select_tracts(census_tracts)
        personas = self._generate_personas(city, persona_count, housing_plan, tracts, seed=seed)

        session_record = ScenarioSession(
            city=city,
            housing_plan=housing_plan,
            persona_count=persona_count,
            census_tracts=list(census_tracts) if census_tracts else None,
        )
        self.db.add(session_record)
        self.db.flush()

        persona_records: Dict[str, PersonaRecord] = {}
        for persona in personas:
            record = to_persona_record(session_record.id, persona)
            session_record.personas.append(record)
            persona_records[persona.persona_id] = record
        self.db.flush()

        responses = self._generate_responses(housing_plan, personas)
        for response in responses:
            persona_record = persona_records.get(response.persona_id)
            if not persona_record:
                logger.warning("No persona record found for response persona_id=%s", response.persona_id)
                continue
            self._store_response(persona_record, response)

        summary = self._generate_summary(session_record, self._collect_responses(session_record))
        if summary:
            session_record.summary = to_summary_record(session_record.id, summary)

        self.db.commit()
        self.db.refresh(session_record)
        return session_record, personas, responses, summary

    def list_sessions(self, limit: int = 20) -> List[ScenarioSession]:
        return (
            self.db.query(ScenarioSession)
            .order_by(ScenarioSession.created_at.desc())
            .limit(limit)
            .all()
        )

    def get_session(self, session_id: str) -> ScenarioSession:
        session = (
            self.db.query(ScenarioSession)
            .filter(ScenarioSession.id == session_id)
            .first()
        )
        if not session:
            raise ValueError("Session not found.")
        return session

    def get_session_personas(self, session: ScenarioSession) -> List[Persona]:
        return [persona_from_record(record) for record in session.personas]

    def get_session_responses(self, session: ScenarioSession) -> List[PersonaResponse]:
        return self._collect_responses(session)

    def get_session_summary(self, session: ScenarioSession) -> Optional[ScenarioSummary]:
        if not session.summary:
            return None
        return summary_from_record(session.summary)

    # ------------------------------------------------------------------
    # Persona CRUD
    # ------------------------------------------------------------------
    def add_persona(
        self,
        session_id: str,
        persona_payload: Dict,
    ) -> Tuple[Persona, PersonaResponse, Optional[ScenarioSummary]]:
        session = self.get_session(session_id)
        persona = self._persona_from_payload(session, persona_payload)

        if any(p.external_id == persona.persona_id for p in session.personas):
            raise ValueError(f"Persona ID '{persona.persona_id}' already exists in this session.")

        record = to_persona_record(session.id, persona)
        session.personas.append(record)
        self.db.flush()
        session.persona_count = len(session.personas)

        response = self._generate_persona_response(session.housing_plan, persona)
        self._store_response(record, response)

        summary = self._refresh_summary(session)

        self.db.commit()
        self.db.refresh(session)
        return persona, response, summary

    def update_persona(
        self,
        session_id: str,
        persona_id: str,
        updates: Dict,
    ) -> Tuple[Persona, PersonaResponse, Optional[ScenarioSummary]]:
        session = self.get_session(session_id)
        record = self._get_persona_record(session, persona_id)

        self._apply_persona_updates(record, updates)
        persona = persona_from_record(record)

        response = self._generate_persona_response(session.housing_plan, persona)
        self._store_response(record, response)

        summary = self._refresh_summary(session)

        self.db.commit()
        self.db.refresh(record)
        return persona, response, summary

    def delete_persona(
        self,
        session_id: str,
        persona_id: str,
    ) -> Optional[ScenarioSummary]:
        session = self.get_session(session_id)
        record = self._get_persona_record(session, persona_id)

        self.db.delete(record)
        self.db.flush()
        session.persona_count = len(session.personas)

        summary = self._refresh_summary(session)
        self.db.commit()
        return summary

    # ------------------------------------------------------------------
    # Response regeneration
    # ------------------------------------------------------------------
    def regenerate_responses(
        self,
        session_id: str,
        persona_ids: Optional[Sequence[str]] = None,
        refresh_summary: bool = True,
    ) -> Tuple[List[PersonaResponse], Optional[ScenarioSummary]]:
        session = self.get_session(session_id)

        if persona_ids:
            target_records = [self._get_persona_record(session, pid) for pid in persona_ids]
        else:
            target_records = list(session.personas)

        personas = [persona_from_record(record) for record in target_records]
        responses = self._generate_responses(session.housing_plan, personas)

        for record, response in zip(target_records, responses, strict=False):
            self._store_response(record, response)

        summary = self._refresh_summary(session) if refresh_summary else self.get_session_summary(session)

        self.db.commit()
        refreshed_responses = [
            persona_response_from_record(record.external_id, record.responses[-1])
            for record in target_records
        ]
        return refreshed_responses, summary

    # ------------------------------------------------------------------
    # Messaging
    # ------------------------------------------------------------------
    def get_messages(
        self,
        session_id: str,
        persona_id: Optional[str] = None,
        limit: int = 100,
    ) -> List[dict]:
        session = self.get_session(session_id)
        query = (
            self.db.query(PersonaMessageRecord)
            .filter(PersonaMessageRecord.session_id == session.id)
            .order_by(PersonaMessageRecord.created_at.asc())
        )
        if persona_id:
            persona_record = self._get_persona_record(session, persona_id)
            query = query.filter(PersonaMessageRecord.persona_id == persona_record.id)
        else:
            query = query.filter(PersonaMessageRecord.persona_id.is_(None))
        if limit > 0:
            query = query.limit(limit)
        records = query.all()
        return [message_from_record(record) for record in records]

    def send_summary_message(
        self,
        session_id: str,
        content: str,
    ) -> Tuple[dict, dict]:
        session = self.get_session(session_id)
        user_record = PersonaMessageRecord(
            session_id=session.id,
            persona_id=None,
            sender_type="user",
            content=content,
            message_metadata={"target": "summary_agent"},
        )
        self.db.add(user_record)
        self.db.flush()

        history_records = self._message_history_records(session, None)
        history_payload = [
            {"sender_type": record.sender_type, "content": record.content}
            for record in history_records
        ]
        persona_responses = self._collect_responses(session)
        summary = self.get_session_summary(session)
        reply_text = self._generate_summary_chat_reply(
            session=session,
            summary=summary,
            persona_responses=persona_responses,
            history=history_payload,
            user_message=content,
        )

        agent_record = PersonaMessageRecord(
            session_id=session.id,
            persona_id=None,
            sender_type="summary_agent",
            content=reply_text,
            message_metadata={"target": "summary_agent"},
        )
        self.db.add(agent_record)
        self.db.commit()
        self.db.refresh(user_record)
        self.db.refresh(agent_record)
        return message_from_record(user_record), message_from_record(agent_record)

    def send_persona_message(
        self,
        session_id: str,
        persona_id: str,
        content: str,
    ) -> Tuple[dict, dict]:
        session = self.get_session(session_id)
        persona_record = self._get_persona_record(session, persona_id)
        persona = persona_from_record(persona_record)

        user_record = PersonaMessageRecord(
            session_id=session.id,
            persona_id=persona_record.id,
            sender_type="user",
            content=content,
            message_metadata={"target": "persona", "persona_external_id": persona_id},
        )
        self.db.add(user_record)
        self.db.flush()

        history_records = self._message_history_records(session, persona_record)
        history_payload = [
            {"sender_type": record.sender_type, "content": record.content}
            for record in history_records
        ]

        reply_text = self._generate_persona_chat_reply(
            session=session,
            persona=persona,
            history=history_payload,
            user_message=content,
        )

        persona_reply_record = PersonaMessageRecord(
            session_id=session.id,
            persona_id=persona_record.id,
            sender_type="persona",
            content=reply_text,
            message_metadata={"target": "persona", "persona_external_id": persona_id},
        )
        self.db.add(persona_reply_record)
        self.db.commit()
        self.db.refresh(user_record)
        self.db.refresh(persona_reply_record)
        return message_from_record(user_record), message_from_record(persona_reply_record)

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------
    def _init_openai_client(self) -> Optional[OpenAIClient]:
        if not self.settings.openai_api_key:
            return None
        try:
            return get_openai_client()
        except Exception as exc:  # pragma: no cover - external dependency
            logger.warning("Failed to initialise OpenAI client: %s", exc)
            return None

    def _select_tracts(self, census_tracts: Sequence[str] | None) -> List[CensusTract]:
        tracts = load_tracts()
        if census_tracts:
            tract_set = set(census_tracts)
            filtered = [tract for tract in tracts if tract.geoid in tract_set]
            if not filtered:
                raise ValueError("No census tracts found for the supplied GEOIDs.")
            return filtered
        default_geoids = select_default_tracts(tracts)
        default_set = set(default_geoids)
        return [tract for tract in tracts if tract.geoid in default_set]

    def _generate_personas(
        self,
        city: str,
        persona_count: int,
        housing_plan: str,
        tracts: Sequence[CensusTract],
        seed: int | None = None,
    ) -> List[Persona]:
        if self.openai_client:
            try:
                return self.openai_client.generate_personas(
                    city=city,
                    requested_persona_count=persona_count,
                    tracts=tracts,
                    housing_plan=housing_plan,
                    selected_tracts=[tract.geoid for tract in tracts],
                )
            except Exception as exc:  # pragma: no cover - upstream issues
                logger.error("OpenAI persona generation failed: %s", exc, exc_info=True)

        return generate_mock_personas(
            city=city,
            tracts=tracts,
            persona_count=persona_count,
            seed=seed,
        )

    def _generate_responses(self, housing_plan: str, personas: Sequence[Persona]) -> List[PersonaResponse]:
        if not personas:
            return []
        if self.openai_client:
            try:
                return self.openai_client.generate_persona_responses(
                    housing_plan=housing_plan,
                    personas=personas,
                )
            except Exception as exc:  # pragma: no cover
                logger.error("OpenAI persona response generation failed: %s", exc, exc_info=True)
        return list(mock_generate_persona_responses(housing_plan, personas))

    def _generate_persona_response(self, housing_plan: str, persona: Persona) -> PersonaResponse:
        responses = self._generate_responses(housing_plan, [persona])
        return responses[0]

    def _generate_summary(
        self,
        session: ScenarioSession,
        responses: Sequence[PersonaResponse],
    ) -> Optional[ScenarioSummary]:
        if not responses:
            return None

        if self.openai_client:
            try:
                return self.openai_client.generate_summary(
                    session_id=session.id,
                    housing_plan=session.housing_plan,
                    persona_responses=responses,
                )
            except Exception as exc:  # pragma: no cover
                logger.error("OpenAI summary generation failed: %s", exc, exc_info=True)

        return mock_synthesize_summary(
            session_id=session.id,
            responses=responses,
            housing_plan=session.housing_plan,
        )

    def _generate_summary_chat_reply(
        self,
        *,
        session: ScenarioSession,
        summary: ScenarioSummary | None,
        persona_responses: Sequence[PersonaResponse],
        history: Sequence[dict],
        user_message: str,
    ) -> str:
        if self.openai_client:
            try:
                return self.openai_client.generate_summary_chat_reply(
                    housing_plan=session.housing_plan,
                    summary=summary,
                    persona_responses=persona_responses,
                    history=history,
                    user_message=user_message,
                )
            except Exception as exc:  # pragma: no cover
                logger.error("OpenAI summary chat failed: %s", exc, exc_info=True)
        return mock_generate_summary_reply(
            housing_plan=session.housing_plan,
            summary=summary,
            persona_responses=persona_responses,
            history=history,
            user_message=user_message,
        )

    def _generate_persona_chat_reply(
        self,
        *,
        session: ScenarioSession,
        persona: Persona,
        history: Sequence[dict],
        user_message: str,
    ) -> str:
        if self.openai_client:
            try:
                return self.openai_client.generate_persona_chat_reply(
                    persona=persona,
                    housing_plan=session.housing_plan,
                    history=history,
                    user_message=user_message,
                )
            except Exception as exc:  # pragma: no cover
                logger.error("OpenAI persona chat failed: %s", exc, exc_info=True)
        return mock_generate_persona_reply(
            persona=persona,
            housing_plan=session.housing_plan,
            history=history,
            user_message=user_message,
        )

    def _collect_responses(self, session: ScenarioSession) -> List[PersonaResponse]:
        responses: List[PersonaResponse] = []
        for persona_record in session.personas:
            if not persona_record.responses:
                continue
            latest = max(persona_record.responses, key=lambda r: r.created_at)
            responses.append(persona_response_from_record(persona_record.external_id, latest))
        return responses

    def _store_response(self, persona_record: PersonaRecord, response: PersonaResponse) -> None:
        persona_record.responses.clear()
        persona_record.responses.append(to_persona_response_record(persona_record.id, response))
        self.db.flush()

    def _refresh_summary(self, session: ScenarioSession) -> Optional[ScenarioSummary]:
        responses = self._collect_responses(session)
        summary = self._generate_summary(session, responses)

        if not summary:
            if session.summary:
                self.db.delete(session.summary)
                session.summary = None
                self.db.flush()
            return None

        if session.summary:
            session.summary.positives = summary.positives
            session.summary.negatives = summary.negatives
            session.summary.recommendations = summary.recommendations
            session.summary.risk_score = summary.risk_score
            session.summary.narrative = summary.narrative
        else:
            session.summary = to_summary_record(session.id, summary)
        self.db.flush()
        return summary

    def _message_history_records(
        self,
        session: ScenarioSession,
        persona: Optional[PersonaRecord],
    ) -> List[PersonaMessageRecord]:
        query = (
            self.db.query(PersonaMessageRecord)
            .filter(PersonaMessageRecord.session_id == session.id)
            .order_by(PersonaMessageRecord.created_at.asc())
        )
        if persona is None:
            query = query.filter(PersonaMessageRecord.persona_id.is_(None))
        else:
            query = query.filter(PersonaMessageRecord.persona_id == persona.id)
        return query.all()

    def _get_persona_record(self, session: ScenarioSession, persona_id: str) -> PersonaRecord:
        for record in session.personas:
            if record.external_id == persona_id:
                return record
        raise ValueError(f"Persona '{persona_id}' not found in session.")

    def _apply_persona_updates(self, record: PersonaRecord, updates: Dict) -> None:
        for field, value in updates.items():
            if field not in PERSONA_MUTABLE_FIELDS or value is None:
                continue
            if field == "metadata":
                record.attributes = dict(value)
            elif field in {"primary_concerns", "goals", "traits"}:
                setattr(record, field, list(value))
            elif field in {"household_income", "housing_costs"}:
                setattr(record, field, float(value))
            else:
                setattr(record, field, value)
        self.db.flush()

    def _persona_from_payload(self, session: ScenarioSession, payload: Dict) -> Persona:
        missing = [key for key in PERSONA_MUTABLE_FIELDS - {"metadata"} if key not in payload]
        if missing:
            raise ValueError(f"Missing required persona fields: {', '.join(sorted(missing))}")

        persona_id = payload.get("persona_id") or self._generate_persona_id(session)
        metadata = payload.get("metadata") or {}

        return Persona(
            persona_id=persona_id,
            name=payload["name"],
            age=payload["age"],
            gender=payload["gender"],
            race=payload["race"],
            education=payload["education"],
            household_income=float(payload["household_income"]),
            housing_costs=float(payload["housing_costs"]),
            marital_status=payload["marital_status"],
            children=payload["children"],
            occupation=payload["occupation"],
            household_composition=payload["household_composition"],
            neighborhood_history=payload["neighborhood_history"],
            civic_engagement=payload["civic_engagement"],
            primary_concerns=list(payload["primary_concerns"]),
            goals=list(payload["goals"]),
            traits=list(payload["traits"]),
            metadata=dict(metadata),
        )

    def _generate_persona_id(self, session: ScenarioSession) -> str:
        base = session.id.split("-")[0][:8]
        index = len(session.personas) + 1
        return f"{base}-{index:02d}"
