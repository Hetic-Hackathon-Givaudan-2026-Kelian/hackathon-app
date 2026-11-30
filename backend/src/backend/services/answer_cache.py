"""Cache des réponses de l'API data, calculées à l'avance avec le vrai modèle.

En production, il n'y a pas d'IA en direct (pas de GPU gratuit) : le back sert ces
réponses. Le fichier est rempli par scripts/build_cache.py
"""

import hashlib
import json
from pathlib import Path

from pydantic import BaseModel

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
    raw = "\n".join([model, prompt_version, *(normalize(m) for m in conversation)])
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


class AnswerCache:
    def __init__(self, path: str) -> None:
        file = Path(path)
        if file.exists():
            self.data = CacheFile.model_validate_json(file.read_text(encoding="utf-8"))
        else:
            self.data = CacheFile(model="", prompt_version="", generated_at="")

    def get(self, conversation: list[str]) -> CacheEntry | None:
        key = make_key(conversation, self.data.model, self.data.prompt_version)
        return self.data.entries.get(key)

    def next_messages(self, conversation: list[str]) -> list[str]:
        """Les réponses du client prévues dans les parcours de démo, à cette étape."""
        done = [normalize(m) for m in conversation]
        options: list[str] = []
        for entry in self.data.entries.values():
            steps = entry.conversation
            is_next_step = (
                len(steps) == len(done) + 1
                and [normalize(m) for m in steps[:-1]] == done
            )
            if is_next_step and steps[-1] not in options:
                options.append(steps[-1])
        return options


def save(data: CacheFile, path: str) -> None:
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(
        json.dumps(data.model_dump(), ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
