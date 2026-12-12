import type { QuizQuestion } from "./quizQuestions";

const curatedExplanations: Record<string, string> = {
  "In welchem heutigen Land wurde Wolfgang Amadeus Mozart geboren?":
    "Mozart wurde am 27. Jänner 1756 in Salzburg geboren, das heute zu Österreich gehört.",
  "Auf welchem Kontinent liegt der größte Teil Ägyptens?":
    "Ägypten liegt im Nordosten Afrikas; nur die Sinai-Halbinsel gehört geografisch zu Asien.",
  "Was ist die Hauptstadt von Italien?":
    "Rom ist seit 1871 die Hauptstadt Italiens und Sitz der italienischen Regierung.",
  "Welche chemische Formel hat Wasser?":
    "Ein Wassermolekül besteht aus zwei Wasserstoffatomen (H) und einem Sauerstoffatom (O).",
  "Welcher Planet wird der Rote Planet genannt?":
    "Eisenoxidstaub auf der Marsoberfläche verleiht dem Planeten seine charakteristische rötliche Farbe.",
  "Wofür steht die Abkürzung WWW?":
    "Tim Berners-Lee entwickelte das World Wide Web Ende der 1980er-Jahre am CERN.",
  "Welches dieser Tiere ist ein Säugetier?":
    "Delfine sind Meeressäuger, atmen Luft durch ein Blasloch und säugen ihre Jungen.",
  "Welcher Ozean ist der größte?":
    "Der Pazifische Ozean bedeckt rund ein Drittel der gesamten Erdoberfläche.",
  "Was ist die Hauptstadt von Österreich?":
    "Wien ist Bundeshauptstadt und gleichzeitig eines der neun österreichischen Bundesländer.",
  "Welcher Fluss fließt durch Wien?":
    "Die Donau fließt auf rund 2.850 Kilometern vom Schwarzwald bis ins Schwarze Meer — auch mitten durch Wien.",
  "Welches Land hat die Form eines Stiefels?":
    "Die italienische Halbinsel ragt markant stiefelförmig ins Mittelmeer.",
  "Welcher HTTP-Statuscode steht standardmäßig für „Nicht gefunden“?":
    "HTTP 404 signalisiert, dass der Server unter der angefragten URL keine Ressource finden konnte.",
  "Wie lautet die klassische Loopback-IPv4-Adresse eines Geräts?":
    "Der Bereich 127.0.0.0/8 ist für den lokalen Rechner reserviert; 127.0.0.1 ist meist als localhost verknüpft.",
  "Welches Protokoll übersetzt Domainnamen in IP-Adressen?":
    "Das Domain Name System (DNS) funktioniert wie das Telefonbuch des Internets.",
  "Welche Abfrage-Sprache wird klassisch für relationale Datenbanken genutzt?":
    "SQL (Structured Query Language) ist der Standard zum Abfragen und Verwalten relationaler Tabellen.",
  "Wie viele Bits bilden ein Byte?":
    "Ein Byte besteht aus 8 Bits und kann damit 256 verschiedene Werte (0 bis 255) darstellen.",
  "Welches Protokoll sichert Webverbindungen mit Transportverschlüsselung?":
    "HTTPS kombiniert HTTP mit TLS-Verschlüsselung, um Daten zwischen Browser und Server zu schützen.",
  "Welcher Port wird standardmäßig für HTTPS verwendet?":
    "Verschlüsselter HTTPS-Verkehr läuft standardmäßig über TCP-Port 443 (unverschlüsseltes HTTP über Port 80).",
  "Wer formulierte die drei Gesetze der Planetenbewegung?":
    "Johannes Kepler beschrieb Anfang des 17. Jahrhunderts die elliptischen Bahnen der Planeten.",
  "Welches chemische Element hat das Symbol „Au“?":
    "„Au“ leitet sich vom lateinischen Wort „aurum“ für Gold ab.",
  "Welches Element hat die Ordnungszahl 1 im Periodensystem?":
    "Wasserstoff (H) besitzt genau ein Proton im Atomkern und steht deshalb ganz am Anfang des Periodensystems.",
  "Wie lautet der mathematische Näherungswert der Kreiszahl Pi auf zwei Nachkommastellen?":
    "Pi beschreibt das Verhältnis von Kreisumfang zu Durchmesser und beginnt mit 3,14159…",
  "Welcher Wiener Walzerkomponist schrieb „An der schönen blauen Donau“?":
    "Johann Strauss (Sohn) komponierte den berühmten Walzer 1867; er gilt heute als heimliche Hymne Wiens.",
  "Welcher Berg ist der höchste Berg Österreichs?":
    "Der Großglockner in den Hohen Tauern erreicht eine Höhe von 3.798 Metern.",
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
