import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { CertificateActions, CertificateCard } from "./CertificateCard";
import Confetti from "./Confetti";
import ConfirmModal from "./ConfirmModal";
import {
  certificateTierInfo,
  generateCertificateId,
  getDefaultUserDisplayName,
  getHighestStoredCertificate,
  getTodayIsoDate,
  loadStoredCertificates,
  persistCertificateForTier,
  removeStoredCertificateForTier,
  requestCertificateSignature,
  type BayrsCertificate,
  type CertificateTier,
  type StoredCertificatesMap,
} from "./certificates";
import { getQuestionExplanation, getQuestionHint } from "./quizExplanations";
import { questionBank, type QuizDifficulty, type QuizQuestion } from "./quizQuestions";

type QuizDifficultySelection = QuizDifficulty | "mixed";
type QuizMode = "knockout" | "practice";
type QuizStatus = "ready" | "playing" | "answered" | "lost" | "won";
type StageResult = "correct" | "incorrect" | null;
type ActiveModal = "none" | "training" | "help" | "certificate" | "certificate-name";

function getLockedCertificateName(certs: StoredCertificatesMap): string | null {
  for (const tier of ["gold", "silver", "bronze"] as const) {
    const entry = certs[tier];
    if (entry?.nameLocked && entry.recipientName.trim()) {
      return entry.recipientName.trim();
    }
  }
  return null;
}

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

const livesByDifficulty: Record<QuizDifficultySelection, number> = {
  easy: 3,
  medium: 5,
  hard: 8,
  mixed: 5,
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
    lives: 3,
    subtitle: "25 Fragen · Einfach · 3 Leben",
  },
  {
    tier: "silver",
    icon: "🥈",
    label: "Silber",
    difficulty: "medium",
    count: 50,
    lives: 5,
    subtitle: "50 Fragen · Mittel · 5 Leben",
  },
  {
    tier: "gold",
    icon: "🥇",
    label: "Gold",
    difficulty: "hard",
    count: 100,
    lives: 8,
    subtitle: "100 Fragen · Schwer · 8 Leben",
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

const QUIZ_SESSION_PREFIX = "bayrs-quiz-session-";
const QUIZ_SESSION_TTL_MS = 24 * 60 * 60 * 1000;

interface SavedQuizSession {
  difficulty: QuizDifficultySelection;
  mode: QuizMode;
  questionCount: number;
  game: QuizState;
  savedAt: number;
}

function isValidSavedQuestion(value: unknown): value is QuizQuestion {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.category === "string" &&
    typeof record.prompt === "string" &&
    Array.isArray(record.answers) &&
    record.answers.length === 3 &&
    record.answers.every((item) => typeof item === "string") &&
    (record.correctAnswer === 0 || record.correctAnswer === 1 || record.correctAnswer === 2)
  );
}

