import { useEffect, useState } from "react";

import {
  briefTitle,
  canOrder,
  fetchBrief,
  formatDate,
  formatPrice,
  NEXT_STEP,
  STEP_DESCRIPTIONS,
  STEP_STATE_LABELS,
  STEPS,
  reorderBrief,
  stepDate,
  stepState,
  nextStepText,
  type Brief,
} from "../briefs";
import Header from "../components/Header";
import { estimatedSchedule, formatDay } from "../schedule";
import HelpCard from "../components/HelpCard";
import InfoTip from "../components/InfoTip";
import { briefDetails, briefSynthesis } from "../synthesis";
import Ribbon from "../components/Ribbon";
import type { User } from "../user";

type Props = {
  user: User;
  id: string;
  onBack: () => void;
  onOrder: (id: string) => void;
  onOpen: (id: string) => void;
  onLogout: () => void;
};

/** Suivi d'une demande : avancement, brief envoyé, historique. */
/** Le pictogramme de chaque état d'étape, en plus du texte et de la couleur. */
const STATE_ICONS = { done: "✓", current: "●", todo: "○" };

export default function Tracking({
  user,
  id,
  onBack,
  onOrder,
  onOpen,
  onLogout,
}: Props) {
  const [brief, setBrief] = useState<Brief | null>(null);
  const [error, setError] = useState(false);
  const [showFull, setShowFull] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [reorderError, setReorderError] = useState(false);

  async function reorder() {
    setReordering(true);
    setReorderError(false);
    try {
      const newBrief = await reorderBrief(id);
      onOpen(newBrief.id);
    } catch {
      setReorderError(true);
      setReordering(false);
    }
  }

  useEffect(() => {
    fetchBrief(id)
      .then(setBrief)
      .catch(() => setError(true));
  }, [id]);

  const title = brief ? briefTitle(brief) : "Suivi de demande";
  const lastUpdate = brief?.history.at(-1)?.date;

  const orderable = brief != null && canOrder(brief);

  return (
    <div className="page tracking-page">
      <Header
        trail={[
          { label: "Espace client", onClick: onBack },
          brief && (brief.order != null || brief.step >= 5)
            ? `Commande : ${title}`
            : `Suivi : ${title}`,
        ]}
        user={user}
        onHome={onBack}
      >
        <button className="btn btn-outline" onClick={onBack}>
          Mes demandes
        </button>
        <button className="btn btn-outline" onClick={onLogout}>
          Se déconnecter
        </button>
      </Header>

      <section className="space-hero">
        <Ribbon />
        <div className="space-hero-text anim-up">
          {brief && (
            <p className="track-kind">
              {brief.order != null || brief.step >= 5
                ? "Commande"
                : "Demande d'échantillons"}
            </p>
          )}
          <h1>{title}</h1>
          {brief && (
            <p>
              Créée le {formatDate(brief.created_at)} · Réf. {brief.id}
              {lastUpdate &&
                ` · Dernière mise à jour le ${formatDate(lastUpdate)}`}
            </p>
          )}
        </div>
        {orderable && (
          <div className="hero-order anim-up">
            <button
              className="btn btn-plum btn-cta"
              onClick={() => onOrder(brief.id)}
            >
              Commander l'arôme retenu <span aria-hidden="true">→</span>
            </button>
            <span className="hero-order-hint">
              {brief.step >= 4
                ? "Échantillons reçus : vous pouvez commander"
                : "Échantillons en route : vous pouvez déjà commander"}
            </span>
          </div>
        )}
      </section>

      {error && (
        <main className="space-main">
          <p className="error">
            Cette demande est introuvable.{" "}
            <button className="link-button" onClick={onBack}>
              Revenir à mes demandes
            </button>
          </p>
        </main>
      )}
      {!error && !brief && (
        <main className="space-main">
          <p className="muted">Chargement…</p>
        </main>
      )}

      {brief && (
        <main className="space-main">
          <div className="space-list">
            <section className="track-block anim-up">
              <div className="track-head">
                <h2>Avancement</h2>
                <ul className="step-legend" aria-hidden="true">
                  <li className="is-done">{STEP_STATE_LABELS.done}</li>
                  <li className="is-current">{STEP_STATE_LABELS.current}</li>
                  <li className="is-todo">{STEP_STATE_LABELS.todo}</li>
                </ul>
              </div>
              <ol className="progress">
                {STEPS.map((label, index) => {
                  const stepNumber = index + 1;
                  const date = stepDate(brief, stepNumber);
                  const state = stepState(brief.step, stepNumber);
                  return (
                    <li key={label} className={`is-${state}`}>
                      <span className="progress-bar" />
                      <strong className="progress-label">
                        {stepNumber}. {label}
                        <InfoTip
                          label={label}
                          text={STEP_DESCRIPTIONS[index]}
                          alignRight={stepNumber >= 4}
                        />
                      </strong>
                      {/* L'état écrit en toutes lettres, avec son pictogramme : pas seulement la couleur */}
                      <span className={`progress-state is-${state}`}>
                        <span className="progress-icon" aria-hidden="true">
                          {STATE_ICONS[state]}
                        </span>
                        {STEP_STATE_LABELS[state]}
                      </span>
                      {state !== "todo" && date && (
                        <span className="progress-date muted">
                          {formatDate(date)}
                        </span>
                      )}
                      {state === "current" && (
                        <span className="progress-now">
                          {nextStepText(brief)}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>

            <section className="track-block anim-up">
              <h2>Calendrier estimé</h2>
              <ul className="schedule">
                {estimatedSchedule(brief).map((milestone) => (
                  <li
                    key={milestone.label}
                    className={`is-${milestone.status}`}
                  >
                    <span className="schedule-mark" aria-hidden="true">
                      {milestone.status === "done"
                        ? "✓"
                        : milestone.status === "rule"
                          ? "i"
                          : "≈"}
                    </span>
                    <span>
                      <strong>{milestone.label}</strong>
                      <span className="muted">{milestone.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="schedule-note">
                Estimations indicatives, à partir de délais moyens de
                démonstration. En production, elles viendraient du planning des
                équipes Givaudan.
              </p>
              {brief.desired_samples_date && (
                <p className="schedule-note">
                  Réception souhaitée des échantillons : le{" "}
                  {formatDay(new Date(brief.desired_samples_date))}. Votre
                  contact vous confirme si cette date est tenable.
                </p>
              )}
            </section>

            {brief.order && (
              <section className="track-block anim-up">
                <div className="track-head">
                  <h2>Ma commande</h2>
                  <button
                    className="btn btn-outline btn-small"
                    onClick={reorder}
                    disabled={reordering}
                  >
                    {reordering ? "Envoi…" : "Recommander à l'identique"}
                  </button>
                </div>
                <p className="reorder-hint">
                  Recommander passe une nouvelle commande du même arôme, dans la
                  même quantité, sans repasser par les échantillons.
                </p>
                <dl className="brief-full">
                  <dt>Arôme</dt>
                  <dd>{brief.order.aroma.name}</dd>
                  <dt>Quantité</dt>
                  <dd>{brief.order.quantity_kg} kg</dd>
                  <dt>Total estimé</dt>
                  <dd>
                    {brief.order.estimated_total != null
                      ? formatPrice(brief.order.estimated_total)
                      : "Sur devis"}
                  </dd>
                  <dt>Livraison estimée</dt>
                  <dd>{formatDate(brief.order.estimated_delivery)}</dd>
                  <dt>Paiement</dt>
                  <dd>Sur facture, à 30 jours</dd>
                </dl>
                {reorderError && (
                  <p className="error" role="alert">
                    La recommande n'a pas abouti. Réessayez dans un instant.
                  </p>
                )}
              </section>
            )}

            <section className="track-block anim-up">
              <div className="track-head">
                <h2>Mon brief</h2>
                <button
                  className="btn btn-outline btn-small"
                  onClick={() => setShowFull(!showFull)}
                >
                  {showFull ? "Masquer le brief" : "Voir le brief complet"}
                </button>
              </div>
              <p className="brief-synthesis">
                {briefSynthesis(brief.answers, brief.questions)}
              </p>
              <ul className="answers answers-static">
                {briefDetails(brief.answers, brief.questions).map(
                  (detail, index) => (
                    <li key={index} className="answer-pill">
                      <span className="answer-text">
                        <span className="answer-label">{detail.label} :</span>{" "}
                        {detail.value}
                      </span>
                    </li>
                  ),
                )}
              </ul>
              {showFull && (
                <dl className="brief-full">
                  <dt>Arômes joints</dt>
                  <dd>
                    {brief.aromas.length > 0
                      ? brief.aromas.map((aroma) => aroma.name).join(", ")
                      : "Aucun"}
                  </dd>
                  <dt>Message aux experts</dt>
                  <dd>{brief.message ?? "Aucun"}</dd>
                </dl>
              )}
            </section>

            <section className="track-block anim-up">
              <h2>Historique</h2>
              <ul className="history">
                {[...brief.history].reverse().map((event) => (
                  <li key={`${event.date}-${event.label}`}>
                    <span className="muted">{formatDate(event.date)}</span>
                    {event.label}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="side-stack">
            <aside className="side-card next-card">
              <h2>Prochaine étape</h2>
              <p>
                {orderable
                  ? "Vos échantillons sont arrivés ? Commandez l'arôme retenu, votre contact confirme le devis."
                  : NEXT_STEP[brief.step]}
              </p>
              {orderable && (
                <button
                  className="btn btn-light btn-block"
                  onClick={() => onOrder(brief.id)}
                >
                  Commander
                </button>
              )}
            </aside>
            <HelpCard title="Mon contact Givaudan" />
          </div>
        </main>
      )}
    </div>
  );
}
