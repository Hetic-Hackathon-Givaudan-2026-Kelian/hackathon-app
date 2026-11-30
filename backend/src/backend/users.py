"""Les comptes clients. Prototype : comptes de démo et de test, créés par db/init/."""

import hashlib
import hmac

from pydantic import BaseModel

from backend.db import connect


class User(BaseModel):
    email: str
    first_name: str
    last_name: str
    company: str


def hash_password(password: str, salt: bytes, iterations: int = 600_000) -> str:
    """PBKDF2-SHA256, de la bibliothèque standard : le mot de passe n'est jamais stocké."""
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, iterations)
    return f"pbkdf2_sha256${iterations}${salt.hex()}${digest.hex()}"


def check_password(password: str, stored: str) -> bool:
    _algorithm, iterations, salt_hex, _digest = stored.split("$")
    expected = hash_password(password, bytes.fromhex(salt_hex), int(iterations))
    # compare_digest : même durée de comparaison, que le mot de passe soit proche ou non
    return hmac.compare_digest(expected, stored)


def authenticate(email: str, password: str) -> User | None:
    with connect() as connection:
        row = connection.execute(
            "SELECT * FROM users WHERE email = %s", (email.strip().lower(),)
        ).fetchone()
    if row is None or not check_password(password, row["password_hash"]):
        return None
    return User(
        email=row["email"],
        first_name=row["first_name"],
        last_name=row["last_name"],
        company=row["company"],
    )
