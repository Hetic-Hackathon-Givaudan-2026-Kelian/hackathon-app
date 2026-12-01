/** Synthèse du brief en phrases, à partir des réponses du client et des questions d'Umi.
 *  Prototype : un modèle de phrase, pas une rédaction par l'IA. Chaque réponse garde
 *  son contexte (« Sucrosité : 4 sur 5 » plutôt que « 4 »). */

export type BriefTopic = "project" | "sweetness" | "heat" | "certification";

export type BriefDetail = {
  topic: BriefTopic | null;
  label: string;
  value: string;
};

/** Mêmes mots-clés que backend/scripts/build_cache.py, pour reconnaître la question posée. */
const QUESTION_TOPICS: { topic: BriefTopic; keywords: string[] }[] = [
  { topic: "sweetness", keywords: ["sucrosité", "sucré"] },
  { topic: "heat", keywords: ["cuisson", "pasteurisation", "chaleur"] },
  { topic: "certification", keywords: ["certification"] },
];

const TOPIC_LABELS: Record<BriefTopic, string> = {
  project: "Votre projet",
  sweetness: "Sucrosité",
  heat: "Tenue à la chaleur",
  certification: "Certifications",
};

function topicOf(text: string): BriefTopic | null {
  const lowered = text.toLowerCase();
  const match = QUESTION_TOPICS.find(({ keywords }) =>
    keywords.some((keyword) => lowered.includes(keyword)),
  );
  return match?.topic ?? null;
}

/** Sans la question (anciennes demandes), on devine le sujet d'après la réponse. */
function guessTopicFromAnswer(answer: string): BriefTopic | null {
  if (/^[1-5]$/.test(answer.trim())) return "sweetness";
  return (
    topicOf(answer) ??
    (/exigence|bio|vegan|halal|casher/i.test(answer) ? "certification" : null)
  );
}

function isNone(value: string): boolean {
  return /^aucune?\b/i.test(value.trim());
}

function formatValue(topic: BriefTopic | null, value: string): string {
  if (topic === "sweetness" && /^[1-5]$/.test(value.trim())) {
    return `${value.trim()} sur 5`;
  }
  return value;
}

/** Chaque réponse avec son libellé : la première décrit le projet. */
export function briefDetails(
  answers: string[],
  questions: string[] = [],
): BriefDetail[] {
  return answers.map((answer, index) => {
    if (index === 0) {
      return { topic: "project", label: TOPIC_LABELS.project, value: answer };
    }
    const question = questions[index] ?? "";
    const topic = question ? topicOf(question) : guessTopicFromAnswer(answer);
    return {
      topic,
      label: topic ? TOPIC_LABELS[topic] : "Précision",
      value: formatValue(topic, answer),
    };
  });
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function joinFrench(parts: string[]): string {
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} et ${parts.at(-1)}`;
}

/** « de » devient « d' » devant une voyelle. */
function elide(word: string): string {
  return /^[aeéèêiouy]/i.test(word) ? `d'${word}` : `de ${word}`;
}

/** « Pas de contrainte… ni d'exigence… » */
function withoutList(items: string[]): string {
  return items
    .map((item, index) => `${index === 0 ? "Pas" : "ni"} ${elide(item)}`)
    .join(" ");
}

/** La synthèse en une ou deux phrases, à relire par le client avant l'envoi. */
export function briefSynthesis(
  answers: string[],
  questions: string[] = [],
): string {
  const details = briefDetails(answers, questions);
  const project = details.find((detail) => detail.topic === "project");
  const wishes: string[] = [];
  const withoutConstraints: string[] = [];
  const others: string[] = [];

  for (const detail of details) {
    if (detail.topic === "project") continue;
    if (detail.topic === "sweetness") {
      wishes.push(
        /sur 5$/.test(detail.value)
          ? `une sucrosité de ${detail.value}`
          : `une sucrosité « ${lowerFirst(detail.value)} »`,
      );
    } else if (detail.topic === "heat") {
      if (isNone(detail.value)) {
        withoutConstraints.push("contrainte particulière de chaleur");
      } else {
        wishes.push(
          `une tenue à la chaleur adaptée à : ${lowerFirst(detail.value)}`,
        );
      }
    } else if (detail.topic === "certification") {
      if (isNone(detail.value)) {
        withoutConstraints.push("exigence de certification");
      } else {
        wishes.push(`la certification ${detail.value}`);
      }
    } else {
      others.push(lowerFirst(detail.value));
    }
  }

  const sentences: string[] = [];
  if (project) {
    sentences.push(
      `Vous cherchez un arôme pour ce projet : « ${project.value} ».`,
    );
  }
  if (wishes.length > 0) {
    sentences.push(`Vous souhaitez ${joinFrench(wishes)}.`);
  }
  if (withoutConstraints.length > 0) {
    sentences.push(`${withoutList(withoutConstraints)}.`);
  }
  if (others.length > 0) {
    sentences.push(`Autres précisions : ${others.join(" ; ")}.`);
  }
  return sentences.join(" ");
}
