import { useCallback, useEffect, useRef, useState } from "react";
import { questionBank, type QuizDifficulty, type QuizQuestion } from "./quizQuestions";

type QuizDifficultySelection = QuizDifficulty | "mixed";
type QuizMode = "knockout" | "practice";
type QuizStatus = "ready" | "playing" | "answered" | "lost" | "won";
type StageResult = "correct" | "incorrect" | null;
type ActiveModal = "none" | "help" | "result" | "certificate";

interface QuizState {
  questions: QuizQuestion[];
  questionIndex: number;
  selectedAnswer: number | null;
  lastAnswerCorrect: boolean | null;
  stageResults: StageResult[];
  score: number;
  status: QuizStatus;
}

const roundSizeOptions = [10, 25, 50, 100] as const;

const difficultyLabels: Record<QuizDifficultySelection, string> = {
  mixed: "Zufällig (Alle Schwierigkeiten)",
  easy: "Einfach",
  medium: "Mittel",
  hard: "Schwer",
};

const modeLabels: Record<QuizMode, string> = {
  knockout: "K.-o.-Modus",
  practice: "Übungsmodus",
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

function createEmptyQuiz(count: number): QuizState {
  return {
    questions: [],
    questionIndex: 0,
    selectedAnswer: null,
    lastAnswerCorrect: null,
    stageResults: Array.from({ length: count }, () => null),
    score: 0,
    status: "ready",
  };
}

export default function QuizGame() {
  const [difficulty, setDifficulty] = useState<QuizDifficultySelection>("mixed");
  const [mode, setMode] = useState<QuizMode>("knockout");
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [game, setGame] = useState<QuizState>(() => createEmptyQuiz(10));
  const [playedTotal, setPlayedTotal] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [remainingInDeck, setRemainingInDeck] = useState(() => getPoolForSelection("mixed").length);
  const [activeModal, setActiveModal] = useState<ActiveModal>("none");
  const [certificateName, setCertificateName] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const deckRef = useRef<Record<QuizDifficultySelection, QuizQuestion[]>>({
    mixed: [],
    easy: [],
    medium: [],
    hard: [],
  });
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  const question = game.questions[game.questionIndex];
  const roundIsVisible = game.status === "playing" || game.status === "answered" || game.status === "lost";
  const poolSize = getPoolForSelection(difficulty).length;
  const activeCount = game.questions.length || questionCount;
  const completedCount = game.status === "won"
    ? activeCount
    : game.stageResults.filter((result) => result !== null).length;
  const progressPercent = Math.round((completedCount / activeCount) * 100);
  const earnedHardMasterCertificate =
    difficulty === "hard" &&
    activeCount === 100 &&
    game.status === "won" &&
    game.score === 100;

  const drawQuizRound = useCallback((selection: QuizDifficultySelection, count: number): QuizQuestion[] => {
    let deck = deckRef.current[selection];
    if (deck.length === 0) {
      deck = shuffleItems(getPoolForSelection(selection));
    }

    const picked = deck.slice(0, count);
    let remainingDeck = deck.slice(count);

    if (picked.length < count) {
      const pickedPrompts = new Set(picked.map((item) => item.prompt));
      const freshDeck = shuffleItems(
        getPoolForSelection(selection).filter((item) => !pickedPrompts.has(item.prompt)),
      );
      const needed = count - picked.length;
      picked.push(...freshDeck.slice(0, needed));
      remainingDeck = freshDeck.slice(needed);
    }

    deckRef.current[selection] = remainingDeck;
    setRemainingInDeck(remainingDeck.length === 0 ? getPoolForSelection(selection).length : remainingDeck.length);
    return picked.map(shuffleAnswers);
  }, []);

  function startRound(selection: QuizDifficultySelection, count: number) {
    setActiveModal("none");
    setGame({
      questions: drawQuizRound(selection, count),
      questionIndex: 0,
      selectedAnswer: null,
      lastAnswerCorrect: null,
      stageResults: Array.from({ length: count }, () => null),
      score: 0,
      status: "playing",
    });
  }

  function startQuiz() {
    startRound(difficulty, questionCount);
  }

  const chooseAnswer = useCallback((answerIndex: number) => {
    setGame((current) => {
      const currentQuestion = current.questions[current.questionIndex];
      if (current.status !== "playing" || !currentQuestion) return current;

      const isCorrect = answerIndex === currentQuestion.correctAnswer;
      const nextScore = current.score + (isCorrect ? 1 : 0);
      const nextResults = [...current.stageResults];
      nextResults[current.questionIndex] = isCorrect ? "correct" : "incorrect";

      setPlayedTotal((count) => count + 1);
      if (nextScore > bestScore) {
        setBestScore(nextScore);
      }

      const nextStatus: QuizStatus = isCorrect || mode === "practice" ? "answered" : "lost";
      if (nextStatus === "lost") {
        setActiveModal("result");
      }
      return {
        ...current,
        selectedAnswer: answerIndex,
        lastAnswerCorrect: isCorrect,
        stageResults: nextResults,
        score: nextScore,
        status: nextStatus,
      };
    });
  }, [bestScore, mode]);

  const continueQuiz = useCallback(() => {
    setGame((current) => {
      if (current.status !== "answered") return current;
      const nextIndex = current.questionIndex + 1;
      if (nextIndex === current.questions.length) {
        const isHard100Perfect =
          difficulty === "hard" &&
          current.questions.length === 100 &&
          current.score === 100;
        setActiveModal(isHard100Perfect ? "certificate" : "result");
        return { ...current, status: "won" };
      }
      return {
        ...current,
        questionIndex: nextIndex,
        selectedAnswer: null,
        lastAnswerCorrect: null,
        status: "playing",
      };
    });
  }, [difficulty]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && activeModal !== "none") {
        event.preventDefault();
        setActiveModal("none");
        return;
      }
      if (activeModal !== "none") return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName;
      if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") return;

      if (game.status === "playing") {
        const key = event.key.toLowerCase();
        if (key === "1" || key === "a") {
          event.preventDefault();
          chooseAnswer(0);
        } else if (key === "2" || key === "b") {
          event.preventDefault();
          chooseAnswer(1);
        } else if (key === "3" || key === "c") {
          event.preventDefault();
          chooseAnswer(2);
        }
      } else if (game.status === "answered" && event.key === "Enter" && tagName !== "BUTTON") {
        event.preventDefault();
        continueQuiz();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeModal, chooseAnswer, continueQuiz, game.status]);

  function stageClassName(stageIndex: number) {
    const result = game.stageResults[stageIndex];
    return [
      "quiz-stage",
      result === "correct" && "is-complete",
      result === "incorrect" && "is-failed",
      result === null && stageIndex === game.questionIndex && game.status !== "lost" && game.status !== "won" && "is-current",
    ].filter(Boolean).join(" ");
  }

  const formattedDate = new Intl.DateTimeFormat("de-AT", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <section className="quiz-game" aria-labelledby="quiz-title">
      <header className="quiz-heading">
        <div className="quiz-heading-top">
          <span className="quiz-kicker">MITGLIEDER-QUIZ</span>
          <button
            aria-label="Regeln und Tastenkürzel anzeigen"
            className="quiz-help-button"
            onClick={() => setActiveModal("help")}
            type="button"
          >
            ? Regeln &amp; Tipps
          </button>
        </div>
        <h2 id="quiz-title">Das BAYRS-Quiz</h2>
        <p>Allgemeinwissen aus Geografie, Kultur, Wissenschaft und IT — {allQuestions.length} Fragen im Zufalls-Pool.</p>
      </header>

      {toastMessage && (
        <div className="quiz-toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}

      <div className="quiz-stats" aria-label="Sitzungsübersicht">
        <div className="quiz-stat">
          <span>GESPIELT</span>
          <strong>{playedTotal}</strong>
        </div>
        <div className="quiz-stat">
          <span>BESTE RUNDE</span>
          <strong>{bestScore} / {activeCount}</strong>
        </div>
        <div className="quiz-stat">
          <span>NOCH IM STAPEL</span>
          <strong>{remainingInDeck} / {poolSize}</strong>
        </div>
      </div>

      <div className="quiz-toolbar">
        <label className="quiz-difficulty" htmlFor="quiz-difficulty">
          Schwierigkeitsgrad
          <select
            id="quiz-difficulty"
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === "mixed" || value === "easy" || value === "medium" || value === "hard") {
                setDifficulty(value);
                const deck = deckRef.current[value];
                setRemainingInDeck(deck.length === 0 ? getPoolForSelection(value).length : deck.length);
                if (game.status === "playing" || game.status === "answered") {
                  startRound(value, questionCount);
                  showToast(`Schwierigkeit auf „${difficultyLabels[value]}“ geändert — neue Runde gestartet.`);
                } else {
                  setGame(createEmptyQuiz(questionCount));
                }
              }
            }}
            value={difficulty}
          >
            <option value="mixed">Zufällig (Alle Schwierigkeiten)</option>
            <option value="easy">Einfach</option>
            <option value="medium">Mittel</option>
            <option value="hard">Schwer</option>
          </select>
        </label>

        <label className="quiz-difficulty" htmlFor="quiz-mode">
          Spielmodus
          <select
            id="quiz-mode"
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === "knockout" || value === "practice") {
                setMode(value);
                if (game.status === "playing" || game.status === "answered") {
                  startRound(difficulty, questionCount);
                  showToast(`Modus auf „${modeLabels[value]}“ geändert — neue Runde gestartet.`);
                } else {
                  setGame(createEmptyQuiz(questionCount));
                }
              }
            }}
            value={mode}
          >
            <option value="knockout">K.-o.-Modus (1 Fehler = Ende)</option>
            <option value="practice">Übungsmodus (alle Fragen)</option>
          </select>
        </label>

        <label className="quiz-difficulty" htmlFor="quiz-size">
          Rundengröße
          <select
            id="quiz-size"
            onChange={(event) => {
              const nextSize = Number(event.currentTarget.value);
              if (roundSizeOptions.includes(nextSize as (typeof roundSizeOptions)[number])) {
                setQuestionCount(nextSize);
                if (game.status === "playing" || game.status === "answered") {
                  startRound(difficulty, nextSize);
                  showToast(`Rundengröße auf ${nextSize} Fragen geändert — neue Runde gestartet.`);
                } else {
                  setGame(createEmptyQuiz(nextSize));
                }
              }
            }}
            value={questionCount}
          >
            <option value={10}>10 Fragen</option>
            <option value={25}>25 Fragen</option>
            <option value={50}>50 Fragen</option>
            <option value={100}>100 Fragen</option>
          </select>
        </label>

        <button className="account-button quiz-start" onClick={startQuiz} type="button">
          {game.status === "ready" ? "Quiz starten" : game.status === "playing" || game.status === "answered" ? "Neues Quiz" : "Nochmal spielen"}
        </button>
      </div>

      {game.status === "ready" && (
        <div className="quiz-intro">
          <span className="quiz-intro-mark" aria-hidden="true">{questionCount}</span>
          <div>
            <h3>Bereit für {questionCount} zufällige Fragen?</h3>
            <p>
              Pro Stufe gibt es drei Antwortmöglichkeiten. Fragen wiederholen sich erst, wenn alle{" "}
              {poolSize} Fragen dieser Auswahl gespielt wurden.
              {difficulty === "hard" && questionCount === 100
                ? " Bei 100/100 auf Schwer wartet ein druckbares BAYRS-Zertifikat!"
                : ""}
            </p>
          </div>
        </div>
      )}

      {roundIsVisible && question && (
        <div className="quiz-round">
          <div className="quiz-round-meta">
            <span>STUFE {String(game.questionIndex + 1).padStart(2, "0")} / {activeCount}</span>
            <span>{difficultyLabels[difficulty]} · {modeLabels[mode]}</span>
          </div>

          <div className="quiz-progress-track" aria-hidden="true">
            <div className="quiz-progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>

          {activeCount === 10 && (
            <ol className="quiz-ladder" aria-label="Quiz-Stufen">
              {Array.from({ length: activeCount }, (_, stageIndex) => (
                <li
                  aria-current={stageIndex === game.questionIndex && game.status !== "won" ? "step" : undefined}
                  className={stageClassName(stageIndex)}
                  key={stageIndex}
                >
                  {stageIndex + 1}
                </li>
              ))}
            </ol>
          )}

          <div className="quiz-question" key={`${game.questionIndex}-${question.prompt}`}>
            <span className="quiz-category">{question.category}</span>
            <h3>{question.prompt}</h3>
            <div className="quiz-answers" role="group" aria-label="Antwort auswählen">
              {question.answers.map((answer, answerIndex) => {
                const isRevealed = game.status === "answered" || game.status === "lost";
                const isChosenIncorrect = isRevealed && answerIndex === game.selectedAnswer && answerIndex !== question.correctAnswer;
                const answerClassName = [
                  "quiz-answer",
                  isRevealed && answerIndex === question.correctAnswer && "is-correct",
                  isChosenIncorrect && "is-incorrect",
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

            {game.status === "answered" && game.lastAnswerCorrect && (
              <p className="quiz-feedback is-correct" role="status">
                Richtig! {game.questionIndex + 1 === activeCount ? "Letzte Stufe geschafft." : "Du steigst eine Stufe auf."}
              </p>
            )}
            {game.status === "answered" && !game.lastAnswerCorrect && (
              <p className="quiz-feedback is-incorrect" role="status">
                Leider falsch. Die richtige Antwort ist: <strong>{question.answers[question.correctAnswer]}</strong>
              </p>
            )}
            {game.status === "lost" && (
              <p className="quiz-feedback is-incorrect" role="status">
                Das war leider nicht richtig. Die richtige Antwort ist: <strong>{question.answers[question.correctAnswer]}</strong>
              </p>
            )}

            <div className="quiz-question-footer">
              <span className="quiz-hint">Tastatur: A–C oder 1–3 · Enter für Weiter</span>
              {game.status === "answered" && (
                <button className="quiz-next" onClick={continueQuiz} type="button">
                  {game.questionIndex + 1 === activeCount ? "Ergebnis anzeigen" : "Nächste Frage"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {(game.status === "lost" || game.status === "won") && (
        <div className={`quiz-result${game.status === "won" && game.score === activeCount ? " is-won" : game.status === "lost" ? " is-lost" : ""}`} role="status">
          <span className="quiz-result-label">{game.status === "won" ? "RUNDE ABGESCHLOSSEN" : "RUNDE BEENDET"}</span>
          <strong>{game.score} / {activeCount}</strong>
          <p>
            {earnedHardMasterCertificate
              ? "Meisterleistung! Du hast alle 100 schweren Fragen des BAYRS-Quiz bestanden."
              : game.status === "won" && game.score === activeCount
                ? `Stark! Du hast alle ${activeCount} Fragen richtig beantwortet.`
                : game.status === "won"
                  ? `Übungsrunde abgeschlossen: ${game.score} von ${activeCount} Fragen richtig beantwortet.`
                  : `Du hast ${game.score} ${game.score === 1 ? "Frage" : "Fragen"} richtig beantwortet. Starte eine neue Runde, wenn du möchtest.`}
          </p>
          {earnedHardMasterCertificate && (
            <button
              className="quiz-next quiz-cert-open"
              onClick={() => setActiveModal("certificate")}
              type="button"
            >
              Zertifikat &amp; PDF-Export öffnen
            </button>
          )}
        </div>
      )}

      <p className="quiz-privacy">
        Fragenreihenfolge, Antworten und Punktestand werden nur hier im Browser verarbeitet und nicht gespeichert.
      </p>

      {activeModal !== "none" && (
        <div
          className="quiz-modal-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveModal("none");
          }}
          role="presentation"
        >
          <div
            aria-modal="true"
            className={`quiz-modal${activeModal === "certificate" ? " is-certificate" : ""}`}
            role="dialog"
            aria-labelledby="quiz-modal-title"
          >
            <button
              aria-label="Fenster schließen"
              className="quiz-modal-close"
              onClick={() => setActiveModal("none")}
              type="button"
            >
              ✕
            </button>

            {activeModal === "help" && (
              <div className="quiz-modal-body">
                <span className="quiz-kicker">SPIELREGELN &amp; BEDIENUNG</span>
                <h3 id="quiz-modal-title">So funktioniert das BAYRS-Quiz</h3>
                <ul className="quiz-help-list">
                  <li><strong>600 Fragen im Pool:</strong> 200 einfache, 200 mittlere und 200 schwere Fragen — komplett lokal ohne externe API.</li>
                  <li><strong>Keine Wiederholungen:</strong> Fragen wiederholen sich erst, wenn der komplette Stapel deiner Auswahl durchgespielt ist.</li>
                  <li><strong>Rundengröße:</strong> Wähle flexibel zwischen 10, 25, 50 oder 100 Fragen pro Runde.</li>
                  <li><strong>100-Schwer-Zertifikat:</strong> Wer 100 Fragen auf <em>Schwer</em> fehlerfrei schafft, erhält ein druckbares Zertifikat als PDF.</li>
                  <li><strong>Tastatur:</strong> Antworten mit <code>A</code>–<code>C</code> oder <code>1</code>–<code>3</code>, weiter mit <code>Enter</code>, Popup schließen mit <code>Esc</code>.</li>
                </ul>
                <div className="quiz-modal-actions">
                  <button className="quiz-next" onClick={() => setActiveModal("none")} type="button">
                    Verstanden
                  </button>
                </div>
              </div>
            )}

            {activeModal === "result" && (
              <div className="quiz-modal-body is-centered">
                <span className="quiz-result-label">{game.status === "won" ? "RUNDE ABGESCHLOSSEN" : "RUNDE BEENDET"}</span>
                <h3 id="quiz-modal-title">{game.score} / {activeCount}</h3>
                <p>
                  {game.status === "won" && game.score === activeCount
                    ? `Perfekt! Alle ${activeCount} Fragen in „${difficultyLabels[difficulty]}“ richtig beantwortet.`
                    : game.status === "won"
                      ? `Übungsrunde beendet: ${game.score} von ${activeCount} Fragen richtig.`
                      : `Du hast ${game.score} ${game.score === 1 ? "Frage" : "Fragen"} richtig beantwortet.`}
                </p>
                <div className="quiz-modal-actions">
                  <button className="quiz-modal-secondary" onClick={() => setActiveModal("none")} type="button">
                    Schließen
                  </button>
                  <button className="quiz-next" onClick={startQuiz} type="button">
                    Nochmal spielen
                  </button>
                </div>
              </div>
            )}

            {activeModal === "certificate" && (
              <div className="quiz-modal-body">
                <div className="quiz-cert-controls">
                  <label className="quiz-difficulty" htmlFor="quiz-cert-name">
                    Name auf dem Zertifikat (optional, wird nicht gespeichert)
                    <input
                      id="quiz-cert-name"
                      maxLength={60}
                      onChange={(event) => setCertificateName(event.currentTarget.value)}
                      placeholder="z. B. Michael Bayr"
                      type="text"
                      value={certificateName}
                    />
                  </label>
                </div>

                <article className="quiz-certificate-sheet" aria-label="BAYRS-Quiz Zertifikat">
                  <div className="quiz-cert-badge">BAYRS · OFFIZIELLES ZERTIFIKAT</div>
                  <h3 id="quiz-modal-title">Meisterhafte Leistung</h3>
                  {certificateName.trim() && (
                    <p className="quiz-cert-recipient">Verliehen an <strong>{certificateName.trim()}</strong></p>
                  )}
                  <p className="quiz-cert-statement">
                    Erfolgreich alle 100 schweren Fragen des BAYRS-Quiz bestanden
                  </p>
                  <div className="quiz-cert-meta">
                    <div>
                      <span>ERGEBNIS</span>
                      <strong>100 / 100</strong>
                    </div>
                    <div>
                      <span>SCHWIERIGKEIT</span>
                      <strong>Schwer</strong>
                    </div>
                    <div>
                      <span>DATUM</span>
                      <strong>{formattedDate}</strong>
                    </div>
                  </div>
                  <div className="quiz-cert-footer">
                    <span>bayrs.eu — Allgemeinwissen-Quiz</span>
                    <span>Verifiziert im Browser</span>
                  </div>
                </article>

                <div className="quiz-modal-actions">
                  <button className="quiz-modal-secondary" onClick={() => setActiveModal("none")} type="button">
                    Schließen
                  </button>
                  <button className="quiz-next" onClick={() => window.print()} type="button">
                    Als PDF exportieren
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
