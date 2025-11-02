"""Mock chat responses for summary agent and personas."""

from __future__ import annotations

from datetime import datetime
from typing import Sequence

from .prompt_builder import build_persona_chat_context, build_summary_chat_context
from .schema import Persona, PersonaResponse, ScenarioSummary


def generate_summary_reply(
    *,
    housing_plan: str,
    summary: ScenarioSummary | None,
    persona_responses: Sequence[PersonaResponse],
    history: Sequence[dict],
    user_message: str,
) -> str:
    context = build_summary_chat_context(
        housing_plan=housing_plan,
        summary=summary,
        persona_responses=persona_responses,
    )

    intro = "Thanks for raising that. Here's how the personas are reading this proposal:"
    positives = summary.positives if summary else []
    negatives = summary.negatives if summary else []

    lines = [intro]
    if positives:
        lines.append(f"- Residents are optimistic because {positives[0]}.")
    if negatives:
        lines.append(f"- The biggest concern is that {negatives[0]}.")
    if summary and summary.recommendations:
        lines.append(f"- Suggested adjustments: {summary.recommendations[0]}.")

    lines.append("Context snapshot:")
    lines.append(context)
    lines.append(f"Follow-up: I'll keep tracking how personas respond as we refine things. ({datetime.utcnow().isoformat(timespec='seconds')} UTC)")
    return "\n".join(lines)


def generate_persona_reply(
    *,
    persona: Persona,
    housing_plan: str,
    history: Sequence[dict],
    user_message: str,
) -> str:
    context = build_persona_chat_context(persona=persona, housing_plan=housing_plan)

    lines = [
        f"{persona.name}: I appreciate you checking in about \"{user_message.strip()}\".",
        f"My situation: {persona.household_composition} with monthly housing costs around ${persona.housing_costs:,.0f}.",
    ]
    if persona.primary_concerns:
        lines.append(f"The key things I watch for are {', '.join(persona.primary_concerns[:2])}.")
    if persona.goals:
        lines.append(f"I'm aiming for {persona.goals[0]}.")
    lines.append("Given that, here's how the plan lands with me right now:")
    lines.append(context)
    lines.append("Let me know if you can clarify anything else.")
    return "\n".join(lines)

