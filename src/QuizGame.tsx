import { useRef, useState } from "react";
import { questionBank, type QuizDifficulty, type QuizQuestion } from "./quizQuestions";

type QuizDifficultySelection = QuizDifficulty | "mixed";
type QuizStatus = "ready" | "playing" | "answered" | "lost" | "won";

interface QuizState {
  questions: QuizQuestion[];
  questionIndex: number;
  selectedAnswer: number | null;
  score: number;
  status: QuizStatus;
}

const quizQuestionCount = 10;

const difficultyLabels: Record<QuizDifficultySelection, string> = {
  mixed: "Zufällig (Alle)",
  easy: "Einfach",
  medium: "Mittel",
  hard: "Schwer",
};

const allQuestions: QuizQuestion[] = [
  ...questionBank.easy,
  ...questionBank.medium,
  ...questionBank.hard,
];

function getPoolForSelection(selection: QuizDifficultySelection): QuizQuestion[] {
  return selection === "mixed" ? allQuestions : questionBank[selection];
}

function getRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
    const buffer = new Uint32Array(1);
    let value = 0;
    do {
      crypto.getRandomValues(buffer);
      value = buffer[0];
    } while (value >= limit);
    return value % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

function shuffleItems<T>(items: readonly T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = getRandomInt(index + 1);
    const item = shuffled[index];
    shuffled[index] = shuffled[swapIndex];
    shuffled[swapIndex] = item;
  }
  return shuffled;
}

function shuffleAnswers(question: QuizQuestion): QuizQuestion {
  const answerOptions: [{ text: string; correct: boolean }, { text: string; correct: boolean }, { text: string; correct: boolean }] = [
    { text: question.answers[0], correct: question.correctAnswer === 0 },
    { text: question.answers[1], correct: question.correctAnswer === 1 },
    { text: question.answers[2], correct: question.correctAnswer === 2 },
  ];

  for (let index = answerOptions.length - 1; index > 0; index -= 1) {
    const swapIndex = getRandomInt(index + 1);
    const option = answerOptions[index];
    answerOptions[index] = answerOptions[swapIndex];
    answerOptions[swapIndex] = option;
  }

  const answers: QuizQuestion["answers"] = [
    answerOptions[0].text,
    answerOptions[1].text,
    answerOptions[2].text,
  ];
  return {
    ...question,
    answers,
    correctAnswer: answerOptions.findIndex((option) => option.correct),
  };
}

function createEmptyQuiz(): QuizState {
  return {
    questions: [],
    questionIndex: 0,
    selectedAnswer: null,
    score: 0,
    status: "ready",
  };
}

