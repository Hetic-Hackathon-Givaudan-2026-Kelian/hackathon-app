"""Remplit le cache de l'IA avec le vrai modèle, à partir des parcours de démo.

À lancer par l'équipe Data/IA, avec son API démarrée (DATA_API_FAKE=false) :

    cd backend
    uv run python scripts/build_cache.py

Lit ia/cache/scenarios.json, écrit ia/cache/responses.json (à relire par les products en PR).
"""

import asyncio
import json
from datetime import UTC, datetime
from pathlib import Path

import httpx

from backend.config import settings
from backend.services.answer_cache import CacheEntry, CacheFile, make_key, save
from backend.services.data_client import ask_assistant

SCENARIOS = Path(settings.cache_file).with_name("scenarios.json")


async def prompt_version() -> str:
    """La version de l'API data, lue dans son contrat OpenAPI."""
    if settings.data_api_fake:
        return "factice"
    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(settings.data_api_url + "/openapi.json")
        response.raise_for_status()
        return response.json()["info"]["version"]


async def main() -> None:
    scenarios = json.loads(SCENARIOS.read_text(encoding="utf-8"))
    version = await prompt_version()
    now = datetime.now(UTC).isoformat(timespec="seconds")
    cache: CacheFile | None = None

    for scenario in scenarios:
        print(f"\n== {scenario['name']}")
        history: list[dict[str, str]] = []
        conversation: list[str] = []

        for message in scenario["messages"]:
            conversation.append(message)
            response = await ask_assistant(message, history)
            if cache is None:
                cache = CacheFile(
                    model=response.model, prompt_version=version, generated_at=now
                )

            key = make_key(conversation, cache.model, cache.prompt_version)
            cache.entries[key] = CacheEntry(
                conversation=list(conversation), response=response, generated_at=now
            )
            print(
                f"  client : {message}\n  umi    : {response.status} — {response.answer[:80]}"
            )

            history += [
                {"role": "user", "content": message},
                {"role": "assistant", "content": response.answer},
            ]

    if cache is not None:
        save(cache, settings.cache_file)
        print(f"\n{len(cache.entries)} réponses écrites dans {settings.cache_file}")


asyncio.run(main())