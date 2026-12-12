import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { CertificateActions, CertificateCard } from "./CertificateCard";
import Confetti from "./Confetti";
import ConfirmModal from "./ConfirmModal";
import {
  certificateTierInfo,
  generateCertificateId,
  getCertificateTier,
  getCertificateTierRank,
  getDefaultUserDisplayName,
  getTodayIsoDate,
  loadStoredCertificate,
  persistCertificate,
  removeStoredCertificate,
  requestCertificateSignature,
  type BayrsCertificate,
  type CertificateTier,
} from "./certificates";
import { getQuestionExplanation, getQuestionHint } from "./quizExplanations";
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
  livesLeft: number;
  maxLives: number;
  eliminateUsed: boolean;
  swapUsed: boolean;
  hintUsed: boolean;
  eliminatedIndices: number[];
  showHint: boolean;
  status: QuizStatus;
}

const roundSizeOptions = [10, 25, 50, 100] as const;

const livesByDifficulty: Record<QuizDifficultySelection, number> = {
  easy: 2,
  medium: 3,
  hard: 5,
  mixed: 3,
};

const tierChallenges: {
  tier: CertificateTier;
  icon: string;
  label: string;
  difficulty: QuizDifficulty;
  count: 25 | 50 | 100;
  lives: number;
  subtitle: string;
}[] = [
  {
    tier: "bronze",
    icon: "🥉",
    label: "Bronze",
    difficulty: "easy",
    count: 25,
    lives: 2,
    subtitle: "25 Fragen · Einfach · 2 Leben",
  },
  {
    tier: "silver",
    icon: "🥈",
    label: "Silber",
    difficulty: "medium",
    count: 50,
    lives: 3,
    subtitle: "50 Fragen · Mittel · 3 Leben",
  },
  {
    tier: "gold",
    icon: "🥇",
    label: "Gold",
    difficulty: "hard",
    count: 100,
    lives: 5,
    subtitle: "100 Fragen · Schwer · 5 Leben",
  },
];

function resolveEarnedTier(
  selection: QuizDifficultySelection,
  count: number,
  currentMode: QuizMode,
): CertificateTier | null {
  if (currentMode !== "knockout") return null;
  if (selection === "easy" && count === 25) return "bronze";
  if (selection === "medium" && count === 50) return "silver";
  if (selection === "hard" && count === 100) return "gold";
  return null;
}

const difficultyLabels: Record<QuizDifficultySelection, string> = {
  mixed: "Zufällig (Alle Schwierigkeiten)",
  easy: "Einfach",
  medium: "Mittel",
  hard: "Schwer",
};

