import { useEffect, useState } from "react";

import {
  briefTitle,
  fetchBrief,
  formatDate,
  NEXT_STEP,
  STEPS,
  stepDate,
  type Brief,
} from "../briefs";
import Header from "../components/Header";
import HelpCard from "../components/HelpCard";
import Ribbon from "../components/Ribbon";
import type { User } from "../user";

type Props = {
  user: User;
  id: string;
  onBack: () => void;
  onLogout: () => void;
};

/** Suivi d'une demande : avancement, brief envoyé, historique. */
export default function Tracking({ user, id, onBack, onLogout }: Props) {
  const [brief, setBrief] = useState<Brief | null>(null);
  const [error, setError] = useState(false);
  const [showFull, setShowFull] = useState(false);

  useEffect(() => {
    fetchBrief(id)
      .then(setBrief)
      .catch(() => setError(true));
  }, [id]);

  const title = brief ? briefTitle(brief) : "Suivi de demande";
  const lastUpdate = brief?.history.at(-1)?.date;

  return (
    <div className="page tracking-page">
      <Header trail={["Espace client", `Suivi : ${title}`]} user={user}>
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
          <h1>{title}</h1>
          {brief && (
            <p>
              Créée le {formatDate(brief.created_at)} · Réf. {brief.id}
              {lastUpdate &&
                ` · Dernière mise à jour le ${formatDate(lastUpdate)}`}
            </p>
          )}
        </div>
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
              <h2>Avancement</h2>
              <ol className="progress">
                {STEPS.map((label, index) => {
                  const stepNumber = index + 1;
                  const date = stepDate(brief, stepNumber);
                  const state =
                    stepNumber < brief.step
                      ? "done"
                      : stepNumber === brief.step
                        ? "current"
                        : "todo";
                  return (
                    <li key={label} className={`is-${state}`}>
                      <span className="progress-bar" />
                      <strong>
                        {stepNumber}. {label}
                      </strong>
                      <span className="muted">
                        {date ? formatDate(date) : "À venir"}
                        {state === "current" && " · En cours"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>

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
              <ul className="answers answers-static">
                {brief.answers.map((answer) => (
                  <li key={answer} className="answer-pill">
                    <span className="answer-text">{answer}</span>
                  </li>
                ))}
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
              <p>{NEXT_STEP[brief.step]}</p>
            </aside>
            <HelpCard title="Mon contact Givaudan" />
          </div>
        </main>
      )}
    </div>
  );
}
