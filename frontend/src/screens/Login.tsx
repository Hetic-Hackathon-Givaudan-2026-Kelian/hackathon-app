import { useState } from "react";

import Header from "../components/Header";
import Visual, { type VisualLayer } from "../components/Visual";
import {
  DEMO_CONTACT,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  login,
  type User,
} from "../user";

/** L'illustration de la connexion découpée : chaque fruit flotte à son propre rythme. */
const LOGIN_LAYERS: VisualLayer[] = [
  { src: "/images/login-shadow.webp", depth: 0 },
  {
    src: "/images/login-raspberry.webp",
    depth: 0.6,
    float: { durationSeconds: 7, delaySeconds: 0 },
  },
  {
    src: "/images/login-lychee.webp",
    depth: 0.4,
    float: { durationSeconds: 8.5, delaySeconds: -3 },
  },
  {
    src: "/images/login-bubbles.webp",
    depth: 1.2,
    float: { durationSeconds: 5.5, delaySeconds: -1 },
  },
];

type Props = {
  onLogin: (user: User) => void;
  onBack: () => void;
};

/** Connexion d'après la maquette « Authentification ».
 *  Le mot de passe est vérifié par le back (POST /auth/login, voir user.ts). */
export default function Login({ onLogin, onBack }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [showPasswordHelp, setShowPasswordHelp] = useState(false);

  async function submit(loginEmail: string, loginPassword: string) {
    setSubmitting(true);
    setError(null);
    try {
      onLogin(await login(loginEmail, loginPassword));
    } catch (loginError) {
      setError((loginError as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <div className="page login-page">
      <Header>
        <button className="btn btn-outline btn-small" onClick={onBack}>
          <span aria-hidden="true">←</span> Retour à l'accueil
        </button>
      </Header>

      <main className="login">
        <Visual
          variant="berry"
          layers={LOGIN_LAYERS}
          className="login-visual"
        />

        <form
          className="login-form anim-up"
          onSubmit={(event) => {
            event.preventDefault();
            submit(email, password);
          }}
        >
          <h1>Accédez à votre espace client</h1>
          <p className="login-sub">
            Connectez-vous pour formuler et suivre vos commandes.
          </p>

          <label>
            Adresse mail
            <input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setError(null);
              }}
              placeholder={DEMO_EMAIL}
              autoComplete="email"
              required
            />
          </label>
          <label>
            Mot de passe
            <input
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError(null);
              }}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </label>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <div className="login-row">
            <button
              type="button"
              className="link-button"
              aria-expanded={showPasswordHelp}
              onClick={() => setShowPasswordHelp(!showPasswordHelp)}
            >
              Mot de passe oublié ?
            </button>
          </div>
          {showPasswordHelp && (
            <p className="login-help" role="status">
              Pour recevoir un nouveau mot de passe, écrivez à votre chargée de
              clientèle, {DEMO_CONTACT.name} :{" "}
              <a href={`mailto:${DEMO_CONTACT.email}`}>{DEMO_CONTACT.email}</a>
            </p>
          )}

          <button className="btn btn-dark btn-block" disabled={submitting}>
            {submitting ? "Connexion…" : "Se connecter"}
          </button>
          <p className="login-demo">
            Compte de démonstration :{" "}
            <button
              type="button"
              className="link-button"
              onClick={() => {
                setEmail(DEMO_EMAIL);
                setPassword(DEMO_PASSWORD);
                setError(null);
              }}
            >
              remplir automatiquement
            </button>
          </p>

          <p className="or">
            <span>ou</span>
          </p>
          <button
            type="button"
            className="btn btn-outline btn-block"
            onClick={() => submit(DEMO_EMAIL, DEMO_PASSWORD)}
            disabled={submitting}
          >
            Découvrir avec le compte de démo
          </button>
        </form>
      </main>
    </div>
  );
}
