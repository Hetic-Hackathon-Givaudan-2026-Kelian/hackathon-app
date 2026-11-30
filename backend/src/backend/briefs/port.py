from typing import Protocol

from backend.briefs.models import Brief


class StorageError(Exception):
    """La base est injoignable ou a refusé l'opération."""


class BriefRepository(Protocol):
    """Où vivent les demandes : une base PostgreSQL (ADR 0006)."""

    def save(self, brief: Brief) -> None: ...

    def list_for(self, email: str) -> list[Brief]:
        """Les demandes d'un client, de la plus récente à la plus ancienne."""
        ...

    def get(self, brief_id: str) -> Brief | None: ...
