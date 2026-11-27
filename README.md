# BAYRS — React-Demo

Eine responsive Demoseite mit React, TypeScript und Vite.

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
