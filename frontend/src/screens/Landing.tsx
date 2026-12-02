import { useEffect } from "react";

import Header from "../components/Header";
import {
  BoxIcon,
  CartIcon,
  ChatIcon,
  ClipboardIcon,
  FlaskIcon,
  UserIcon,
} from "../components/Icons";
import Visual from "../components/Visual";
import { HERO_LAYERS, LOGIN_LAYERS, preloadLayers } from "../illustrations";
import { useInView } from "../useInView";

type Props = {
  onStart: () => void;
};

/** Les trois grandes étapes, de l'idée à la commande. */
const ESSENTIALS = [
  { icon: <ChatIcon />, title: "Formulez votre besoin avec Umi" },
  { icon: <FlaskIcon />, title: "Recevez et testez vos échantillons" },
  { icon: <CartIcon />, title: "Commandez vos arômes" },
];

/** Le parcours détaillé, dans l'ordre où le client le vit. */
const JOURNEY = [
  {
    title: "Échangez avec Umi",
    text: "Précisez votre intention sensorielle.",
  },
  {
    title: "Validez votre brief",
    text: "Vérifiez les informations avant l'envoi.",
  },
  {
    title: "Recevez vos échantillons",
    text: "Les experts Givaudan préparent des arômes adaptés à votre besoin.",
  },
  {
    title: "Testez et commandez",
    text: "Évaluez les échantillons et commandez les références validées.",
  },
];

/** Ce que le client retrouve dans son espace. */
const CLIENT_SPACE = [
  {
    icon: <ChatIcon />,
    title: "Créer une demande",
    text: "Formulez un nouveau besoin avec Umi.",
  },
  {
    icon: <ClipboardIcon />,
    title: "Suivre vos demandes",
    text: "Consultez leur avancement.",
  },
  {
    icon: <CartIcon />,
    title: "Commander vos arômes",
    text: "Commandez les références validées.",
  },
  {
    icon: <BoxIcon />,
    title: "Suivre vos commandes",
    text: "Retrouvez les informations de vos commandes.",
  },
];

/** Page d'accueil : la proposition de valeur, le parcours et l'espace client (maquette des products, aérée). */
export default function Landing({ onStart }: Props) {
  const [essentialsRef, essentialsVisible] = useInView<HTMLElement>();
  const [umiRef, umiVisible] = useInView<HTMLElement>();
  const [journeyRef, journeyVisible] = useInView<HTMLElement>();
  const [spaceRef, spaceVisible] = useInView<HTMLElement>();
  const [ctaRef, ctaVisible] = useInView<HTMLElement>();

  // Une fois l'accueil affiché, on charge déjà les fruits de la connexion : l'écran suivant.
  useEffect(() => preloadLayers(LOGIN_LAYERS), []);

  const reveal = (visible: boolean) => `reveal ${visible ? "is-visible" : ""}`;

  return (
    <div className="page landing">
      <Header>
        <button className="btn btn-outline btn-small" onClick={onStart}>
          <UserIcon />
          Espace client
        </button>
      </Header>

      <section className="hero">
        <Visual variant="peach" layers={HERO_LAYERS} className="hero-visual" />
        <div className="hero-text">
          <p className="hero-tag anim-up">Arômes alimentaires</p>
          <h1
            className="anim-up"
            style={{ "--delay": "80ms" } as React.CSSProperties}
          >
            Une nouvelle façon
            <br />
            de parler saveurs
            <br />
            avec Umi
          </h1>
          <p
            className="hero-lead anim-up"
            style={{ "--delay": "140ms" } as React.CSSProperties}
          >
            Formulez vos demandes d'échantillons d'arômes alimentaires avec Umi,
            votre assistant conversationnel IA, même sans vocabulaire technique.
          </p>
          <button
            className="btn btn-dark anim-up"
            style={{ "--delay": "200ms" } as React.CSSProperties}
            onClick={onStart}
          >
            Accéder à mon espace client <span aria-hidden="true">→</span>
          </button>
        </div>
      </section>

      <section
        ref={essentialsRef}
        className={`landing-section ${reveal(essentialsVisible)}`}
        aria-labelledby="essentiel"
      >
        <p className="eyebrow">L'essentiel</p>
        <h2 id="essentiel" className="landing-title">
          De votre idée à vos arômes.
        </h2>
        <p className="landing-lead">
          Umi vous accompagne pour formuler votre besoin, obtenir des
          échantillons et commander les arômes qui vous conviennent.
        </p>
        <ol className="essentials">
          {ESSENTIALS.map((item) => (
            <li key={item.title}>
              <span className="essential-icon">{item.icon}</span>
              <span className="essential-title">{item.title}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="landing-duo">
        <section
          ref={umiRef}
          className={`showcase ${reveal(umiVisible)}`}
          aria-labelledby="avec-umi"
        >
          <p className="eyebrow">Avec Umi</p>
          <h2 id="avec-umi">
            Un échange naturel, comme avec un interlocuteur dédié.
          </h2>
          <div className="sample-chat">
            <p
              className="sample-label sample-label-right"
              style={{ "--i": 0 } as React.CSSProperties}
            >
              Vous
            </p>
            <p
              className="bubble-msg bubble-user"
              style={{ "--i": 1 } as React.CSSProperties}
            >
              On voudrait un arôme fruité pour une boisson. Quelque chose de
              frais, qui rappelle un peu l'été.
            </p>
            <p
              className="sample-label"
              style={{ "--i": 3 } as React.CSSProperties}
            >
              Umi
            </p>
            <p
              className="bubble-msg bubble-umi"
              style={{ "--i": 4 } as React.CSSProperties}
            >
              Et cette sensation de fraîcheur, vous l'imaginez plutôt douce et
              légère, avec une petite touche acidulée ?
            </p>
          </div>
        </section>

        <section
          ref={journeyRef}
          className={`journey ${reveal(journeyVisible)}`}
          aria-labelledby="parcours"
        >
          <p className="eyebrow eyebrow-left">Le parcours</p>
          <h2 id="parcours">Un accompagnement simple et clair.</h2>
          <ol className="journey-steps">
            {JOURNEY.map((step, index) => (
              <li key={step.title}>
                <span className="journey-number" aria-hidden="true">
                  {index + 1}
                </span>
                <span>
                  <strong>{step.title}</strong>
                  <span className="journey-text">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section
        ref={spaceRef}
        className={`landing-section landing-space ${reveal(spaceVisible)}`}
        aria-labelledby="espace-client"
      >
        <p className="eyebrow">Dans votre espace client</p>
        <h2 id="espace-client" className="landing-title">
          Retrouvez toutes vos démarches au même endroit.
        </h2>
        <ul className="space-cards">
          {CLIENT_SPACE.map((card) => (
            <li key={card.title}>
              <span className="essential-icon">{card.icon}</span>
              <strong>{card.title}</strong>
              <span className="space-card-text">{card.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section
        ref={ctaRef}
        className={`landing-cta ${reveal(ctaVisible)}`}
        aria-labelledby="pret"
      >
        <img
          className="landing-cta-fruit"
          src="/images/hero-orange.webp"
          alt=""
          aria-hidden="true"
          loading="lazy"
        />
        <h2 id="pret">Prêt à donner vie à vos idées saveurs ?</h2>
        <button className="btn btn-dark" onClick={onStart}>
          Accéder à mon espace client <span aria-hidden="true">→</span>
        </button>
      </section>
    </div>
  );
}
