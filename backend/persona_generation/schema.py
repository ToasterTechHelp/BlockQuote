"""Data structures describing generated personas and related artifacts."""

from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional


@dataclass
class Persona:
    """Represents a synthetic resident persona generated from census data."""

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
    primary_concerns: List[str] = field(default_factory=list)
    goals: List[str] = field(default_factory=list)
    traits: List[str] = field(default_factory=list)
    metadata: Dict[str, Any] = field(default_factory=dict)


@dataclass
class PersonaResponse:
    """Persona reaction to a proposed housing plan."""

    persona_id: str
    decision: str  # "move" or "stay"
    confidence: float
    rationale: str
    follow_up_questions: List[str] = field(default_factory=list)
    suggested_incentives: List[str] = field(default_factory=list)
    metadata: Dict[str, Any] = field(default_factory=dict)


@dataclass
class ScenarioSummary:
    """Aggregated insight over all persona responses."""

    session_id: str
    positives: List[str]
    negatives: List[str]
    recommendations: List[str]
    risk_score: Optional[float] = None
    narrative: Optional[str] = None
