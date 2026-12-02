from datetime import date, datetime

from pydantic import BaseModel, Field


class AttachedAroma(BaseModel):
    source_id: str
    name: str
    price_per_kg: float | None = None
    lead_time_days: int | None = None


class Client(BaseModel):
    """Le client connecté. Prototype : compte de démo, sans vérification côté back."""

    name: str
    company: str
    email: str


class BriefRequest(BaseModel):
    client: Client | None = None
    answers: list[str] = Field(min_length=1, description="Ce que le client a dit à Umi")
    questions: list[str] = Field(
        default_factory=list,
        description="La question d'Umi juste avant chaque réponse (vide pour le premier message)",
    )
    aromas: list[AttachedAroma] = Field(default_factory=list)
    message: str | None = Field(default=None, max_length=2000)
    desired_samples_date: date | None = Field(
        default=None,
        description="Date souhaitée de réception des échantillons (facultative)",
    )


class Event(BaseModel):
    """Une ligne de l'historique d'une demande."""

    date: datetime
    step: int = Field(ge=1, le=5)
    label: str


class OrderRequest(BaseModel):
    """Ce que le client commande, une fois les échantillons reçus."""

    source_id: str
    quantity_kg: float = Field(
        ge=25, le=10000, description="Minimum de commande : 25 kg"
    )
    desired_date: date


class Order(BaseModel):
    """Une commande confirmée. Prototype : pas de paiement, facturée selon le contrat."""

    aroma: AttachedAroma
    quantity_kg: float
    desired_date: date
    estimated_delivery: date
    estimated_total: float | None
    confirmed_at: datetime


class Brief(BriefRequest):
    """Une demande enregistrée, avec son avancement (étapes 1 à 5)."""

    id: str
    created_at: datetime
    step: int = Field(default=1, ge=1, le=5)
    history: list[Event] = Field(default_factory=list)
    order: Order | None = None
