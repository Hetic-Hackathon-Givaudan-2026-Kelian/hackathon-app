from typing import Protocol

from backend.briefs.models import Brief


class BriefRepository(Protocol):
    """Où vivent les demandes. Fichiers en dev, base de données en production."""

    def save(self, brief: Brief) -> None: ...

    def list_for(self, email: str) -> list[Brief]:
        """Les demandes d'un client, de la plus récente à la plus ancienne."""
        ...

    def get(self, brief_id: str) -> Brief | None: ...