export default function QuizGame() {
  const [difficulty, setDifficulty] = useState<QuizDifficultySelection>("mixed");
  const [game, setGame] = useState<QuizState>(createEmptyQuiz);
  const deckRef = useRef<Record<QuizDifficultySelection, QuizQuestion[]>>({
    mixed: [],
    easy: [],
    medium: [],
    hard: [],
  });
  const question = game.questions[game.questionIndex];
  const roundIsVisible = game.status === "playing" || game.status === "answered" || game.status === "lost";

  function drawQuizRound(selection: QuizDifficultySelection): QuizQuestion[] {
    let deck = deckRef.current[selection];
    if (deck.length === 0) {
      deck = shuffleItems(getPoolForSelection(selection));
    }

    const picked = deck.slice(0, quizQuestionCount);
    let remainingDeck = deck.slice(quizQuestionCount);

    if (picked.length < quizQuestionCount) {
      const pickedPrompts = new Set(picked.map((item) => item.prompt));
      const freshDeck = shuffleItems(
        getPoolForSelection(selection).filter((item) => !pickedPrompts.has(item.prompt)),
      );
      const needed = quizQuestionCount - picked.length;
      picked.push(...freshDeck.slice(0, needed));
      remainingDeck = freshDeck.slice(needed);
    }

    deckRef.current[selection] = remainingDeck;
    return picked.map(shuffleAnswers);
  }

  function startQuiz() {
    setGame({
      questions: drawQuizRound(difficulty),
      questionIndex: 0,
      selectedAnswer: null,
      score: 0,
      status: "playing",
    });
  }

  function chooseAnswer(answerIndex: number) {
    setGame((current) => {
      const currentQuestion = current.questions[current.questionIndex];
      if (current.status !== "playing" || !currentQuestion) return current;

      const isCorrect = answerIndex === currentQuestion.correctAnswer;
      return {
        ...current,
        selectedAnswer: answerIndex,
        score: current.score + (isCorrect ? 1 : 0),
        status: isCorrect ? "answered" : "lost",
      };
    });
  }

  function continueQuiz() {
    setGame((current) => {
      if (current.status !== "answered") return current;
      const nextIndex = current.questionIndex + 1;
      if (nextIndex === current.questions.length) return { ...current, status: "won" };
      return { ...current, questionIndex: nextIndex, selectedAnswer: null, status: "playing" };
    });
  }

  function stageClassName(stageIndex: number) {
    return [
      "quiz-stage",
      stageIndex < game.questionIndex && "is-complete",
      stageIndex === game.questionIndex && game.status !== "lost" && game.status !== "won" && "is-current",
      stageIndex === game.questionIndex && game.status === "lost" && "is-failed",
      game.status === "won" && "is-complete",
    ].filter(Boolean).join(" ");
  }

  return (
    <section className="quiz-game" aria-labelledby="quiz-title">
      <header className="quiz-heading">
        <span className="quiz-kicker">MITGLIEDER-QUIZ</span>
        <h2 id="quiz-title">Das BAYRS-Quiz</h2>
        <p>Allgemeinwissen aus Geografie, Kultur, Wissenschaft und IT — {allQuestions.length} Fragen im Zufalls-Pool.</p>
      </header>

      <div className="quiz-toolbar">
        <label className="quiz-difficulty" htmlFor="quiz-difficulty">
          Schwierigkeitsgrad
          <select
            disabled={game.status === "playing" || game.status === "answered"}
            id="quiz-difficulty"
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === "mixed" || value === "easy" || value === "medium" || value === "hard") {
                setDifficulty(value);
                setGame(createEmptyQuiz());
              }
            }}
            value={difficulty}
          >
            <option value="mixed">Zufällig (Alle {allQuestions.length})</option>
            <option value="easy">Einfach ({questionBank.easy.length})</option>
            <option value="medium">Mittel ({questionBank.medium.length})</option>
            <option value="hard">Schwer ({questionBank.hard.length})</option>
          </select>
        </label>
        <button className="account-button quiz-start" onClick={startQuiz} type="button">
          {game.status === "ready" ? "Quiz starten" : game.status === "playing" || game.status === "answered" ? "Neues Quiz" : "Nochmal spielen"}
        </button>
      </div>

      {game.status === "ready" && (
        <div className="quiz-intro">
          <span className="quiz-intro-mark" aria-hidden="true">10</span>
          <div>
            <h3>Bereit für zehn zufällige Fragen?</h3>
            <p>Pro Stufe gibt es drei Antwortmöglichkeiten. Fragen wiederholen sich erst, wenn alle {getPoolForSelection(difficulty).length} Fragen dieser Auswahl gespielt wurden.</p>
          </div>
        </div>
      )}

      {roundIsVisible && question && (
        <div className="quiz-round">
          <div className="quiz-round-meta">
            <span>STUFE {String(game.questionIndex + 1).padStart(2, "0")} / {quizQuestionCount}</span>
            <span>{difficultyLabels[difficulty]}</span>
          </div>
          <ol className="quiz-ladder" aria-label="Quiz-Stufen">
            {Array.from({ length: quizQuestionCount }, (_, stageIndex) => (
              <li
                aria-current={stageIndex === game.questionIndex && game.status !== "won" ? "step" : undefined}
                className={stageClassName(stageIndex)}
                key={stageIndex}
              >
                {stageIndex + 1}
              </li>
            ))}
          </ol>
          <div className="quiz-question">
            <span className="quiz-category">{question.category}</span>
            <h3>{question.prompt}</h3>
            <div className="quiz-answers" role="group" aria-label="Antwort auswählen">
              {question.answers.map((answer, answerIndex) => {
                const isRevealed = game.status === "answered" || game.status === "lost";
                const answerClassName = [
                  "quiz-answer",
                  isRevealed && answerIndex === question.correctAnswer && "is-correct",
                  game.status === "lost" && answerIndex === game.selectedAnswer && "is-incorrect",
                ].filter(Boolean).join(" ");
                return (
                  <button
                    aria-pressed={game.selectedAnswer === answerIndex}
                    className={answerClassName}
                    disabled={game.status !== "playing"}
                    key={answer}
                    onClick={() => chooseAnswer(answerIndex)}
                    type="button"
                  >
                    <span className="quiz-answer-letter" aria-hidden="true">{String.fromCharCode(65 + answerIndex)}</span>
                    <span>{answer}</span>
                  </button>
                );
              })}
            </div>
            {game.status === "answered" && (
              <p className="quiz-feedback is-correct" role="status">Richtig! Du steigst eine Stufe auf.</p>
            )}
            {game.status === "lost" && (
              <p className="quiz-feedback is-incorrect" role="status">
                Das war leider nicht richtig. Die richtige Antwort ist: <strong>{question.answers[question.correctAnswer]}</strong>
              </p>
            )}
            {game.status === "answered" && (
              <button className="quiz-next" onClick={continueQuiz} type="button">
                {game.questionIndex + 1 === quizQuestionCount ? "Ergebnis anzeigen" : "Nächste Frage"}
              </button>
            )}
          </div>
        </div>
      )}

      {(game.status === "lost" || game.status === "won") && (
        <div className={`quiz-result${game.status === "won" ? " is-won" : " is-lost"}`} role="status">
          <span className="quiz-result-label">{game.status === "won" ? "RUNDE ABGESCHLOSSEN" : "RUNDE BEENDET"}</span>
          <strong>{game.score} / {quizQuestionCount}</strong>
          <p>
            {game.status === "won"
              ? "Stark! Du hast alle zehn Stufen geschafft."
              : `Du hast ${game.score} ${game.score === 1 ? "Frage" : "Fragen"} richtig beantwortet. Starte eine neue Runde, wenn du möchtest.`}
          </p>
        </div>
      )}

      <p className="quiz-privacy">
        Fragenreihenfolge, Antworten und Punktestand werden nur hier im Browser verarbeitet und nicht gespeichert.
      </p>
    </section>
  );
}
