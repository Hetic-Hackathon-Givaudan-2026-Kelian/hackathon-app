import { STEP_STATE_LABELS, STEPS, stepState } from "../briefs";

const STEP_ICONS = { done: "✓", current: "", todo: "" };

/** Les 5 étapes d'une demande : terminées, en cours, à venir.
 *  Sous l'étape en cours, ce qui se passe et ce qui vient, comme un suivi de livraison. */
export default function StepChecks({
  step,
  currentText,
}: {
  step: number;
  currentText?: string;
}) {
  return (
    <>
      <ol className="step-checks" aria-label="Avancement de la demande">
        {STEPS.map((label, index) => {
          const state = stepState(step, index + 1);
          return (
            <li key={label} className={`is-${state}`}>
              <span className="step-check" aria-hidden="true">
                {STEP_ICONS[state]}
              </span>
              {label}
              <span className="visually-hidden">
                {` : ${STEP_STATE_LABELS[state].toLowerCase()}`}
              </span>
            </li>
          );
        })}
      </ol>
      {currentText && <p className="step-current-text">{currentText}</p>}
    </>
  );
}
