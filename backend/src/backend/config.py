from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    agent_engine: Literal["pydantic_ai", "data_api", "cache"] = "pydantic_ai"

    llm_provider: Literal["ollama", "mistral"] = "ollama"
    llm_model: str = "qwen3.5:4b"

    ollama_base_url: str = "http://host.docker.internal:11434/v1"
    mistral_api_key: str | None = None

    prompts_dir: str = "../ia/prompts"

    briefs_dir: str = "../ia/data/briefs"

    static_dir: str | None = None

    data_api_url: str = "http://host.docker.internal:8001"

    data_api_timeout: float = 60.0

    data_api_fake: bool = False

    cache_file: str = "../ia/cache/responses.json"


settings = Settings()
