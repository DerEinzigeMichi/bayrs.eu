import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { CertificateActions, CertificateCard } from "./CertificateCard";
import Confetti from "./Confetti";
import {
  buildLinkedInAddToProfileUrl,
  formatCertificateDate,
  generateCertificateId,
  getDefaultUserDisplayName,
  getTodayIsoDate,
  loadStoredCertificate,
  persistCertificate,
  removeStoredCertificate,
  requestCertificateSignature,
  type BayrsCertificate,
} from "./certificates";
import { getQuestionExplanation } from "./quizExplanations";
import { questionBank, type QuizDifficulty, type QuizQuestion } from "./quizQuestions";

type QuizDifficultySelection = QuizDifficulty | "mixed";
type QuizMode = "knockout" | "practice";
type QuizStatus = "ready" | "playing" | "answered" | "lost" | "won";
type StageResult = "correct" | "incorrect" | null;
type ActiveModal = "none" | "settings" | "help" | "result" | "certificate";

interface QuizState {
  questions: QuizQuestion[];
  questionIndex: number;
  selectedAnswer: number | null;
  lastAnswerCorrect: boolean | null;
  stageResults: StageResult[];
  score: number;
  streak: number;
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
    streak: 0,
    status: "ready",
  };
}

export default function QuizGame({ user }: { user: User }) {
  const [difficulty, setDifficulty] = useState<QuizDifficultySelection>("mixed");
  const [mode, setMode] = useState<QuizMode>("knockout");
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [game, setGame] = useState<QuizState>(() => createEmptyQuiz(10));
  const [playedTotal, setPlayedTotal] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [remainingInDeck, setRemainingInDeck] = useState(() => getPoolForSelection("mixed").length);
  const [activeModal, setActiveModal] = useState<ActiveModal>("none");
  const [savedCertificate, setSavedCertificate] = useState<BayrsCertificate | null>(() => loadStoredCertificate(user));
  const [certificateName, setCertificateName] = useState(() => {
    const existing = loadStoredCertificate(user);
    return existing?.recipientName || getDefaultUserDisplayName(user);
  });
  const [savingCertName, setSavingCertName] = useState(false);
  const [deletingCert, setDeletingCert] = useState(false);
  const [confettiActive, setConfettiActive] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const deckRef = useRef<Record<QuizDifficultySelection, QuizQuestion[]>>({
    mixed: [],
    easy: [],
    medium: [],
    hard: [],
  });
  const toastTimerRef = useRef<number | null>(null);
  const confettiTimerRef = useRef<number | null>(null);
  const modalCloseRef = useRef<HTMLButtonElement | null>(null);
  const autoSignAttemptedRef = useRef<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3000);
  }, []);

  const triggerConfetti = useCallback(() => {
    setConfettiActive(false);
    window.requestAnimationFrame(() => {
      setConfettiActive(true);
    });
    if (confettiTimerRef.current !== null) {
      window.clearTimeout(confettiTimerRef.current);
    }
    confettiTimerRef.current = window.setTimeout(() => {
      setConfettiActive(false);
      confettiTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    if (activeModal !== "none") {
      modalCloseRef.current?.focus();
    }
  }, [activeModal]);

  useEffect(() => {
    const stored = loadStoredCertificate(user);
    setSavedCertificate(stored);
    if (stored?.recipientName) {
      setCertificateName(stored.recipientName);
    } else {
      const defaultName = getDefaultUserDisplayName(user);
      if (defaultName) setCertificateName(defaultName);
    }
  }, [user]);

  useEffect(() => {
    if (activeModal !== "none") {
      modalCloseRef.current?.focus();
    }
  }, [activeModal]);

  useEffect(() => {
    if (!savedCertificate || !savedCertificate.nameLocked || savedCertificate.signature) return;
    if (autoSignAttemptedRef.current === savedCertificate.id) return;
    autoSignAttemptedRef.current = savedCertificate.id;

    let active = true;
    void requestCertificateSignature().then(async (signature) => {
      if (!active || !signature) return;
      const signedCert: BayrsCertificate = { ...savedCertificate, signature };
      setSavedCertificate(signedCert);
      await persistCertificate(user, signedCert);
    });
    return () => {
      active = false;
    };
  }, [savedCertificate, user]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (confettiTimerRef.current !== null) window.clearTimeout(confettiTimerRef.current);
    };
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

  const displayCertificate: BayrsCertificate = useMemo(() => {
    if (savedCertificate) {
      return {
        ...savedCertificate,
        recipientName: savedCertificate.nameLocked
          ? savedCertificate.recipientName
          : certificateName.trim() || savedCertificate.recipientName || "BAYRS-Mitglied",
      };
    }
    const today = getTodayIsoDate();
    return {
      id: generateCertificateId(user.id, today),
      recipientName: certificateName.trim() || getDefaultUserDisplayName(user) || "BAYRS-Mitglied",
      issuedAt: today,
      score: 100,
      totalQuestions: 100,
      difficulty: "hard",
      verified: true,
    };
  }, [certificateName, savedCertificate, user]);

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
      streak: 0,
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
      const nextStreak = isCorrect ? current.streak + 1 : 0;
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
        streak: nextStreak,
        status: nextStatus,
      };
    });
  }, [bestScore, mode]);

  const awardMasterCertificate = useCallback(async () => {
    const today = getTodayIsoDate();
    const existing = savedCertificate;
    const baseCert: BayrsCertificate = existing
      ? {
          ...existing,
          recipientName: certificateName.trim() || existing.recipientName || "BAYRS-Mitglied",
        }
      : {
          id: generateCertificateId(user.id, today),
          recipientName: certificateName.trim() || getDefaultUserDisplayName(user) || "BAYRS-Mitglied",
          issuedAt: today,
          score: 100,
          totalQuestions: 100,
          difficulty: "hard",
          verified: true,
        };

    setSavedCertificate(baseCert);
    if (!certificateName.trim() && baseCert.recipientName !== "BAYRS-Mitglied") {
      setCertificateName(baseCert.recipientName);
    }
    await persistCertificate(user, baseCert);
  }, [certificateName, savedCertificate, user]);

  const continueQuiz = useCallback(() => {
    setGame((current) => {
      if (current.status !== "answered") return current;
      const nextIndex = current.questionIndex + 1;
      if (nextIndex === current.questions.length) {
        const isPerfectWin = current.score === current.questions.length;
        const isHard100Perfect =
          difficulty === "hard" &&
          current.questions.length === 100 &&
          isPerfectWin;

        if (isPerfectWin) {
          triggerConfetti();
        }
        if (isHard100Perfect) {
          void awardMasterCertificate();
          setActiveModal("certificate");
        } else {
          setActiveModal("result");
        }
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
  }, [awardMasterCertificate, difficulty, triggerConfetti]);

  async function handleSaveCertificateName() {
    if (!savedCertificate || savedCertificate.nameLocked || savingCertName) return;
    const cleanedName = certificateName.trim();
    if (!cleanedName) {
      showToast("Bitte gib zuerst einen Namen für dein Zertifikat ein.");
      return;
    }
    const confirmed = window.confirm(
      `Möchtest du den Namen „${cleanedName}“ endgültig auf deinem Zertifikat festlegen? Danach kann er nicht mehr geändert werden.`,
    );
    if (!confirmed) return;

    const updated: BayrsCertificate = {
      ...savedCertificate,
      recipientName: cleanedName,
      nameLocked: true,
    };
    setSavingCertName(true);
    setSavedCertificate(updated);
    setCertificateName(cleanedName);
    const firstPersist = await persistCertificate(user, updated);
    let finalCert = updated;
    let finalSynced = firstPersist.syncedToCloud;

    if (firstPersist.syncedToCloud) {
      const signature = await requestCertificateSignature();
      if (signature) {
        finalCert = { ...updated, signature };
        setSavedCertificate(finalCert);
        const signedPersist = await persistCertificate(user, finalCert);
        finalSynced = signedPersist.syncedToCloud;
      }
    }

    setSavingCertName(false);
    showToast(
      finalCert.signature
        ? "Name endgültig gespeichert und Zertifikat kryptografisch signiert."
        : finalSynced
          ? "Name endgültig auf deinem Zertifikat gespeichert."
          : "Name endgültig lokal auf deinem Zertifikat gespeichert.",
    );
  }

  async function handleDeleteCertificate() {
    if (!savedCertificate || deletingCert) return;
    const confirmed = window.confirm(
      "Möchtest du dein gespeichertes BAYRS-Zertifikat wirklich aus deinem Konto entfernen? Diese Aktion kann nicht rückgängig gemacht werden.",
    );
    if (!confirmed) return;

    setDeletingCert(true);
    const { syncedToCloud } = await removeStoredCertificate(user);
    setDeletingCert(false);
    setSavedCertificate(null);
    setActiveModal("none");
    showToast(
      syncedToCloud
        ? "Zertifikat wurde aus deinem Konto entfernt."
        : "Zertifikat wurde lokal entfernt.",
    );
  }

  useEffect(() => {
    if (activeModal !== "none") {
      modalCloseRef.current?.focus();
    }
  }, [activeModal]);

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

  return (
    <section className="quiz-game" aria-labelledby="quiz-title">
      <Confetti active={confettiActive} />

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

      {savedCertificate && (
        <div className="cert-banner" role="region" aria-label="Dein gespeichertes BAYRS-Zertifikat">
          <div className="cert-banner-copy">
            <div className="cert-banner-badges">
              <span className="cert-banner-tag">✦ ZERTIFIKAT FREIGESCHALTET</span>
              {savedCertificate.edition && (
                <span className="cert-banner-edition">{savedCertificate.edition}</span>
              )}
            </div>
            <h3>
              Dein BAYRS-Meister-Zertifikat ({savedCertificate.id})
            </h3>
            <p>
              Ausgestellt für <strong>{savedCertificate.recipientName}</strong> am{" "}
              {formatCertificateDate(savedCertificate.issuedAt)} · 100 / 100 Schwer. Jederzeit wieder aufrufbar.
            </p>
          </div>
          <div className="cert-banner-actions">
            <button
              className="quiz-next cert-banner-open"
              onClick={() => setActiveModal("certificate")}
              type="button"
            >
              Zertifikat öffnen
            </button>
            <a
              className="cert-action-btn cert-linkedin-btn"
              href={buildLinkedInAddToProfileUrl(savedCertificate)}
              rel="noopener noreferrer"
              target="_blank"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="currentColor">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
              <span>LinkedIn</span>
            </a>
          </div>
        </div>
      )}

      <div className="quiz-control-bar">
        <div className="quiz-control-meta">
          <div className="quiz-config-pills" aria-label="Aktuelle Quiz-Einstellungen">
            <span className="quiz-config-pill">{difficultyLabels[difficulty]}</span>
            <span className="quiz-config-pill">{modeLabels[mode]}</span>
            <span className="quiz-config-pill">{questionCount} Fragen</span>
          </div>
          <div className="quiz-stats-inline" aria-label="Sitzungsübersicht">
            <span>Gespielt: <strong>{playedTotal}</strong></span>
            <span>Beste: <strong>{bestScore} / {activeCount}</strong></span>
            <span>Im Stapel: <strong>{remainingInDeck} / {poolSize}</strong></span>
          </div>
        </div>

        <div className="quiz-control-actions">
          <button
            aria-label="Quiz-Einstellungen öffnen"
            className="quiz-settings-btn"
            onClick={() => setActiveModal("settings")}
            type="button"
          >
            <span aria-hidden="true">⚙️</span>
            <span>Einstellungen</span>
          </button>
          <button className="account-button quiz-start" onClick={startQuiz} type="button">
            {game.status === "ready" ? "Quiz starten" : game.status === "playing" || game.status === "answered" ? "Neue Runde" : "Nochmal spielen"}
          </button>
        </div>
      </div>

      {game.status === "ready" && (
        <div className="quiz-intro">
          <span className="quiz-intro-mark" aria-hidden="true">{questionCount}</span>
          <div className="quiz-intro-copy">
            <h3>Bereit für {questionCount} zufällige Fragen?</h3>
            <p>
              Pro Stufe gibt es drei Antwortmöglichkeiten. Fragen wiederholen sich erst, wenn alle{" "}
              {poolSize} Fragen dieser Auswahl gespielt wurden.
              {difficulty === "hard" && questionCount === 100
                ? " Bei 100/100 auf Schwer wartet dein offizielles BAYRS-Meister-Zertifikat!"
                : " Tipp: In den Einstellungen kannst du jederzeit auf 100 Fragen · Schwer für das Meister-Zertifikat wechseln."}
            </p>
            {!savedCertificate && (
              <a className="quiz-intro-cert-link" href="./zertifikat.html">
                Muster-Zertifikat ansehen ↗
              </a>
            )}
          </div>
        </div>
      )}

      {roundIsVisible && question && (
        <div className="quiz-round">
          <div className="quiz-round-meta">
            <span>STUFE {String(game.questionIndex + 1).padStart(2, "0")} / {activeCount}</span>
            <div className="quiz-round-meta-right">
              {game.streak >= 2 && (
                <span className="quiz-streak-badge">🔥 {game.streak} in Folge</span>
              )}
              <span>{difficultyLabels[difficulty]} · {modeLabels[mode]}</span>
            </div>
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
                <span>
                  Richtig! {game.questionIndex + 1 === activeCount ? "Letzte Stufe geschafft." : "Du steigst eine Stufe auf."}
                </span>
                <span className="quiz-explanation">💡 {getQuestionExplanation(question)}</span>
              </p>
            )}
            {game.status === "answered" && !game.lastAnswerCorrect && (
              <p className="quiz-feedback is-incorrect" role="status">
                <span>
                  Leider falsch. Die richtige Antwort ist: <strong>{question.answers[question.correctAnswer]}</strong>
                </span>
                <span className="quiz-explanation">💡 {getQuestionExplanation(question)}</span>
              </p>
            )}
            {game.status === "lost" && (
              <p className="quiz-feedback is-incorrect" role="status">
                <span>
                  Das war leider nicht richtig. Die richtige Antwort ist: <strong>{question.answers[question.correctAnswer]}</strong>
                </span>
                <span className="quiz-explanation">💡 {getQuestionExplanation(question)}</span>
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
              ? "Meisterleistung! Du hast alle 100 schweren Fragen des BAYRS-Quiz bestanden. Dein Zertifikat ist in deinem Konto gespeichert."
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
              Zertifikat &amp; LinkedIn-Export öffnen
            </button>
          )}
        </div>
      )}

      <p className="quiz-privacy">
        Quizrunden und Antworten bleiben im Arbeitsspeicher deines Browsers. Nur ein bestandenes 100/100-Schwer-Zertifikat wird privat in deinem eigenen BAYRS-Konto gespeichert, damit du es jederzeit wieder aufrufen oder löschen kannst.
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
              ref={modalCloseRef}
              aria-label="Fenster schließen"
              className="quiz-modal-close"
              onClick={() => setActiveModal("none")}
              type="button"
            >
              ✕
            </button>

            {activeModal === "settings" && (
              <div className="quiz-modal-body">
                <span className="quiz-kicker">QUIZ-EINSTELLUNGEN</span>
                <h3 id="quiz-modal-title">Runde anpassen</h3>
                <p>
                  Wähle Schwierigkeit, Modus und Rundengröße. Änderungen starten eine laufende Runde neu.
                </p>

                <div className="quiz-settings-grid">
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
                </div>

                <button
                  className="quiz-preset-btn"
                  onClick={() => {
                    setDifficulty("hard");
                    setMode("knockout");
                    setQuestionCount(100);
                    const deck = deckRef.current.hard;
                    setRemainingInDeck(deck.length === 0 ? getPoolForSelection("hard").length : deck.length);
                    startRound("hard", 100);
                    showToast("Zertifikat-Challenge gestartet: 100 Fragen · Schwer · K.-o.-Modus.");
                  }}
                  type="button"
                >
                  <span>🏆 Zertifikat-Challenge starten</span>
                  <small>100 Fragen · Schwer · K.-o.-Modus</small>
                </button>

                <div className="quiz-modal-actions">
                  <button className="quiz-modal-secondary" onClick={() => setActiveModal("none")} type="button">
                    Schließen
                  </button>
                  <button className="quiz-next" onClick={startQuiz} type="button">
                    Runde starten
                  </button>
                </div>
              </div>
            )}

            {activeModal === "help" && (
              <div className="quiz-modal-body">
                <span className="quiz-kicker">SPIELREGELN &amp; BEDIENUNG</span>
                <h3 id="quiz-modal-title">So funktioniert das BAYRS-Quiz</h3>
                <ul className="quiz-help-list">
                  <li><strong>600 Fragen im Pool:</strong> 200 einfache, 200 mittlere und 200 schwere Fragen — komplett lokal ohne externe API.</li>
                  <li><strong>Keine Wiederholungen:</strong> Fragen wiederholen sich erst, wenn der komplette Stapel deiner Auswahl durchgespielt ist.</li>
                  <li><strong>Rundengröße:</strong> Wähle flexibel zwischen 10, 25, 50 oder 100 Fragen pro Runde.</li>
                  <li><strong>100-Schwer-Zertifikat:</strong> Wer 100 Fragen auf <em>Schwer</em> fehlerfrei schafft, erhält ein dauerhaft abrufbares BAYRS-Zertifikat mit LinkedIn-Integration, PNG- und PDF-Export.</li>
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
                  {savedCertificate?.nameLocked ? (
                    <div className="quiz-cert-locked" role="status">
                      <span aria-hidden="true">🔒</span>
                      <span>
                        Name endgültig festgelegt: <strong>{savedCertificate.recipientName}</strong>
                      </span>
                    </div>
                  ) : (
                    <label className="quiz-difficulty" htmlFor="quiz-cert-name">
                      Name auf dem Zertifikat (einmalig festlegbar)
                      <div className="quiz-cert-name-row">
                        <input
                          id="quiz-cert-name"
                          maxLength={60}
                          onChange={(event) => setCertificateName(event.currentTarget.value)}
                          placeholder="z. B. Max Mustermann"
                          type="text"
                          value={certificateName}
                        />
                        {savedCertificate && (
                          <button
                            className="quiz-modal-secondary"
                            disabled={savingCertName}
                            onClick={() => void handleSaveCertificateName()}
                            type="button"
                          >
                            {savingCertName ? "Speichern …" : "Namen festlegen"}
                          </button>
                        )}
                      </div>
                      <span className="quiz-cert-lock-hint">
                        Hinweis: Nach dem Festlegen kann der Name auf diesem Zertifikat nicht mehr geändert werden.
                      </span>
                    </label>
                  )}
                </div>

                <CertificateCard
                  certificate={displayCertificate}
                  interactive
                  titleId="quiz-modal-title"
                />

                <CertificateActions
                  certificate={displayCertificate}
                  onToast={showToast}
                />

                <div className="quiz-modal-actions">
                  {savedCertificate && (
                    <button
                      className="cert-delete-btn"
                      disabled={deletingCert}
                      onClick={() => void handleDeleteCertificate()}
                      type="button"
                    >
                      {deletingCert ? "Wird entfernt …" : "Zertifikat aus Konto löschen"}
                    </button>
                  )}
                  <button className="quiz-modal-secondary" onClick={() => setActiveModal("none")} type="button">
                    Schließen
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
