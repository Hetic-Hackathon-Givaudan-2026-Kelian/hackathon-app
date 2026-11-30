from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.briefs.port import StorageError
from backend.users import User, authenticate

router = APIRouter(prefix="/auth", tags=["Auth"])


class LoginRequest(BaseModel):
    email: str
    password: str


@router.post("/login", response_model=User)
def login(request: LoginRequest) -> User:
    """Vérifie l'adresse et le mot de passe. Prototype : pas de session ni de jeton (V1)."""
    try:
        user = authenticate(request.email, request.password)
    except StorageError as error:
        raise HTTPException(
            status_code=503, detail="Connexion impossible pour le moment."
        ) from error
    if user is None:
        raise HTTPException(
            status_code=401, detail="Adresse mail ou mot de passe incorrect."
        )
    return user
