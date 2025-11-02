"""Application configuration settings."""

from __future__ import annotations

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="BLOCKQUOTE_", extra="ignore")

    openai_api_key: str | None = Field(default=None, description="OpenAI API key")
    openai_model: str = Field(default="gpt-4.1", description="Model used for persona generation.")
    database_url: str = Field(default="sqlite:///./blockquote.db", description="SQLAlchemy database URL.")


@lru_cache
def get_settings() -> Settings:
    return Settings()
