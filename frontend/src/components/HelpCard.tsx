import { DEMO_CONTACT } from "../user";

export default function HelpCard({
  title = "Besoin d'aide",
}: {
  title?: string;
}) {
  return (
    <aside className="side-card help-card">
      <h2>{title}</h2>
      <p>
        Votre contact Givaudan : <strong>{DEMO_CONTACT.name}</strong>
        <br />
        <span className="muted">{DEMO_CONTACT.role}</span>
      </p>
      <a
        className="btn btn-outline btn-block"
        href={`mailto:${DEMO_CONTACT.email}`}
      >
        Parler à quelqu'un
      </a>
    </aside>
  );
}
