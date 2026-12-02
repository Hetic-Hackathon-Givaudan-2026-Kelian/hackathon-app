import { useEffect, useState } from "react";

import {
  briefApplication,
  BRIEF_FILTERS,
  BRIEF_SORTS,
  briefTitle,
  briefTone,
  canOrder,
  fetchBriefs,
  formatDate,
  matchesFilter,
  matchesSearch,
  nextStepText,
  sortBriefs,
  type Brief,
  type BriefFilter,
  type BriefSort,
} from "../briefs";
import Header from "../components/Header";
import HelpCard from "../components/HelpCard";
import Ribbon from "../components/Ribbon";
import StepChecks from "../components/StepChecks";
import { sensoryProfile } from "../sensory";
import type { User } from "../user";

type Props = {
  user: User;
  onNew: () => void;
  onOpen: (id: string) => void;
  onOrder: (id: string) => void;
  onLogout: () => void;
};

/** Espace client : les demandes du client et leur avancement. */
export default function Dashboard({
  user,
  onNew,
  onOpen,
  onOrder,
  onLogout,
}: Props) {
  const [briefs, setBriefs] = useState<Brief[] | null>(null);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState<BriefFilter>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<BriefSort>("newest");

  useEffect(() => {
    fetchBriefs(user.email)
      .then(setBriefs)
      .catch(() => setError(true));
  }, [user.email]);

  const searchedBriefs = briefs?.filter((brief) => matchesSearch(brief, query));
  const visibleBriefs =
    searchedBriefs &&
    sortBriefs(
      searchedBriefs.filter((brief) => matchesFilter(brief, filter)),
      sort,
    );
  const isFiltering = filter !== "all" || query.trim() !== "";

  function countFor(value: BriefFilter): number {
    return (searchedBriefs ?? []).filter((brief) => matchesFilter(brief, value))
      .length;
  }

  function clearFilters() {
    setFilter("all");
    setQuery("");
  }

  return (
    <div className="page dashboard-page">
      <Header trail={["Espace client"]} user={user}>
        <button className="btn btn-outline" onClick={onLogout}>
          Se déconnecter
        </button>
      </Header>

      <section className="space-hero">
        <Ribbon />
        <div className="space-hero-text anim-up">
          <p className="space-owner">Espace client · {user.company}</p>
          <h1>Bonjour {user.firstName},</h1>
          <p>
            Retrouvez ici vos demandes d'arômes alimentaires. Un nouveau projet
            de goût ? Dites-le à Umi, il s'occupe du reste.
          </p>
        </div>
      </section>

      <main className="space-main">
        <section className="space-list" aria-labelledby="mes-demandes">
          <div className="space-list-head">
            <h2 id="mes-demandes">Mes demandes d'arômes</h2>
            <p className="muted">
              Demandes de {user.company}, sur le compte de {user.firstName}{" "}
              {user.lastName}
            </p>
          </div>

          {/* L'action principale, en tête de liste : c'est ici qu'on lance une demande */}
          <section
            className="start-card anim-up"
            aria-labelledby="nouvelle-demande"
          >
            <div>
              <h3 id="nouvelle-demande">Nouvelle demande avec Umi</h3>
              <p>
                Décrivez le produit à aromatiser avec vos mots. Umi pose les
                questions utiles et rédige le brief.
              </p>
            </div>
            <button className="btn btn-plum" onClick={onNew}>
              Commencer <span aria-hidden="true">→</span>
            </button>
          </section>

          {error && (
            <p className="error">
              Impossible de charger vos demandes. Rechargez la page dans un
              instant.
            </p>
          )}
          {!error && briefs === null && <p className="muted">Chargement…</p>}
          {briefs?.length === 0 && (
            <p className="muted">
              Vous n'avez pas encore de demande : commencez par décrire votre
              projet à Umi.
            </p>
          )}

          {briefs && briefs.length > 0 && (
            <div className="brief-tools">
              <label className="brief-search">
                <span className="visually-hidden">Rechercher une demande</span>
                <input
                  type="search"
                  placeholder="Rechercher : yaourt, framboise, DEM-…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <label className="brief-sort">
                <span className="visually-hidden">Trier les demandes</span>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as BriefSort)}
                >
                  {BRIEF_SORTS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <div
                className="brief-filters"
                role="group"
                aria-label="Filtrer par statut"
              >
                {BRIEF_FILTERS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    className="filter-chip"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                  >
                    {label}
                    <span className="filter-count">{countFor(value)}</span>
                  </button>
                ))}
              </div>
              <p className="visually-hidden" aria-live="polite">
                {visibleBriefs?.length ?? 0} demande(s) affichée(s)
              </p>
            </div>
          )}

          {isFiltering && visibleBriefs?.length === 0 && (
            <div className="empty-card empty-filter">
              <p>Aucune demande ne correspond à votre recherche.</p>
              <button className="btn btn-outline" onClick={clearFilters}>
                Effacer les filtres
              </button>
            </div>
          )}

          {visibleBriefs?.map((brief, index) => (
            <article
              key={brief.id}
              className="brief-card anim-up"
              style={{ "--delay": `${index * 70}ms` } as React.CSSProperties}
            >
              <span
                className={`brief-thumb tone-${briefTone(brief)}`}
                aria-hidden="true"
              />
              <div className="brief-body">
                <div className="brief-head">
                  <div>
                    <h3>
                      {briefTitle(brief)}
                      {canOrder(brief) && (
                        <span className="order-badge">À commander</span>
                      )}
                    </h3>
                    <p className="brief-meta">
                      <span
                        className={`kind-badge ${brief.order ? "is-order" : "is-samples"}`}
                      >
                        {brief.order ? "Commande" : "Échantillons"}
                      </span>
                      Créée le {formatDate(brief.created_at)} · Réf. {brief.id}
                    </p>
                  </div>
                  <div className="brief-actions">
                    {canOrder(brief) && (
                      <button
                        className="btn btn-plum btn-small"
                        onClick={() => onOrder(brief.id)}
                      >
                        Commander
                      </button>
                    )}
                    <button
                      className="btn btn-outline btn-small"
                      onClick={() => onOpen(brief.id)}
                    >
                      Voir le suivi
                    </button>
                  </div>
                </div>
                <BriefAromaLine brief={brief} />
                <StepChecks step={brief.step} />
                <p className="brief-next">
                  <strong>Prochaine étape :</strong> {nextStepText(brief)}
                </p>
              </div>
            </article>
          ))}
        </section>

        <HelpCard />
      </main>
    </div>
  );
}

/** L'arôme recherché d'un côté, son application de l'autre (retour de test F03). */
function BriefAromaLine({ brief }: { brief: Brief }) {
  const notes = sensoryProfile(brief.answers).notes;
  const application = briefApplication(brief);
  if (notes.length === 0 && !application) return null;
  return (
    <p className="brief-aroma">
      {notes.length > 0 && (
        <span>
          <span className="muted">Arôme recherché :</span> {notes.join(" · ")}
        </span>
      )}
      {application && (
        <span>
          <span className="muted">Application :</span> {application}
        </span>
      )}
    </p>
  );
}
