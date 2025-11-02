"""Mock move/stay responses and scenario summary generation."""

from __future__ import annotations

import re
from collections import Counter
from dataclasses import dataclass
from typing import Dict, Iterable, List, Sequence

from .mock_generator import BASE_CONCERNS
from .schema import Persona, PersonaResponse, ScenarioSummary


FEATURE_KEYWORDS: Dict[str, Iterable[str]] = {
    "affordability": ["affordable", "below market", "income-restricted", "voucher", "subsidized", "mixed-income"],
    "family": ["childcare", "school", "playground", "after-school", "family"],
    "transit": ["bus", "transit", "rail", "shuttle", "bike", "walk", "sidewalk"],
    "health": ["clinic", "health", "medical", "hospital", "urgent care"],
    "employment": ["job", "workforce", "training", "apprentice", "employment"],
    "greenspace": ["park", "trail", "green", "open space", "community garden"],
    "retail": ["retail", "grocery", "market", "shop", "store", "restaurant"],
    "safety": ["lighting", "safety", "security"],
}

TAG_SUMMARIES_POSITIVE: Dict[str, str] = {
    "affordability": "Lower, predictable rents resonate strongly with cost-burdened renters.",
    "family": "Childcare and family amenities are convincing for caregivers.",
    "transit": "Transit and walkability upgrades appeal to commuters.",
    "health": "On-site health services build trust with seniors and caregivers.",
    "greenspace": "Greenspace and recreation help signal quality-of-life upgrades.",
    "retail": "Retail promises convenience the community lacks today.",
    "safety": "Safety upgrades reassure residents worried about crime.",
    "community": "Opportunities for community voice make residents feel heard.",
}

TAG_SUMMARIES_NEGATIVE: Dict[str, str] = {
    "affordability": "Residents need firmer guarantees that rents and fees stay manageable.",
    "stability": "Long-time homeowners worry about taxes and culture shifts.",
    "family": "Caregivers want clearer commitments on school zoning and programming.",
    "transit": "Transit coverage gaps leave commuters unconvinced.",
    "health": "Health access plans feel under-specified.",
    "greenspace": "Lack of green buffers raises concerns about livability.",
    "retail": "Retail mix may not match everyday needs (grocers, pharmacies).",
    "safety": "Security and lighting plans need more detail.",
}


@dataclass
class PlanSignals:
    affordability: bool
    estimated_rent: float | None
    unit_count: int | None
    amenities: List[str]
    tags: List[str]


def generate_persona_responses(
    housing_plan: str,
    personas: Sequence[Persona],
    seed: int | None = None,
) -> List[PersonaResponse]:
    plan_signals = _analyze_housing_plan(housing_plan.lower())
    responses: List[PersonaResponse] = []

    for persona in personas:
        response = _evaluate_persona(persona, plan_signals)
        responses.append(response)

    return responses


def synthesize_summary(
    session_id: str,
    responses: Sequence[PersonaResponse],
    housing_plan: str,
) -> ScenarioSummary:
    total = len(responses)
    move_count = sum(1 for response in responses if response.decision == "move")
    stay_count = total - move_count

    positive_counts: Counter[str] = Counter()
    negative_counts: Counter[str] = Counter()
    for response in responses:
        metadata = response.metadata or {}
        positive_counts.update(metadata.get("positive_tags", []))
        negative_counts.update(metadata.get("negative_tags", []))

    positives = _summarize_tags(positive_counts, TAG_SUMMARIES_POSITIVE, 3)
    negatives = _summarize_tags(negative_counts, TAG_SUMMARIES_NEGATIVE, 3)
    recommendations = _craft_recommendations(move_count, stay_count, positive_counts, negative_counts)

    narrative = (
        f"{move_count} of {total} personas are ready to move, "
        f"while {stay_count} prefer to remain in their current housing. "
        "The housing plan mentions key elements such as "
        f"{_highlight_plan_elements(housing_plan)}."
    )
    risk_score = round((stay_count / total) * 100, 1) if total else 0.0

    return ScenarioSummary(
        session_id=session_id,
        positives=positives,
        negatives=negatives,
        recommendations=recommendations,
        risk_score=risk_score,
        narrative=narrative,
    )


