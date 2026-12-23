export type QuestionSet = { id: string; label: string; questions: string[] };

export const QUESTION_SETS: QuestionSet[] = [
  {
    id: "general",
    label: "General",
    questions: [
      "Tell me about yourself.",
      "Why do you want to work here?",
      "What is your greatest strength?",
      "Tell me about a time you failed. What did you learn?",
      "Where do you see yourself in three years?",
      "Describe a difficult colleague and how you worked with them.",
      "What motivates you at work?",
      "Why are you leaving your current role?",
    ],
  },
  {
    id: "engineering",
    label: "Engineering",
    questions: [
      "Walk me through a project you are proud of.",
      "Tell me about the hardest bug you have fixed.",
      "How do you decide between shipping fast and doing it right?",
      "Describe a time you reviewed code you disagreed with.",
      "How do you keep up with new technology?",
      "Tell me about a production incident you handled.",
      "How do you explain a technical trade-off to a non-engineer?",
      "What does good code look like to you?",
    ],
  },
  {
    id: "sales",
    label: "Sales",
    questions: [
      "Walk me through your last closed deal.",
      "How do you research a prospect before the first call?",
      "Tell me about a deal you lost and why.",
      "How do you handle an objection you cannot answer?",
      "Describe your ideal customer.",
      "How do you keep a pipeline moving?",
      "Tell me about a time you turned around an unhappy customer.",
      "How do you set an ambitious target you actually hit?",
    ],
  },
  {
    id: "support",
    label: "Customer support",
    questions: [
      "Walk me through how you handle an angry customer.",
      "Tell me about a ticket you escalated and why.",
      "How do you decide when a problem is a bug or user error?",
      "Describe a time you turned a complaint into a renewal.",
      "How do you prioritise when five customers need you at once?",
      "What makes documentation worth writing?",
      "Tell me about a process you improved for the support team.",
      "How do you keep quality up during a busy season?",
    ],
  },
];

export function getSet(id: string): QuestionSet {
  return QUESTION_SETS.find((s) => s.id === id) ?? QUESTION_SETS[0];
}

export function questionCount(id: string): number {
  return getSet(id).questions.length;
}
