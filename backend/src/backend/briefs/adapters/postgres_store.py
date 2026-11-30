from psycopg.types.json import Jsonb

from backend.briefs.models import Brief
from backend.db import connect


class PostgresBriefStore:
    """Les demandes dans la table briefs : quelques colonnes pour chercher, le reste en JSON.

    La connexion s'ouvre à chaque requête (backend/db.py) : rien au démarrage,
    pour que l'appli démarre même si la base est momentanément injoignable.
    """

    def save(self, brief: Brief) -> None:
        client_email = brief.client.email if brief.client else None
        with connect() as connection:
            connection.execute(
                """
                INSERT INTO briefs (id, client_email, created_at, step, data)
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT (id) DO UPDATE SET step = EXCLUDED.step, data = EXCLUDED.data
                """,
                (
                    brief.id,
                    client_email,
                    brief.created_at,
                    brief.step,
                    Jsonb(brief.model_dump(mode="json")),
                ),
            )

    def list_for(self, email: str) -> list[Brief]:
        with connect() as connection:
            rows = connection.execute(
                "SELECT data FROM briefs WHERE client_email = %s ORDER BY created_at DESC",
                (email,),
            ).fetchall()
        return [Brief.model_validate(row["data"]) for row in rows]

    def get(self, brief_id: str) -> Brief | None:
        with connect() as connection:
            row = connection.execute(
                "SELECT data FROM briefs WHERE id = %s", (brief_id,)
            ).fetchone()
        return Brief.model_validate(row["data"]) if row else None
