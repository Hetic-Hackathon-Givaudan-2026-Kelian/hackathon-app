from collections.abc import Callable
from datetime import datetime, timedelta
from secrets import token_hex

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.briefs.factory import build_brief_repository
from backend.briefs.models import (
    AttachedAroma,
    Brief,
    BriefRequest,
    Event,
    Order,
    OrderRequest,
)
from backend.briefs.port import StorageError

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
    _save(brief)

    return BriefResponse(id=brief.id, status="sent", created_at=now)


@router.get("", response_model=list[Brief])
def list_briefs(email: str) -> list[Brief]:
    """Les demandes d'un client, de la plus récente à la plus ancienne."""
    return _read(lambda: repository.list_for(email))


@router.get("/{brief_id}", response_model=Brief)
def get_brief(brief_id: str) -> Brief:
    brief = _read(lambda: repository.get(brief_id))
    if brief is None:
        raise HTTPException(status_code=404, detail="Demande introuvable.")
    return brief


DEFAULT_LEAD_TIME_DAYS = 21


@router.post("/{brief_id}/order", response_model=Brief)
def order_brief(brief_id: str, request: OrderRequest) -> Brief:
    """Commande un arôme de la demande, une fois les échantillons envoyés.

    Prototype : pas de paiement en ligne, la commande est facturée selon le
    contrat du client. Le prix et la livraison sont des estimations du catalogue.
    """
    brief = _read(lambda: repository.get(brief_id))
    if brief is None:
        raise HTTPException(status_code=404, detail="Demande introuvable.")
    if brief.step < 3 or brief.order is not None:
        raise HTTPException(
            status_code=409,
            detail="Cette demande ne peut pas être commandée à cette étape.",
        )

    aroma = next(
        (aroma for aroma in brief.aromas if aroma.source_id == request.source_id), None
    )
    if aroma is None:
        raise HTTPException(status_code=422, detail="Arôme absent de la demande.")

    now = datetime.now().astimezone()
    _confirm_order(brief, aroma, request, now)
    _save(brief)
    return brief


@router.post("/{brief_id}/reorder", response_model=Brief, status_code=201)
def reorder_brief(brief_id: str) -> Brief:
    """Recommande à l'identique une commande déjà passée, sans repasser par les échantillons."""
    previous = _read(lambda: repository.get(brief_id))
    if previous is None or previous.order is None:
        raise HTTPException(status_code=404, detail="Commande introuvable.")

    now = datetime.now().astimezone()
    lead_time = previous.order.aroma.lead_time_days or DEFAULT_LEAD_TIME_DAYS
    request = OrderRequest(
        source_id=previous.order.aroma.source_id,
        quantity_kg=previous.order.quantity_kg,
        desired_date=(now + timedelta(days=lead_time)).date(),
    )
    brief = Brief(
        **previous.model_dump(
            include={
                "client",
                "answers",
                "questions",
                "aromas",
                "message",
                "desired_samples_date",
            }
        ),
        id=f"DEM-{now:%Y%m%d}-{token_hex(2).upper()}",
        created_at=now,
        history=[
            Event(date=now, step=1, label=f"Recommande de la demande {previous.id}")
        ],
    )
    _confirm_order(brief, previous.order.aroma, request, now)
    _save(brief)
    return brief


def _confirm_order(
    brief: Brief, aroma: AttachedAroma, request: OrderRequest, now: datetime
) -> None:
    lead_time = aroma.lead_time_days or DEFAULT_LEAD_TIME_DAYS
    earliest = (now + timedelta(days=lead_time)).date()
    estimated_delivery = max(request.desired_date, earliest)
    estimated_total = (
        round(aroma.price_per_kg * request.quantity_kg, 2)
        if aroma.price_per_kg is not None
        else None
    )
    brief.order = Order(
        aroma=aroma,
        quantity_kg=request.quantity_kg,
        desired_date=request.desired_date,
        estimated_delivery=estimated_delivery,
        estimated_total=estimated_total,
        confirmed_at=now,
    )
    if not any(event.step == 4 for event in brief.history):
        brief.history.append(
            Event(date=now, step=4, label=f"Échantillon retenu : {aroma.name}")
        )
    brief.step = 5
    brief.history.append(
        Event(
            date=now,
            step=5,
            label=(
                f"Commande confirmée : {request.quantity_kg:g} kg de {aroma.name}, "
                f"livraison estimée le {estimated_delivery:%d/%m/%Y}"
            ),
        )
    )


def _save(brief: Brief) -> None:
    try:
        repository.save(brief)
    except StorageError as error:
        raise HTTPException(
            status_code=503, detail="La demande n'a pas pu être enregistrée."
        ) from error


def _read[T](read: Callable[[], T]) -> T:
    try:
        return read()
    except StorageError as error:
        raise HTTPException(
            status_code=503, detail="Les demandes sont indisponibles pour le moment."
        ) from error
