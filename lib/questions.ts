export type Competency =
  | "teamwork"
  | "ownership"
  | "adaptability"
  | "communication"
  | "conflict"
  | "prioritisation";

export const COMPETENCIES: Competency[] = [
  "teamwork",
  "ownership",
  "adaptability",
  "communication",
  "conflict",
  "prioritisation",
];

export type QItem = { q: string; tags: Competency[] };
export type QuestionSet = { id: string; label: string; questions: QItem[] };

export const QUESTION_SETS: QuestionSet[] = [
  {
    id: "general",
    label: "General behavioural",
    questions: [
      { q: "Tell me about a time you had to learn a new tool quickly.", tags: ["adaptability"] },
      { q: "Describe a project where you worked closely with a difficult teammate.", tags: ["teamwork", "conflict"] },
      { q: "Tell me about a time you took ownership of something outside your job description.", tags: ["ownership"] },
      { q: "How do you prioritise when everything feels urgent?", tags: ["prioritisation"] },
      { q: "Describe a time you explained something technical to a non-technical colleague.", tags: ["communication"] },
      { q: "Tell me about a deadline you nearly missed. What did you do?", tags: ["prioritisation", "ownership"] },
      { q: "Describe a time you received harsh feedback. How did you respond?", tags: ["adaptability", "communication"] },
      { q: "Tell me about a conflict on your team and how you resolved it.", tags: ["conflict", "teamwork"] },
    ],
  },
  {
    id: "engineering",
    label: "Engineering",
    questions: [
      { q: "Walk me through a system you designed and the trade-offs you made.", tags: ["ownership", "communication"] },
      { q: "Tell me about a production incident you handled end to end.", tags: ["ownership", "prioritisation"] },
      { q: "Describe a time you had to ship with an unfamiliar stack or framework.", tags: ["adaptability"] },
      { q: "Tell me about a technical disagreement and how it was settled.", tags: ["conflict", "communication"] },
      { q: "How did you approach a migration with no downtime window?", tags: ["prioritisation", "ownership"] },
      { q: "Describe a code review where your approach was questioned. What happened?", tags: ["teamwork", "communication"] },
      { q: "Tell me about a quick fix you shipped and later paid down properly.", tags: ["adaptability", "prioritisation"] },
      { q: "How do you keep quality up during a busy season?", tags: ["prioritisation", "teamwork"] },
    ],
  },
  {
    id: "sales",
    label: "Sales and customer success",
    questions: [
      { q: "Tell me about a customer who pushed back on your recommendation.", tags: ["conflict", "communication"] },
      { q: "Describe the largest deal you closed and how you got there.", tags: ["ownership"] },
      { q: "Tell me about a quarter you were behind target. What changed?", tags: ["adaptability", "prioritisation"] },
      { q: "Describe a time you worked with product to unblock a deal.", tags: ["teamwork"] },
      { q: "How do you handle a prospect who goes silent mid-cycle?", tags: ["communication"] },
      { q: "Tell me about a churned account and what you learned from it.", tags: ["ownership", "adaptability"] },
    ],
  },
  {
    id: "support",
    label: "Customer support",
    questions: [
      { q: "Tell me about an angry customer you turned around.", tags: ["conflict", "communication"] },
      { q: "Describe a time you handled three urgent tickets at once.", tags: ["prioritisation"] },
      { q: "Tell me about a process you improved for the support team.", tags: ["ownership"] },
      { q: "Describe a bug report you escalated and how you followed through.", tags: ["teamwork", "ownership"] },
      { q: "How did you learn a new product area fast enough to support it?", tags: ["adaptability"] },
      { q: "Tell me about a time you said no to a customer request.", tags: ["communication", "conflict"] },
    ],
  },
];

export function getSet(id: string): QuestionSet {
  return QUESTION_SETS.find((set) => set.id === id) ?? QUESTION_SETS[0];
}

export function pickQuestions(
  setId: string,
  competency: string,
  count: number,
  shuffle: boolean
): string[] {
  const set = getSet(setId);
  let pool =
    competency === "any"
      ? set.questions
      : set.questions.filter((item) => item.tags.includes(competency as Competency));
  if (pool.length < count) pool = set.questions;
  const items = pool.map((item) => item.q);
  if (shuffle) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
  }
  return items.slice(0, Math.min(count, items.length));
}
