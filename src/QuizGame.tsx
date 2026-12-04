import { useState } from "react";

type QuizDifficulty = "easy" | "medium" | "hard";
type QuizStatus = "ready" | "playing" | "answered" | "lost" | "won";

interface QuizQuestion {
  category: string;
  prompt: string;
  answers: [string, string, string];
  correctAnswer: number;
}

interface QuizState {
  questions: QuizQuestion[];
  questionIndex: number;
  selectedAnswer: number | null;
  score: number;
  status: QuizStatus;
}

const quizQuestionCount = 10;

const difficultyLabels: Record<QuizDifficulty, string> = {
  easy: "Einfach",
  medium: "Mittel",
  hard: "Schwer",
};

const questionBank: Record<QuizDifficulty, QuizQuestion[]> = {
  easy: [
    { category: "Kultur", prompt: "In welchem heutigen Land wurde Wolfgang Amadeus Mozart geboren?", answers: ["Österreich", "Deutschland", "Schweiz"], correctAnswer: 0 },
    { category: "Geografie", prompt: "Auf welchem Kontinent liegt der größte Teil Ägyptens?", answers: ["Asien", "Afrika", "Europa"], correctAnswer: 1 },
    { category: "Geografie", prompt: "Was ist die Hauptstadt von Italien?", answers: ["Rom", "Mailand", "Neapel"], correctAnswer: 0 },
    { category: "Allgemeinwissen", prompt: "Wie viele Minuten hat eine Stunde?", answers: ["30", "60", "90"], correctAnswer: 1 },
    { category: "Naturwissenschaft", prompt: "Welche chemische Formel hat Wasser?", answers: ["CO₂", "H₂O", "O₂"], correctAnswer: 1 },
    { category: "Naturwissenschaft", prompt: "Welcher Planet wird der Rote Planet genannt?", answers: ["Venus", "Mars", "Jupiter"], correctAnswer: 1 },
    { category: "Technik", prompt: "Welches Gerät zeigt Inhalte eines Computers an?", answers: ["Monitor", "Tastatur", "Mikrofon"], correctAnswer: 0 },
    { category: "Internet", prompt: "Wofür steht die Abkürzung WWW?", answers: ["World Wide Web", "Wide World Web", "Web World Window"], correctAnswer: 0 },
    { category: "Technik", prompt: "Welche Einheit wird häufig für die Größe einer Datei verwendet?", answers: ["Byte", "Volt", "Meter"], correctAnswer: 0 },
    { category: "Natur", prompt: "Welches dieser Tiere ist ein Säugetier?", answers: ["Delfin", "Krokodil", "Forelle"], correctAnswer: 0 },
    { category: "Mathematik", prompt: "Wie viel ist 5 × 6?", answers: ["25", "30", "35"], correctAnswer: 1 },
    { category: "Geografie", prompt: "Welcher Ozean ist der größte?", answers: ["Atlantik", "Indischer Ozean", "Pazifik"], correctAnswer: 2 },
    { category: "Allgemeinwissen", prompt: "Wie viele Tage hat eine Woche?", answers: ["5", "7", "9"], correctAnswer: 1 },
    { category: "Geografie", prompt: "Welche Währung wird in Japan verwendet?", answers: ["Yen", "Won", "Yuan"], correctAnswer: 0 },
    { category: "Geografie", prompt: "Welche Sprache wird hauptsächlich in Brasilien gesprochen?", answers: ["Spanisch", "Portugiesisch", "Französisch"], correctAnswer: 1 },
    { category: "Natur", prompt: "Wie viele Beine hat eine Spinne?", answers: ["6", "8", "10"], correctAnswer: 1 },
    { category: "Naturwissenschaft", prompt: "Welcher Stern steht im Zentrum unseres Sonnensystems?", answers: ["Mond", "Sonne", "Polaris"], correctAnswer: 1 },
    { category: "Naturwissenschaft", prompt: "Bei wie viel Grad Celsius gefriert Wasser ungefähr?", answers: ["0 °C", "10 °C", "100 °C"], correctAnswer: 0 },
    { category: "Mathematik", prompt: "Wie viele Meter hat ein Kilometer?", answers: ["100", "1.000", "10.000"], correctAnswer: 1 },
    { category: "Natur", prompt: "Welche süße Speise stellen Bienen aus Nektar her?", answers: ["Honig", "Sirup", "Karamell"], correctAnswer: 0 },
    { category: "Geografie", prompt: "Was ist die Hauptstadt von Frankreich?", answers: ["Lyon", "Paris", "Marseille"], correctAnswer: 1 },
    { category: "Allgemeinwissen", prompt: "Welche Farbe entsteht beim Mischen von blauer und gelber Farbe?", answers: ["Grün", "Orange", "Violett"], correctAnswer: 0 },
    { category: "Naturwissenschaft", prompt: "Welches Organ nutzt der Mensch hauptsächlich zum Atmen?", answers: ["Herz", "Lunge", "Magen"], correctAnswer: 1 },
    { category: "Natur", prompt: "Wie nennt man ein Jungtier eines Hundes?", answers: ["Fohlen", "Welpe", "Kalb"], correctAnswer: 1 },
  ],
  medium: [
    { category: "Technik", prompt: "Wofür steht CPU?", answers: ["Central Processing Unit", "Computer Personal Unit", "Core Program Utility"], correctAnswer: 0 },
    { category: "IT", prompt: "Wofür wird Git hauptsächlich verwendet?", answers: ["Versionsverwaltung", "Bildbearbeitung", "E-Mail-Versand"], correctAnswer: 0 },
    { category: "Internet", prompt: "Welche Sprache beschreibt die Grundstruktur einer Webseite?", answers: ["HTML", "MP3", "PNG"], correctAnswer: 0 },
    { category: "IT", prompt: "Wofür steht IP in der Bezeichnung IP-Adresse?", answers: ["Internet Protocol", "Internal Program", "Input Process"], correctAnswer: 0 },
    { category: "Geografie", prompt: "In welchem Land steht der Schiefe Turm von Pisa?", answers: ["Spanien", "Italien", "Griechenland"], correctAnswer: 1 },
    { category: "Naturwissenschaft", prompt: "Welches Organ pumpt Blut durch den menschlichen Körper?", answers: ["Lunge", "Herz", "Leber"], correctAnswer: 1 },
    { category: "Geografie", prompt: "Wie heißt der natürliche Satellit der Erde?", answers: ["Phobos", "Mond", "Europa"], correctAnswer: 1 },
    { category: "Naturwissenschaft", prompt: "Welches Gas nehmen Pflanzen bei der Photosynthese auf?", answers: ["Sauerstoff", "Kohlendioxid", "Wasserstoff"], correctAnswer: 1 },
    { category: "Mathematik", prompt: "Wie viele Seiten hat ein regelmäßiges Achteck?", answers: ["6", "8", "10"], correctAnswer: 1 },
    { category: "Geografie", prompt: "Welche Stadt ist die Hauptstadt Japans?", answers: ["Kyoto", "Osaka", "Tokio"], correctAnswer: 2 },
    { category: "Geografie", prompt: "Wie heißt die größte heiße Wüste der Erde?", answers: ["Gobi", "Sahara", "Kalahari"], correctAnswer: 1 },
    { category: "Technik", prompt: "Wofür steht die Abkürzung USB?", answers: ["Universal Serial Bus", "United System Board", "User Storage Base"], correctAnswer: 0 },
    { category: "IT", prompt: "Welcher Port wird üblicherweise für HTTPS verwendet?", answers: ["80", "443", "22"], correctAnswer: 1 },
    { category: "IT", prompt: "Auf welcher Zahlenbasis arbeitet das Binärsystem?", answers: ["2", "8", "10"], correctAnswer: 0 },
    { category: "Geografie", prompt: "Was ist die Hauptstadt von Kanada?", answers: ["Toronto", "Ottawa", "Vancouver"], correctAnswer: 1 },
    { category: "Naturwissenschaft", prompt: "Welches chemische Element hat das Symbol O?", answers: ["Gold", "Sauerstoff", "Osmium"], correctAnswer: 1 },
    { category: "Technik", prompt: "Welche Speichertechnik wird in SSDs verwendet?", answers: ["Flash-Speicher", "Magnetband", "Lochkarten"], correctAnswer: 0 },
    { category: "Naturwissenschaft", prompt: "In welcher Einheit wird elektrische Stromstärke gemessen?", answers: ["Volt", "Ampere", "Watt"], correctAnswer: 1 },
    { category: "IT", prompt: "Welche Sprache läuft standardmäßig in modernen Webbrowsern?", answers: ["JavaScript", "SQL", "C"], correctAnswer: 0 },
    { category: "Geografie", prompt: "Wie heißt die Währung der Schweiz?", answers: ["Euro", "Schweizer Franken", "Dänische Krone"], correctAnswer: 1 },
    { category: "Naturwissenschaft", prompt: "In welcher Einheit wird elektrische Leistung gemessen?", answers: ["Watt", "Ohm", "Volt"], correctAnswer: 0 },
    { category: "Naturwissenschaft", prompt: "Wie lange dauert eine Drehung der Erde um die eigene Achse ungefähr?", answers: ["12 Stunden", "24 Stunden", "48 Stunden"], correctAnswer: 1 },
    { category: "IT", prompt: "Welcher Dezimalzahl entspricht die Binärzahl 10?", answers: ["1", "2", "3"], correctAnswer: 1 },
    { category: "IT", prompt: "Was beschreibt ein Algorithmus?", answers: ["Eine schrittweise Anleitung zur Lösung eines Problems", "Eine Art Bildschirm", "Einen Speicherchip"], correctAnswer: 0 },
  ],
  hard: [
    { category: "IT", prompt: "Welche Aufgabe hat DNS hauptsächlich?", answers: ["Domainnamen in IP-Adressen auflösen", "Dateien komprimieren", "Passwörter verschlüsseln"], correctAnswer: 0 },
    { category: "IT", prompt: "Wie lang ist eine IPv4-Adresse?", answers: ["16 Bit", "32 Bit", "128 Bit"], correctAnswer: 1 },
    { category: "IT", prompt: "Wofür steht SQL?", answers: ["Structured Query Language", "System Quality Link", "Sequential Question Logic"], correctAnswer: 0 },
    { category: "Internet", prompt: "Was bedeutet der HTTP-Statuscode 404?", answers: ["Zugriff erlaubt", "Seite nicht gefunden", "Server wird aktualisiert"], correctAnswer: 1 },
    { category: "IT", prompt: "Welche OSI-Schicht ist für Routing zuständig?", answers: ["Sicherungsschicht", "Vermittlungsschicht", "Anwendungsschicht"], correctAnswer: 1 },
    { category: "Naturwissenschaft", prompt: "Wie schnell ist Licht im Vakuum ungefähr?", answers: ["300.000 km pro Sekunde", "30.000 km pro Sekunde", "3.000 km pro Sekunde"], correctAnswer: 0 },
    { category: "Kultur", prompt: "Wer komponierte die Oper „Die Zauberflöte“?", answers: ["Ludwig van Beethoven", "Wolfgang Amadeus Mozart", "Joseph Haydn"], correctAnswer: 1 },
    { category: "Geschichte", prompt: "Mit welcher frühen Kultur wird die Keilschrift besonders verbunden?", answers: ["Sumerer", "Wikinger", "Inka"], correctAnswer: 0 },
    { category: "Naturwissenschaft", prompt: "Wie heißt der größte Mond des Saturns?", answers: ["Europa", "Titan", "Phobos"], correctAnswer: 1 },
    { category: "Geschichte", prompt: "In welchem Jahr begann die Französische Revolution?", answers: ["1789", "1815", "1848"], correctAnswer: 0 },
    { category: "Geografie", prompt: "Wie heißt die Hauptstadt der Mongolei?", answers: ["Astana", "Ulaanbaatar", "Taschkent"], correctAnswer: 1 },
    { category: "IT", prompt: "Welcher Standard kann Zeichen vieler verschiedener Schriftsysteme darstellen?", answers: ["Unicode", "ASCII-7", "Morsecode"], correctAnswer: 0 },
    { category: "IT", prompt: "Welche IPv4-Adresse ist für den lokalen Loopback reserviert?", answers: ["127.0.0.1", "192.168.0.1", "255.255.255.255"], correctAnswer: 0 },
    { category: "IT", prompt: "Wie viele Bits umfasst eine IPv6-Adresse?", answers: ["32", "64", "128"], correctAnswer: 2 },
    { category: "Internet", prompt: "Welche HTTP-Statusnummer steht typischerweise für eine erfolgreiche Anfrage?", answers: ["200", "301", "404"], correctAnswer: 0 },
    { category: "IT", prompt: "Welche Datenstruktur arbeitet nach dem LIFO-Prinzip?", answers: ["Warteschlange", "Stapel (Stack)", "Baum"], correctAnswer: 1 },
    { category: "IT", prompt: "Worauf basiert asymmetrische Verschlüsselung grundsätzlich?", answers: ["Auf einem öffentlichen und einem privaten Schlüssel", "Auf einem einzigen gemeinsamen Schlüssel", "Auf wechselnden IP-Adressen"], correctAnswer: 0 },
    { category: "IT", prompt: "Wie viele Bits hat ein SHA-256-Hash?", answers: ["128", "256", "512"], correctAnswer: 1 },
    { category: "IT", prompt: "Welches Protokoll sichert die Transportverbindung ab, auf der HTTPS aufbaut?", answers: ["FTP", "DNS", "TLS"], correctAnswer: 2 },
    { category: "Naturwissenschaft", prompt: "In welcher Einheit wird die Frequenz gemessen?", answers: ["Hertz", "Joule", "Pascal"], correctAnswer: 0 },
    { category: "Naturwissenschaft", prompt: "Welche chemische Formel hat Ozon?", answers: ["O₂", "O₃", "CO₂"], correctAnswer: 1 },
    { category: "Naturwissenschaft", prompt: "Welcher Planet braucht am kürzesten für einen Umlauf um die Sonne?", answers: ["Merkur", "Venus", "Mars"], correctAnswer: 0 },
    { category: "Naturwissenschaft", prompt: "Wie heißt die Grenze eines Schwarzen Lochs, hinter der Licht nicht entkommen kann?", answers: ["Ereignishorizont", "Photosphäre", "Magnetopause"], correctAnswer: 0 },
    { category: "Geografie", prompt: "Wie heißt die Linie bei 0 Grad geografischer Breite?", answers: ["Wendekreis", "Äquator", "Nullmeridian"], correctAnswer: 1 },
  ],
};