const modeLabels: Record<QuizMode, string> = {
  knockout: "Zertifikat-Modus (mit Leben)",
  practice: "Übungsmodus (ohne Limit)",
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

function createEmptyQuiz(count: number, selection: QuizDifficultySelection = "mixed"): QuizState {
  const maxLives = livesByDifficulty[selection];
  return {
    questions: [],
    questionIndex: 0,
    selectedAnswer: null,
    lastAnswerCorrect: null,
    stageResults: Array.from({ length: count }, () => null),
    score: 0,
    streak: 0,
    livesLeft: maxLives,
    maxLives,
    eliminateUsed: false,
    swapUsed: false,
    hintUsed: false,
    eliminatedIndices: [],
    showHint: false,
    status: "ready",
  };
}

export default function QuizGame({
  user,
  onFocusModeChange,
}: {
  user: User;
  onFocusModeChange?: (inFocus: boolean) => void;
}) {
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
  const [confirmDialog, setConfirmDialog] = useState<{
    kicker: string;
    title: string;
    message: string;
    confirmLabel: string;
    tone?: "default" | "danger";
    onConfirm: () => void;
  } | null>(null);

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

    if (stored) {
      const params = new URLSearchParams(window.location.search);
      if (params.get("cert") === "open") {
        setActiveModal("certificate");
        params.delete("cert");
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
        window.history.replaceState(null, "", nextUrl);
      }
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
  const poolSize = getPoolForSelection(difficulty).length;
  const activeCount = game.questions.length || questionCount;
  const completedCount = game.status === "won"
    ? activeCount
    : mode === "knockout"
      ? game.score
      : game.stageResults.filter((result) => result !== null).length;
  const progressPercent = Math.round((completedCount / activeCount) * 100);
  const isInFocusRound = game.status === "playing" || game.status === "answered";

  useEffect(() => {
    onFocusModeChange?.(isInFocusRound);
    return () => onFocusModeChange?.(false);
  }, [isInFocusRound, onFocusModeChange]);

  const activeTierChallenge = tierChallenges.find(
    (challenge) =>
      difficulty === challenge.difficulty &&
      activeCount === challenge.count &&
      mode === "knockout",
  );

  function requestReturnToLobby() {
    if (isInFocusRound && (game.score > 0 || game.questionIndex > 0)) {
      const roundLabel = activeTierChallenge
        ? `${activeTierChallenge.label} (${game.questionIndex} / ${activeCount})`
        : `die laufende Runde (${game.questionIndex} / ${activeCount})`;
      setConfirmDialog({
        kicker: "RUNDE BEENDEN",
        title: "Aktuelle Runde wirklich beenden?",
        message: `Möchtest du wirklich ${roundLabel} beenden und zur Quiz-Übersicht zurückkehren? Dein aktueller Rundenfortschritt geht dabei verloren.`,
        confirmLabel: "Ja, beenden",
        tone: "danger",
        onConfirm: () => {
          setConfirmDialog(null);
          setGame(createEmptyQuiz(questionCount));
        },
      });
      return;
    }
    setGame(createEmptyQuiz(questionCount));
  }

  const earnedTier =
    game.status === "won" ? resolveEarnedTier(difficulty, activeCount, mode) : null;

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
      tier: "gold",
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
    const maxLives = livesByDifficulty[selection];
    setGame({
      questions: drawQuizRound(selection, count),
      questionIndex: 0,
      selectedAnswer: null,
      lastAnswerCorrect: null,
      stageResults: Array.from({ length: count }, () => null),
      score: 0,
      streak: 0,
      livesLeft: maxLives,
      maxLives,
      eliminateUsed: false,
      swapUsed: false,
      hintUsed: false,
      eliminatedIndices: [],
      showHint: false,
      status: "playing",
    });
  }

  function executeTierChallenge(challenge: (typeof tierChallenges)[number]) {
    setDifficulty(challenge.difficulty);
    setMode("knockout");
    setQuestionCount(challenge.count);
    const deck = deckRef.current[challenge.difficulty];
    setRemainingInDeck(
      deck.length === 0 ? getPoolForSelection(challenge.difficulty).length : deck.length,
    );
    startRound(challenge.difficulty, challenge.count);
    showToast(`${challenge.icon} ${challenge.label}-Challenge gestartet (${challenge.subtitle}).`);
  }

  function startTierChallenge(challenge: (typeof tierChallenges)[number]) {
    if ((game.status === "playing" || game.status === "answered") && completedCount > 0) {
      const activeTier = resolveEarnedTier(difficulty, activeCount, mode);
      const currentName = activeTier ? certificateTierInfo[activeTier].label : "die aktuelle Runde";
      const isSameTier = activeTier === challenge.tier;
      setConfirmDialog({
        kicker: "RUNDE WECHSELN",
        title: isSameTier
          ? `${currentName} neu starten?`
          : `Wirklich ${currentName} abbrechen?`,
        message: isSameTier
          ? `Du bist gerade bei Frage ${completedCount} von ${activeCount}. Möchtest du die aktuelle Runde wirklich abbrechen und neu starten?`
          : `Du bist gerade bei Frage ${completedCount} von ${activeCount} in ${currentName}. Möchtest du abbrechen und ${challenge.label} starten?`,
        confirmLabel: isSameTier ? "Ja, neu starten" : `Ja, ${challenge.label} starten`,
        tone: "default",
        onConfirm: () => {
          setConfirmDialog(null);
          executeTierChallenge(challenge);
        },
      });
      return;
    }

    executeTierChallenge(challenge);
  }

  function startQuiz() {
    startRound(difficulty, questionCount);
  }

  function useEliminateJoker() {
    if (game.status !== "playing" || game.eliminateUsed || !question) return;
    const wrongIndices = [0, 1, 2].filter(
      (idx) => idx !== question.correctAnswer && !game.eliminatedIndices.includes(idx),
    );
    if (wrongIndices.length === 0) return;
    const picked = wrongIndices[getRandomInt(wrongIndices.length)];
    setGame((current) => ({
      ...current,
      eliminateUsed: true,
      eliminatedIndices: [...current.eliminatedIndices, picked],
    }));
  }

  const drawReplacementQuestion = useCallback(
    (selection: QuizDifficultySelection, usedPrompts: Set<string>): QuizQuestion | null => {
      const deck = deckRef.current[selection];
      const replacementIndex = deck.findIndex((item) => !usedPrompts.has(item.prompt));
      let replacement: QuizQuestion | undefined;

      if (replacementIndex >= 0) {
        replacement = deck[replacementIndex];
        const nextDeck = [...deck.slice(0, replacementIndex), ...deck.slice(replacementIndex + 1)];
        deckRef.current[selection] = nextDeck;
        setRemainingInDeck(
          nextDeck.length === 0 ? getPoolForSelection(selection).length : nextDeck.length,
        );
      } else {
        const candidates = shuffleItems(
          getPoolForSelection(selection).filter((item) => !usedPrompts.has(item.prompt)),
        );
        replacement = candidates[0] ?? shuffleItems(getPoolForSelection(selection))[0];
      }

      return replacement ? shuffleAnswers(replacement) : null;
    },
    [],
  );

  function useSwapJoker() {
    if (game.status !== "playing" || game.swapUsed || !question) return;
    const usedPrompts = new Set(game.questions.map((item) => item.prompt));
    const freshQuestion = drawReplacementQuestion(difficulty, usedPrompts);
    if (!freshQuestion) return;

    setGame((current) => {
      const nextQuestions = [...current.questions];
      nextQuestions[current.questionIndex] = freshQuestion;
      return {
        ...current,
        questions: nextQuestions,
        swapUsed: true,
        eliminatedIndices: [],
        showHint: false,
      };
    });
    showToast("Frage wurde getauscht.");
  }

  function useHintJoker() {
    if (game.status !== "playing" || game.hintUsed) return;
    setGame((current) => ({
      ...current,
      hintUsed: true,
      showHint: true,
    }));
  }

  const chooseAnswer = useCallback((answerIndex: number) => {
    setGame((current) => {
      const currentQuestion = current.questions[current.questionIndex];
      if (current.status !== "playing" || !currentQuestion) return current;
      if (current.eliminatedIndices.includes(answerIndex)) return current;

      const isCorrect = answerIndex === currentQuestion.correctAnswer;
      const nextScore = current.score + (isCorrect ? 1 : 0);
      const nextStreak = isCorrect ? current.streak + 1 : 0;
      const nextLives =
        !isCorrect && mode === "knockout" ? Math.max(0, current.livesLeft - 1) : current.livesLeft;
      const outOfLives = !isCorrect && mode === "knockout" && nextLives === 0;
      const keepStageForRetry = !isCorrect && mode === "knockout" && nextLives > 0;
      const nextResults = [...current.stageResults];
      if (!keepStageForRetry) {
        nextResults[current.questionIndex] = isCorrect ? "correct" : "incorrect";
      }

      setPlayedTotal((count) => count + 1);
      if (nextScore > bestScore) {
        setBestScore(nextScore);
      }

      const nextStatus: QuizStatus = outOfLives ? "lost" : "answered";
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
        livesLeft: nextLives,
        status: nextStatus,
      };
    });
  }, [bestScore, mode]);

  const awardCertificateForTier = useCallback(
    async (tier: CertificateTier): Promise<boolean> => {
      const tierMeta = certificateTierInfo[tier];
      const existing = savedCertificate;
      if (existing) {
        const existingRank = getCertificateTierRank(getCertificateTier(existing));
        if (existingRank >= getCertificateTierRank(tier)) {
          return false;
        }
      }

      const today = getTodayIsoDate();
      const baseCert: BayrsCertificate = {
        id: generateCertificateId(user.id, `${today}:${tier}`),
        recipientName:
          existing?.recipientName ||
          certificateName.trim() ||
          getDefaultUserDisplayName(user) ||
          "BAYRS-Mitglied",
        issuedAt: today,
        score: tierMeta.totalQuestions,
        totalQuestions: tierMeta.totalQuestions,
        difficulty: tierMeta.difficulty,
        tier,
        nameLocked: existing?.nameLocked,
        verified: true,
      };

      setSavedCertificate(baseCert);
      if (!certificateName.trim() && baseCert.recipientName !== "BAYRS-Mitglied") {
        setCertificateName(baseCert.recipientName);
      }
      const firstPersist = await persistCertificate(user, baseCert);
      if (baseCert.nameLocked && firstPersist.syncedToCloud) {
        const sig = await requestCertificateSignature();
        if (sig) {
          const signedCert: BayrsCertificate = { ...baseCert, signature: sig };
          setSavedCertificate(signedCert);
          await persistCertificate(user, signedCert);
        }
      }
      return true;
    },
    [certificateName, savedCertificate, user],
  );

  const continueQuiz = useCallback(() => {
    setGame((current) => {
      if (current.status !== "answered") return current;
      if (mode === "knockout" && current.lastAnswerCorrect === false) {
        const usedPrompts = new Set(current.questions.map((item) => item.prompt));
        const freshQuestion = drawReplacementQuestion(difficulty, usedPrompts);
        if (!freshQuestion) return current;
        const nextQuestions = [...current.questions];
        nextQuestions[current.questionIndex] = freshQuestion;
        return {
          ...current,
          questions: nextQuestions,
          selectedAnswer: null,
          lastAnswerCorrect: null,
          eliminatedIndices: [],
          showHint: false,
          status: "playing",
        };
      }

      const nextIndex = current.questionIndex + 1;
      if (nextIndex === current.questions.length) {
        const completedTier = resolveEarnedTier(difficulty, current.questions.length, mode);
        const isPerfectWin = current.score === current.questions.length;

        if (isPerfectWin || completedTier !== null) {
          triggerConfetti();
        }
        if (completedTier !== null) {
          void awardCertificateForTier(completedTier).then((upgraded) => {
            if (upgraded) {
              setActiveModal("certificate");
            } else {
              setActiveModal("result");
            }
          });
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
        eliminatedIndices: [],
        showHint: false,
        status: "playing",
      };
    });
  }, [awardCertificateForTier, difficulty, drawReplacementQuestion, mode, triggerConfetti]);

  async function executeSaveCertificateName(cleanedName: string) {
    if (!savedCertificate || savedCertificate.nameLocked || savingCertName) return;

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

  function handleSaveCertificateName() {
    if (!savedCertificate || savedCertificate.nameLocked || savingCertName) return;
    const cleanedName = certificateName.trim();
    if (!cleanedName) {
      showToast("Bitte gib zuerst einen Namen für dein Zertifikat ein.");
      return;
    }
    setConfirmDialog({
      kicker: "NAME FESTLEGEN",
      title: "Name endgültig speichern?",
      message: `Möchtest du den Namen „${cleanedName}“ endgültig auf deinem Zertifikat festlegen? Danach kann er nicht mehr geändert werden.`,
      confirmLabel: "Endgültig festlegen",
      tone: "default",
      onConfirm: () => {
        setConfirmDialog(null);
        void executeSaveCertificateName(cleanedName);
      },
    });
  }

  async function executeDeleteCertificate() {
    if (!savedCertificate || deletingCert) return;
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

  function handleDeleteCertificate() {
    if (!savedCertificate || deletingCert) return;
    setConfirmDialog({
      kicker: "ZERTIFIKAT LÖSCHEN",
      title: "Zertifikat endgültig entfernen?",
      message:
        "Möchtest du dein gespeichertes BAYRS-Zertifikat wirklich aus deinem Konto entfernen? Diese Aktion kann nicht rückgängig gemacht werden.",
      confirmLabel: "Zertifikat löschen",
      tone: "danger",
      onConfirm: () => {
        setConfirmDialog(null);
        void executeDeleteCertificate();
      },
    });
  }

  useEffect(() => {
    if (activeModal !== "none") {
      modalCloseRef.current?.focus();
    }
  }, [activeModal]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (confirmDialog !== null) return;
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
  }, [activeModal, chooseAnswer, confirmDialog, continueQuiz, game.status]);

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
    <section
      className={`quiz-game${isInFocusRound ? " is-focus-mode" : ""}`}
      aria-labelledby={isInFocusRound ? undefined : "quiz-title"}
      aria-label={isInFocusRound ? "Aktive Quiz-Runde" : undefined}
    >
      <Confetti active={confettiActive} />

      {!isInFocusRound && (
        <>
          <header className="quiz-heading">
            <div className="quiz-heading-top">
              <span className="quiz-kicker">BAYRS-QUIZ · {allQuestions.length} FRAGEN</span>
              <div className="quiz-heading-actions">
                {savedCertificate && (
                  <button
                    aria-label={`Gespeichertes BAYRS-Zertifikat (${savedCertificate.id}) öffnen`}
                    className="quiz-cert-chip"
                    onClick={() => setActiveModal("certificate")}
                    type="button"
                  >
                    <span aria-hidden="true">🏆</span>
                    <span>{savedCertificate.nameLocked ? "Mein Zertifikat" : "Zertifikat abholen"}</span>
                  </button>
                )}
                <button
                  aria-label="Quiz-Einstellungen öffnen"
                  className="quiz-settings-btn"
                  onClick={() => setActiveModal("settings")}
                  type="button"
                >
                  <span aria-hidden="true">⚙️</span>
                  <span>Einstellungen</span>
                </button>
                <button
                  aria-label="Regeln und Tastenkürzel anzeigen"
                  className="quiz-help-button"
                  onClick={() => setActiveModal("help")}
                  type="button"
                >
                  ? Regeln
                </button>
              </div>
            </div>
            <h2 id="quiz-title">Wähle deine Challenge</h2>
            <p>Allgemeinwissen aus Geografie, Kultur, Wissenschaft und IT — im Fokus-Modus ohne Ablenkung.</p>
          </header>

          {toastMessage && (
            <div className="quiz-toast" role="status" aria-live="polite">
              {toastMessage}
            </div>
          )}

          {(game.status === "lost" || game.status === "won") && (
            <div
              className={`quiz-result${game.status === "won" && game.score === activeCount ? " is-won" : game.status === "lost" ? " is-lost" : ""}`}
              role="status"
            >
              <span className="quiz-result-label">{game.status === "won" ? "RUNDE ABGESCHLOSSEN" : "RUNDE BEENDET"}</span>
              <strong>{game.score} / {activeCount}</strong>
              <p>
                {earnedTier
                  ? `Stark! Du hast die Stufe ${certificateTierInfo[earnedTier].label} (${activeCount} Fragen) erfolgreich bestanden.`
                  : game.status === "won" && game.score === activeCount
                    ? `Stark! Du hast alle ${activeCount} Fragen richtig beantwortet.`
                    : game.status === "won"
                      ? `Runde abgeschlossen: ${game.score} von ${activeCount} Fragen richtig beantwortet.`
                      : `Keine Leben mehr! Du hast ${game.score} ${game.score === 1 ? "Frage" : "Fragen"} richtig beantwortet.`}
              </p>
              <div className="quiz-result-actions">
                {earnedTier && savedCertificate && (
                  <button
                    className="quiz-next quiz-cert-open"
                    onClick={() => setActiveModal("certificate")}
                    type="button"
                  >
                    🏆 {certificateTierInfo[earnedTier].label}-Zertifikat öffnen
                  </button>
                )}
                <button className="account-button quiz-start" onClick={startQuiz} type="button">
                  Nochmal spielen
                </button>
                <button
                  className="quiz-modal-secondary"
                  onClick={() => setGame(createEmptyQuiz(questionCount))}
                  type="button"
                >
                  Zur Übersicht
                </button>
              </div>
            </div>
          )}

          <div className="quiz-tier-grid" role="group" aria-label="Zertifikat-Challenges">
            {tierChallenges.map((challenge) => {
              const isSelected =
                difficulty === challenge.difficulty &&
                questionCount === challenge.count &&
                mode === "knockout";
              return (
                <button
                  className={`quiz-tier-card is-${challenge.tier}${isSelected ? " is-selected" : ""}`}
                  key={challenge.tier}
                  onClick={() => startTierChallenge(challenge)}
                  type="button"
                >
                  <div className="quiz-tier-card-top">
                    <span className="quiz-tier-icon" aria-hidden="true">{challenge.icon}</span>
                    <strong>{challenge.label}</strong>
                  </div>
                  <span>{challenge.subtitle}</span>
                  <small>Starten →</small>
                </button>
              );
            })}
          </div>

          <div className="quiz-training-strip">
            <div className="quiz-training-info">
              <div className="quiz-config-pills" aria-label="Aktuelle Trainings-Einstellungen">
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
            <div className="quiz-training-actions">
              {!savedCertificate && (
                <a className="quiz-intro-cert-link" href="./zertifikat.html">
                  Muster-Zertifikat ↗
                </a>
              )}
              <button className="account-button quiz-start" onClick={startQuiz} type="button">
                Freies Training starten
              </button>
            </div>
          </div>
        </>
      )}

      {isInFocusRound && question && (
        <div className="quiz-round">
          <div className="quiz-focus-bar">
            <div className="quiz-focus-left">
              <button
                className="quiz-exit-btn"
                onClick={requestReturnToLobby}
                type="button"
              >
                ← Beenden
              </button>
              <span className="quiz-focus-stage">
                {activeTierChallenge ? `${activeTierChallenge.icon} ${activeTierChallenge.label}` : difficultyLabels[difficulty]}
                {" · "}
                STUFE {String(game.questionIndex + 1).padStart(2, "0")} / {activeCount}
              </span>
            </div>
            <div className="quiz-focus-right">
              {mode === "knockout" && (
                <span className="quiz-lives-badge" aria-label={`Noch ${game.livesLeft} von ${game.maxLives} Leben`}>
                  {"❤️".repeat(game.livesLeft)}
                  {"🤍".repeat(Math.max(0, game.maxLives - game.livesLeft))}
                </span>
              )}
              {game.streak >= 2 && (
                <span className="quiz-streak-badge">🔥 {game.streak}</span>
              )}
              <button
                aria-label="Regeln und Tastenkürzel anzeigen"
                className="quiz-focus-help"
                onClick={() => setActiveModal("help")}
                type="button"
              >
                ?
              </button>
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
            <div className="quiz-question-head">
              <span className="quiz-category">{question.category}</span>
              <div className="quiz-jokers" role="group" aria-label="Joker einsetzen">
                <button
                  className="quiz-joker-btn"
                  disabled={game.status !== "playing" || game.eliminateUsed}
                  onClick={useEliminateJoker}
                  type="button"
                >
                  ✂️ 1 streichen
                </button>
                <button
                  className="quiz-joker-btn"
                  disabled={game.status !== "playing" || game.swapUsed}
                  onClick={useSwapJoker}
                  type="button"
                >
                  🔄 Tauschen
                </button>
                <button
                  className="quiz-joker-btn"
                  disabled={game.status !== "playing" || game.hintUsed}
                  onClick={useHintJoker}
                  type="button"
                >
                  💡 Hinweis
                </button>
              </div>
            </div>

            <h3>{question.prompt}</h3>

            {game.showHint && (
              <p className="quiz-hint-box" role="status">
                💡 {getQuestionHint(question)}
              </p>
            )}

            <div className="quiz-answers" role="group" aria-label="Antwort auswählen">
              {question.answers.map((answer, answerIndex) => {
                const isEliminated = game.eliminatedIndices.includes(answerIndex);
                const isRevealed = game.status === "answered" || game.status === "lost";
                const isChosenIncorrect = isRevealed && answerIndex === game.selectedAnswer && answerIndex !== question.correctAnswer;
                const answerClassName = [
                  "quiz-answer",
                  isEliminated && "is-eliminated",
                  isRevealed && answerIndex === question.correctAnswer && "is-correct",
                  isChosenIncorrect && "is-incorrect",
                ].filter(Boolean).join(" ");
                return (
                  <button
                    aria-pressed={game.selectedAnswer === answerIndex}
                    className={answerClassName}
                    disabled={game.status !== "playing" || isEliminated}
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
                  {mode === "knockout"
                    ? `1 Leben verloren (noch ${game.livesLeft} übrig) — nächste Frage für Stufe ${game.questionIndex + 1}. Die richtige Antwort war: `
                    : "Leider falsch. Die richtige Antwort ist: "}
                  <strong>{question.answers[question.correctAnswer]}</strong>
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
                  {mode === "knockout" && !game.lastAnswerCorrect
                    ? `Neue Frage (Stufe ${game.questionIndex + 1})`
                    : game.questionIndex + 1 === activeCount
                      ? "Ergebnis anzeigen"
                      : "Nächste Frage"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <p className="quiz-privacy">
        Quizrunden und Antworten bleiben im Arbeitsspeicher deines Browsers. Nur ein bestandenes Bronze-, Silber- oder Gold-Zertifikat wird privat in deinem eigenen BAYRS-Konto gespeichert.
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
                            setGame(createEmptyQuiz(questionCount, value));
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
                            setGame(createEmptyQuiz(questionCount, difficulty));
                          }
                        }
                      }}
                      value={mode}
                    >
                      <option value="knockout">Zertifikat-Modus (2 / 3 / 5 Leben)</option>
                      <option value="practice">Übungsmodus (unbegrenzte Fehler)</option>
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
                            setGame(createEmptyQuiz(nextSize, difficulty));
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
                  <li><strong>3 Zertifikat-Stufen:</strong> Bronze (25 Fragen · Einfach · 2 Leben), Silber (50 Fragen · Mittel · 3 Leben) und Gold (100 Fragen · Schwer · 5 Leben).</li>
                  <li><strong>3 Joker pro Runde:</strong> 1× falsche Antwort streichen, 1× Frage tauschen und 1× Hinweis anzeigen.</li>
                  <li><strong>Keine Wiederholungen:</strong> 600 lokale Fragen, komplett ohne externe API.</li>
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
      <ConfirmModal
        cancelLabel="Abbrechen"
        confirmLabel={confirmDialog?.confirmLabel ?? "Bestätigen"}
        kicker={confirmDialog?.kicker ?? "BESTÄTIGUNG"}
        message={confirmDialog?.message ?? ""}
        onCancel={() => setConfirmDialog(null)}
        onConfirm={() => confirmDialog?.onConfirm()}
        open={confirmDialog !== null}
        title={confirmDialog?.title ?? ""}
        tone={confirmDialog?.tone ?? "default"}
      />
    </section>
  );
}
