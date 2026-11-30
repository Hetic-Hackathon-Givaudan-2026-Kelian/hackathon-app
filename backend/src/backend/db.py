"""Connexion à la base PostgreSQL. Une connexion par requête : simple, et suffisant ici."""

from collections.abc import Iterator
from contextlib import contextmanager

import psycopg
from psycopg.rows import dict_row

from backend.briefs.port import StorageError
from backend.config import settings


@contextmanager
def connect() -> Iterator[psycopg.Connection]:
    """Ouvre une connexion, valide à la fin du bloc, annule en cas d'erreur."""
    if not settings.database_url:
        raise StorageError("DATABASE_URL n'est pas configurée.")
    try:
        with psycopg.connect(
            settings.database_url, row_factory=dict_row, connect_timeout=10
        ) as connection:
            yield connection
    except psycopg.Error as error:
        raise StorageError(str(error)) from error
