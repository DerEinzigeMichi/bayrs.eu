import { useMemo, useState } from "react";
import { CertificateActions, CertificateCard } from "./CertificateCard";
import { formatCertificateDate, type BayrsCertificate } from "./certificates";

const samplePreviewCertificate: BayrsCertificate = {
  id: "BAYRS-MUSTER-0000",
  recipientName: "Max Mustermann",
  issuedAt: "2026-12-11",
  score: 100,
  totalQuestions: 100,
  difficulty: "hard",
  edition: "Muster-Ansicht",
  verified: true,
};

function resolveSharedCertificateFromUrl(): BayrsCertificate | null {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id")?.trim() ?? "";
  const name = params.get("name")?.trim() ?? "";
  const date = params.get("date")?.trim() ?? "";

  if (!id || !name || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return null;
  }

  return {
    id: id.slice(0, 40),
    recipientName: name.slice(0, 60),
    issuedAt: date,
    score: 100,
    totalQuestions: 100,
    difficulty: "hard",
    verified: true,
  };
}

export default function CertificatePage() {
  const sharedCertificate = useMemo(() => resolveSharedCertificateFromUrl(), []);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  function showToast(message: string) {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 2800);
  }

  const displayedCertificate = sharedCertificate ?? samplePreviewCertificate;

  return (
    <div className="inner-page">
      <section className="cert-page">
        <div className="cert-page-header" data-reveal>
          <span className="section-label">BAYRS / ZERTIFIKAT</span>
          <h1>
            Meisterhafte <span>Leistung.</span>
          </h1>
          <p>
            Wer im BAYRS-Quiz alle 100 schweren Fragen fehlerfrei besteht, erhält ein persönliches
            Zertifikat im eigenen Konto — inklusive LinkedIn-Verlinkung sowie PNG- und PDF-Export.
          </p>
        </div>

        {toastMessage && (
          <div className="quiz-toast" role="status" aria-live="polite">
            {toastMessage}
          </div>
        )}

        <div className="cert-showcase">
          {sharedCertificate ? (
            <div className="cert-verify-banner" role="status">
              <span className="cert-verify-dot" aria-hidden="true" />
              <div>
                <strong>Geteiltes BAYRS-Zertifikat (ID {sharedCertificate.id})</strong>
                <span>
                  Ausgestellt für {sharedCertificate.recipientName} am{" "}
                  {formatCertificateDate(sharedCertificate.issuedAt)} · Diese Ansicht wird
                  ausschließlich lokal im Browser aus dem geteilten Link erzeugt.
                </span>
              </div>
            </div>
          ) : (
            <div className="cert-verify-banner is-sample" role="status">
              <span className="cert-verify-dot" aria-hidden="true" />
              <div>
                <strong>Muster-Vorschau des BAYRS-Zertifikats</strong>
                <span>
                  Es werden keine öffentlichen Teilnehmerdaten gespeichert oder angezeigt. Dein
                  eigenes Zertifikat findest du nach dem Bestehen direkt in deinem Konto.
                </span>
              </div>
            </div>
          )}

          <CertificateCard certificate={displayedCertificate} interactive />
          {sharedCertificate && (
            <CertificateActions
              certificate={sharedCertificate}
              mode="public"
              onToast={showToast}
            />
          )}
        </div>

        <div className="cert-lookup-panel" data-reveal>
          <div>
            <span className="account-panel-label">MITGLIEDERBEREICH</span>
            <h2>Dein eigenes Zertifikat abrufen</h2>
            <p>
              Melde dich in deinem BAYRS-Konto an, um ein bereits erreichtes 100/100-Zertifikat
              wieder zu öffnen oder das Quiz zu starten.
            </p>
          </div>
          <div className="cert-cta-wrap">
            <a className="account-button cert-cta-link" href="./konto.html">
              Zum Mitgliederbereich ↗
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
