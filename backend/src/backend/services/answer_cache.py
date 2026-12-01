"""Cache des réponses de l'API data, calculées à l'avance avec le vrai modèle.

En production, il n'y a pas d'IA en direct (pas de GPU gratuit) : le back sert ces
réponses. scripts/build_cache.py écrit ia/cache/responses.json (relu en PR),
scripts/init_db.py le charge dans la table cached_answers, et l'appli lit la table.
"""

import hashlib
import json
from pathlib import Path

from psycopg.types.json import Jsonb
from pydantic import BaseModel

from backend.briefs.port import StorageError
from backend.db import connect
from backend.services.data_client import AskResponse


class CacheEntry(BaseModel):
    conversation: list[str]
    response: AskResponse
    generated_at: str


class CacheFile(BaseModel):
    model: str
    prompt_version: str
    generated_at: str
    entries: dict[str, CacheEntry] = {}


def normalize(text: str) -> str:
    """Même texte, même clé : casse, espaces et ponctuation finale ignorés."""
    return " ".join(text.lower().split()).rstrip(".!?")


def make_key(conversation: list[str], model: str, prompt_version: str) -> str:
    """Empreinte SHA-256 des réponses du client, du modèle et de la version du prompt."""
    raw = "\n".join(
        [model, prompt_version, *(normalize(message) for message in conversation)]
    )
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


class AnswerCache:
    """Lit les réponses en base une seule fois, puis les garde en mémoire.

    La lecture se fait à la première question, pas au démarrage : l'appli démarre
    même si la base dort. Si la base est injoignable ou la table encore vide,
    on réessaiera à la question suivante.
    """

    def __init__(self) -> None:
        self._loaded: CacheFile | None = None

    @property
    def data(self) -> CacheFile:
        if self._loaded is None:
            try:
                loaded = load_from_database()
            except StorageError:
                # Base injoignable : le client voit le message hors démo, sans plantage.
                return CacheFile(model="", prompt_version="", generated_at="")
            if not loaded.entries:
                # Table encore vide (init_db pas encore lancé) : on relira à la question suivante.
                return loaded
            self._loaded = loaded
        return self._loaded

    def get(self, conversation: list[str]) -> CacheEntry | None:
        key = make_key(conversation, self.data.model, self.data.prompt_version)
        return self.data.entries.get(key)

    def next_messages(self, conversation: list[str]) -> list[str]:
        """Les réponses du client prévues dans les parcours de démo, à cette étape."""
        done = [normalize(message) for message in conversation]
        options: list[str] = []
        for entry in self.data.entries.values():
            steps = entry.conversation
            is_next_step = (
                len(steps) == len(done) + 1
                and [normalize(message) for message in steps[:-1]] == done
            )
            if is_next_step and steps[-1] not in options:
                options.append(steps[-1])
        return options


def load_from_database() -> CacheFile:
    with connect() as connection:
        rows = connection.execute("SELECT * FROM cached_answers").fetchall()
    if not rows:
        return CacheFile(model="", prompt_version="", generated_at="")
    entries = {
        row["key"]: CacheEntry(
            conversation=row["conversation"],
            response=AskResponse.model_validate(row["response"]),
            generated_at=row["generated_at"],
        )
        for row in rows
    }
    first_row = rows[0]
    return CacheFile(
        model=first_row["model"],
        prompt_version=first_row["prompt_version"],
        generated_at=first_row["generated_at"],
        entries=entries,
    )


def load_into_database(data: CacheFile) -> int:
    """Remplace les réponses en base par celles du fichier. Renvoie le nombre de réponses."""
    with connect() as connection:
        connection.execute("DELETE FROM cached_answers")
        for key, entry in data.entries.items():
            connection.execute(
                """
                INSERT INTO cached_answers
                    (key, model, prompt_version, generated_at, conversation, response)
                VALUES (%s, %s, %s, %s, %s, %s)
                """,
                (
                    key,
                    data.model,
                    data.prompt_version,
                    entry.generated_at,
                    Jsonb(entry.conversation),
                    Jsonb(entry.response.model_dump(mode="json")),
                ),
            )
    return len(data.entries)


def record_missed_question(conversation: list[str]) -> None:
    """Garde la trace d'un message hors parcours. Jamais bloquant pour le client."""
    try:
        with connect() as connection:
            connection.execute(
                "INSERT INTO missed_questions (conversation) VALUES (%s)",
                (Jsonb(conversation),),
            )
    except StorageError:
        pass


def save(data: CacheFile, path: str) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(
        json.dumps(data.model_dump(), ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
