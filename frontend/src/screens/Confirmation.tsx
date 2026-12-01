import Header from "../components/Header";
import Ribbon from "../components/Ribbon";
import { nextStepsAfterSending } from "../schedule";
import { deliveryAddress, type User } from "../user";

type Props = {
  user: User | null;
  id: string;
  aromaCount: number;
  onNew: () => void;
  onTrack: () => void;
  onHome: () => void;
};

export default function Confirmation({
  user,
  id,
  aromaCount,
  onNew,
  onTrack,
  onHome,
}: Props) {
  const address = user ? deliveryAddress(user) : null;
  return (
    <div className="page confirmation-page">
      <Header
        trail={[
          { label: "Espace client", onClick: onHome },
          "Umi",
          "Demande transmise",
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
          <h1>Votre demande a bien été transmise</h1>
          <p className="confirm-id">
            Numéro de demande <strong>{id}</strong>
          </p>
          <p className="confirm-text">
            Votre brief
            {aromaCount > 0 &&
              ` et ${aromaCount} arôme${aromaCount > 1 ? "s" : ""} du catalogue`}{" "}
            {aromaCount > 0 ? "ont été envoyés" : "a été envoyé"} aux experts
            Givaudan. Un expert va étudier votre demande et reviendra vers vous.
            Gardez ce numéro pour vos échanges avec nous.
          </p>
          <section className="next-steps" aria-labelledby="et-ensuite">
            <h2 id="et-ensuite">Et ensuite ?</h2>
            <ol>
              {nextStepsAfterSending().map((step, index) => (
                <li key={step.label} className={`is-${step.status}`}>
                  <span className="next-steps-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span>
                    <strong>{step.label}</strong>
                    <span className="muted">{step.text}</span>
                  </span>
                </li>
              ))}
            </ol>
            {user && address && (
              <p className="schedule-note">
                Échantillons envoyés à : {user.company}, {address.street},{" "}
                {address.postalCode} {address.city}.
              </p>
            )}
            <p className="schedule-note">
              Dates indicatives, à partir de délais moyens de démonstration.
            </p>
          </section>

          <div className="confirm-actions">
            <button className="btn btn-plum btn-cta" onClick={onTrack}>
              Suivre ma demande <span aria-hidden="true">→</span>
            </button>
            <button className="btn btn-outline" onClick={onNew}>
              Démarrer une nouvelle demande
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
