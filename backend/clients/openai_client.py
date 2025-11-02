"""Thin wrapper around OpenAI chat completions with structured prompts."""

from __future__ import annotations

import json
from typing import List, Sequence

try:
    from openai import OpenAI
except ImportError:  # pragma: no cover - optional dependency
    OpenAI = None  # type: ignore[assignment]

from ..config import get_settings
from ..census_loader import CensusTract
from ..persona_generation.prompt_builder import (
    PersonaPromptContext,
    build_persona_prompt,
    build_persona_reaction_prompt,
    build_summary_prompt,
    build_persona_chat_context,
    build_summary_chat_context,
)
from ..persona_generation.schema import Persona, PersonaResponse, ScenarioSummary

PERSONA_SYSTEM_PROMPT = (
    "You are BlockQuote, an AI civic insights analyst who constructs detailed resident personas."
)
REACTION_SYSTEM_PROMPT = (
    "You simulate how a specific persona reacts to a proposed housing plan."
)
SUMMARY_SYSTEM_PROMPT = (
    "You aggregate persona feedback into an objective scenario summary with risks and recommendations."
)


class OpenAIClient:
    """Handles persona generation and analysis via OpenAI chat completions."""

    def __init__(self, api_key: str | None = None, model: str | None = None):
        settings = get_settings()
        self.api_key = api_key or settings.openai_api_key
        if not self.api_key:
            raise ValueError("OpenAI API key is required to use OpenAIClient.")
        self.model = model or settings.openai_model
        if OpenAI is None:
            raise ValueError("openai package is not installed.")

        self.client = OpenAI(api_key=self.api_key)
        chat = getattr(self.client, "chat", None)
        if chat is None or not hasattr(chat, "completions"):
            raise ValueError(
                "Installed openai SDK does not expose chat completions. "
                "Please upgrade to openai>=1.40.0."
            )

    def generate_personas(
        self,
        city: str,
        requested_persona_count: int,
        tracts: Sequence[CensusTract],
        housing_plan: str,
        selected_tracts: Sequence[str],
    ) -> List[Persona]:
        context = PersonaPromptContext(
            city=city,
            persona_count=requested_persona_count,
            housing_plan=housing_plan,
            tracts=tracts,
            requested_tracts=selected_tracts,
            requested_persona_count=requested_persona_count,
        )
        prompt = build_persona_prompt(context)
        payload = self._chat_json_completion(
            system_prompt=PERSONA_SYSTEM_PROMPT,
            user_prompt=prompt,
        )
        return self._parse_personas(payload)

    def generate_persona_responses(
        self,
        housing_plan: str,
        personas: Sequence[Persona],
    ) -> List[PersonaResponse]:
        responses: List[PersonaResponse] = []
        for persona in personas:
            prompt = build_persona_reaction_prompt(persona=persona, housing_plan=housing_plan)
            payload = self._chat_json_completion(
                system_prompt=REACTION_SYSTEM_PROMPT,
                user_prompt=prompt,
            )
            responses.append(self._parse_persona_response(persona.persona_id, payload))
        return responses

    def generate_summary(
        self,
        session_id: str,
        housing_plan: str,
        persona_responses: Sequence[PersonaResponse],
    ) -> ScenarioSummary:
        prompt = build_summary_prompt(
            housing_plan=housing_plan,
            persona_responses=persona_responses,
        )
        payload = self._chat_json_completion(
            system_prompt=SUMMARY_SYSTEM_PROMPT,
            user_prompt=prompt,
        )
        return self._parse_summary(session_id, payload)

    def generate_summary_chat_reply(
        self,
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
        system_prompt = (
            f"{SUMMARY_SYSTEM_PROMPT}\n\nUse the following context when answering:\n{context}"
        )
        messages = self._build_message_history(
            system_prompt=system_prompt,
            history=history,
            assistant_senders={"summary_agent"},
        )
        completion = self.client.chat.completions.create(
            model=self.model,
            messages=messages,
        )
        return self._extract_choice_content(completion)

    def generate_persona_chat_reply(
        self,
        *,
        persona: Persona,
        housing_plan: str,
        history: Sequence[dict],
        user_message: str,
    ) -> str:
        context = build_persona_chat_context(persona=persona, housing_plan=housing_plan)
        system_prompt = (
            f"{REACTION_SYSTEM_PROMPT}\n\nStay true to this persona profile:\n{context}"
        )
        messages = self._build_message_history(
            system_prompt=system_prompt,
            history=history,
            assistant_senders={"persona"},
        )
        completion = self.client.chat.completions.create(
            model=self.model,
            messages=messages,
        )
        return self._extract_choice_content(completion)

    # ------------------------------------------------------------------
    # Low-level helpers
    # ------------------------------------------------------------------
    def _chat_json_completion(self, *, system_prompt: str, user_prompt: str) -> str:
        completion = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            response_format={"type": "json_object"},
        )
        return self._extract_choice_content(completion)

    def _build_message_history(
        self,
        *,
        system_prompt: str,
        history: Sequence[dict],
        assistant_senders: set[str],
    ) -> List[dict]:
        messages: List[dict] = [{"role": "system", "content": system_prompt}]
        for item in history:
            sender = item.get("sender_type", "user")
            role = "assistant" if sender in assistant_senders else "user"
            messages.append({"role": role, "content": item.get("content", "")})
        return messages

    @staticmethod
    def _extract_choice_content(completion) -> str:  # type: ignore[no-untyped-def]
        choices = getattr(completion, "choices", None)
        if not choices:
            raise ValueError("OpenAI completion returned no choices.")
        message = getattr(choices[0], "message", None)
        if message is None:
            raise ValueError("OpenAI completion missing message payload.")
        content = getattr(message, "content", "")
        if isinstance(content, list):
            parts: List[str] = []
            for part in content:
                if isinstance(part, dict):
                    text = part.get("text")
                else:
                    text = getattr(part, "text", None)
                if text:
                    parts.append(text)
            content = "".join(parts)
        if not isinstance(content, str) or not content.strip():
            raise ValueError("OpenAI completion returned empty content.")
        return content

    # ------------------------------------------------------------------
    # Parsing helpers
    # ------------------------------------------------------------------
    def _parse_personas(self, payload: str) -> List[Persona]:
        data = json.loads(payload)
        personas_payload = data.get("personas")
        if isinstance(personas_payload, list):
            return [Persona(**item) for item in personas_payload]
        if isinstance(data, list):
            return [Persona(**item) for item in data]
        raise ValueError("Unexpected persona JSON format returned by OpenAI.")

    def _parse_persona_response(self, persona_id: str, payload: str) -> PersonaResponse:
        data = json.loads(payload)
        data.setdefault("persona_id", persona_id)
        return PersonaResponse(**data)

    def _parse_summary(self, session_id: str, payload: str) -> ScenarioSummary:
        data = json.loads(payload)
        data.setdefault("session_id", session_id)
        return ScenarioSummary(**data)


_openai_client: OpenAIClient | None = None


def get_openai_client() -> OpenAIClient:
    global _openai_client
    if _openai_client is None:
        _openai_client = OpenAIClient()
    return _openai_client
