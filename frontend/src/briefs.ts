/** Les demandes envoyées aux experts, lues depuis GET /briefs. */
export type BriefEvent = { date: string; step: number; label: string };

export type Brief = {
  id: string;
  created_at: string;
  answers: string[];
  aromas: { source_id: string; name: string }[];
  message: string | null;
  step: number;
  history: BriefEvent[];
};

export const STEPS = [
  "Brief reçu",
  "En traitement",
  "Échantillons envoyés",
  "Retour attendu",
  "Validé",
];

/** Ce que le client a à faire, selon l'étape. */
export const NEXT_STEP: Record<number, string> = {
  1: "Votre brief est bien arrivé. Un expert va le prendre en charge sous 48 h.",
  2: "Un expert étudie votre brief et prépare une sélection d'échantillons.",
  3: "Vos échantillons sont en route. Testez-les dès réception : votre expert vous recontactera pour recueillir votre retour.",
  4: "Votre expert attend votre retour sur les échantillons.",
  5: "Votre arôme est validé. Votre expert vous accompagne pour la suite.",
};

export async function fetchBriefs(email: string): Promise<Brief[]> {
  const response = await fetch(`/briefs?email=${encodeURIComponent(email)}`);
  if (!response.ok) throw new Error();
  return response.json();
}

export async function fetchBrief(id: string): Promise<Brief> {
  const response = await fetch(`/briefs/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error();
  return response.json();
}

/** Le titre d'une demande : la première chose que le client a dite à Umi. */
export function briefTitle(brief: Brief): string {
  const first = brief.answers[0] ?? "Ma demande";
  return first.charAt(0).toUpperCase() + first.slice(1);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** La couleur de la vignette, d'après ce que le client a demandé. */
export function briefTone(
  brief: Brief,
): "berry" | "citrus" | "gourmand" | "peach" {
  const text = brief.answers.join(" ").toLowerCase();
  if (/fruits? rouges?|fraise|framboise|cassis|cerise|mûre/.test(text))
    return "berry";
  if (/agrume|citron|orange|pamplemousse|yuzu|limonade/.test(text))
    return "citrus";
  if (/vanille|caramel|chocolat|gourmand|biscuit/.test(text)) return "gourmand";
  return "peach";
}

/** La date à laquelle une étape a été atteinte, si elle l'a été. */
export function stepDate(brief: Brief, step: number): string | null {
  const event = brief.history.find((event) => event.step === step);
  return event ? event.date : null;
}
