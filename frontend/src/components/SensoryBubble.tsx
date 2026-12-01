import { useEffect, useRef } from "react";

import { sensoryProfile } from "../sensory";

type Props = {
  answers: string[];
};

/** Durée d'un cycle dans le CSS : la vitesse se règle ensuite sans relancer l'animation. */
const BASE_SPEED_SECONDS = 9;
/** Temps pour passer d'une vitesse à l'autre, pour que la bulle ne donne pas d'à-coup. */
const SPEED_CHANGE_MS = 1500;

/** Une bulle qui se malaxe et prend les couleurs du projet, réponse après réponse. */
export default function SensoryBubble({ answers }: Props) {
  const bubbleRef = useRef<HTMLDivElement>(null);
  const profile = sensoryProfile(answers);
  const scale = Math.min(0.8 + answers.length * 0.08, 1.1);
  const label =
    profile.notes.length > 0
      ? profile.notes.join(" · ")
      : "Votre profil sensoriel prend forme…";

  // Changer la durée en CSS ferait sauter l'animation à une autre position.
  // On change la vitesse de lecture, progressivement : la bulle accélère en douceur.
  const targetRate = BASE_SPEED_SECONDS / profile.speed;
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
      className="sensory"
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
        <span className="sensory-shadow" />
        <div ref={bubbleRef} className="sensory-bubble">
          <span className="sensory-blob" />
          <span className="sensory-blob" />
          <span className="sensory-blob" />
        </div>
        <span className="sensory-shine" />
      </div>
      <p className="sensory-notes">{label}</p>
    </div>
  );
}
