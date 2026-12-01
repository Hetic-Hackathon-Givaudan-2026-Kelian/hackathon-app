"""Remplit le cache de l'IA avec le vrai modèle, à partir des parcours de démo.

À lancer avec l'API de l'équipe data démarrée :

    cd backend
    DATA_API_FAKE=false uv run python scripts/build_cache.py

Lit ia/cache/scenarios.json, écrit ia/cache/responses.json (à relire par les products en PR).

Un parcours donne le premier message du client, puis sa réponse à chaque question possible
(sucrosité, chaleur, certifications). Le modèle choisit lui-même l'ordre de ses questions :
le script répond à celle qui est vraiment posée, et le cache garde la conversation réelle.
"""

import asyncio
import json
from datetime import UTC, datetime
from pathlib import Path

import httpx

from backend.config import settings
from backend.services.answer_cache import CacheEntry, CacheFile, make_key, save
from backend.services.data_client import AskResponse, ask_assistant

SCENARIOS = Path(settings.cache_file).with_name("scenarios.json")
MAX_QUESTIONS = 6

# Le sujet d'une question d'Umi, repéré par ses mots.
QUESTION_TOPICS = {
    "sucrosite": ("sucrosité", "sucré"),
    "chaleur": ("cuisson", "pasteurisation", "chaleur"),
    "certifications": ("certification",),
}


def question_topic(question: str) -> str | None:
    lowered_question = question.lower()
    for topic, keywords in QUESTION_TOPICS.items():
        if any(keyword in lowered_question for keyword in keywords):
            return topic
    return None


async def prompt_version() -> str:
    """La version de l'API data, lue dans son contrat OpenAPI."""
    if settings.data_api_fake:
        return "factice"
    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(settings.data_api_url + "/openapi.json")
        response.raise_for_status()
        return response.json()["info"]["version"]


async def play_scenario(
    scenario: dict, version: str, now: str, cache: CacheFile | None
) -> CacheFile | None:
    print(f"\n== {scenario['name']}")
    answers: dict[str, str] = scenario["answers"]
    history: list[dict[str, str]] = []
    conversation: list[str] = []
    answered_topics: list[str] = []
    message = scenario["first_message"]
    response: AskResponse | None = None

    for _turn in range(MAX_QUESTIONS):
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
            f"  client : {message}\n  umi    : {response.status} — {response.answer[:90]}"
        )
        history += [
            {"role": "user", "content": message},
            {"role": "assistant", "content": response.answer},
        ]

        if response.status != "needs_clarification":
            break
        topic = question_topic(response.answer)
        if topic is None or topic not in answers:
            print(f"  ⚠️  question imprévue : ajoutez une réponse pour « {topic} »")
            return cache
        if topic in answered_topics:
            print(
                f"  ⚠️  « {topic} » est redemandé : la réponse « {answers[topic]} » n'est pas comprise"
            )
            return cache
        answered_topics.append(topic)
        message = answers[topic]

    if response is not None and response.status == "recommendations_ready":
        exact = "pas trouvé" not in response.answer
        aroma_ids = [source.source_id for source in response.sources]
        verdict = "✅" if exact else "⚠️  aucun arôme exact, les plus proches :"
        print(f"  {verdict} {', '.join(aroma_ids)}")
    else:
        print("  ⚠️  le parcours n'arrive pas aux recommandations")
    return cache


async def main() -> None:
    scenarios = json.loads(SCENARIOS.read_text(encoding="utf-8"))
    version = await prompt_version()
    now = datetime.now(UTC).isoformat(timespec="seconds")
    cache: CacheFile | None = None

    for scenario in scenarios:
        cache = await play_scenario(scenario, version, now, cache)

    if cache is not None:
        save(cache, settings.cache_file)
        print(f"\n{len(cache.entries)} réponses écrites dans {settings.cache_file}")


asyncio.run(main())
