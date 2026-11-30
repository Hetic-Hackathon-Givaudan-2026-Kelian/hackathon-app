"""Crée les tables et ajoute les données de démo. À lancer une fois par base :

    cd backend
    uv run python scripts/init_db.py

Utilise DATABASE_URL (le .env en dev). Sans risque à relancer : rien n'est écrasé.
Avec --reset, supprime toutes les demandes avant : la démo repart à zéro.
"""

import sys
from pathlib import Path

from backend.db import connect

INIT_FOLDER = Path(__file__).resolve().parents[2] / "db" / "init"


def main() -> None:
    with connect() as connection:
        if "--reset" in sys.argv:
            connection.execute("DROP TABLE IF EXISTS briefs")
            print("Demandes supprimées")
        for sql_file in sorted(INIT_FOLDER.glob("*.sql")):
            connection.execute(sql_file.read_text(encoding="utf-8"))
            print(f"OK  {sql_file.name}")
        user_count = connection.execute(
            "SELECT count(*) AS total FROM users"
        ).fetchone()
        brief_count = connection.execute(
            "SELECT count(*) AS total FROM briefs"
        ).fetchone()
    print(f"{user_count['total']} compte(s), {brief_count['total']} demande(s) en base")


main()
