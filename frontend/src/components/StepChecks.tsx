import { STEPS } from "../briefs";

/** Les 5 étapes d'une demande, cochées jusqu'à l'étape en cours. */
export default function StepChecks({ step }: { step: number }) {
  return (
    <ol className="step-checks" aria-label="Avancement de la demande">
      {STEPS.map((label, index) => {
        const done = index + 1 <= step;
        return (
          <li key={label} className={done ? "is-done" : ""}>
            <span className="step-check" aria-hidden="true">
              {done ? "✓" : ""}
            </span>
            {label}
            <span className="visually-hidden">
              {done ? " : fait" : " : à venir"}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
