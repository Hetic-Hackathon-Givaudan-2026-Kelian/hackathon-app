import json
from pathlib import Path

from backend.briefs.models import Brief

DEMO_FILE = Path(__file__).parent.parent / "demo.json"


class FileBriefStore:
    """Une demande par fichier JSON, plus les demandes de démo (lecture seule).

    En production, le disque est effacé à chaque mise en veille : les demandes
    envoyées sont perdues, seules les demandes de démo restent.
    """

    def __init__(self, folder: str) -> None:
        self._folder = Path(folder)
        self._demo = [
            Brief.model_validate(demo_brief)
            for demo_brief in json.loads(DEMO_FILE.read_text(encoding="utf-8"))
        ]

    def save(self, brief: Brief) -> None:
        self._folder.mkdir(parents=True, exist_ok=True)
        (self._folder / f"{brief.id}.json").write_text(
            brief.model_dump_json(indent=2), encoding="utf-8"
        )

    def _all(self) -> list[Brief]:
        saved: list[Brief] = []
        if self._folder.is_dir():
            saved = [
                Brief.model_validate_json(file.read_text(encoding="utf-8"))
                for file in self._folder.glob("*.json")
            ]
        saved_ids = {brief.id for brief in saved}
        demo_not_saved = [brief for brief in self._demo if brief.id not in saved_ids]
        return saved + demo_not_saved

    def list_for(self, email: str) -> list[Brief]:
        client_briefs = [
            brief
            for brief in self._all()
            if brief.client is not None and brief.client.email == email
        ]
        return sorted(client_briefs, key=lambda brief: brief.created_at, reverse=True)

    def get(self, brief_id: str) -> Brief | None:
        for brief in self._all():
            if brief.id == brief_id:
                return brief
        return None
