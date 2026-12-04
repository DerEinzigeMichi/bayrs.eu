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
      <section className="account-page" data-reveal>
        <span className="section-label">BAYRS / KONTO</span>
        <h1>Dein Konto</h1>
        {supabaseConfigMissing ? (
          <div className="account-notice" role="status">
            Diese Website enthält noch keine Supabase-Projekt-URL und keinen Publishable Key.
            Die Anmeldung ist deaktiviert; es werden keine Login-Daten übertragen.
          </div>
        ) : accountDeleted ? (
          <div className="account-notice" role="status">
            {notice || "Das BAYRS-Konto wurde gelöscht."}
          </div>
        ) : session ? (
          <div className="account-panel">
            <p>Angemeldet als <strong>{session.user.email}</strong>.</p>
            <p>Der Tracker bleibt vorerst gesperrt: Erst nach Einrichtung und Prüfung der clientseitigen Verschlüsselung werden Gesundheitsdaten gespeichert.</p>
            <button className="account-button" type="button" onClick={() => void signOut()} disabled={busy}>
              Abmelden
            </button>
            <button className="account-delete-button" type="button" onClick={() => void deleteAccount()} disabled={busy}>
              {busy ? "Anbieter werden bestätigt …" : "BAYRS-Konto und BAYRS-Daten löschen"}
            </button>
            <p className="account-delete-note">
              Betrifft nur Daten bei BAYRS und die Freigabe für BAYRS. Dein Google- oder
              GitHub-Konto und alle anderen dort gespeicherten Daten bleiben unverändert.
              Diese Aktion kann nicht rückgängig gemacht werden.
            </p>
          </div>
        ) : (
          <div className="account-panel">
            <p>Wähle einen Anbieter zur Anmeldung. Dein Anbieter-Passwort wird nicht an BAYRS übermittelt.</p>
            <p className="account-google-note">
              Der geplante Tracker ist noch nicht verfügbar. Dieses Konto dient derzeit
              nur dem Test der Anmeldung; es können keine Tracker-Inhalte gespeichert
              werden.
            </p>
            {googleAuthEnabled && (
              <button className="account-button secondary" type="button" onClick={() => void signInWith("google")} disabled={busy}>
                {busy ? "Weiterleitung …" : "Mit Google anmelden"}
              </button>
            )}
            {githubAuthEnabled && (
              <button className="account-button secondary" type="button" onClick={() => void signInWith("github")} disabled={busy}>
                {busy ? "Weiterleitung …" : "Mit GitHub anmelden"}
              </button>
            )}
            {!googleAuthEnabled && !githubAuthEnabled && (
              <p className="account-google-note">
                OAuth-Anmeldung ist noch nicht eingerichtet. Sie wird erst freigeschaltet,
                nachdem Google oder GitHub in Supabase konfiguriert und getestet wurden.
              </p>
            )}
          </div>
        )}
        {notice && <p className="account-status" role="status">{notice}</p>}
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
