"""ORM models for BlockQuote persistence."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import List, Optional

from sqlalchemy import (
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.sqlite import JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base


def _uuid() -> str:
    return str(uuid.uuid4())


class ScenarioSession(Base):
    """Top-level scenario container."""

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    city: Mapped[str] = mapped_column(String, default="Jacksonville")
    housing_plan: Mapped[str] = mapped_column(Text)
    persona_count: Mapped[int] = mapped_column(Integer, default=25)
    census_tracts: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    personas: Mapped[List["PersonaRecord"]] = relationship(
        back_populates="session", cascade="all, delete-orphan"
    )
    messages: Mapped[List["PersonaMessageRecord"]] = relationship(
        back_populates="session", cascade="all, delete-orphan"
    )
    summary: Mapped[Optional["ScenarioSummaryRecord"]] = relationship(
        back_populates="session", cascade="all, delete-orphan", uselist=False
    )


class PersonaRecord(Base):
    """Stored persona data."""

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    session_id: Mapped[str] = mapped_column(
        String, ForeignKey("scenariosession.id", ondelete="CASCADE"), index=True
    )
    external_id: Mapped[str] = mapped_column(String, index=True)
    name: Mapped[str] = mapped_column(String)
    age: Mapped[int] = mapped_column(Integer)
    gender: Mapped[str] = mapped_column(String)
    race: Mapped[str] = mapped_column(String)
    education: Mapped[str] = mapped_column(String)
    household_income: Mapped[float] = mapped_column(Float)
    housing_costs: Mapped[float] = mapped_column(Float)
    marital_status: Mapped[str] = mapped_column(String)
    children: Mapped[int] = mapped_column(Integer)
    occupation: Mapped[str] = mapped_column(String)
    household_composition: Mapped[str] = mapped_column(Text)
    neighborhood_history: Mapped[str] = mapped_column(Text)
    civic_engagement: Mapped[str] = mapped_column(Text)
    primary_concerns: Mapped[List[str]] = mapped_column(JSON)
    goals: Mapped[List[str]] = mapped_column(JSON)
    traits: Mapped[List[str]] = mapped_column(JSON)
    attributes: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    session: Mapped[ScenarioSession] = relationship(back_populates="personas")
    responses: Mapped[List["PersonaResponseRecord"]] = relationship(
        back_populates="persona", cascade="all, delete-orphan"
    )

    __table_args__ = (
        UniqueConstraint("session_id", "external_id", name="uq_persona_session_external"),
    )


class PersonaResponseRecord(Base):
    """Persona move/stay decision record."""

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    persona_id: Mapped[str] = mapped_column(
        String, ForeignKey("personarecord.id", ondelete="CASCADE"), index=True
    )
    decision: Mapped[str] = mapped_column(String)
    confidence: Mapped[float] = mapped_column(Float)
    rationale: Mapped[str] = mapped_column(Text)
    follow_up_questions: Mapped[List[str]] = mapped_column(JSON)
    suggested_incentives: Mapped[List[str]] = mapped_column(JSON)
    decision_metadata: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    persona: Mapped[PersonaRecord] = relationship(back_populates="responses")


class ScenarioSummaryRecord(Base):
    """Stores aggregated summary for a session."""

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    session_id: Mapped[str] = mapped_column(
        String, ForeignKey("scenariosession.id", ondelete="CASCADE"), unique=True
    )
    positives: Mapped[List[str]] = mapped_column(JSON)
    negatives: Mapped[List[str]] = mapped_column(JSON)
    recommendations: Mapped[List[str]] = mapped_column(JSON)
    risk_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    narrative: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    session: Mapped[ScenarioSession] = relationship(back_populates="summary")


class PersonaMessageRecord(Base):
    """Conversation log with personas or summary agent."""

    id: Mapped[str] = mapped_column(String, primary_key=True, default=_uuid)
    session_id: Mapped[str] = mapped_column(
        String, ForeignKey("scenariosession.id", ondelete="CASCADE"), index=True
    )
    persona_id: Mapped[Optional[str]] = mapped_column(
        String, ForeignKey("personarecord.id", ondelete="SET NULL"), nullable=True
    )
    sender_type: Mapped[str] = mapped_column(String)  # e.g. "user", "persona", "summary_agent"
    content: Mapped[str] = mapped_column(Text)
    message_metadata: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    session: Mapped[ScenarioSession] = relationship(back_populates="messages")
    persona: Mapped[Optional[PersonaRecord]] = relationship()
