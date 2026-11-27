# Michael Bayr — persönliches Portfolio

Eine responsive persönliche Portfolioseite mit React, TypeScript und Vite. Startseite, Über-mich-, Kontakt-, Impressums- und Datenschutzseite sind eigenständige HTML-Seiten.

Die Navigation enthält einen sichtbaren „Startseite“-Einstieg, ein responsives mobiles Menü, einen Skip-Link zum Hauptinhalt und gut erkennbare Tastaturfokusse. Dezente Scroll-Reveals und die schwebende Hero-Karte berücksichtigen reduzierte Bewegung. Favicon und Apple-Touch-Icon stammen aus dem BAYRS-Logo. Die Gestaltung nutzt Systemschriften statt externer Schriftanbieter.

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

## Rechtliches und Datenschutz

Die Website enthält derzeit keine Webanalyse, Werbetracker, eigenen Cookies, externen Schriftarten oder eingebetteten Inhalte. Hosting erfolgt über GitHub Pages; die Datenschutzhinweise verweisen deshalb auf GitHubs Datenschutzinformationen. Die Rechtstexte sind ein technischer Entwurf auf Basis der für diese persönliche Portfolioseite angegebenen Informationen und keine Rechtsberatung oder Garantie rechtlicher Vollständigkeit. Vor öffentlicher Nutzung sollte geprüft werden, ob sich Zweck, Inhalte oder gesetzliche Anforderungen geändert haben.
