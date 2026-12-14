---
description: Verbindliche Leitplanken für Recht, Datenschutz, Nutzungsbedingungen, Sicherheit, Kosten und Pflicht-Tests vor dem Push im Projekt bayrs.eu.
---

# BAYRS — Verbindliche Projekt-Leitplanken

## 1. Nutzungsbedingungen, Datenschutz & Impressum immer mitprüfen
- Bei **jeder** Änderung an Funktionen, Seiten, Formularen, Auth-Flows, Zertifikaten, Exporten, Caching/Speicher oder externen Diensten müssen **Nutzungsbedingungen** (`TermsPage`), **Datenschutzerklärung** (`PrivacyPage`) und **Impressum** (`ImprintPage`) in `src/App.tsx` geprüft werden.
- Wenn sich Funktionsumfang, Datenfluss, Speicherorte oder Drittanbieter ändern, müssen die betroffenen Rechtstexte **im selben Schritt** auf den tatsächlichen technischen Stand aktualisiert werden (inkl. aktualisiertem „Stand“-Datum).
- Rechtstexte dürfen niemals Funktionen oder Schutzmechanismen behaupten, die nicht tatsächlich implementiert sind (z. B. kein Tracker, keine Analytics, keine Cookies, solange nicht aktiv).
- Keine Rechtsberatung und keine Garantie, dass etwas „vollständig rechtssicher“ oder „nicht klagbar“ sei; keine Behauptung von „100 % unhackbar“ oder absoluter Anonymität.

## 2. Strenge Null-Kosten-Regel
- Alle Lösungen müssen **kostenlos** bleiben.
- Keine kostenpflichtigen Dienste, Abos, Billing-Upgrades oder Zahlungen einrichten oder empfehlen, ohne dass der Nutzer vorab ausdrücklich zugestimmt hat.
- Free-Plan-Limits (z. B. Supabase Free Plan, GitHub Pages) bei neuen Features immer vorab mitdenken und transparent benennen.

## 3. Sicherheit & Datenschutz-Hygiene
- **So hackingsicher wie möglich bauen (Security by Design):** Jedes neue Feature muss konsequent gegen gängige Angriffe abgesichert werden (strenge CSP, Referrer-Policy, strikte Eingabe- & URL-Validierung, kein `dangerouslySetInnerHTML`/`eval`, strikte CORS-Allowlists, serverseitige JWT-/Session-Prüfung, OAuth mit PKCE, kryptografische Signaturen statt vertrauenswürdiger Client-Parameter) — dabei aber nach außen ehrlich bleiben und niemals „100 % unhackbar“ versprechen.
- Niemals Private Keys, OAuth-Secrets, SMTP-Passwörter, Service-Role-Keys oder `.env.local`-Werte in Git, Chats oder `VITE_`-Variablen speichern.
- Lokale Übergabedateien (`BAYRS_HANDOFF_*.md`) niemals ins öffentliche Repository committen oder pushen.
- Geteilte Zertifikat-Links auf `zertifikat.html` bleiben `noindex, nofollow` + `no-referrer`; unsignierte oder manipulierte Links dürfen niemals als „verifiziert“ dargestellt werden.

## 4. Pflicht-Tests vor jedem Commit & Push (keine ungetesteten Bugs pushen)
- Niemals blind oder ungetestet committen oder pushen; jede Änderung an Logik, Daten, UI oder Konfiguration muss vor dem Push nachvollziehbar getestet werden.
- Bei jeder Änderung an Spiellogik, Zustandsübergängen, Berechnungen, Datenpools (z. B. Quiz-Fragen/Erklärungen, Stufen/Leben/Joker) oder Zertifikats-Signatur/-Prüfung müssen gezielte automatisierte Tests bzw. Prüfskripte alle relevanten Randfälle und Invarianten (z. B. Synchronität von Stufe, Leben und Punktestand sowie vollständige Datenabdeckung) verifizieren.
- Vor jedem Push müssen `npm run build` (`tsc -b && vite build`) sowie `git diff --check` ohne Fehler durchlaufen.
- Vor jedem Push muss **Responsive Design auf jeder möglichen Bildschirmgröße** aktiv geprüft werden (Mobile `360–390px`, Tablet `768px`, Laptop `1280px`, Desktop `1440px`, Ultrawide `1920px+`): einheitliche Spaltenbreiten, saubere Zentrierung ohne tote Flächen, kein abgeschnittener Text und kein horizontaler Überlauf (`scrollWidth <= innerWidth`), sowie funktionierende Zustands- und Fokusflüsse. Für diesen Check primär `npm run test:responsive -- <betroffene-seiten>` (bzw. `--changed`) nutzen, damit nur geänderte Seiten schnell und ohne unnötigen Token-Aufwand geprüft werden; den interaktiven Browser-Subagenten nur bei Bedarf für gezielte visuelle Kontrolle heranziehen.
- Rechtstexte (`TermsPage`, `PrivacyPage`, `ImprintPage`) sowie asynchron nachgeladene Seitenbereiche (`AuthPage`, `QuizPage`, `CertificatePage`) dürfen niemals hinter `data-reveal` / `opacity: 0` versteckt werden (und `IntersectionObserver` muss `threshold: 0` verwenden, damit lange Seiten auf kleinen Mobile-Displays niemals unsichtbar bleiben).
