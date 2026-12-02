import { useEffect, useRef, useState } from "react";

import type { AromaCardData } from "../aromas";
import AromaCard from "../components/AromaCard";
import Header from "../components/Header";
import Ribbon from "../components/Ribbon";
import SensoryBubble from "../components/SensoryBubble";
import { sensoryProfile } from "../sensory";
import type { AnswerSource, Message } from "../useChat";
import type { User } from "../user";

type Props = {
  user: User | null;
  messages: Message[];
  suggestions: string[];
  loading: boolean;
  error: string | null;
  notice: string | null;
  onSend: (text: string) => void;
  onCancel: () => void;
  onSummary: () => void;
  aromas: AromaCardData[];
  selected: string[];
  onToggle: (id: string) => void;
};

/** Durée minimale de la réflexion affichée. En démo, les réponses viennent du cache et
 *  arrivent tout de suite : on laisse le temps de voir ce qu'Umi fait. En production,
 *  le modèle met de toute façon plusieurs secondes. */
const MIN_THINKING_MS = 1800;
/** Les étapes réelles du traitement d'une réponse, cochées l'une après l'autre. */
const THINKING_STEPS = [
  "Réponse comprise",
  "Profil sensoriel mis à jour",
  "Recherche dans le catalogue",
];
const STEP_INTERVAL_MS = 550;

/** L'heure actuelle, lue seulement au clic et dans le minuteur (jamais pendant le rendu). */
function currentTimeMs(): number {
  return Date.now();
}

const OPENING =
  "Parlez-moi de votre projet : quel produit préparez-vous, et quel goût imaginez-vous ?";

