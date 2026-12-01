import { useEffect, useState } from "react";

import {
  briefTitle,
  DEFAULT_LEAD_TIME_DAYS,
  fetchBrief,
  formatDate,
  formatPrice,
  MINIMUM_ORDER_KG,
  orderBrief,
  type Brief,
} from "../briefs";
import Header from "../components/Header";
import Ribbon from "../components/Ribbon";
import {
  addressChangeMailto,
  billingAddress,
  DEMO_CONTACT,
  deliveryAddress,
  type User,
} from "../user";

type Props = {
  user: User;
  id: string;
  /** L'écran d'où vient le client : « Retour » l'y ramène. */
  from: "dashboard" | "tracking";
  onBack: () => void;
  onTrack: () => void;
  onHome: () => void;
  onConfirmed: (id: string) => void;
  onLogout: () => void;
};

/** « yyyy-mm-dd » dans N jours, pour le champ date. */
function inDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Valider ma commande : un arôme de la demande, une quantité, une date.
 *  Prototype : pas de paiement en ligne, la commande est facturée selon le contrat. */
export default function Order({
  user,
  id,
  from,
  onBack,
  onTrack,
  onHome,
  onConfirmed,
  onLogout,
}: Props) {
  const [brief, setBrief] = useState<Brief | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [aromaId, setAromaId] = useState("");
  const [quantity, setQuantity] = useState(MINIMUM_ORDER_KG * 2);
  const [desiredDate, setDesiredDate] = useState(inDays(30));
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    fetchBrief(id)
      .then((loadedBrief) => {
        setBrief(loadedBrief);
        setAromaId(loadedBrief.aromas[0]?.source_id ?? "");
      })
      .catch(() => setLoadError(true));
  }, [id]);

  const aroma = brief?.aromas.find(
    (candidate) => candidate.source_id === aromaId,
  );
  const leadTime = aroma?.lead_time_days ?? DEFAULT_LEAD_TIME_DAYS;
  const earliestDate = inDays(leadTime);
  const estimatedDelivery =
    desiredDate > earliestDate ? desiredDate : earliestDate;
  const estimatedTotal =
    aroma?.price_per_kg != null ? aroma.price_per_kg * quantity : null;
  const quantityOk = quantity >= MINIMUM_ORDER_KG;
  const address = deliveryAddress(user);
  const billing = billingAddress(user);

  async function confirm() {
    if (!aroma || !quantityOk) return;
    setSending(true);
    setSendError(null);
    try {
      await orderBrief(id, {
        source_id: aroma.source_id,
        quantity_kg: quantity,
        desired_date: desiredDate,
      });
      onConfirmed(id);
    } catch {
      setSendError(
        "La commande n'a pas abouti. Vérifiez votre connexion et réessayez.",
      );
      setSending(false);
    }
  }

  return (
    <div className="page order-page">
      <Header
        trail={[
          { label: "Espace client", onClick: onHome },
          { label: "Suivi", onClick: onTrack },
          "Valider ma commande",
        ]}
        user={user}
        onHome={onHome}
      >
        <button className="btn btn-outline" onClick={onBack}>
          {from === "dashboard" ? "Retour à mes demandes" : "Retour au suivi"}
        </button>
        <button className="btn btn-outline" onClick={onLogout}>
          Se déconnecter
        </button>
      </Header>

      <section className="space-hero">
        <Ribbon />
        <div className="space-hero-text anim-up">
          <h1>Valider ma commande</h1>
          <p>
            {brief ? `${briefTitle(brief)} · Réf. ${brief.id}` : "Chargement…"}
          </p>
        </div>
      </section>

      {loadError && (
        <main className="space-main">
          <p className="error">Cette demande est introuvable.</p>
        </main>
      )}

      {brief && (
        <main className="space-main">
          <form
            className="space-list"
            onSubmit={(event) => {
              event.preventDefault();
              confirm();
            }}
          >
            <section className="track-block anim-up">
              <h2>L'arôme retenu</h2>
              <div className="order-choices">
                {brief.aromas.map((candidate) => (
                  <label key={candidate.source_id} className="order-choice">
                    <input
                      type="radio"
                      name="aroma"
                      value={candidate.source_id}
                      checked={candidate.source_id === aromaId}
                      onChange={() => setAromaId(candidate.source_id)}
                    />
                    <span>
                      <strong>{candidate.name}</strong>
                      <span className="muted">
                        {candidate.price_per_kg != null
                          ? `${formatPrice(candidate.price_per_kg)}/kg indicatif`
                          : "Prix sur devis"}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </section>

            <section className="track-block anim-up">
              <h2>Quantité et livraison</h2>
              <div className="order-fields">
                <label>
                  Quantité (kg)
                  <input
                    type="number"
                    min={MINIMUM_ORDER_KG}
                    step={5}
                    value={quantity}
                    onChange={(event) =>
                      setQuantity(Number(event.target.value))
                    }
                    required
                  />
                  <span className={quantityOk ? "muted" : "error"}>
                    Minimum de commande : {MINIMUM_ORDER_KG} kg
                  </span>
                </label>
                <label>
                  Livraison souhaitée
                  <input
                    type="date"
                    min={inDays(1)}
                    value={desiredDate}
                    onChange={(event) => setDesiredDate(event.target.value)}
                    required
                  />
                  <span className="muted">
                    Délai de fabrication : {leadTime} jours
                  </span>
                </label>
              </div>
            </section>

            <section className="track-block anim-up">
              <h2>Adresse de livraison</h2>
              <div className="order-address">
                <address>
                  <strong>
                    {user.company} · {address.site}
                  </strong>
                  {address.street}
                  <br />
                  {address.postalCode} {address.city}
                  <br />
                  <span className="muted">
                    À l'attention de {user.firstName} {user.lastName}
                  </span>
                </address>
                <a
                  className="btn btn-outline order-address-change"
                  href={addressChangeMailto(user, brief.id)}
                >
                  Modifier avec votre contact
                </a>
              </div>
              <p className="muted order-address-note">
                Adresse enregistrée sur votre compte. Pour livrer ailleurs,{" "}
                {DEMO_CONTACT.name} met à jour la commande avec vous : le bouton
                ouvre votre messagerie avec un mail déjà rempli.
              </p>
            </section>

            <section className="track-block anim-up">
              <h2>Facturation et paiement</h2>
              <div className="order-billing">
                <address>
                  <strong>
                    {user.company} · {billing.site}
                  </strong>
                  {billing.street}
                  <br />
                  {billing.postalCode} {billing.city}
                </address>
                <ul className="order-payment-steps">
                  <li>
                    <strong>Aujourd'hui</strong>
                    <span className="muted">
                      Rien n'est débité : vous confirmez la commande.
                    </span>
                  </li>
                  <li>
                    <strong>À l'expédition</strong>
                    <span className="muted">
                      La facture est envoyée au service comptabilité.
                    </span>
                  </li>
                  <li>
                    <strong>Sous 30 jours</strong>
                    <span className="muted">
                      Paiement par virement, selon votre contrat.
                    </span>
                  </li>
                </ul>
              </div>
            </section>

            {sendError && (
              <p className="error" role="alert">
                {sendError}
              </p>
            )}
            <button
              className="btn btn-plum btn-cta order-submit"
              disabled={!aroma || !quantityOk || sending}
            >
              {sending ? "Envoi…" : "Confirmer la commande"}
            </button>
          </form>

          <aside className="side-card next-card order-summary">
            <h2>Récapitulatif</h2>
            <dl>
              <dt>Arôme</dt>
              <dd>{aroma?.name ?? "—"}</dd>
              <dt>Quantité</dt>
              <dd>{quantity} kg</dd>
              <dt>Total estimé</dt>
              <dd>
                {estimatedTotal != null
                  ? formatPrice(estimatedTotal)
                  : "Sur devis"}
              </dd>
              <dt>Livraison estimée</dt>
              <dd>{formatDate(estimatedDelivery)}</dd>
              <dt>Livré à</dt>
              <dd>
                {address.postalCode} {address.city}
              </dd>
            </dl>
            <p className="order-note">
              Prix indicatif du catalogue : le devis final est confirmé par
              votre contact Givaudan.
            </p>
            <p className="order-note">
              Démonstration : la commande n'est pas réellement transmise.
            </p>
          </aside>
        </main>
      )}
    </div>
  );
}
