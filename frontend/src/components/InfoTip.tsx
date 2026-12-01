import { useState } from "react";

type Props = {
  /** Ce que la bulle explique, lu par les lecteurs d'écran sur le bouton. */
  label: string;
  text: string;
  /** Ouvre la bulle vers la gauche, pour les éléments au bord droit de l'écran. */
  alignRight?: boolean;
};

/** Le petit « i » rond : au survol, au clavier ou au toucher, une bulle explique. */
export default function InfoTip({ label, text, alignRight = false }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <span className={`info-tip${alignRight ? " is-right" : ""}`}>
      <button
        type="button"
        className="info-tip-button"
        aria-label={`En savoir plus : ${label}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onBlur={() => setOpen(false)}
      >
        i
      </button>
      <span
        role="tooltip"
        className={`info-tip-bubble${open ? " is-open" : ""}`}
      >
        {text}
      </span>
    </span>
  );
}
