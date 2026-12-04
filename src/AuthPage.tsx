import { useEffect, useRef, useState } from "react";
import { FunctionsHttpError, type Provider, type Session } from "@supabase/supabase-js";
import { githubAuthEnabled, googleAuthEnabled, supabase, supabaseConfigMissing } from "./supabase";

const accountUrl = () => new URL("./konto.html", window.location.href).toString();
const deletionFlowKey = "bayrs-account-deletion";
const deletionProviders = ["google", "github"] as const;

type DeletionProvider = typeof deletionProviders[number];

interface AccountDeletionFlow {
  userId: string;
  providers: DeletionProvider[];
  tokens: Partial<Record<DeletionProvider, string>>;
  pendingProvider: DeletionProvider | null;
  startedAt: number;
}

function isDeletionProvider(value: unknown): value is DeletionProvider {
  return value === "google" || value === "github";
}

function parseDeletionFlow(raw: string): AccountDeletionFlow | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (
    typeof record.userId !== "string" ||
    !Array.isArray(record.providers) ||
    record.providers.length === 0 ||
    !record.providers.every(isDeletionProvider) ||
    new Set(record.providers).size !== record.providers.length ||
    typeof record.tokens !== "object" ||
    record.tokens === null ||
    (record.pendingProvider !== null && !isDeletionProvider(record.pendingProvider)) ||
    typeof record.startedAt !== "number"
  ) {
    return null;
  }
  const tokens = record.tokens as Record<string, unknown>;
  if (deletionProviders.some((provider) => tokens[provider] !== undefined && typeof tokens[provider] !== "string")) {
    return null;
  }
  return {
    userId: record.userId,
    providers: record.providers,
    tokens: tokens as Partial<Record<DeletionProvider, string>>,
    pendingProvider: record.pendingProvider,
    startedAt: record.startedAt,
  };
}

const boostPrompts = [
  "Vereinfache heute einen kleinen Ablauf.",
  "Skizziere eine Idee in drei Kästchen.",
  "Schreib den nächsten Projektschritt in genau einem Satz.",
  "Baue einen winzigen Prototyp statt lange zu planen.",
  "Finde eine Sache, die du heute weglassen kannst.",
  "Mach aus einer nervigen Kleinigkeit einen besseren Ablauf.",
];

const focusDurations = [5, 15, 25] as const;

function formatFocusTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function BayrsBoost() {
  const [duration, setDuration] = useState<number>(15);
  const [secondsRemaining, setSecondsRemaining] = useState(15 * 60);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [promptIndex, setPromptIndex] = useState(0);
  const progress = Math.round(((duration * 60 - secondsRemaining) / (duration * 60)) * 100);

  useEffect(() => {
    if (!running) return;
    if (secondsRemaining === 0) {
      setRunning(false);
      setCompleted(true);
      return;
    }

    const timerId = window.setTimeout(() => {
      setSecondsRemaining((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearTimeout(timerId);
  }, [running, secondsRemaining]);

  function chooseDuration(minutes: number) {
    setRunning(false);
    setCompleted(false);
    setDuration(minutes);
    setSecondsRemaining(minutes * 60);
  }

  function showAnotherPrompt() {
    const nextIndex = Math.floor(Math.random() * boostPrompts.length);
    setPromptIndex((current) => nextIndex === current
      ? (nextIndex + 1) % boostPrompts.length
      : nextIndex);
  }

  return (
    <section className="boost-card" aria-labelledby="boost-title">
      <div className="boost-copy">
        <span className="boost-kicker">DEIN MITGLIEDER-EXTRA <span aria-hidden="true">✦</span></span>
        <h2 id="boost-title">BAYRS <span>Boost</span></h2>
        <p className="boost-description">
          Ein kleiner Fokus-Sprint und ein frischer Ideenimpuls — für den nächsten Schritt,
          nicht den perfekten Plan.
        </p>
        <div className="boost-prompt">
          <div className="boost-prompt-meta">
            <span>IDEENIMPULS</span>
            <span>{String(promptIndex + 1).padStart(2, "0")} / {String(boostPrompts.length).padStart(2, "0")}</span>
          </div>
          <p>{boostPrompts[promptIndex]}</p>
          <button className="boost-refresh" type="button" onClick={showAnotherPrompt}>
            Neuer Impuls <span aria-hidden="true">↗</span>
          </button>
        </div>
      </div>

      <div className="boost-timer">
        <div className="boost-timer-heading">
          <span>FOKUS-SPRINT</span>
          <span className={running ? "boost-state is-running" : "boost-state"}>
            {running ? "LÄUFT" : "BEREIT"}
          </span>
        </div>
        <div className="boost-clock" aria-label={`${formatFocusTime(secondsRemaining)} verbleibend`}>
          {formatFocusTime(secondsRemaining)}
        </div>
        <div
          className="boost-progress"
          role="progressbar"
          aria-label="Fortschritt des Fokus-Sprints"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
        <div className="boost-presets" role="group" aria-label="Dauer des Fokus-Sprints">
          {focusDurations.map((minutes) => (
            <button
              aria-pressed={duration === minutes}
              key={minutes}
              onClick={() => chooseDuration(minutes)}
              type="button"
            >
              {minutes} min
            </button>
          ))}
        </div>
        <div className="boost-controls">
          <button
            className="account-button boost-start"
            disabled={secondsRemaining === 0}
            onClick={() => setRunning((current) => !current)}
            type="button"
          >
            {running ? "Pause" : "Sprint starten"}
          </button>
          <button
            className="boost-reset"
            onClick={() => {
              setRunning(false);
              setCompleted(false);
              setSecondsRemaining(duration * 60);
            }}
            type="button"
          >
            Zurücksetzen
          </button>
        </div>
        <p className="boost-status" role="status">
          {completed
            ? "Sprint geschafft — stark gemacht!"
            : running
              ? "Eine Sache. Ein Schritt. Du schaffst das."
              : "Der Timer läuft nur hier im Browser."}
        </p>
      </div>

      <p className="boost-privacy">
        Keine Fokusdaten werden gespeichert oder an BAYRS übertragen.
      </p>
    </section>
  );
}

export default function AuthPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [accountDeleted, setAccountDeleted] = useState(false);
  const deletionProcessing = useRef(false);

  async function beginProviderAuthorization(flow: AccountDeletionFlow, provider: DeletionProvider) {
    if (!supabase) throw new Error("Supabase ist nicht konfiguriert.");
    const pendingFlow = { ...flow, pendingProvider: provider };
    window.sessionStorage.setItem(deletionFlowKey, JSON.stringify(pendingFlow));
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: accountUrl(),
        ...(provider === "google" ? { scopes: "openid email profile" } : {}),
      },
    });
    if (oauthError) throw oauthError;
  }

  async function readFunctionError(error: Error): Promise<string> {
    if (!(error instanceof FunctionsHttpError)) return error.message;
    try {
      const responseBody: unknown = await error.context.json();
      if (
        typeof responseBody === "object" &&
        responseBody !== null &&
        "error" in responseBody &&
        typeof responseBody.error === "string"
      ) {
        return responseBody.error;
      }
    } catch {
      return "Die Löschfunktion hat eine ungültige Fehlerantwort geliefert.";
    }
    return error.message;
  }

  async function continueAccountDeletion(currentSession: Session) {
    let rawFlow: string | null;
    try {
      rawFlow = window.sessionStorage.getItem(deletionFlowKey);
    } catch {
      setError("Der Löschvorgang konnte im Browser nicht sicher fortgesetzt werden.");
      return;
    }
    if (!rawFlow) return;

    const flow = parseDeletionFlow(rawFlow);
    if (!flow) {
      window.sessionStorage.removeItem(deletionFlowKey);
      setError("Der gespeicherte Löschvorgang ist ungültig. Bitte starte ihn erneut.");
      return;
    }
    if (Date.now() - flow.startedAt > 10 * 60 * 1000) {
      window.sessionStorage.removeItem(deletionFlowKey);
      setError("Der Löschvorgang ist abgelaufen. Bitte starte ihn erneut.");
      return;
    }
    if (currentSession.user.id !== flow.userId) {
      window.sessionStorage.removeItem(deletionFlowKey);
      setError("Die Anbieter-Anmeldung gehört nicht zum selben BAYRS-Konto. Es wurde nichts gelöscht.");
      return;
    }
    if (!flow.pendingProvider || !currentSession.provider_token) {
      window.sessionStorage.removeItem(deletionFlowKey);
      setError("Die Anbieterbestätigung ist unvollständig. Bitte starte den Löschvorgang erneut.");
      return;
    }

    const tokens = { ...flow.tokens, [flow.pendingProvider]: currentSession.provider_token };
    const nextProvider = flow.providers.find((provider) => !tokens[provider]);
    if (nextProvider) {
      await beginProviderAuthorization({ ...flow, tokens, pendingProvider: nextProvider }, nextProvider);
      return;
    }

    const providerTokens = flow.providers.flatMap((provider) => {
      const providerToken = tokens[provider];
      return providerToken ? [{ provider, providerToken }] : [];
    });
    if (providerTokens.length !== flow.providers.length || !supabase) {
      window.sessionStorage.removeItem(deletionFlowKey);
      setError("Es konnten nicht alle Anbieter bestätigt werden. Das BAYRS-Konto wurde nicht gelöscht.");
      return;
    }

    const { error: deletionError } = await supabase.functions.invoke("delete-account", {
      body: { providerTokens },
    });
    if (deletionError) {
      window.sessionStorage.removeItem(deletionFlowKey);
      setError(`Das BAYRS-Konto konnte nicht vollständig gelöscht werden: ${await readFunctionError(deletionError)}`);
      return;
    }

    window.sessionStorage.removeItem(deletionFlowKey);
    const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
    setNotice(signOutError
      ? "Das BAYRS-Konto und die Anbieterfreigaben wurden gelöscht. Bitte lösche zusätzlich die lokalen Website-Daten in deinem Browser."
      : "Dein BAYRS-Konto und alle Freigaben für BAYRS bei den verknüpften Anbietern wurden gelöscht. Deine Google- und GitHub-Konten sowie deren übrige Daten sind unverändert.");
    setSession(null);
    setAccountDeleted(true);
  }

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    void supabase.auth.getSession()
      .then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) setError("Der Anmeldestatus konnte nicht geladen werden.");
        setSession(data.session);
      })
      .catch(() => {
        if (active) setError("Der Anmeldestatus konnte nicht geladen werden.");
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session || deletionProcessing.current) return;
    let hasDeletionFlow = false;
    try {
      hasDeletionFlow = window.sessionStorage.getItem(deletionFlowKey) !== null;
    } catch {
      setError("Der Löschvorgang konnte im Browser nicht sicher fortgesetzt werden.");
      return;
    }
    if (!hasDeletionFlow) return;

    deletionProcessing.current = true;
    setBusy(true);
    setError("");
    void continueAccountDeletion(session)
      .catch((deletionError: unknown) => {
        window.sessionStorage.removeItem(deletionFlowKey);
        setError(deletionError instanceof Error ? deletionError.message : "Die Kontolöschung ist fehlgeschlagen.");
      })
      .finally(() => {
        deletionProcessing.current = false;
        setBusy(false);
      });
  }, [session]);

  async function signInWith(provider: Provider) {
    if (!supabase) return;
    setBusy(true);
    setError("");
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: accountUrl(),
          ...(provider === "google" ? { scopes: "openid email profile" } : {}),
        },
      });
      if (oauthError) setError(oauthError.message);
    } catch (oauthRequestError) {
      setError(oauthRequestError instanceof Error ? oauthRequestError.message : "Die Anmeldung ist fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
      if (signOutError) setError(signOutError.message);
      else setNotice("Du wurdest abgemeldet.");
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Die Abmeldung ist fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    if (!supabase || !session) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data, error: userError } = await supabase.auth.getUser();
      if (userError || !data.user) {
        setError("Dein BAYRS-Anmeldestatus konnte nicht bestätigt werden. Melde dich erneut an und versuche es noch einmal.");
        return;
      }
      const providers = deletionProviders.filter((provider) =>
        data.user.identities?.some((identity) => identity.provider === provider),
      );
      if (providers.length === 0) {
        setError("Für dieses BAYRS-Konto wurde keine unterstützte Google- oder GitHub-Identität gefunden.");
        return;
      }

      const providerNames = providers.map((provider) => provider === "google" ? "Google" : "GitHub").join(" und ");
      const confirmed = window.confirm(
        `Nur dein BAYRS-Konto und die bei BAYRS gespeicherten Kontodaten werden gelöscht. Du musst ${providerNames} nacheinander erneut bestätigen, damit alle Freigaben für BAYRS widerrufen werden können. Deine Anbieter-Konten und alle anderen dort gespeicherten Daten bleiben unverändert. Fortfahren?`,
      );
      if (!confirmed) return;

      const flow: AccountDeletionFlow = {
        userId: data.user.id,
        providers,
        tokens: {},
        pendingProvider: null,
        startedAt: Date.now(),
      };
      setNotice("Der Löschvorgang startet mit einer erneuten Anbieterbestätigung.");
      await beginProviderAuthorization(flow, providers[0]);
    } catch (deletionError) {
      window.sessionStorage.removeItem(deletionFlowKey);
      setError(deletionError instanceof Error ? deletionError.message : "Die Kontolöschung ist fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inner-page">
      <section className="account-page">
        <div className="account-heading" data-reveal>
          <span className="section-label">BAYRS / MITGLIEDERBEREICH</span>
          <h1>Mehr als <span>Login.</span></h1>
          <p>Ein kleiner digitaler Boost für gute Ideen und fokussierte nächste Schritte.</p>
        </div>
        {supabaseConfigMissing ? (
          <div className="account-notice" data-reveal role="status">
            <strong>Anmeldung noch nicht eingerichtet</strong>
            <p>Die Anmeldung ist deaktiviert; es werden keine Login-Daten übertragen.</p>
          </div>
        ) : accountDeleted ? (
          <div className="account-notice" data-reveal role="status">
            {notice || "Das BAYRS-Konto wurde gelöscht."}
          </div>
        ) : session ? (
          <div className="account-member-content">
            <div className="account-member-bar" data-reveal>
              <div>
                <span className="account-member-label">WILLKOMMEN ZURÜCK</span>
                <p>Angemeldet als <strong>{session.user.email}</strong></p>
              </div>
              <span className="account-member-badge"><span aria-hidden="true">✦</span> BAYRS MEMBER</span>
            </div>
            <BayrsBoost />
            <div className="account-actions">
              <button className="account-button account-signout" type="button" onClick={() => void signOut()} disabled={busy}>
                Abmelden <span aria-hidden="true">↗</span>
              </button>
            </div>
            <section className="account-danger-zone" aria-labelledby="delete-account-heading">
              <div>
                <span className="danger-label">KONTO-VERWALTUNG</span>
                <h2 id="delete-account-heading">BAYRS-Konto löschen</h2>
                <p>
                  Entfernt dein BAYRS-Konto und widerruft die BAYRS-Freigaben bei den
                  verknüpften Anbietern. Deine Google- und GitHub-Konten bleiben unverändert.
                </p>
                <p className="account-delete-note">Diese Aktion kann nicht rückgängig gemacht werden.</p>
              </div>
              <button className="account-delete-button" type="button" onClick={() => void deleteAccount()} disabled={busy}>
                {busy ? "Anbieter werden bestätigt …" : "Konto und Freigaben löschen"}
              </button>
            </section>
          </div>
        ) : (
          <div className="account-login-layout" data-reveal>
            <div className="account-panel account-login-panel">
              <div>
                <span className="account-panel-label">DEIN ZUGANG</span>
                <h2>Starte deinen Boost.</h2>
                <p>Wähle einen Anbieter. Dein Anbieter-Passwort wird nie an BAYRS übermittelt.</p>
              </div>
              <div className="account-provider-list">
                {googleAuthEnabled && (
                  <button className="account-button secondary provider-button" type="button" onClick={() => void signInWith("google")} disabled={busy}>
                    <span className="provider-mark" aria-hidden="true">G</span>
                    <span>{busy ? "Weiterleitung …" : "Mit Google anmelden"}</span>
                    <span className="provider-arrow" aria-hidden="true">↗</span>
                  </button>
                )}
                {githubAuthEnabled && (
                  <button className="account-button secondary provider-button" type="button" onClick={() => void signInWith("github")} disabled={busy}>
                    <span className="provider-mark" aria-hidden="true">GH</span>
                    <span>{busy ? "Weiterleitung …" : "Mit GitHub anmelden"}</span>
                    <span className="provider-arrow" aria-hidden="true">↗</span>
                  </button>
                )}
              </div>
              {!googleAuthEnabled && !githubAuthEnabled && (
                <p className="account-google-note">
                  OAuth-Anmeldung ist noch nicht eingerichtet. Sie wird erst freigeschaltet,
                  nachdem Google oder GitHub in Supabase konfiguriert und getestet wurden.
                </p>
              )}
              <p className="account-provider-note">Sichere Anmeldung über OAuth · Kein BAYRS-Passwort</p>
            </div>
            <aside className="account-perk-card">
              <span className="perk-mark" aria-hidden="true">✦</span>
              <span className="account-panel-label">BAYRS BOOST</span>
              <h2>Weniger scrollen.<br /><span>Mehr starten.</span></h2>
              <ul>
                <li>Fokus-Sprints in 5, 15 oder 25 Minuten</li>
                <li>Kleine Ideenimpulse für zwischendurch</li>
              </ul>
              <p>Einfach, spielerisch und ohne gespeicherte Fokusdaten.</p>
            </aside>
          </div>
        )}
        {notice && !accountDeleted && <p className="account-status" role="status">{notice}</p>}
        {error && <p className="account-error" role="alert">{error}</p>}
        <p className="account-legal">
          Bitte lies vor der Anmeldung die{" "}
          <a href="./nutzungsbedingungen.html">Nutzungsbedingungen</a> und die{" "}
          <a href="./datenschutz.html">Datenschutzerklärung</a>. Für die Anmeldung wird
          Supabase verwendet.
        </p>
      </section>
    </div>
  );
}
