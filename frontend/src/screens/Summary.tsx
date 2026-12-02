import { useState } from "react";

import type { AromaCardData } from "../aromas";
import AromaCard from "../components/AromaCard";
import Header from "../components/Header";
import { briefDetails, briefSynthesis } from "../synthesis";
import { deliveryAddress, type User } from "../user";

type Props = {
  user: User | null;
  answers: string[];
  questions: string[];
  aromas: AromaCardData[];
  sending: boolean;
  error: string | null;
  onBack: () => void;
  onHome: () => void;
  onSend: (message: string, desiredSamplesDate: string) => void;
};

/** Synthèse de la demande, en lecture seule, avant l'envoi aux experts. */
export default function Summary({
  user,
  answers,
  questions,
  aromas,
  sending,
  error,
  onBack,
  onHome,
  onSend,
}: Props) {
  const [message, setMessage] = useState("");
  const [desiredSamplesDate, setDesiredSamplesDate] = useState("");

  return (
    <div className="page summary-page">
      <Header
        trail={[
          { label: "Espace client", onClick: onHome },
          { label: "Umi", onClick: onBack },
          "Synthèse",
        ]}
        user={user}
        onHome={onHome}
      >
        <button className="btn btn-outline" onClick={onBack}>
          <span aria-hidden="true">←</span> Revenir à la conversation
        </button>
      </Header>

      <main className="summary">
        <div className="summary-head anim-up">
          <p className="eyebrow">Synthèse</p>
          <h1>Votre demande, avant envoi aux experts Givaudan</h1>
          <p className="summary-sub">
            Vérifiez que tout est juste. Pour préciser un point, revenez à la
            conversation avec Umi.
          </p>
        </div>

        {user && (
          <section
            className="summary-block summary-client anim-up"
            style={{ "--delay": "60ms" } as React.CSSProperties}
          >
            <h2>Demandeur</h2>
            <p>
              <strong>
                {user.firstName} {user.lastName}
              </strong>{" "}
              · {user.company}
              <br />
              <span className="summary-email">{user.email}</span>
            </p>
          </section>
        )}

        {user && (
          <section
            className="summary-block summary-client anim-up"
            style={{ "--delay": "90ms" } as React.CSSProperties}
          >
            <h2>Livraison des échantillons</h2>
            <SamplesAddress user={user} />
          </section>
        )}

        <section
          className="summary-block anim-up"
          style={{ "--delay": "120ms" } as React.CSSProperties}
        >
          <h2>Votre projet</h2>
          {answers.length > 0 ? (
            <>
              <p className="brief-synthesis">
                {briefSynthesis(answers, questions)}
              </p>
              <p className="synthesis-note">
                Synthèse rédigée automatiquement à partir de vos réponses à Umi.
              </p>
              <dl className="brief-details">
                {briefDetails(answers, questions).map((detail, index) => (
                  <div key={index}>
                    <dt>{detail.label}</dt>
                    <dd>{detail.value}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <p className="summary-empty">
              Vous n'avez encore rien décrit à Umi.
            </p>
          )}
        </section>

        <section
          className="summary-block anim-up"
          style={{ "--delay": "220ms" } as React.CSSProperties}
        >
          <h2>Arômes joints à la demande</h2>
          {aromas.length > 0 ? (
            <div className="arome-grid is-compact">
              {aromas.map((aroma, i) => (
                <AromaCard key={aroma.id} aroma={aroma} index={i} compact />
              ))}
            </div>
          ) : (
            <p className="summary-empty">
              Aucun arôme sélectionné : les experts partiront de la description
              de votre projet.
            </p>
          )}
        </section>

        <section
          className="summary-block anim-up"
          style={{ "--delay": "280ms" } as React.CSSProperties}
        >
          <h2>
            <label htmlFor="desired-samples-date">
              Réception souhaitée des échantillons
            </label>{" "}
            <span className="optional">(facultatif)</span>
          </h2>
          <input
            id="desired-samples-date"
            className="date-input"
            type="date"
            min={earliestSamplesDate()}
            value={desiredSamplesDate}
            onChange={(event) => setDesiredSamplesDate(event.target.value)}
          />
          <p className="summary-email">
            Délai habituel : 2 à 3 semaines. Votre contact vous confirme si la
            date est tenable.
          </p>
        </section>

        <section
          className="summary-block anim-up"
          style={{ "--delay": "320ms" } as React.CSSProperties}
        >
          <h2>
            Un mot pour les experts{" "}
            <span className="optional">(facultatif)</span>
          </h2>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={2000}
            rows={3}
            placeholder="Volumes envisagés, calendrier de lancement, contrainte particulière…"
          />
        </section>

        {error && <p className="error">{error}</p>}

        <div
          className="summary-actions anim-up"
          style={{ "--delay": "420ms" } as React.CSSProperties}
        >
          <button
            className="btn btn-outline"
            onClick={onBack}
            disabled={sending}
          >
            Revenir à la conversation
          </button>
          <button
            className="btn btn-plum btn-cta"
            onClick={() => onSend(message, desiredSamplesDate)}
            disabled={sending || answers.length === 0}
          >
            {sending ? "Envoi en cours…" : "Valider et envoyer ma demande"}
          </button>
        </div>
      </main>
    </div>
  );
}

/** Où partiront les échantillons : l'adresse enregistrée sur le compte. */
function SamplesAddress({ user }: { user: User }) {
  const address = deliveryAddress(user);
  return (
    <p>
      <strong>
        {user.company} · {address.site}
      </strong>
      <br />
      {address.street}, {address.postalCode} {address.city}
      <br />
      <span className="summary-email">
        Adresse enregistrée sur votre compte. Pour une autre adresse,
        indiquez-la dans le mot pour les experts, en bas de page.
      </span>
    </p>
  );
}

/** Au plus tôt dans une semaine, au format attendu par le champ date (AAAA-MM-JJ). */
function earliestSamplesDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return date.toISOString().slice(0, 10);
}
