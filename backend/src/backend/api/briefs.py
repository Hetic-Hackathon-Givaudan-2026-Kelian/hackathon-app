from datetime import datetime
from secrets import token_hex

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.briefs.factory import build_brief_repository
from backend.briefs.models import Brief, BriefRequest, Event

router = APIRouter(prefix="/briefs", tags=["Briefs"])
repository = build_brief_repository()


class BriefResponse(BaseModel):
    id: str
    status: str
    created_at: datetime


@router.post("", response_model=BriefResponse, status_code=201)
def send_brief(request: BriefRequest) -> BriefResponse:
    """Enregistre la demande du client pour les experts Givaudan.

    Prototype : pas de back-office, la demande reste à l'étape « Brief reçu ».
    """
    now = datetime.now().astimezone()
    brief = Brief(
        **request.model_dump(),
        id=f"DEM-{now:%Y%m%d}-{token_hex(2).upper()}",
        created_at=now,
        history=[Event(date=now, step=1, label="Brief validé et envoyé avec Umi")],
    )
    try:
        repository.save(brief)
    except OSError as e:
        raise HTTPException(
            status_code=503, detail="La demande n'a pas pu être enregistrée."
        ) from e

    return BriefResponse(id=brief.id, status="sent", created_at=now)


@router.get("", response_model=list[Brief])
def list_briefs(email: str) -> list[Brief]:
    """Les demandes d'un client, de la plus récente à la plus ancienne."""
    return repository.list_for(email)


@router.get("/{brief_id}", response_model=Brief)
def get_brief(brief_id: str) -> Brief:
    brief = repository.get(brief_id)
    if brief is None:
        raise HTTPException(status_code=404, detail="Demande introuvable.")
    return brief