def _analyze_housing_plan(plan_lower: str) -> PlanSignals:
    affordability = any(keyword in plan_lower for keyword in FEATURE_KEYWORDS["affordability"])
    estimated_rent = _extract_currency(plan_lower)
    unit_count = _extract_unit_count(plan_lower)

    amenities: List[str] = []
    tags: List[str] = []
    for tag, keywords in FEATURE_KEYWORDS.items():
        if tag == "affordability":
            continue
        if any(keyword in plan_lower for keyword in keywords):
            tags.append(tag)
            amenities.append(tag)

    if affordability:
        tags.append("affordability")

    return PlanSignals(
        affordability=affordability,
        estimated_rent=estimated_rent,
        unit_count=unit_count,
        amenities=amenities,
        tags=tags,
    )


def _evaluate_persona(persona: Persona, plan: PlanSignals) -> PersonaResponse:
    housing_status = persona.metadata.get("housing_status") if persona.metadata else "renter"
    is_renter = housing_status == "renter"
    cost_ratio = (persona.housing_costs * 12) / max(persona.household_income, 1.0)
    affordability_pressure = cost_ratio > 0.32
    age = persona.age

    score = 0.0
    positive_reasons: List[str] = []
    caution_reasons: List[str] = []
    positive_tags: set[str] = set()
    negative_tags: set[str] = set()

    if is_renter and plan.affordability:
        score += 0.6
        positive_tags.add("affordability")
        positive_reasons.append(
            "the affordability commitments could ease monthly housing costs"
        )
    if is_renter and plan.estimated_rent and plan.estimated_rent < persona.housing_costs * 0.95:
        score += 0.4
        positive_tags.add("affordability")
        positive_reasons.append(
            f"the advertised rent (${plan.estimated_rent:,.0f}) would undercut current payments"
        )
    if affordability_pressure and not plan.affordability:
        score -= 0.5
        negative_tags.add("affordability")
        caution_reasons.append(
            "needs explicit affordability guarantees before moving"
        )
    if not is_renter:
        score -= 0.4
        negative_tags.add("stability")
        caution_reasons.append("wants to protect existing home equity and neighborhood ties")
    if age >= 60:
        score -= 0.3
        negative_tags.add("stability")
        caution_reasons.append("seeks minimal disruption at this life stage")

    if persona.children > 0:
        if "family" in plan.tags:
            score += 0.3
            positive_tags.add("family")
            positive_reasons.append("the childcare and youth amenities match their needs")
        else:
            score -= 0.2
            negative_tags.add("family")
            caution_reasons.append("needs clearer commitments on schools and youth amenities")

    if any("transit" in concern or "commute" in concern for concern in persona.primary_concerns):
        if "transit" in plan.tags:
            score += 0.25
            positive_tags.add("transit")
            positive_reasons.append("the transit upgrades address daily commute pain points")
        else:
            score -= 0.2
            negative_tags.add("transit")
            caution_reasons.append("needs transit details clarified for daily travel")

    if any("health" in concern or "clinic" in concern for concern in persona.primary_concerns):
        if "health" in plan.tags:
            score += 0.2
            positive_tags.add("health")
            positive_reasons.append("on-site health services align with household needs")
        else:
            score -= 0.2
            negative_tags.add("health")
            caution_reasons.append("wants closer medical access assurances before moving")

    if set(persona.primary_concerns).isdisjoint(BASE_CONCERNS):
        negative_tags.add("community")
        caution_reasons.append("wants meaningful resident voice in the development")

    decision = "move" if score >= 0.2 else "stay"
    confidence = min(max(abs(score), 0.15), 0.95)
    rationale = _compose_rationale(persona, decision, positive_reasons, caution_reasons)
    follow_ups = _build_follow_up_questions(persona, plan, decision)
    incentives = _suggest_incentives(persona, plan, decision, affordability_pressure)

    metadata = {
        "score": score,
        "positive_tags": list(positive_tags),
        "negative_tags": list(negative_tags),
        "cost_ratio": round(cost_ratio, 2),
        "affordability_pressure": affordability_pressure,
    }

    return PersonaResponse(
        persona_id=persona.persona_id,
        decision=decision,
        confidence=confidence,
        rationale=rationale,
        follow_up_questions=follow_ups,
        suggested_incentives=incentives,
        metadata=metadata,
    )


def _compose_rationale(
    persona: Persona,
    decision: str,
    positive_reasons: List[str],
    caution_reasons: List[str],
) -> str:
    first_name = persona.name.split()[0]
    if decision == "move":
        if positive_reasons:
            message = f"{first_name} would move because {_join_reasons(positive_reasons)}."
        else:
            message = f"{first_name} would move if more details confirmed the fit."
        if caution_reasons:
            message += f" Still {_join_reasons(caution_reasons)}."
        return message

    if caution_reasons:
        message = f"{first_name} would stay because {_join_reasons(caution_reasons)}."
    else:
        message = f"{first_name} would stay to avoid disruption."
    if positive_reasons:
        message += f" Appreciates that {_join_reasons(positive_reasons)}, but needs more assurances."
    return message


