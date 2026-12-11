# Michael Bayr — persönliches Portfolio

Eine responsive persönliche Portfolioseite mit React, TypeScript und Vite. Startseite, Über-mich-, Kontakt-, Impressums- und Datenschutzseite sind eigenständige HTML-Seiten.

Die Navigation enthält einen sichtbaren „Startseite“-Einstieg, ein responsives mobiles Menü, einen Skip-Link zum Hauptinhalt und gut erkennbare Tastaturfokusse. Dezente Scroll-Reveals und die schwebende Hero-Karte berücksichtigen reduzierte Bewegung. Das BAYRS-Logo erscheint auf der Startseite im Kontaktbereich; Favicon und Apple-Touch-Icon verwenden dasselbe Logo. Die Gestaltung nutzt Systemschriften statt externer Schriftanbieter.

## Lokal starten

```sh
npm ci
npm run dev
```

Produktionsbuild erstellen und lokal ansehen:

```sh
npm run build
npm run preview
```

## GitHub Pages Deployment

Der Workflow unter `.github/workflows/deploy.yml` baut und veröffentlicht die Seite bei jedem Push auf `main` sowie manuell über **Actions → Deploy to GitHub Pages → Run workflow**.

Im GitHub-Repository muss unter **Settings → Pages → Build and deployment** als Quelle **GitHub Actions** ausgewählt sein. Die Vite-Basis ist relativ gesetzt, damit die Seite sowohl unter einer Repository-URL als auch auf einer eigenen Domain funktioniert.

## Auffindbarkeit

