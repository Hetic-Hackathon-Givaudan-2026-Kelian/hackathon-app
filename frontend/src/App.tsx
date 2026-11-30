import { useState } from "react";

import { toCardData } from "./aromas";
import Confirmation from "./screens/Confirmation";
import Conversation from "./screens/Conversation";
import Dashboard from "./screens/Dashboard";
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
  | "conversation"
  | "summary"
  | "sent";

export default function App() {
  const [screen, setScreen] = useState<Screen>("landing");
  const [selection, setSelection] = useState<string[] | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [briefId, setBriefId] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [trackingId, setTrackingId] = useState("");
  const chat = useChat();

  const aromas = chat.aromas.map(toCardData);
  const selected = selection ?? aromas.map((aroma) => aroma.id);
  const attached = aromas.filter((aroma) => selected.includes(aroma.id));
  const answers = chat.messages
    .filter((message) => message.role === "user")
    .map((message) => message.content);

  function toggle(id: string) {
    setSelection(
      selected.includes(id)
        ? selected.filter((selectedId) => selectedId !== id)
        : [...selected, id],
    );
  }

  function clearRequest() {
    chat.reset();
    setSelection(null);
    setBriefId("");
  }

  function newRequest() {
    clearRequest();
    setScreen("conversation");
  }

  function goToSpace() {
    clearRequest();
    setScreen("dashboard");
  }

  function openTracking(id: string) {
    clearRequest();
    setTrackingId(id);
    setScreen("tracking");
  }

  function logout() {
    clearRequest();
    setUser(null);
    setScreen("landing");
  }

  async function sendBrief(message: string) {
    setSending(true);
    setSendError(null);
    try {
      const response = await fetch("/briefs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers,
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
          })),
          message: message.trim() || null,
        }),
      });
      if (!response.ok) throw new Error();
      const brief = (await response.json()) as { id: string };
      setBriefId(brief.id);
      setScreen("sent");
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
        <Landing onStart={() => setScreen(user ? "dashboard" : "login")} />
      </div>
    );
  }

  if (screen === "login") {
    return (
      <div key="login" className="screen-fade">
        <Login
          onLogin={(loggedUser) => {
            setUser(loggedUser);
            setScreen("dashboard");
          }}
          onBack={() => setScreen("landing")}
        />
      </div>
    );
  }

  if (screen === "dashboard" && user) {
    return (
      <div key="dashboard" className="screen-fade">
        <Dashboard
          user={user}
          onNew={newRequest}
          onOpen={openTracking}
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
          onLogout={logout}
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
          aromas={attached}
          sending={sending}
          error={sendError}
          onBack={() => setScreen("conversation")}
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
        onSummary={() => setScreen("summary")}
        aromas={aromas}
        selected={selected}
        onToggle={toggle}
      />
    </div>
  );
}
