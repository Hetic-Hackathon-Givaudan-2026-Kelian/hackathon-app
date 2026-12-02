import { useEffect, useState } from "react";

import { toCardData } from "./aromas";
import Order from "./screens/Order";
import OrderConfirmation from "./screens/OrderConfirmation";
import Confirmation from "./screens/Confirmation";
import Conversation from "./screens/Conversation";
import Dashboard, { type SpaceTab } from "./screens/Dashboard";
import Landing from "./screens/Landing";
import Login from "./screens/Login";
import Summary from "./screens/Summary";
import Tracking from "./screens/Tracking";
import { useChat } from "./useChat";
import type { User } from "./user";

type Screen =
  | "landing"
  | "login"
  | "dashboard"
  | "tracking"
  | "order"
  | "ordered"
  | "conversation"
  | "summary"
  | "sent";

/** Ce qu'on range dans l'historique du navigateur pour chaque écran. */
type HistoryEntry = { screen: Screen; trackingId: string };

/** Les écrans réservés à un client connecté. */
const SCREENS_NEEDING_USER: Screen[] = [
  "dashboard",
  "tracking",
  "order",
  "ordered",
];

export default function App() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [selection, setSelection] = useState<string[] | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [briefId, setBriefId] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [trackingId, setTrackingId] = useState("");
  /** D'où le client a ouvert la commande, pour l'y ramener. */
  const [orderFrom, setOrderFrom] = useState<"dashboard" | "tracking">(
    "tracking",
  );
  const chat = useChat();

  const aromas = chat.aromas.map(toCardData);
  // Aucun arôme coché d'office : c'est le client qui choisit ce qu'il joint (retour de test F08).
  const selected = selection ?? [];
  const attached = aromas.filter((aroma) => selected.includes(aroma.id));
  const answers = chat.messages
    .filter((message) => message.role === "user")
    .map((message) => message.content);
  // La question d'Umi juste avant chaque réponse, pour garder le contexte dans la synthèse.
  const questions = chat.messages.flatMap((message, index) => {
    if (message.role !== "user") return [];
    const previous = chat.messages[index - 1];
    return [previous?.role === "assistant" ? previous.content : ""];
  });

  function toggle(id: string) {
    setSelection(
      selected.includes(id)
        ? selected.filter((selectedId) => selectedId !== id)
        : [...selected, id],
    );
  }

  /** Change d'écran et l'inscrit dans l'historique, pour que précédent / suivant marchent.
   *  « replace » remplace l'entrée courante : on ne doit pas pouvoir y revenir. */
  function show(
    next: Screen,
    options: { id?: string; replace?: boolean } = {},
  ) {
    const nextTrackingId = options.id ?? trackingId;
    setTrackingId(nextTrackingId);
    setScreen(next);
    const entry: HistoryEntry = { screen: next, trackingId: nextTrackingId };
    if (options.replace) window.history.replaceState(entry, "");
    else window.history.pushState(entry, "");
  }

  useEffect(() => {
    // Première entrée de l'historique : l'accueil.
    const entry: HistoryEntry = { screen: "landing", trackingId: "" };
    window.history.replaceState(entry, "");
  }, []);

  useEffect(() => {
    /** Précédent / suivant : on revient à l'écran rangé dans l'historique,
     *  sauf s'il n'a plus de sens (déconnecté, demande déjà envoyée…). */
    function onPopState(event: PopStateEvent) {
      const entry = event.state as HistoryEntry | null;
      const target = entry?.screen ?? "landing";
      if (SCREENS_NEEDING_USER.includes(target) && !user) {
        show("landing", { replace: true });
        return;
      }
      const requestAlreadySent = briefId !== "";
      if (
        (target === "conversation" || target === "summary") &&
        requestAlreadySent
      ) {
        clearRequest();
        show(user ? "dashboard" : "landing", { replace: true });
        return;
      }
      if (target === "sent" && !requestAlreadySent) {
        show(user ? "dashboard" : "landing", { replace: true });
        return;
      }
      if (target === "summary" && answers.length === 0) {
        show("conversation", { replace: true });
        return;
      }
      setTrackingId(entry?.trackingId ?? "");
      setScreen(target);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  });

  function clearRequest() {
    chat.reset();
    setSelection(null);
    setBriefId("");
  }

  function newRequest() {
    clearRequest();
    show("conversation");
  }

  /** L'onglet du tableau de bord à ouvrir : les commandes, juste après en avoir passé une. */
  const [spaceTab, setSpaceTab] = useState<SpaceTab>("samples");

  function goToSpace(tab?: SpaceTab) {
    clearRequest();
    // Aussi branché directement sur des clics : on n'accepte que « orders », sinon les demandes.
    setSpaceTab(tab === "orders" ? "orders" : "samples");
    show("dashboard");
  }

  function openTracking(id: string, options: { replace?: boolean } = {}) {
    clearRequest();
    show("tracking", { id, replace: options.replace });
  }

  function openOrder(id: string, from: "dashboard" | "tracking") {
    setOrderFrom(from);
    show("order", { id });
  }

  function logout() {
    clearRequest();
    setUser(null);
    show("landing", { replace: true });
  }

  async function sendBrief(message: string, desiredSamplesDate: string) {
    setSending(true);
    setSendError(null);
    try {
      const response = await fetch("/briefs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers,
          questions,
          client: user
            ? {
                name: `${user.firstName} ${user.lastName}`,
                company: user.company,
                email: user.email,
              }
            : null,
          aromas: attached.map((aroma) => ({
            source_id: aroma.id,
            name: aroma.name,
            price_per_kg: toNumber(aroma.price),
            lead_time_days: toNumber(aroma.leadTime),
          })),
          message: message.trim() || null,
          desired_samples_date: desiredSamplesDate || null,
        }),
      });
      if (!response.ok) throw new Error();
      const brief = (await response.json()) as { id: string };
      setBriefId(brief.id);
      // Remplace la synthèse : précédent ne doit pas permettre de renvoyer la demande.
      show("sent", { replace: true });
    } catch {
      setSendError(
        "L'envoi n'a pas abouti. Vérifiez votre connexion et réessayez.",
      );
    } finally {
      setSending(false);
    }
  }

  if (screen === "landing") {
    return (
      <div key="landing" className="screen-fade">
        <Landing onStart={() => show(user ? "dashboard" : "login")} />
      </div>
    );
  }

  if (screen === "login") {
    return (
      <div key="login" className="screen-fade">
        <Login
          onLogin={(loggedUser) => {
            setUser(loggedUser);
            // Remplace la connexion : précédent ne ramène pas au formulaire.
            show("dashboard", { replace: true });
          }}
          onBack={() => show("landing")}
        />
      </div>
    );
  }

  if (screen === "dashboard" && user) {
    return (
      <div key="dashboard" className="screen-fade">
        <Dashboard
          key={spaceTab}
          initialTab={spaceTab}
          user={user}
          onNew={newRequest}
          onOpen={openTracking}
          onOrder={(id) => openOrder(id, "dashboard")}
          onLogout={logout}
        />
      </div>
    );
  }

  if (screen === "tracking" && user) {
    return (
      <div key={`tracking-${trackingId}`} className="screen-fade">
        <Tracking
          user={user}
          id={trackingId}
          onBack={goToSpace}
          onOrder={(id) => openOrder(id, "tracking")}
          onOpen={openTracking}
          onLogout={logout}
        />
      </div>
    );
  }

  if (screen === "order" && user) {
    return (
      <div key="order" className="screen-fade">
        <Order
          user={user}
          id={trackingId}
          from={orderFrom}
          onBack={() =>
            orderFrom === "dashboard" ? goToSpace() : openTracking(trackingId)
          }
          onTrack={() => openTracking(trackingId)}
          onHome={goToSpace}
          onConfirmed={(id) =>
            // Remplace la commande : précédent ne rouvre pas le formulaire.
            show("ordered", { id, replace: true })
          }
          onLogout={logout}
        />
      </div>
    );
  }

  if (screen === "ordered" && user) {
    return (
      <div key="ordered" className="screen-fade">
        <OrderConfirmation
          user={user}
          id={trackingId}
          onTrack={() => openTracking(trackingId)}
          onHome={() => goToSpace("orders")}
        />
      </div>
    );
  }

  if (screen === "summary") {
    return (
      <div key="summary" className="screen-fade">
        <Summary
          user={user}
          answers={answers}
          questions={questions}
          aromas={attached}
          sending={sending}
          error={sendError}
          onBack={() => show("conversation")}
          onHome={goToSpace}
          onSend={sendBrief}
        />
      </div>
    );
  }

  if (screen === "sent") {
    return (
      <div key="sent" className="screen-fade">
        <Confirmation
          user={user}
          id={briefId}
          aromaCount={attached.length}
          onNew={newRequest}
          onTrack={() => openTracking(briefId)}
          onHome={goToSpace}
        />
      </div>
    );
  }

  return (
    <div key="conversation" className="screen-fade">
      <Conversation
        user={user}
        messages={chat.messages}
        suggestions={chat.suggestions}
        loading={chat.loading}
        error={chat.error}
        notice={chat.notice}
        onSend={chat.send}
        onCancel={goToSpace}
        onSummary={() => show("summary")}
        aromas={aromas}
        selected={selected}
        onToggle={toggle}
      />
    </div>
  );
}

/** « 38.5 » → 38.5 ; texte vide ou illisible → null. */
function toNumber(value?: string): number | null {
  const number = Number(value);
  return value && Number.isFinite(number) ? number : null;
}
