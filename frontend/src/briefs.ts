/** Les demandes envoyées aux experts, lues depuis GET /briefs. */
export type BriefEvent = { date: string; step: number; label: string };

export type BriefAroma = {
  source_id: string;
  name: string;
  price_per_kg?: number | null;
  lead_time_days?: number | null;
};

export type Order = {
  aroma: BriefAroma;
  quantity_kg: number;
  desired_date: string;
  estimated_delivery: string;
  estimated_total: number | null;
  confirmed_at: string;
};

export type Brief = {
  id: string;
  created_at: string;
  answers: string[];
  /** La question d'Umi avant chaque réponse (absente sur les anciennes demandes). */
  questions?: string[];
  aromas: BriefAroma[];
  message: string | null;
  step: number;
  history: BriefEvent[];
  order: Order | null;
};

export type OrderRequest = {
  source_id: string;
  quantity_kg: number;
  desired_date: string;
};

/** Minimum de commande du catalogue de démo. */
export const MINIMUM_ORDER_KG = 25;
/** Délai de fabrication quand le catalogue n'en donne pas. */
export const DEFAULT_LEAD_TIME_DAYS = 21;

export const STEPS = [
  "Brief reçu",
  "En traitement",
  "Échantillons envoyés",
  "Retour attendu",
  "Commande confirmée",
];

/** Ce qui se passe à chaque étape, expliqué au client (bulles « i » du suivi). */
export const STEP_DESCRIPTIONS = [
  "Votre demande est enregistrée et transmise aux experts arômes de Givaudan.",
  "Un expert étudie votre brief, vérifie la faisabilité et choisit les arômes à vous faire goûter.",
  "Les échantillons choisis partent chez vous, avec leur fiche technique.",
  "Vous testez les échantillons dans votre recette, puis vous donnez votre avis à votre contact.",
  "Vous avez commandé l'arôme retenu : la livraison et la facture suivent le calendrier estimé.",
];

/** Une étape est terminée, en cours ou à venir. Une fois la commande confirmée, tout est terminé. */
export type StepState = "done" | "current" | "todo";

export function stepState(currentStep: number, stepNumber: number): StepState {
  if (stepNumber < currentStep || currentStep === STEPS.length) return "done";
  if (stepNumber === currentStep) return "current";
  return "todo";
}

export const STEP_STATE_LABELS: Record<StepState, string> = {
  done: "Terminée",
  current: "En cours",
  todo: "À venir",
};

/** Ce que le client a à faire, selon l'étape. */
export const NEXT_STEP: Record<number, string> = {
  1: "Votre brief est bien arrivé. Un expert va le prendre en charge sous 48 h.",
  2: "Un expert étudie votre brief et prépare une sélection d'échantillons.",
  3: "Vos échantillons sont en route. Testez-les dès réception : votre expert vous recontactera pour recueillir votre retour.",
  4: "Votre expert attend votre retour sur les échantillons.",
  5: "Votre commande est confirmée. La facture vous sera envoyée selon les conditions de votre contrat.",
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

export async function orderBrief(
  id: string,
  order: OrderRequest,
): Promise<Brief> {
  const response = await fetch(`/briefs/${encodeURIComponent(id)}/order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
  if (!response.ok) throw new Error();
  return response.json();
}

export async function reorderBrief(id: string): Promise<Brief> {
  const response = await fetch(`/briefs/${encodeURIComponent(id)}/reorder`, {
    method: "POST",
  });
  if (!response.ok) throw new Error();
  return response.json();
}

/** « 1 925 € » : les montants à la française. */
export function formatPrice(amount: number): string {
  return amount.toLocaleString("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
}

/** On commande après les échantillons (étapes 3 et 4), une seule fois par demande. */
export function canOrder(brief: Brief): boolean {
  return brief.step >= 3 && brief.step < 5 && brief.order == null;
}

/** Les filtres du tableau de bord, par statut de la demande. */
export type BriefFilter = "all" | "in_progress" | "to_order" | "ordered";

export const BRIEF_FILTERS: { value: BriefFilter; label: string }[] = [
  { value: "all", label: "Toutes" },
  { value: "in_progress", label: "En cours" },
  { value: "to_order", label: "À commander" },
  { value: "ordered", label: "Commandées" },
];

/** Commandée, à commander (échantillons reçus), ou encore en cours chez les experts. */
export function briefStatus(brief: Brief): Exclude<BriefFilter, "all"> {
  if (brief.order != null || brief.step >= 5) return "ordered";
  if (canOrder(brief)) return "to_order";
  return "in_progress";
}

export function matchesFilter(brief: Brief, filter: BriefFilter): boolean {
  return filter === "all" || briefStatus(brief) === filter;
}

/** L'ordre d'affichage des demandes, par date de création. */
export type BriefSort = "newest" | "oldest";

export const BRIEF_SORTS: { value: BriefSort; label: string }[] = [
  { value: "newest", label: "Plus récentes d'abord" },
  { value: "oldest", label: "Plus anciennes d'abord" },
];

export function sortBriefs(briefs: Brief[], sort: BriefSort): Brief[] {
  const direction = sort === "newest" ? -1 : 1;
  return [...briefs].sort(
    (first, second) =>
      direction *
      (new Date(first.created_at).getTime() -
        new Date(second.created_at).getTime()),
  );
}

/** Minuscules et sans accents, pour que « creme » trouve « crème ». */
function normalizeText(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Cherche dans ce que le client a dit, la référence et les arômes proposés ou commandés. */
export function matchesSearch(brief: Brief, query: string): boolean {
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const searchableText = normalizeText(
    [
      ...brief.answers,
      brief.id,
      ...brief.aromas.map((aroma) => aroma.name),
      brief.order?.aroma.name ?? "",
    ].join(" "),
  );
  return words.every((word) => searchableText.includes(word));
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