function shuffleItems<T>(items: readonly T[]): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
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
    const swapIndex = Math.floor(Math.random() * (index + 1));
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

function createQuizRound(difficulty: QuizDifficulty): QuizQuestion[] {
  return shuffleItems(questionBank[difficulty])
    .slice(0, quizQuestionCount)
    .map(shuffleAnswers);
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
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("easy");
  const [game, setGame] = useState<QuizState>(createEmptyQuiz);
  const question = game.questions[game.questionIndex];
  const roundIsVisible = game.status === "playing" || game.status === "answered" || game.status === "lost";

  function startQuiz() {
    setGame({
      questions: createQuizRound(difficulty),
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
        <p>Allgemeinwissen aus Geografie, Kultur, Wissenschaft und IT.</p>
      </header>

      <div className="quiz-toolbar">
        <label className="quiz-difficulty" htmlFor="quiz-difficulty">
          Schwierigkeitsgrad
          <select
            disabled={game.status === "playing" || game.status === "answered"}
            id="quiz-difficulty"
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === "easy" || value === "medium" || value === "hard") {
                setDifficulty(value);
                setGame(createEmptyQuiz());
              }
            }}
            value={difficulty}
          >
            <option value="easy">Einfach</option>
            <option value="medium">Mittel</option>
            <option value="hard">Schwer</option>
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
            <h3>Bereit für zehn Fragen?</h3>
            <p>Pro Stufe gibt es drei Antwortmöglichkeiten. Wähle eine Schwierigkeit und starte deine Runde.</p>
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
