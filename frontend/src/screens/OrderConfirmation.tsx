import { useEffect, useState } from "react";

import {
  briefTitle,
  fetchBrief,
  formatDate,
  formatPrice,
  type Brief,
} from "../briefs";
import Header from "../components/Header";
import Ribbon from "../components/Ribbon";
import { deliveryAddress, type User } from "../user";

type Props = {
  user: User;
  id: string;
  onTrack: () => void;
  onHome: () => void;
};

/** Commande confirmée : un repère clair, avec le récapitulatif de ce qui a été commandé. */
export default function OrderConfirmation({
  user,
  id,
  onTrack,
  onHome,
}: Props) {
  const [brief, setBrief] = useState<Brief | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    fetchBrief(id)
      .then(setBrief)
      .catch(() => setLoadError(true));
  }, [id]);

  const order = brief?.order;
  const address = deliveryAddress(user);

  return (
    <div className="page confirmation-page">
      <Header
        trail={[
          { label: "Espace client", onClick: onHome },
          { label: "Suivi", onClick: onTrack },
          "Commande confirmée",
        ]}
        user={user}
        onHome={onHome}
      >
        <button className="btn btn-outline" onClick={onHome}>
          Mon espace client
        </button>
      </Header>

      <main className="conversation">
        <Ribbon />
        <section className="confirmation anim-up">
          <span className="confirm-icon" aria-hidden="true">
            ✓
          </span>
          <h1>Votre commande est confirmée</h1>
          <p className="confirm-id">
            Demande <strong>{id}</strong>
            {brief && <> · {briefTitle(brief)}</>}
          </p>

          {loadError && (
            <p className="error">
              Le récapitulatif n'a pas pu être chargé : retrouvez-le dans le
              suivi.
            </p>
          )}

          {order && (
            <dl className="order-recap">
              <dt>Arôme</dt>
              <dd>{order.aroma.name}</dd>
              <dt>Quantité</dt>
              <dd>{order.quantity_kg} kg</dd>
              <dt>Total estimé</dt>
              <dd>
                {order.estimated_total != null
                  ? formatPrice(order.estimated_total)
                  : "Sur devis"}
              </dd>
              <dt>Livraison estimée</dt>
              <dd>{formatDate(order.estimated_delivery)}</dd>
              <dt>Livré à</dt>
              <dd>
                {user.company} · {address.street}, {address.postalCode}{" "}
                {address.city}
              </dd>
              <dt>Paiement</dt>
              <dd>Facture à l'expédition, virement sous 30 jours</dd>
            </dl>
          )}

          <p className="confirm-text">
            Rien n'est débité aujourd'hui. Votre contact Givaudan confirme le
            devis final et vous tient informé de l'expédition.
          </p>

          <div className="confirm-actions">
            <button className="btn btn-plum btn-cta" onClick={onTrack}>
              Suivre ma commande <span aria-hidden="true">→</span>
            </button>
            <button className="btn btn-outline" onClick={onHome}>
              Retour à mes demandes
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
