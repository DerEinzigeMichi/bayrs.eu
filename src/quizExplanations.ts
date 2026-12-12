import { easyExplanations } from "./quizExplanationsEasy";
import { hardExplanations } from "./quizExplanationsHard";
import { mediumExplanations } from "./quizExplanationsMedium";
import type { QuizQuestion } from "./quizQuestions";

export const curatedExplanations: Record<string, string> = {
  ...easyExplanations,
  ...mediumExplanations,
  ...hardExplanations,
};

export function getQuestionExplanation(question: QuizQuestion): string {
  const curated = curatedExplanations[question.prompt];
  if (curated) return curated;

  const correctText = question.answers[question.correctAnswer];
  return `Bereich ${question.category}: „${correctText}“ ist hier die zutreffende Antwort.`;
}

export function getQuestionHint(question: QuizQuestion): string {
  const correctText = question.answers[question.correctAnswer].trim();
  const words = correctText.split(/\s+/).filter(Boolean);
  const firstChar = correctText.charAt(0).toUpperCase();

  if (/^\d/.test(correctText)) {
    return `Tipp (${question.category}): Die gesuchte Zahl beginnt mit „${firstChar}“ und hat ${correctText.length} Zeichen.`;
  }
  if (words.length > 1) {
    return `Tipp (${question.category}): Die richtige Antwort besteht aus ${words.length} Wörtern und beginnt mit „${firstChar}“.`;
  }
  return `Tipp (${question.category}): Die gesuchte Antwort hat ${correctText.length} Zeichen und beginnt mit „${firstChar}“.`;
}
