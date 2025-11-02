"""Prompt builder for persona generation leveraging census stats."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, Iterable, List, Sequence

from .schema import Persona, PersonaResponse, ScenarioSummary

from ..census_loader import CensusTract
from .feature_catalog import FEATURE_GROUPS, HOUSING_COST_COLUMNS
from .stats import aggregate_totals, compute_distribution, average_across_tracts


@dataclass
class PersonaPromptContext:
    city: str
    persona_count: int
    tracts: Sequence[CensusTract]
    housing_plan: str
    requested_tracts: Sequence[str]
    requested_persona_count: int


def build_persona_prompt(context: PersonaPromptContext) -> str:
    totals = aggregate_totals(context.tracts)
    race_text = _format_distribution("Race mix", totals, FEATURE_GROUPS["race"])
    gender_text = _format_distribution("Gender mix", totals, FEATURE_GROUPS["gender"])
    age_text = _format_distribution("Age profile", totals, FEATURE_GROUPS["age"])
    education_text = _format_distribution("Education attainment", totals, FEATURE_GROUPS["education"])
    income_text = _format_distribution("Household income", totals, FEATURE_GROUPS["income"])
    stability_text = _format_distribution(
        "Housing stability", totals, FEATURE_GROUPS["household_stability"], precision=2, limit=6
    )
    family_text = _format_distribution(
        "Family structure", totals, FEATURE_GROUPS["family_structure"], precision=2, limit=6
    )

    housing_cost_averages = average_across_tracts(context.tracts, HOUSING_COST_COLUMNS)
    housing_cost_text = "\n".join(
        f"- {column}: {_format_currency(value) if 'Median' in column and 'Percentage' not in column else _format_percent(value)}"
        for column, value in housing_cost_averages.items()
        if value
    )

    tract_list = ", ".join(context.requested_tracts) if context.requested_tracts else "auto-selected tracts"

    prompt_sections = [
        "You are BlockQuote, an AI civic insights analyst who constructs detailed, statistically representative resident personas.",
        f"City: {context.city}",
        f"Target census tracts: {tract_list}",
        f"Personas requested: {context.persona_count} (user requested {context.requested_persona_count})",
        "",
        "=== Housing Plan Summary ===",
        context.housing_plan.strip(),
        "",
        "=== Census Snapshot ===",
        race_text,
        gender_text,
        age_text,
        education_text,
        income_text,
        "Housing affordability & stability indicators:",
        housing_cost_text or "- No direct housing cost metrics available.",
        stability_text,
        family_text,
        "",
        "=== Persona Generation Requirements ===",
        "Create personas that collectively mirror the distributions above. Each persona must feel like a real resident with backstory, motivations, and civic context relevant to Jacksonville.",
        "Balance across age, race, income, and household compositions. Ensure a spectrum of housing stress (from stable homeowners to cost-burdened renters).",
        "",
        "Output a JSON object with a top-level key 'personas' whose value is an array. "
        "Each persona entry must include exactly the following keys:",
        'persona_id: string (use pattern "{tract_geoid}-{index:02d}")',
        "name: string",
        "age: integer",
        "gender: string",
        "race: string",
        "education: string",
        "household_income: number (annual USD)",
        "housing_costs: number (current monthly housing cost in USD)",
        "marital_status: string",
        "children: integer (number of dependents in household)",
        "occupation: string (concise but specific job/role)",
        "household_composition: string (describe who lives in the household)",
        "neighborhood_history: string (ties to current tract and move history)",
        "civic_engagement: string (how they engage with local issues, boards, community orgs, etc.)",
        "primary_concerns: array of 2-3 concise bullet strings about what they watch for in housing decisions",
        "goals: array of 2 concise bullet strings about mid-term aspirations",
        "traits: array of 3 adjectives describing personality/decision style",
        'metadata: object with at least {"tract_geoid": string, "income_bracket": string, "housing_status": string}',
        "",
        "Ensure JSON is valid (no trailing commas, double quotes only) and avoid markdown or commentary outside the JSON array.",
    ]

    return "\n".join(section for section in prompt_sections if section)


def build_persona_reaction_prompt(*, persona: Persona, housing_plan: str) -> str:
    persona_descriptor = (
        f"Persona ID: {persona.persona_id}\n"
        f"Name: {persona.name}\n"
        f"Age: {persona.age}\n"
        f"Gender: {persona.gender}\n"
        f"Race: {persona.race}\n"
        f"Education: {persona.education}\n"
        f"Household Income: ${persona.household_income:,.0f}\n"
        f"Current Housing Costs: ${persona.housing_costs:,.0f} per month\n"
        f"Marital Status: {persona.marital_status}\n"
        f"Children: {persona.children}\n"
        f"Occupation: {persona.occupation}\n"
        f"Household Composition: {persona.household_composition}\n"
        f"Neighborhood History: {persona.neighborhood_history}\n"
        f"Civic Engagement: {persona.civic_engagement}\n"
        f"Primary Concerns: {', '.join(persona.primary_concerns)}\n"
        f"Goals: {', '.join(persona.goals)}\n"
        f"Traits: {', '.join(persona.traits)}\n"
        f"Metadata: {persona.metadata}"
    )

    instructions = (
        "Decide if this persona would move into the proposed development or stay put. "
        "Base the judgment on affordability, neighborhood fit, services, and the persona's goals. "
        "Return a JSON object with keys: persona_id, decision ('move' or 'stay'), confidence (0-1 float), "
        "rationale (short paragraph), follow_up_questions (array of up to 3 strings), "
        "suggested_incentives (array of up to 3 strings), metadata (object capturing notable decision factors). "
        "Avoid narrative prose beyond the rationale field."
    )

    return "\n".join(
        [
            "You are BlockQuote's resident perspective simulator.",
            instructions,
            "",
            "=== Persona Snapshot ===",
            persona_descriptor,
            "",
            "=== Housing Plan ===",
            housing_plan.strip(),
        ]
    )


def build_summary_prompt(
    *,
    housing_plan: str,
    persona_responses: Sequence[PersonaResponse],
) -> str:
    response_rows = []
    for response in persona_responses:
        response_rows.append(
            {
                "persona_id": response.persona_id,
                "decision": response.decision,
                "confidence": response.confidence,
                "rationale": response.rationale,
                "follow_up_questions": response.follow_up_questions,
                "suggested_incentives": response.suggested_incentives,
                "metadata": response.metadata,
            }
        )

    instructions = (
        "Aggregate feedback from personas to produce a scenario summary. "
        "Highlight the top three positives, highest-risk negatives, and actionable recommendations (<=4). "
        "Assess overall risk as a 0-100 score (higher = more resistance). "
        "Return JSON with keys: positives (array of strings), negatives (array), "
        "recommendations (array), risk_score (float), narrative (string). "
        "Narrative should mention move/stay counts and notable themes."
    )

    return "\n".join(
        [
            "You are BlockQuote's scenario synthesis analyst.",
            instructions,
            "",
            "=== Housing Plan ===",
            housing_plan.strip(),
            "",
            "=== Persona Responses ===",
            repr(response_rows),
        ]
    )


def build_summary_chat_context(
    *,
    housing_plan: str,
    summary: ScenarioSummary | None,
    persona_responses: Sequence[PersonaResponse],
) -> str:
    move_count = sum(1 for response in persona_responses if response.decision == "move")
    stay_count = len(persona_responses) - move_count
    summary_lines = [
        f"Personas leaning move: {move_count}",
        f"Personas staying: {stay_count}",
    ]
    if summary:
        if summary.positives:
            summary_lines.append("Top positives: " + "; ".join(summary.positives[:3]))
        if summary.negatives:
            summary_lines.append("Top negatives: " + "; ".join(summary.negatives[:3]))
        if summary.recommendations:
            summary_lines.append("Recommendations: " + "; ".join(summary.recommendations[:3]))
    summary_lines.append("Housing plan recap: " + housing_plan[:400])
    return "\n".join(summary_lines)


def build_persona_chat_context(*, persona: Persona, housing_plan: str) -> str:
    lines = [
        f"Persona: {persona.name} ({persona.age}, {persona.race}, {persona.gender})",
        f"Occupation: {persona.occupation}",
        f"Household income: ${persona.household_income:,.0f} | Monthly housing costs: ${persona.housing_costs:,.0f}",
        f"Household composition: {persona.household_composition}",
        f"Primary concerns: {', '.join(persona.primary_concerns)}",
        f"Goals: {', '.join(persona.goals)}",
        f"Traits: {', '.join(persona.traits)}",
        f"Current housing story: {persona.neighborhood_history}",
        f"Housing plan recap: {housing_plan[:400]}",
    ]
    return "\n".join(lines)


def _format_distribution(
    title: str,
    totals: Dict[str, float],
    columns: Iterable[str],
    precision: int = 1,
    limit: int = 8,
) -> str:
    distribution = compute_distribution(totals, columns)
    sorted_items = sorted(distribution.items(), key=lambda item: item[1], reverse=True)
    lines: List[str] = [title + ":"]
    count = 0
    for column, weight in sorted_items:
        if weight <= 0 or count >= limit:
            continue
        lines.append(f"- {column}: {weight * 100:.{precision}f}%")
        count += 1
    if len(lines) == 1:
        lines.append("- Insufficient data")
    return "\n".join(lines)


def _format_currency(value: float) -> str:
    if value == 0 or value is None:
        return "$0"
    return f"${value:,.0f}"


def _format_percent(value: float) -> str:
    return f"{value:.1f}%" if value else "0%"