`public/robots.txt` und `public/sitemap.xml` werden beim Build mit veröffentlicht. Für die Indexierung kann die Domain `bayrs.eu` zusätzlich in der [Google Search Console](https://search.google.com/search-console/) bestätigt und dort die Sitemap `https://bayrs.eu/sitemap.xml` eingereicht werden. Das ist unabhängig von Google Analytics und fügt dieser Website kein Besuchertracking hinzu.

Zur Bestätigung in der Search Console eine **Domain-Property** `bayrs.eu` anlegen, den dort angezeigten TXT-Wert beim DNS-Anbieter als TXT-Eintrag für `@` hinzufügen (bestehende TXT-Einträge nicht ersetzen), anschließend verifizieren und unter **Sitemaps** `https://bayrs.eu/sitemap.xml` einreichen. Danach kann die URL-Prüfung für `https://bayrs.eu/` und `https://bayrs.eu/about.html` verwendet werden, um eine Indexierung anzufordern.

## Sicherheitsvorgaben für künftige Kontofunktionen

Der Projekteigentümer entscheidet über Funktionen und darf die Datenstruktur im rechtlichen Rahmen ändern. Diese Berechtigung bedeutet nicht, dass er Nutzerpasswörter lesen oder entschlüsseln können soll:

- Die Konto-Seite ist auf OAuth über Google und/oder GitHub ausgelegt. Bei OAuth wird das Anbieter-Passwort nicht an BAYRS übermittelt; Nutzer verwalten Zugang und Wiederherstellung beim jeweiligen Anbieter. Supabase erhält je nach Anbieterfreigabe eine Anbieterkennung, E-Mail-Adresse, Profilangaben und Sitzungsmetadaten. Falls E-Mail/Passwort-Auth später aktiviert wird, verarbeitet Supabase Auth Passwörter; die Website erstellt keine eigenen Passwortkopien oder Hashes.
- Privilegierte Server-/Service-Schlüssel gehören niemals in den Browser oder in öffentliche Repository-Dateien.
- Persönliche Tracker-Inhalte sollen vor dem Upload clientseitig verschlüsselt werden. Der Datenbankbetreiber kann damit höchstens verschlüsselte Inhalte und notwendige Metadaten sehen; ein verlorener persönlicher Schlüssel kann Daten unwiederbringlich machen.
- Statistiken für den Betreiber sollen nur als ausreichend aggregierte Gruppenwerte vorgesehen werden, nicht als individuelle Nutzerverläufe.

Die Konto-Seite bietet keine E-Mail-/Passwortformulare mehr. Google wird angezeigt, sofern die Supabase-Konfiguration vorhanden ist und `VITE_GOOGLE_AUTH_ENABLED` nicht explizit auf `false` gesetzt wurde. GitHub wird nur angezeigt, wenn der Provider in Supabase eingerichtet und `VITE_GITHUB_AUTH_ENABLED=true` gesetzt ist. Die Anmeldung speichert noch keine Tracker-Daten. Clientseitige Tracker-Verschlüsselung, Datenbanktabellen, RLS-Regeln und die dafür nötigen rechtlichen Informationen sind noch nicht umgesetzt; Gesundheitsdaten dürfen erst nach deren Implementierung und Prüfung verarbeitet werden.

### Anmeldung lokal und in GitHub Pages konfigurieren

Für lokale Entwicklung `.env.local` im Repository-Stamm anlegen und die Supabase-Projekt-URL sowie den **Publishable Key** (oder alten `anon`-Key) eintragen. Google ist standardmäßig aktiv, sofern `VITE_GOOGLE_AUTH_ENABLED` nicht explizit auf `false` gesetzt wird. GitHub kann mit `VITE_GITHUB_AUTH_ENABLED=true` aktiviert werden, aber erst nachdem der Provider in Supabase eingerichtet und getestet wurde. `.env.local` wird ignoriert und darf nicht eingecheckt werden. Der `service_role`- oder `sb_secret`-Key darf niemals im Browser, in `VITE_`-Variablen oder in GitHub Actions Variablen abgelegt werden.

Für das Pages-Build `VITE_SUPABASE_URL` und `VITE_SUPABASE_PUBLISHABLE_KEY` als Repository-Variablen unter **Settings → Secrets and variables → Actions → Variables** anlegen. Google ist im Build standardmäßig sichtbar, wenn Supabase konfiguriert ist; optional kann `VITE_GOOGLE_AUTH_ENABLED=false` es ausblenden. GitHub benötigt `VITE_GITHUB_AUTH_ENABLED=true`, nachdem der Provider eingerichtet und getestet wurde. Diese `VITE_`-Werte werden in den statischen Browser-Build eingebettet und sind deshalb keine Geheimnisse. Ohne die beiden Supabase-Werte bleibt die Konto-Seite deaktiviert.

In Supabase Auth ist die Site URL `https://bayrs.eu` konfiguriert. Als erlaubte Redirect-URLs sind `https://bayrs.eu/konto.html`, `https://www.bayrs.eu/konto.html`, `http://localhost:5173/konto.html` und `http://127.0.0.1:5173/konto.html` eingetragen. Google-Anmeldung erfordert zusätzlich einen separat eingerichteten Google-Provider mit OAuth-Zugangsdaten; die GitHub-Verknüpfung des Supabase-Projekts aktiviert sie nicht.

Für Google Auth Platform/Branding nach dem Deployment die öffentlichen URLs eintragen: Homepage `https://bayrs.eu/`, Datenschutzerklärung `https://bayrs.eu/datenschutz.html` und Nutzungsbedingungen `https://bayrs.eu/nutzungsbedingungen.html`. Als autorisierte eigene Domain `bayrs.eu` verwenden und zuvor die Domaininhaberschaft in der Google Search Console bestätigen. Der Tracker ist weiterhin nicht verfügbar. Nach der Anmeldung gibt es ein Allgemeinwissen-Quiz mit den Modi „Zufällig (Alle)“, „Einfach“, „Mittel“ und „Schwer“, 100 Fragen je Schwierigkeitsgrad (300 insgesamt), zehn Stufen pro Runde und jeweils drei Antwortmöglichkeiten. Fragen aus Geografie, Kultur, Wissenschaft und IT werden zufällig ohne Wiederholung innerhalb des aktuellen Stapels ausgewählt; Auswahl, Fortschritt und Punktestand bleiben im Arbeitsspeicher und werden nicht gespeichert oder übertragen.

Bei der letzten Dashboard-Prüfung waren E-Mail-/Passwort-Anmeldung und anonyme Anmeldungen in Supabase deaktiviert. Die Website bietet Google- und/oder GitHub-OAuth abhängig von der Supabase-Providerkonfiguration und den Build-Variablen. Die früher konfigurierte Gmail-SMTP-Verbindung wurde mit `535 5.7.8 Username and Password not accepted` abgelehnt; sie wird für die OAuth-Anmeldung nicht benötigt. Für den Pages-Build müssen die GitHub-Actions-Variablen gesetzt sein, sonst bleibt die Konto-Seite deaktiviert.

## Rechtliches und Datenschutz

Bei einer Kontolöschung beendet die Edge Function alle Supabase-Aktualisierungssitzungen. Bereits ausgegebene JWT-Zugriffstoken können bis zu ihrem konfigurierten Ablauf weiterhin gültig sein.

Die Website enthält derzeit keine Webanalyse, Werbetracker oder eigenen Cookies. Das Allgemeinwissen-Quiz wird mit den Fragen als Teil der Website geladen. Schwierigkeit, Antworten, Fragenfortschritt und Punktestand bleiben im Arbeitsspeicher der geöffneten Seite und werden nicht gespeichert oder übertragen. Google-Login verwendet die Supabase-Standard-Scopes `openid`, `email` und `profile`, die Supabase für den integrierten Google-Login benötigt. Der Profil-Scope umfasst grundlegende Google-Profilangaben; es wird kein Zugriff auf Gmail, Drive, Kalender oder andere Google-Daten-APIs angefordert. Login-Daten werden nicht für Werbung oder Analytics verwendet. Die Nutzungsbedingungen werden beim Build unter `/nutzungsbedingungen.html` bereitgestellt. Angemeldete Nutzer können ihr BAYRS-Konto über die Kontoseite löschen. Dafür muss die Supabase Edge Function `delete-account` deployed sein. Die App fordert für jeden verknüpften Google- oder GitHub-Anbieter eine erneute Anmeldung an, prüft die Identität und widerruft jede BAYRS-Freigabe, bevor sie den BAYRS-Auth-Datensatz löscht. Dafür werden OAuth-Tokens kurzzeitig im Session-Speicher des Browsers gehalten und nach Abschluss oder Fehler entfernt. Die Funktion löscht nicht die Google-/GitHub-Konten selbst. Bei einem Fehler wird das BAYRS-Konto nicht gelöscht; eine bereits erfolgreich widerrufene Anbieterfreigabe kann dann erneut bestätigt werden müssen. Der Tracker ist nicht implementiert.

Zum Einrichten der Löschfunktion die Supabase CLI installieren/anmelden und vom Repository aus ausführen:

```sh
supabase link --project-ref <PROJECT_REF>
supabase functions deploy delete-account --project-ref <PROJECT_REF>
```

Unter **Supabase → Edge Functions → Secrets** sind `GITHUB_OAUTH_CLIENT_ID` (Client ID) und `GITHUB_OAUTH_CLIENT_SECRET` (Client Secret) als zwei getrennte Werte zu hinterlegen, wenn GitHub-Login verwendet wird. Dafür die beiden Werte der GitHub OAuth App verwenden, nicht in GitHub Actions, `VITE_`-Variablen oder Repository-Dateien speichern. Supabase stellt der Funktion die serverseitigen `SUPABASE_URL`- und `SUPABASE_SERVICE_ROLE_KEY`-Umgebungsvariablen bereit. Die Funktion ist auf gültige Benutzer-JWTs beschränkt (`verify_jwt = true`) und akzeptiert nur die Website- und lokalen Entwicklungs-Origins. Nutzer müssen während der Kontolöschung jeden verknüpften Google- und GitHub-Anbieter erneut bestätigen. Mehrere Identitäten desselben Anbieters und andere nicht unterstützte OAuth-Anbieter werden abgewiesen.

Die Supabase-Sitzung wird im Browser-Speicher abgelegt, nicht in einem HttpOnly-Cookie. Der kurzlebige OAuth-Rückgabe-Code wird durch PKCE abgesichert, erscheint aber vorübergehend in der Rücksprung-URL, die der GitHub-Pages-Host erhält. Die Konto-Seite verhindert, dass er als Referrer an weitere Ressourcen weitergegeben wird; ob der Host die Rücksprung-Anfrage protokolliert, richtet sich nach dessen Regeln.

Der E-Mail-/Passwort-Provider war bei der letzten Dashboard-Prüfung deaktiviert. Prüfe diese Einstellung im Supabase-Dashboard erneut, falls E-Mail-/Passwort-Auth künftig geändert oder aktiviert wird.

Hosting erfolgt über GitHub Pages; Supabase verarbeitet Authentifizierungsdaten. Die Rechtstexte sind ein technischer Entwurf auf Basis des derzeit bekannten Datenflusses und keine Rechtsberatung oder Garantie rechtlicher Vollständigkeit. Anbieterregion Frankfurt bedeutet nicht automatisch, dass Support, Sicherungen oder alle Unterauftragnehmer ausschließlich im EWR arbeiten. Prüfe vor öffentlicher Nutzung die aktuellen Anbieterbedingungen, Auftragsverarbeitungs- und Drittlandtransferinformationen sowie die tatsächliche Dashboard-Konfiguration.

Google Analytics ist nicht installiert. Falls Analytics später hinzukommt, muss die konkrete Einwilligungs- und Speicherarchitektur vor Aktivierung umgesetzt und geprüft werden; der Analytics-Code darf vor einer erforderlichen Einwilligung nicht geladen werden.
