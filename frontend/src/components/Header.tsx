import { useEngine } from "../useEngine";
import { initials, type User } from "../user";

/** Une étape du fil d'Ariane : un texte, ou un lien vers l'écran correspondant. */
export type TrailStep = string | { label: string; onClick: () => void };

type Props = {
  trail?: TrailStep[];
  user?: User | null;
  /** Le logo ramène à l'espace client (ou à l'accueil si on n'est pas connecté). */
  onHome?: () => void;
  children?: React.ReactNode;
};

export default function Header({ trail = [], user, onHome, children }: Props) {
  const engine = useEngine();

  return (
    <>
      {engine === "cache" && (
        <p className="demo-banner" role="note">
          <span className="info-icon" aria-hidden="true">
            i
          </span>
          Version de démonstration : les réponses d'Umi sont pré-calculées avec
          le vrai modèle. En production, elles seraient générées en direct.
        </p>
      )}
      <header className="header">
        <nav className="brand" aria-label="Fil d'Ariane">
          {onHome ? (
            <button
              type="button"
              className="brand-home"
              onClick={onHome}
              title="Retour à l'espace client"
            >
              <BrandName />
            </button>
          ) : (
            <BrandName />
          )}
          {trail.map((step, index) => {
            const isLast = index === trail.length - 1;
            const label = typeof step === "string" ? step : step.label;
            return (
              <span key={label} className="trail">
                <span className="trail-arrow" aria-hidden="true">
                  ›
                </span>
                {typeof step === "string" ? (
                  <span aria-current={isLast ? "page" : undefined}>{step}</span>
                ) : (
                  <button
                    type="button"
                    className="trail-link"
                    onClick={step.onClick}
                  >
                    {step.label}
                  </button>
                )}
              </span>
            );
          })}
        </nav>
        <div className="header-actions">
          {children}
          {user && (
            <div
              className="user-chip"
              title={`${user.firstName} ${user.lastName} · ${user.email}`}
            >
              <span className="user-avatar" aria-hidden="true">
                {initials(user)}
              </span>
              <span className="user-text">
                <span className="user-name">
                  {user.firstName} {user.lastName}
                </span>
                <span className="user-company">{user.company}</span>
              </span>
            </div>
          )}
        </div>
      </header>
    </>
  );
}

function BrandName() {
  return (
    <>
      <span className="brand-name">Givaudan</span>
      <span className="brand-sep" />
      <span className="brand-division">Taste &amp; Wellbeing</span>
    </>
  );
}
