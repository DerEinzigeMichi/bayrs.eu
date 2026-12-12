import { useEffect, useRef, useState } from "react";
import { FunctionsHttpError, type Provider, type Session } from "@supabase/supabase-js";
import { certificateTierInfo, getCertificateTier, loadStoredCertificate } from "./certificates";
import ConfirmModal from "./ConfirmModal";
import { githubAuthEnabled, googleAuthEnabled, supabase, supabaseConfigMissing } from "./supabase";

const accountUrl = () => new URL("./konto.html", window.location.href).toString();
const deletionFlowKey = "bayrs-account-deletion";
const postLoginRedirectKey = "bayrs-post-login-redirect";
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
  const [pendingDeleteProviders, setPendingDeleteProviders] = useState<DeletionProvider[] | null>(null);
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
    const params = new URLSearchParams(window.location.search);
    if (params.get("next") === "quiz") {
      try {
        window.sessionStorage.setItem(postLoginRedirectKey, "./quiz.html");
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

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
    if (!hasDeletionFlow) {
      try {
        const redirectTarget = window.sessionStorage.getItem(postLoginRedirectKey);
        if (redirectTarget === "./quiz.html") {
          window.sessionStorage.removeItem(postLoginRedirectKey);
          window.location.replace(redirectTarget);
        }
      } catch {
        // Ignore storage errors
      }
      return;
    }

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

      setPendingDeleteProviders(providers);
    } catch (deletionError) {
      window.sessionStorage.removeItem(deletionFlowKey);
      setError(deletionError instanceof Error ? deletionError.message : "Die Kontolöschung ist fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeleteAccount() {
    if (!supabase || !session || !pendingDeleteProviders) return;
    const providers = pendingDeleteProviders;
    setPendingDeleteProviders(null);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const flow: AccountDeletionFlow = {
        userId: session.user.id,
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

  const savedCertificate = session ? loadStoredCertificate(session.user) : null;
  const savedTierMeta = savedCertificate
    ? certificateTierInfo[getCertificateTier(savedCertificate)]
    : null;

  return (
    <div className="inner-page">
      <section className="account-page">
        {!session && (
          <div className="account-heading" data-reveal>
            <span className="section-label">BAYRS / KONTO &amp; ANMELDUNG</span>
            <h1>Dein <span>Konto.</span></h1>
            <p>
              Melde dich kostenlos mit Google oder GitHub an, um das BAYRS-Quiz zu spielen
              und dein persönliches Zertifikat zu speichern.
            </p>
          </div>
        )}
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
                <span className="account-member-label">KONTO-ÜBERSICHT</span>
                <p>Angemeldet als <strong>{session.user.email}</strong></p>
              </div>
              <div className="account-member-bar-right">
                <span className="account-member-badge"><span aria-hidden="true">✦</span> ANGEMELDET</span>
                <button
                  className="account-signout-compact"
                  type="button"
                  onClick={() => void signOut()}
                  disabled={busy}
                >
                  Abmelden <span aria-hidden="true">↗</span>
                </button>
              </div>
            </div>

            <div className="account-panel account-hub-card">
              <div>
                <span className="account-panel-label">BAYRS QUIZ &amp; ZERTIFIKAT</span>
                <h2>Bereit für die nächste Runde?</h2>
                <p>
                  {savedCertificate && savedTierMeta
                    ? `Dein aktuelles ${savedTierMeta.label}-Zertifikat (${savedCertificate.id}) ist sicher in deinem Konto gespeichert. Im Quiz-Bereich kannst du es öffnen, exportieren oder auf die nächste Stufe spielen.`
                    : "Starte direkt ins BAYRS-Quiz mit Bronze (25 Fragen), Silber (50 Fragen) oder Gold (100 Fragen) — inklusive Leben und 3 Jokern."}
                </p>
              </div>
              <div className="account-hub-actions">
                <a className="account-button cert-cta-link" href="./quiz.html">
                  Zum BAYRS-Quiz ↗
                </a>
                <a className="quiz-modal-secondary cert-cta-link" href="./zertifikat.html">
                  Muster-Zertifikat ansehen
                </a>
              </div>
            </div>

            <details className="account-manage-details">
              <summary>Konto verwalten &amp; löschen</summary>
              <section className="account-danger-zone" aria-labelledby="delete-account-heading">
                <div>
                  <span className="danger-label">KONTO-VERWALTUNG</span>
                  <h2 id="delete-account-heading">BAYRS-Konto löschen</h2>
                  <p>
                    Entfernt dein BAYRS-Konto und widerruft die BAYRS-Freigaben bei den
                    verknüpften Anbietern. Deine Google- und GitHub-Konten bleiben unverändert.
                  </p>
                  <p className="account-delete-note">
                    Achtung: Ein gespeichertes BAYRS-Zertifikat wird dabei ebenfalls endgültig gelöscht. Diese Aktion kann nicht rückgängig gemacht werden.
                  </p>
                </div>
                <button className="account-delete-button" type="button" onClick={() => void deleteAccount()} disabled={busy}>
                  {busy ? "Anbieter werden bestätigt …" : "Konto und Freigaben löschen"}
                </button>
              </section>
            </details>
          </div>
        ) : (
          <div className="account-login-layout" data-reveal>
            <div className="account-panel account-login-panel">
              <div>
                <span className="account-panel-label">DEIN ZUGANG</span>
                <h2>Anmelden für ein Quiz-Spiel</h2>
                <p>
                  Melde dich kostenlos mit Google oder GitHub an. Dein Anbieter-Passwort wird nicht an BAYRS übermittelt.
                </p>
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

            <aside className="account-panel account-cert-teaser" aria-label="Das BAYRS-Meister-Zertifikat">
              <div>
                <span className="account-panel-label">🏆 BELOHNUNG · 100 / 100 SCHWER</span>
                <h2>Das BAYRS-Zertifikat</h2>
                <p>
                  Wer alle 100 schweren Fragen aus 600 Wissensfragen fehlerfrei meistert, schaltet
                  sein persönliches Zertifikat frei — 100 % kostenlos.
                </p>
              </div>
              <ul className="account-cert-perks">
                <li><strong>Kryptografisch verifiziert:</strong> Digitale ECDSA-Signatur &amp; persönliche Zertifikat-ID</li>
                <li><strong>Gründer-Signatur &amp; Siegel:</strong> Hochauflösender PNG- &amp; A4-PDF-Export</li>
                <li><strong>LinkedIn-Integration:</strong> Direkt zum Profil hinzufügen oder als Beitrag teilen</li>
              </ul>
              <a className="account-button secondary cert-teaser-link" href="./zertifikat.html">
                Muster-Zertifikat ansehen <span aria-hidden="true">↗</span>
              </a>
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

      <ConfirmModal
        cancelLabel="Abbrechen"
        confirmLabel="Ja, Konto löschen"
        kicker="KONTO LÖSCHEN"
        message={`Nur dein BAYRS-Konto und die bei BAYRS gespeicherten Kontodaten werden gelöscht. Achtung: Auch ein gespeichertes BAYRS-Zertifikat wird dabei endgültig gelöscht und ist danach unwiderruflich weg. Du musst ${(pendingDeleteProviders ?? []).map((provider) => (provider === "google" ? "Google" : "GitHub")).join(" und ")} nacheinander erneut bestätigen, damit alle Freigaben für BAYRS widerrufen werden können. Deine Anbieter-Konten bleiben unverändert.`}
        onCancel={() => setPendingDeleteProviders(null)}
        onConfirm={() => void confirmDeleteAccount()}
        open={pendingDeleteProviders !== null}
        title="BAYRS-Konto endgültig löschen?"
        tone="danger"
      />
    </div>
  );
}
