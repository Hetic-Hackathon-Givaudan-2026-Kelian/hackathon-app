from datetime import datetime

from pydantic import BaseModel, Field


class AttachedAroma(BaseModel):
    source_id: str
    name: str


class Client(BaseModel):
    """Le client connecté. Prototype : compte de démo, sans vérification côté back."""

    name: str
    company: str
    email: str


class BriefRequest(BaseModel):
    client: Client | None = None
    answers: list[str] = Field(min_length=1, description="Ce que le client a dit à Umi")
    aromas: list[AttachedAroma] = Field(default_factory=list)
    message: str | None = Field(default=None, max_length=2000)


class Event(BaseModel):
    """Une ligne de l'historique d'une demande."""

    date: datetime
    step: int = Field(ge=1, le=5)
    label: str


class Brief(BriefRequest):
    """Une demande enregistrée, avec son avancement (étapes 1 à 5)."""

    id: str
    created_at: datetime
    step: int = Field(default=1, ge=1, le=5)
    history: list[Event] = Field(default_factory=list)
