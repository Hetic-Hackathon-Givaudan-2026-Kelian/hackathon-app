import { STEP_STATE_LABELS, STEPS, stepState } from "../briefs";

const STEP_ICONS = { done: "✓", current: "", todo: "" };

/** Les 5 étapes d'une demande : terminées, en cours, à venir. */
export default function StepChecks({ step }: { step: number }) {
  return (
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
  );
}