function loadSavedQuizSession(userId: string): SavedQuizSession | null {
  try {
    const raw = window.localStorage.getItem(`${QUIZ_SESSION_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const record = parsed as Record<string, unknown>;

    if (
      typeof record.savedAt !== "number" ||
      Date.now() - record.savedAt > QUIZ_SESSION_TTL_MS ||
      (record.difficulty !== "mixed" &&
        record.difficulty !== "easy" &&
        record.difficulty !== "medium" &&
        record.difficulty !== "hard") ||
      (record.mode !== "knockout" && record.mode !== "practice") ||
      typeof record.questionCount !== "number" ||
      typeof record.game !== "object" ||
      record.game === null
    ) {
      return null;
    }

    const g = record.game as Record<string, unknown>;
    if (
      (g.status !== "playing" && g.status !== "answered") ||
      !Array.isArray(g.questions) ||
      g.questions.length === 0 ||
      !g.questions.every(isValidSavedQuestion) ||
      typeof g.questionIndex !== "number" ||
      g.questionIndex < 0 ||
      g.questionIndex >= g.questions.length ||
      !Array.isArray(g.stageResults) ||
      g.stageResults.length !== g.questions.length ||
      typeof g.score !== "number" ||
      typeof g.streak !== "number" ||
      typeof g.livesLeft !== "number" ||
      typeof g.maxLives !== "number" ||
      typeof g.eliminateUsed !== "boolean" ||
      typeof g.swapUsed !== "boolean" ||
      typeof g.hintUsed !== "boolean" ||
      !Array.isArray(g.eliminatedIndices) ||
      typeof g.showHint !== "boolean"
    ) {
      return null;
    }

    return {
      difficulty: record.difficulty,
      mode: record.mode,
      questionCount: record.questionCount,
      savedAt: record.savedAt,
      game: {
        questions: g.questions,
        questionIndex: g.questionIndex,
        selectedAnswer: typeof g.selectedAnswer === "number" ? g.selectedAnswer : null,
        lastAnswerCorrect: typeof g.lastAnswerCorrect === "boolean" ? g.lastAnswerCorrect : null,
        stageResults: g.stageResults as StageResult[],
        score: g.score,
        streak: g.streak,
        livesLeft: g.livesLeft,
        maxLives: g.maxLives,
        eliminateUsed: g.eliminateUsed,
        swapUsed: g.swapUsed,
        hintUsed: g.hintUsed,
        eliminatedIndices: g.eliminatedIndices.filter((n): n is number => typeof n === "number"),
        showHint: g.showHint,
        status: g.status,
      },
    };
  } catch {
    return null;
  }
}

function saveQuizSession(userId: string, session: SavedQuizSession) {
  try {
    window.localStorage.setItem(`${QUIZ_SESSION_PREFIX}${userId}`, JSON.stringify(session));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function clearQuizSession(userId: string) {
  try {
    window.localStorage.removeItem(`${QUIZ_SESSION_PREFIX}${userId}`);
  } catch {
    // Ignore storage access errors
  }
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
  const restoredSessionRef = useRef<SavedQuizSession | null>(loadSavedQuizSession(user.id));
  const [difficulty, setDifficulty] = useState<QuizDifficultySelection>(
    () => restoredSessionRef.current?.difficulty ?? "mixed",
  );
  const [mode, setMode] = useState<QuizMode>(() => restoredSessionRef.current?.mode ?? "knockout");
  const [questionCount, setQuestionCount] = useState<number>(
    () => restoredSessionRef.current?.questionCount ?? 25,
  );
  const [game, setGame] = useState<QuizState>(
    () => restoredSessionRef.current?.game ?? createEmptyQuiz(25),
  );
  const [activeModal, setActiveModal] = useState<ActiveModal>("none");
  const [savedCertificates, setSavedCertificates] = useState<StoredCertificatesMap>(() =>
    loadStoredCertificates(user),
  );
  const [selectedCertTier, setSelectedCertTier] = useState<CertificateTier>(() => {
    const initial = loadStoredCertificates(user);
    return initial.gold ? "gold" : initial.silver ? "silver" : "bronze";
  });
  const [certificateName, setCertificateName] = useState(() => {
    const existing = getHighestStoredCertificate(loadStoredCertificates(user));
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

  const earnedCertTiers = useMemo<CertificateTier[]>(() => {
    const order: CertificateTier[] = ["bronze", "silver", "gold"];
    return order.filter((tier) => Boolean(savedCertificates[tier]));
  }, [savedCertificates]);

  const savedCertificate = savedCertificates[selectedCertTier] ?? getHighestStoredCertificate(savedCertificates);

  const openCertificateModal = useCallback(
    (tier?: CertificateTier, sourceMap: StoredCertificatesMap = savedCertificates) => {
      const tiers: CertificateTier[] = (["bronze", "silver", "gold"] as CertificateTier[]).filter(
        (item) => Boolean(sourceMap[item]),
      );
      let resolvedTier = selectedCertTier;
      if (tier && sourceMap[tier]) {
        resolvedTier = tier;
        setSelectedCertTier(tier);
      } else if (tiers.length > 0 && !sourceMap[selectedCertTier]) {
        resolvedTier = tiers[0];
        setSelectedCertTier(tiers[0]);
      }

      const targetCert = sourceMap[resolvedTier] ?? getHighestStoredCertificate(sourceMap);
      if (!targetCert) return;

      const lockedName = getLockedCertificateName(sourceMap);
      if (!targetCert.nameLocked && !lockedName) {
        const prefill =
          targetCert.recipientName && targetCert.recipientName !== "BAYRS-Mitglied"
            ? targetCert.recipientName
            : getDefaultUserDisplayName(user);
        setCertificateName(prefill);
        setActiveModal("certificate-name");
        return;
      }

      setActiveModal("certificate");
    },
    [savedCertificates, selectedCertTier, user],
  );

  useEffect(() => {
    const storedMap = loadStoredCertificates(user);
    setSavedCertificates(storedMap);
    const highest = getHighestStoredCertificate(storedMap);
    const lockedName = getLockedCertificateName(storedMap);
    if (lockedName) {
      setCertificateName(lockedName);
    } else if (highest?.recipientName) {
      setCertificateName(highest.recipientName);
    } else {
      const defaultName = getDefaultUserDisplayName(user);
      if (defaultName) setCertificateName(defaultName);
    }

    const params = new URLSearchParams(window.location.search);
    const certParam = params.get("cert");
    if (certParam === "bronze" || certParam === "silver" || certParam === "gold" || certParam === "open") {
      const target =
        certParam === "bronze" || certParam === "silver" || certParam === "gold"
          ? storedMap[certParam]
          : highest;
      if (target) {
        setSelectedCertTier(target.tier ?? "gold");
        if (target.nameLocked || lockedName) {
          setActiveModal("certificate");
        } else {
          const prefill =
            target.recipientName && target.recipientName !== "BAYRS-Mitglied"
              ? target.recipientName
              : getDefaultUserDisplayName(user);
          setCertificateName(prefill);
          setActiveModal("certificate-name");
        }
      }
      params.delete("cert");
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
      window.history.replaceState(null, "", nextUrl);
    }
  }, [user]);

  useEffect(() => {
    if (!savedCertificate || !savedCertificate.nameLocked || savedCertificate.signature) return;
    if (autoSignAttemptedRef.current === savedCertificate.id) return;
    autoSignAttemptedRef.current = savedCertificate.id;

    let active = true;
    void requestCertificateSignature().then(async (signature) => {
      if (!active || !signature) return;
      const signedCert: BayrsCertificate = { ...savedCertificate, signature };
      const { nextMap } = await persistCertificateForTier(user, signedCert, savedCertificates);
      setSavedCertificates(nextMap);
    });
    return () => {
      active = false;
    };
  }, [savedCertificate, savedCertificates, user]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (confettiTimerRef.current !== null) window.clearTimeout(confettiTimerRef.current);
    };
  }, []);

  const question = game.questions[game.questionIndex];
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
    document.body.classList.toggle("quiz-focus-active", isInFocusRound);
    return () => {
      onFocusModeChange?.(false);
      document.body.classList.remove("quiz-focus-active");
    };
  }, [isInFocusRound, onFocusModeChange]);

  useEffect(() => {
    if (game.status === "playing" || game.status === "answered") {
      saveQuizSession(user.id, {
        difficulty,
        mode,
        questionCount,
        game,
        savedAt: Date.now(),
      });
    } else {
      clearQuizSession(user.id);
    }
  }, [difficulty, game, mode, questionCount, user.id]);

  const activeTierChallenge = tierChallenges.find(
    (challenge) =>
      difficulty === challenge.difficulty &&
      activeCount === challenge.count &&
      mode === "knockout",
  );

  function requestReturnToLobby() {
    if (mode === "practice") {
      const answeredScore = game.score;
      setGame(createEmptyQuiz(questionCount));
      if (answeredScore > 0) {
        showToast(`Freies Training beendet (${answeredScore} richtig).`);
      }
      return;
    }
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

  function startFreeTraining(selection: QuizDifficultySelection) {
    const total = getPoolForSelection(selection).length;
    setDifficulty(selection);
    setMode("practice");
    setQuestionCount(total);
    startRound(selection, total);
    showToast(`Freies Training gestartet: ${difficultyLabels[selection]} (${total} Fragen, ohne Leben).`);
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

      const nextStatus: QuizStatus = outOfLives ? "lost" : "answered";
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
  }, [mode]);

  const awardCertificateForTier = useCallback(
    async (tier: CertificateTier): Promise<{ created: boolean; needsNameGate: boolean }> => {
      if (savedCertificates[tier]) {
        setSelectedCertTier(tier);
        const lockedName = getLockedCertificateName(savedCertificates);
        return {
          created: false,
          needsNameGate: !savedCertificates[tier]?.nameLocked && !lockedName,
        };
      }

      const tierMeta = certificateTierInfo[tier];
      const existingLockedName = getLockedCertificateName(savedCertificates);

      const today = getTodayIsoDate();
      const baseCert: BayrsCertificate = {
        id: generateCertificateId(user.id, today, tier),
        recipientName:
          existingLockedName ||
          certificateName.trim() ||
          getDefaultUserDisplayName(user) ||
          "BAYRS-Mitglied",
        issuedAt: today,
        score: tierMeta.totalQuestions,
        totalQuestions: tierMeta.totalQuestions,
        difficulty: tierMeta.difficulty,
        tier,
        nameLocked: existingLockedName ? true : undefined,
        verified: true,
      };

      setSelectedCertTier(tier);
      const { nextMap: firstMap, syncedToCloud } = await persistCertificateForTier(
        user,
        baseCert,
        savedCertificates,
      );
      setSavedCertificates(firstMap);
      if (!certificateName.trim() && baseCert.recipientName !== "BAYRS-Mitglied") {
        setCertificateName(baseCert.recipientName);
      }

      if (baseCert.nameLocked && syncedToCloud) {
        const sig = await requestCertificateSignature();
        if (sig) {
          const signedCert: BayrsCertificate = { ...baseCert, signature: sig };
          const { nextMap: signedMap } = await persistCertificateForTier(user, signedCert, firstMap);
          setSavedCertificates(signedMap);
        }
      }
      return { created: true, needsNameGate: !baseCert.nameLocked };
    },
    [certificateName, savedCertificates, user],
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
          void awardCertificateForTier(completedTier).then(({ created, needsNameGate }) => {
            if (created) {
              showToast(`🏆 ${certificateTierInfo[completedTier].label}-Zertifikat freigeschaltet!`);
            }
            if (needsNameGate) {
              setActiveModal("certificate-name");
            }
          });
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
  }, [awardCertificateForTier, difficulty, drawReplacementQuestion, mode, showToast, triggerConfetti]);

  async function executeSaveCertificateName(cleanedName: string) {
    if (!savedCertificate || savingCertName) return;

    setSavingCertName(true);
    setCertificateName(cleanedName);

    let workingMap: StoredCertificatesMap = { ...savedCertificates };
    const tiersToUpdate = (["bronze", "silver", "gold"] as CertificateTier[]).filter(
      (tier) => Boolean(workingMap[tier]),
    );

    for (const tier of tiersToUpdate) {
      const existing = workingMap[tier];
      if (!existing) continue;
      workingMap[tier] = {
        ...existing,
        recipientName: cleanedName,
        nameLocked: true,
      };
    }

    let finalSynced = false;
    let signedCount = 0;

    for (const tier of tiersToUpdate) {
      const tierCert = workingMap[tier];
      if (!tierCert) continue;
      const { nextMap: savedMap, syncedToCloud } = await persistCertificateForTier(
        user,
        tierCert,
        workingMap,
      );
      workingMap = savedMap;
      finalSynced = finalSynced || syncedToCloud;

      if (syncedToCloud && !tierCert.signature) {
        const signature = await requestCertificateSignature();
        if (signature) {
          const signedCert: BayrsCertificate = { ...tierCert, signature };
          const { nextMap: signedMap, syncedToCloud: signedSynced } = await persistCertificateForTier(
            user,
            signedCert,
            workingMap,
          );
          workingMap = signedMap;
          finalSynced = finalSynced || signedSynced;
          signedCount += 1;
        }
      } else if (tierCert.signature) {
        signedCount += 1;
      }
    }

    const activeTier = savedCertificate.tier ?? selectedCertTier;
    if (workingMap[activeTier]) {
      const { nextMap: finalMap } = await persistCertificateForTier(
        user,
        workingMap[activeTier]!,
        workingMap,
      );
      workingMap = finalMap;
    }

    setSavedCertificates(workingMap);
    setSavingCertName(false);
    setActiveModal("certificate");
    showToast(
      signedCount > 0
        ? "Name für alle Zertifikate gespeichert und kryptografisch signiert."
        : finalSynced
          ? "Name endgültig für alle Zertifikate gespeichert."
          : "Name endgültig lokal gespeichert.",
    );
  }

  function handleSaveCertificateName(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!savedCertificate || savingCertName) return;
    const cleanedName = certificateName.trim();
    if (!cleanedName) {
      showToast("Bitte gib zuerst einen Namen ein.");
      return;
    }
    setConfirmDialog({
      kicker: "NAME ENDGÜLTIG BESTÄTIGEN",
      title: "Name überprüft?",
      message: `Soll „${cleanedName}“ wirklich dauerhaft auf deinem Zertifikat stehen? Der Name gilt für alle 3 Stufen (Bronze, Silber & Gold) und kann danach nicht mehr geändert werden.`,
      confirmLabel: "Ja, endgültig speichern",
      tone: "default",
      onConfirm: () => {
        setConfirmDialog(null);
        void executeSaveCertificateName(cleanedName);
      },
    });
  }

  async function executeDeleteCertificate() {
    if (!savedCertificate || deletingCert) return;
    const targetTier = savedCertificate.tier ?? selectedCertTier;
    setDeletingCert(true);
    const { nextMap, syncedToCloud } = await removeStoredCertificateForTier(
      user,
      targetTier,
      savedCertificates,
    );
    setDeletingCert(false);
    setSavedCertificates(nextMap);
    const nextHighest = getHighestStoredCertificate(nextMap);
    if (nextHighest) {
      setSelectedCertTier(nextHighest.tier ?? "gold");
    } else {
      setActiveModal("none");
    }
    showToast(
      syncedToCloud
        ? `${certificateTierInfo[targetTier].label}-Zertifikat wurde aus deinem Konto entfernt.`
        : `${certificateTierInfo[targetTier].label}-Zertifikat wurde lokal entfernt.`,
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
                {earnedCertTiers.length > 0 && savedCertificate && (
                  <button
                    aria-label="Gespeicherte BAYRS-Zertifikate öffnen"
                    className="quiz-cert-chip"
                    onClick={() => openCertificateModal()}
                    type="button"
                  >
                    <span aria-hidden="true">🏆</span>
                    <span>
                      {earnedCertTiers.length > 1
                        ? `Meine Zertifikate (${earnedCertTiers.length}/3)`
                        : savedCertificate.nameLocked
                          ? "Mein Zertifikat"
                          : "Zertifikat abholen"}
                    </span>
                  </button>
                )}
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
                {earnedTier && savedCertificates[earnedTier] && (
                  <button
                    className="quiz-next quiz-cert-open"
                    onClick={() => openCertificateModal(earnedTier)}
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
            <div className="quiz-training-copy">
              <strong>Freies Training (ohne Leben)</strong>
              <span>Übe alle 200 Fragen einer Schwierigkeit oder alle 600 gemischt — jederzeit beendbar.</span>
            </div>
            <div className="quiz-training-actions">
              {!savedCertificate && (
                <a className="quiz-intro-cert-link" href="./zertifikat.html">
                  Muster-Zertifikat ↗
                </a>
              )}
              <button
                className="account-button quiz-start"
                onClick={() => setActiveModal("training")}
                type="button"
              >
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
                {mode === "practice"
                  ? `FREIES TRAINING · ${difficultyLabels[difficulty]} · FRAGE ${String(game.questionIndex + 1).padStart(2, "0")} / ${activeCount}`
                  : `${activeTierChallenge ? `${activeTierChallenge.icon} ${activeTierChallenge.label}` : difficultyLabels[difficulty]} · STUFE ${String(game.questionIndex + 1).padStart(2, "0")} / ${activeCount}`}
              </span>
            </div>
            <div className="quiz-focus-right">
              {mode === "knockout" ? (
                <span className="quiz-lives-badge" aria-label={`Noch ${game.livesLeft} von ${game.maxLives} Leben`}>
                  <span className="quiz-lives-hearts" aria-hidden="true">
                    {game.livesLeft > 3
                      ? "❤️❤️❤️+"
                      : `${"❤️".repeat(game.livesLeft)}${"🤍".repeat(Math.max(0, 3 - game.livesLeft))}`}
                  </span>
                  <span className="quiz-lives-count">({game.livesLeft} Leben)</span>
                </span>
              ) : (
                <span className="quiz-practice-score">✓ {game.score} richtig</span>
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
                  ✂️ Streichen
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

      {!isInFocusRound && (
        <p className="quiz-privacy">
          Laufende Quizrunden werden nur lokal in deinem Browser zwischengespeichert (max. 24 Std.), damit dein Fortschritt beim Neuladen erhalten bleibt. Nur bestandene Bronze-, Silber- oder Gold-Zertifikate werden privat in deinem BAYRS-Konto gespeichert.
        </p>
      )}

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
            className={`quiz-modal${activeModal === "certificate" ? " is-certificate" : activeModal === "certificate-name" ? " is-name-gate" : ""}`}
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

            {activeModal === "training" && (
              <div className="quiz-modal-body">
                <span className="quiz-kicker">FREIES TRAINING · OHNE LEBEN</span>
                <h3 id="quiz-modal-title">Schwierigkeit wählen</h3>
                <p>
                  Spiele alle Fragen der gewählten Stufe ohne Leben-Limit und beende jederzeit über „← Beenden“.
                </p>

                <div className="quiz-training-choice-grid" role="group" aria-label="Trainingsschwierigkeit wählen">
                  <button
                    className="quiz-training-choice"
                    onClick={() => startFreeTraining("easy")}
                    type="button"
                  >
                    <strong>Leicht</strong>
                    <span>Alle {questionBank.easy.length} leichten Fragen</span>
                  </button>
                  <button
                    className="quiz-training-choice"
                    onClick={() => startFreeTraining("medium")}
                    type="button"
                  >
                    <strong>Mittel</strong>
                    <span>Alle {questionBank.medium.length} mittleren Fragen</span>
                  </button>
                  <button
                    className="quiz-training-choice"
                    onClick={() => startFreeTraining("hard")}
                    type="button"
                  >
                    <strong>Schwer</strong>
                    <span>Alle {questionBank.hard.length} schweren Fragen</span>
                  </button>
                  <button
                    className="quiz-training-choice is-mixed"
                    onClick={() => startFreeTraining("mixed")}
                    type="button"
                  >
                    <strong>Zufällig (Alle)</strong>
                    <span>Alle {allQuestions.length} Fragen gemischt</span>
                  </button>
                </div>

                <div className="quiz-modal-actions">
                  <button className="quiz-modal-secondary" onClick={() => setActiveModal("none")} type="button">
                    Abbrechen
                  </button>
                </div>
              </div>
            )}

            {activeModal === "help" && (
              <div className="quiz-modal-body">
                <span className="quiz-kicker">SPIELREGELN &amp; BEDIENUNG</span>
                <h3 id="quiz-modal-title">So funktioniert das BAYRS-Quiz</h3>
                <ul className="quiz-help-list">
                  <li><strong>3 Zertifikat-Stufen:</strong> Bronze (25 Fragen · Einfach · 3 Leben), Silber (50 Fragen · Mittel · 5 Leben) und Gold (100 Fragen · Schwer · 8 Leben).</li>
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

            {activeModal === "certificate-name" && savedCertificate && (() => {
              const previewName = certificateName.trim();
              const tierMeta = certificateTierInfo[savedCertificate.tier ?? selectedCertTier];

              return (
                <form className="quiz-modal-body" onSubmit={handleSaveCertificateName}>
                  <span className="quiz-kicker">✦ ZERTIFIKAT FREIGESCHALTET · NAME FESTLEGEN</span>
                  <h3 id="quiz-modal-title">Soll dieser Name am Zertifikat stehen?</h3>
                  <p>
                    Prüfe deinen Namen direkt in der Live-Vorschau. Er gilt dauerhaft für{" "}
                    <strong>alle 3 Zertifikate (Bronze, Silber &amp; Gold)</strong> und kann danach
                    nicht mehr geändert werden.
                  </p>

                  <div className="quiz-cert-name-form">
                    <label className="quiz-difficulty quiz-cert-name-field" htmlFor="quiz-cert-name-first">
                      Vollständiger Name
                      <input
                        autoComplete="name"
                        id="quiz-cert-name-first"
                        maxLength={60}
                        onChange={(event) => setCertificateName(event.currentTarget.value)}
                        placeholder="z. B. Max Mustermann"
                        required
                        type="text"
                        value={certificateName}
                      />
                    </label>

                    <div className="quiz-cert-preview-card" aria-live="polite">
                      <div className="quiz-cert-preview-top">
                        <span className="bayrs-cert-wordmark">
                          bayrs<span>.</span>
                        </span>
                        <span className="quiz-cert-preview-badge">{tierMeta.badge}</span>
                      </div>
                      <span className="quiz-cert-preview-label">VERLIEHEN AN</span>
                      <div className={`quiz-cert-preview-name${previewName ? "" : " is-empty"}`}>
                        {previewName || "Dein Name"}
                      </div>
                    </div>
                  </div>

                  <div className="quiz-modal-actions">
                    <button
                      className="quiz-modal-secondary"
                      onClick={() => setActiveModal("none")}
                      type="button"
                    >
                      Abbrechen
                    </button>
                    <button
                      className="quiz-next"
                      disabled={!previewName || savingCertName}
                      type="submit"
                    >
                      {savingCertName ? "Wird signiert …" : "Ja, Namen festlegen"}
                    </button>
                  </div>
                </form>
              );
            })()}

            {activeModal === "certificate" && savedCertificate?.nameLocked && (
              <div className="quiz-modal-body">
                {earnedCertTiers.length > 1 && (
                  <div className="quiz-cert-tabs" role="tablist" aria-label="Erreichte Zertifikate">
                    {earnedCertTiers.map((tier) => {
                      const isActive = (savedCertificate?.tier ?? selectedCertTier) === tier;
                      const icon = tier === "gold" ? "🥇" : tier === "silver" ? "🥈" : "🥉";
                      return (
                        <button
                          aria-selected={isActive}
                          className={`quiz-cert-tab${isActive ? " is-active" : ""}`}
                          key={tier}
                          onClick={() => setSelectedCertTier(tier)}
                          role="tab"
                          type="button"
                        >
                          <span aria-hidden="true">{icon}</span>
                          <span>{certificateTierInfo[tier].label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="quiz-cert-controls">
                  <div className="quiz-cert-locked" role="status">
                    <span aria-hidden="true">🔒</span>
                    <span>
                      Name endgültig festgelegt: <strong>{savedCertificate.recipientName}</strong>
                    </span>
                  </div>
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