def _join_reasons(reasons: List[str]) -> str:
    if not reasons:
        return ""
    if len(reasons) == 1:
        return reasons[0]
    return ", ".join(reasons[:-1]) + f", and {reasons[-1]}"


def _build_follow_up_questions(
    persona: Persona, plan: PlanSignals, decision: str
) -> List[str]:
    questions: List[str] = []
    if plan.affordability:
        questions.append("What income tiers qualify for the reserved affordable units?")
        questions.append("How long will affordability covenants remain in place?")
    else:
        questions.append("Can you guarantee rent caps or shared-equity options for locals?")

    if persona.children > 0:
        questions.append("Will current school assignments change for families who move?")

    if "transit" not in plan.tags and decision == "move":
        questions.append("Is there a plan to add bus routes or last-mile transit?")

    return list(dict.fromkeys(questions))[:3]


def _suggest_incentives(
    persona: Persona,
    plan: PlanSignals,
    decision: str,
    affordability_pressure: bool,
) -> List[str]:
    incentives: List[str] = []
    if decision == "stay":
        incentives.append("Offer phased move-in credits so households can test new units.")
    if affordability_pressure:
        incentives.append("Provide rent-to-income guarantees for the first 5 years.")
    if persona.metadata.get("housing_status") == "owner":
        incentives.append("Create tax stabilization grants for long-time homeowners.")
    if persona.children > 0 and "family" not in plan.tags:
        incentives.append("Bundle after-school and childcare vouchers for early movers.")

    return incentives[:3]


def _extract_currency(plan_lower: str) -> float | None:
    match = re.search(r"\$([\d,]+)", plan_lower)
    if match:
        value = float(match.group(1).replace(",", ""))
        return value
    return None


def _extract_unit_count(plan_lower: str) -> int | None:
    match = re.search(r"(\d{2,4})\s+(units|homes|apartments|townhomes)", plan_lower)
    if match:
        return int(match.group(1))
    return None


def _summarize_tags(
    tag_counts: Counter[str], summaries: Dict[str, str], limit: int
) -> List[str]:
    if not tag_counts:
        return []
    most_common = tag_counts.most_common(limit)
    bullets: List[str] = []
    for tag, _ in most_common:
        bullets.append(summaries.get(tag, f"Residents highlighted {tag} as a key theme."))
    return bullets


def _craft_recommendations(
    move_count: int,
    stay_count: int,
    positive_tags: Counter[str],
    negative_tags: Counter[str],
) -> List[str]:
    recommendations: List[str] = []
    total = move_count + stay_count
    if total == 0:
        return recommendations

    if stay_count > move_count:
        recommendations.append("Host listening sessions focused on homeowners and long-term renters to unpack hesitations.")
    if negative_tags.get("stability", 0) > 0:
        recommendations.append("Offer property tax stabilization or legacy resident benefits to keep existing homeowners secure.")
    if negative_tags.get("affordability", 0) > 0:
        recommendations.append("Publish clear, unit-by-unit affordability tables with AMI bands and lease terms.")
    if negative_tags.get("family", 0) > 0:
        recommendations.append("Coordinate with Duval County schools to confirm zoning and transportation commitments.")
    if negative_tags.get("transit", 0) > 0:
        recommendations.append("Partner with JTA on interim shuttle service and improved sidewalks.")
    if negative_tags.get("community", 0) > 0:
        recommendations.append("Form a resident advisory board with representation from every affected tract.")

    if positive_tags.get("greenspace", 0) and "Add native landscaping and stormwater features to deliver visible environmental upgrades." not in recommendations:
        recommendations.append("Add native landscaping and stormwater features to deliver visible environmental upgrades.")

    return recommendations[:4]


def _highlight_plan_elements(plan_text: str) -> str:
    words = []
    for tag in FEATURE_KEYWORDS:
        if any(keyword in plan_text.lower() for keyword in FEATURE_KEYWORDS[tag]):
            words.append(tag)
    if not words:
        return "core housing additions without detailed amenity descriptions"
    if len(words) == 1:
        return words[0]
    return ", ".join(words[:-1]) + f", and {words[-1]}"