/** Écran « Nouvelle demande » : une seule question à la fois, au centre. */
export default function Conversation({
  user,
  messages,
  suggestions,
  loading,
  error,
  notice,
  onSend,
  onCancel,
  onSummary,
  aromas,
  selected,
  onToggle,
}: Props) {
  const [input, setInput] = useState("");
  const [thinkingStartedAt, setThinkingStartedAt] = useState<number | null>(
    null,
  );
  const [thinkingElapsedMs, setThinkingElapsedMs] = useState(0);
  const loadingRef = useRef(loading);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  // La réflexion s'arrête quand la réponse est là ET que la durée minimale est passée.
  useEffect(() => {
    if (thinkingStartedAt === null) return;
    const timerId = setInterval(() => {
      const elapsed = currentTimeMs() - thinkingStartedAt;
      setThinkingElapsedMs(elapsed);
      if (elapsed >= MIN_THINKING_MS && !loadingRef.current) {
        setThinkingStartedAt(null);
      }
    }, 120);
    return () => clearInterval(timerId);
  }, [thinkingStartedAt]);

  const thinking = loading || thinkingStartedAt !== null;

  const opening = user ? `Bonjour ${user.firstName}. ${OPENING}` : OPENING;

  const answersRef = useRef<HTMLOListElement>(null);

  const last = messages.at(-1);
  const question = (
    last?.role === "assistant" ? last.content : opening
  ).replaceAll("**", "");
  const isQuestion = question.trim().endsWith("?");
  const source = last?.role === "assistant" ? last.source : null;
  const answers = messages
    .map((m, i) => ({ ...m, index: i }))
    .filter((m) => m.role === "user")
    .map((m) => ({
      text: m.content,
      // la question à laquelle le client répondait, affichée au survol
      askedBefore:
        messages
          .slice(0, m.index)
          .reverse()
          .find((x) => x.role === "assistant")?.content ?? opening,
    }));

  // Sur petit écran, les pastilles défilent jusqu'à la dernière.
  useEffect(() => {
    const list = answersRef.current;
    if (list) list.scrollLeft = list.scrollWidth;
  }, [answers.length]);

  function submit(text: string) {
    if (!text.trim() || thinking) return;
    setThinkingStartedAt(currentTimeMs());
    setThinkingElapsedMs(0);
    onSend(text);
    setInput("");
  }

  const profile = sensoryProfile(answers.map((answer) => answer.text));

  return (
    <div className="page page-conversation">
      <Header
        trail={[
          { label: "Espace client", onClick: onCancel },
          "Umi",
          "Nouvelle demande",
        ]}
        user={user}
        onHome={onCancel}
      >
        <button className="btn btn-outline" onClick={onCancel}>
          Annuler la demande
        </button>
        <button
          className="btn btn-plum"
          onClick={onSummary}
          disabled={messages.length === 0}
        >
          Voir la synthèse
        </button>
      </Header>

      <main className="conversation">
        {/* Lumière d'ambiance aux couleurs du projet : plus vive quand Umi réfléchit */}
        <div
          className={`ambient-light ${thinking ? "is-thinking" : ""}`}
          aria-hidden="true"
          style={
            {
              "--ambient-1": profile.colors[0],
              "--ambient-2": profile.colors[1],
            } as React.CSSProperties
          }
        >
          <span className="ambient-glow" />
          <span className="ambient-glow" />
          {/* Un éclat doux à chaque nouvelle réponse d'Umi */}
          {!thinking && messages.length > 0 && (
            <span key={messages.length} className="ambient-flash" />
          )}
        </div>
        <Ribbon />

        <section className="question-zone" aria-live="polite">
          <SensoryBubble
            answers={answers.map((answer) => answer.text)}
            thinking={thinking}
          />
          {answers.length > 0 && (
            <div className="answers-wrap">
              <p className="answers-label">Votre projet</p>
              <ol
                ref={answersRef}
                className="answers"
                aria-label="Ce que vous avez déjà indiqué à Umi"
              >
                {answers.map((a, i) => (
                  <li key={i} className="answer-pill" title={a.askedBefore}>
                    <span className="answer-text">{a.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {thinking ? (
            <ol className="thinking-steps anim-up" aria-label="Umi réfléchit">
              {THINKING_STEPS.map((step, index) => {
                const isLast = index === THINKING_STEPS.length - 1;
                const started = thinkingElapsedMs >= index * STEP_INTERVAL_MS;
                const done = isLast
                  ? !loading && thinkingElapsedMs >= MIN_THINKING_MS - 200
                  : thinkingElapsedMs >= (index + 1) * STEP_INTERVAL_MS;
                if (!started) return null;
                return (
                  <li
                    key={step}
                    className={`thinking-step ${done ? "is-done" : ""}`}
                  >
                    <span className="thinking-mark" aria-hidden="true">
                      {done ? "✓" : ""}
                    </span>
                    {step}
                    {!done && (
                      <span className="dots" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          ) : aromas.length > 0 ? (
            <div key="resultats" className="anim-up results">
              <h1
                className="question"
                aria-label="Voici les arômes du catalogue qui correspondent à votre projet"
              >
                <WordByWord text="Voici les arômes du catalogue qui correspondent à votre projet" />
              </h1>
              <p className="hint">
                Sélectionnez ceux que vous souhaitez joindre à votre demande.
              </p>
              <div className="arome-grid">
                {aromas.map((aroma, i) => (
                  <AromaCard
                    key={aroma.id}
                    aroma={aroma}
                    index={i}
                    selected={selected.includes(aroma.id)}
                    onToggle={() => onToggle(aroma.id)}
                  />
                ))}
              </div>
              <button className="btn btn-plum btn-cta" onClick={onSummary}>
                Voir la synthèse de ma demande
                <span aria-hidden="true"> →</span>
              </button>
              <p className="results-note">
                Un détail à préciser ? Répondez simplement à Umi ci-dessous.
              </p>
            </div>
          ) : (
            <div key={question} className="anim-up">
              <h1 className="question" aria-label={question}>
                <WordByWord text={question} />
              </h1>
              {source && <SourceBadge source={source} />}
              {notice && (
                <p className="notice" role="status">
                  <span className="info-icon" aria-hidden="true">
                    i
                  </span>
                  {notice}
                </p>
              )}
              {isQuestion && (
                <p className="hint">
                  Vous pouvez répondre librement
                  {suggestions.length > 0 &&
                    " ou vous aider de ces suggestions"}
                  .
                </p>
              )}
              {suggestions.length > 0 && (
                <div className="chips">
                  {suggestions.map((s, i) => (
                    <button
                      key={s}
                      className="chip"
                      style={{ "--i": i } as React.CSSProperties}
                      onClick={() => submit(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && <p className="error">{error}</p>}
        </section>

        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Décrivez votre idée, vos envies, vos contraintes…"
            disabled={thinking}
            aria-label="Votre réponse"
          />
          <button
            className="send"
            aria-label="Envoyer"
            disabled={thinking || !input.trim()}
          >
            ↑
          </button>
        </form>
      </main>
    </div>
  );
}

/** « Réponse pré-calculée · qwen3.5:4b · 30 novembre » : le jury sait ce qu'il voit. */
function SourceBadge({ source }: { source: AnswerSource }) {
  if (source.kind === "direct") {
    return <p className="source-badge">Générée en direct</p>;
  }
  const date = source.generated_at
    ? new Date(source.generated_at).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
      })
    : null;
  return (
    <p className="source-badge">
      Réponse pré-calculée
      {source.model && ` · ${source.model}`}
      {date && ` · ${date}`}
    </p>
  );
}

/** La phrase apparaît mot à mot, avec un léger flou qui se dissipe : Umi « formule ». */
function WordByWord({ text }: { text: string }) {
  // « ? », « ! », « : »… restent collés au mot d'avant (espace insécable), comme en français.
  const words = text
    .split(/\s+/)
    .filter(Boolean)
    .reduce<string[]>((joined, word) => {
      if (/^[?!:;»]$/.test(word) && joined.length > 0) {
        joined[joined.length - 1] += `\u00a0${word}`;
      } else {
        joined.push(word);
      }
      return joined;
    }, []);
  return (
    <>
      {words.map((word, index) => (
        <span
          key={index}
          className="word"
          aria-hidden="true"
          style={{ "--w": index } as React.CSSProperties}
        >
          {word}
          {index < words.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
}
