import { useEffect, useRef } from "react";

import { sensoryProfile } from "../sensory";
import AromaParticles from "./AromaParticles";

type Props = {
  answers: string[];
  /** Umi réfléchit : la bulle accélère, émet des ondes et un reflet la traverse. */
  thinking?: boolean;
};

/** Durée d'un cycle dans le CSS : la vitesse se règle ensuite sans relancer l'animation. */
const BASE_SPEED_SECONDS = 9;
/** Temps pour passer d'une vitesse à l'autre, pour que la bulle ne donne pas d'à-coup. */
const SPEED_CHANGE_MS = 1500;
/** Pendant la réflexion, la bulle tourne un peu plus vite. */
const THINKING_SPEED_FACTOR = 1.8;

/** Une bulle qui se malaxe et prend les couleurs du projet, réponse après réponse. */
export default function SensoryBubble({ answers, thinking = false }: Props) {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const profile = sensoryProfile(answers);
  const scale = Math.min(0.85 + answers.length * 0.07, 1.15);
  const label =
    profile.notes.length > 0
      ? profile.notes.join(" · ")
      : "Votre profil sensoriel prend forme…";

  // Changer la durée en CSS ferait sauter l'animation à une autre position.
  // On change la vitesse de lecture, progressivement : la bulle accélère en douceur.
  const targetRate =
    (BASE_SPEED_SECONDS / profile.speed) *
    (thinking ? THINKING_SPEED_FACTOR : 1);
  useEffect(() => {
    const animations =
      bubbleRef.current?.getAnimations({ subtree: true }) ?? [];
    if (animations.length === 0) return;

    const startRate = animations[0].playbackRate;
    const startTime = performance.now();
    let frameId = 0;

    function step(now: number) {
      const progress = Math.min((now - startTime) / SPEED_CHANGE_MS, 1);
      const rate = startRate + (targetRate - startRate) * progress;
      for (const animation of animations) {
        animation.playbackRate = rate;
      }
      if (progress < 1) frameId = requestAnimationFrame(step);
    }
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [targetRate]);

  return (
    <div
      className={`sensory ${thinking ? "is-thinking" : ""}`}
      role="img"
      aria-label={`Profil sensoriel : ${label}`}
      style={
        {
          "--sensory-1": profile.colors[0],
          "--sensory-2": profile.colors[1],
          "--sensory-3": profile.colors[2],
          "--sensory-scale": scale,
        } as React.CSSProperties
      }
    >
      <div className="sensory-shell" aria-hidden="true">
        <AromaParticles
          colors={profile.colors}
          thinking={thinking}
          burstKey={profile.notes.length}
          burstColor={
            profile.notes.length > 0
              ? profile.noteColors[profile.notes[profile.notes.length - 1]]
              : null
          }
        />
        {/* Les ondes, comme un sonar, pendant qu'Umi réfléchit */}
        <span className="sensory-ring" />
        <span className="sensory-ring" />
        <span className="sensory-ring" />
        <span className="sensory-shadow" />
        <div ref={bubbleRef} className="sensory-bubble">
          <span className="sensory-blob" />
          <span className="sensory-blob" />
          <span className="sensory-blob" />
        </div>
        <span className="sensory-gleam-clip">
          <span className="sensory-gleam" />
        </span>
        <span className="sensory-shine" />
        {/* Rejouée à chaque réponse (la clé change) : la bulle « absorbe » la réponse */}
        {answers.length > 0 && (
          <span key={answers.length} className="sensory-pulse" />
        )}
      </div>
      {profile.notes.length > 0 ? (
        <ul className="sensory-tags" aria-hidden="true">
          {profile.notes.map((note) => (
            <li
              key={note}
              className="sensory-tag"
              style={
                {
                  "--note-color": profile.noteColors[note],
                } as React.CSSProperties
              }
            >
              {note}
            </li>
          ))}
        </ul>
      ) : (
        <p className="sensory-notes">{label}</p>
      )}
    </div>
  );
}
