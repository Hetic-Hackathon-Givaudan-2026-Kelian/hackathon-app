import { DEMO_CONTACT } from "../user";

/** Le contact humain du client chez Givaudan, bien distinct de l'assistant Umi. */
export default function HelpCard({
  title = "Besoin d'aide ?",
}: {
  title?: string;
}) {
  const initials = DEMO_CONTACT.name
    .split(" ")
    .map((part) => part[0])
    .join("");

  return (
    <aside className="side-card contact-card">
      <span className="contact-tag">Contact humain</span>
      <h2>{title}</h2>
      <div className="contact-person">
        <span className="contact-avatar" aria-hidden="true">
          {initials}
        </span>
        <span>
          <strong>{DEMO_CONTACT.name}</strong>
          <span className="muted">{DEMO_CONTACT.role}</span>
        </span>
      </div>
      <ul className="contact-lines">
        <li>
          <span aria-hidden="true">☎</span>
          <span>
            <a href={`tel:${DEMO_CONTACT.phoneLink}`}>{DEMO_CONTACT.phone}</a>
            <span className="channel-hint">Lance un appel</span>
          </span>
        </li>
        <li>
          <span aria-hidden="true">✉</span>
          <span>
            <a href={`mailto:${DEMO_CONTACT.email}`}>{DEMO_CONTACT.email}</a>
            <span className="channel-hint">Ouvre votre messagerie</span>
          </span>
        </li>
      </ul>
      <p className="contact-hours">{DEMO_CONTACT.hours}</p>
      <a
        className="btn btn-outline btn-block"
        href={`tel:${DEMO_CONTACT.phoneLink}`}
      >
        Appeler {DEMO_CONTACT.name.split(" ")[0]}
      </a>
      <p className="channel-hint channel-hint-center">
        Le bouton lance un appel depuis votre téléphone ou votre ordinateur
      </p>
    </aside>
  );
}
