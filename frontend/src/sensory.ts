/** Le profil sensoriel qui se dessine au fil des réponses du client.
 *  Purement visuel : des mots repérés dans ses réponses donnent des couleurs à la bulle. */

type SensoryNote = { label: string; words: string[]; color: string };

const NOTES: SensoryNote[] = [
  {
    label: "agrumes",
    words: [
      "agrume",
      "citron",
      "orange",
      "pamplemousse",
      "yuzu",
      "bergamote",
      "mandarine",
      "citron vert",
    ],
    color: "#f5c542",
  },
  {
    label: "fruits rouges",
    words: [
      "fruits rouges",
      "fraise",
      "framboise",
      "cerise",
      "myrtille",
      "cassis",
      "groseille",
    ],
    color: "#e2566f",
  },
  {
    label: "exotique",
    words: ["mangue", "passion", "ananas", "coco", "exotique", "litchi"],
    color: "#ffa64d",
  },
  { label: "vanille", words: ["vanille"], color: "#f1dca7" },
  {
    label: "gourmand",
    words: [
      "caramel",
      "beurre",
      "biscuit",
      "sable",
      "noisette",
      "praline",
      "miel",
    ],
    color: "#c88a4a",
  },
  { label: "chocolat", words: ["chocolat", "cacao", "cafe"], color: "#7b4a31" },
  {
    label: "frais",
    words: ["menthe", "basilic", "herbe", "concombre", "the vert", "frais"],
    color: "#79c7a0",
  },
  {
    label: "floral",
    words: ["fleur", "floral", "rose", "violette", "jasmin", "lavande"],
    color: "#c6a1df",
  },
  {
    label: "épicé",
    words: ["epice", "piment", "gingembre", "cannelle", "poivre"],
    color: "#e0603a",
  },
];

/** Les teintes de départ, celles de la marque. */
const DEFAULT_COLORS = ["#f6c9b4", "#f3d3d8", "#8a3d63"];

// Mots sans accents : on les compare au texte simplifié.
const LIVELY_WORDS = ["acidul", "petillant", "intense", "puissant", "vif"];
const SOFT_WORDS = ["doux", "sucre", "rond", "leger", "onctueux"];

export type SensoryProfile = {
  colors: string[];
  notes: string[];
  /** Les notes repérées avec leur couleur, pour les étiquettes sous la bulle. */
  noteColors: Record<string, string>;
  /** Durée d'un cycle de l'animation, en secondes : plus c'est vif, plus ça bouge. */
  speed: number;
};

function simplify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export function sensoryProfile(answers: string[]): SensoryProfile {
  const allAnswers = simplify(answers.join(" "));
  const matchedNotes = NOTES.filter((note) =>
    note.words.some((word) => allAnswers.includes(simplify(word))),
  );

  const colors = [
    ...matchedNotes.map((note) => note.color),
    ...DEFAULT_COLORS,
  ].slice(0, 3);
  const notes = matchedNotes.map((note) => note.label);
  const noteColors: Record<string, string> = Object.fromEntries(
    matchedNotes.map((note) => [note.label, note.color]),
  );

  let speed = 9;
  if (LIVELY_WORDS.some((word) => allAnswers.includes(word))) {
    notes.push("vif");
    noteColors.vif = "#ff7a59";
    speed = 5;
  } else if (SOFT_WORDS.some((word) => allAnswers.includes(word))) {
    notes.push("doux");
    noteColors.doux = "#f4b6c2";
    speed = 13;
  }

  return { colors, notes, noteColors, speed };
}
