import { useEffect, useMemo, useState } from "react";
import { CertificateActions, CertificateCard } from "./CertificateCard";
import {
  certificateTierInfo,
  formatCertificateDate,
  hasControlCharacters,
  isValidCertificateSignatureFormat,
  verifyCertificateSignature,
  type BayrsCertificate,
  type CertificateTier,
} from "./certificates";

const samplePreviewCertificate: BayrsCertificate = {
  id: "BAYRS-MUSTER-0000",
  recipientName: "Max Mustermann",
  issuedAt: "2026-12-11",
  score: 100,
  totalQuestions: 100,
  difficulty: "hard",
  edition: "Muster-Ansicht",
  verified: false,
};

function resolveSharedCertificateFromUrl(): BayrsCertificate | null {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id")?.trim() ?? "";
  const name = params.get("name")?.trim() ?? "";
  const date = params.get("date")?.trim() ?? "";
  const rawTier = params.get("tier")?.trim().toLowerCase() ?? "gold";
  const rawSig = params.get("sig")?.trim() ?? "";

  const tier: CertificateTier =
    rawTier === "bronze" || rawTier === "silver" || rawTier === "gold" ? rawTier : "gold";
  const tierMeta = certificateTierInfo[tier];

  if (
    !/^[A-Za-z0-9-]{4,40}$/.test(id) ||
    name.length < 1 ||
    name.length > 60 ||
    hasControlCharacters(name) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return null;
  }

  return {
    id,
    recipientName: name,
    issuedAt: date,
    score: tierMeta.totalQuestions,
    totalQuestions: tierMeta.totalQuestions,
    difficulty: tierMeta.difficulty,
    tier,
    signature: isValidCertificateSignatureFormat(rawSig) ? rawSig : undefined,
    verified: false,
  };
}

export default function CertificatePage() {
  const sharedCertificate = useMemo(() => resolveSharedCertificateFromUrl(), []);
  const [signatureVerified, setSignatureVerified] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setSignatureVerified(false);
    if (!sharedCertificate || !sharedCertificate.signature) {
      return () => {
        active = false;
      };
    }
    void verifyCertificateSignature(sharedCertificate).then((valid) => {
      if (active) setSignatureVerified(valid);
    });
    return () => {
      active = false;
    };
  }, [sharedCertificate]);

  function showToast(message: string) {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 2800);
  }

  const displayedCertificate: BayrsCertificate = sharedCertificate
    ? { ...sharedCertificate, verified: signatureVerified }
    : samplePreviewCertificate;

  return (
    <div className="inner-page">
      <section className="cert-page">
        <div className="cert-page-header" data-reveal>
          <span className="section-label">BAYRS / ZERTIFIKAT</span>
          <h1>
            Meisterhafte <span>Leistung.</span>
          </h1>
          <p>
            Wer im BAYRS-Quiz Bronze (25 Fragen), Silber (50 Fragen) oder Gold (100 Fragen)
            besteht, erhält ein persönliches Zertifikat im eigenen Konto — inklusive
            kryptografischer Signaturprüfung, LinkedIn-Verlinkung sowie PNG- und PDF-Export.
          </p>
        </div>

        {toastMessage && (
          <div className="quiz-toast" role="status" aria-live="polite">
            {toastMessage}
          </div>
        )}

        <div className="cert-showcase">
          {sharedCertificate ? (
            signatureVerified ? (
              <div className="cert-verify-banner" role="status">
                <span className="cert-verify-dot" aria-hidden="true" />
                <div>
                  <strong>Kryptografisch verifiziertes BAYRS-Zertifikat</strong>
                  <span>
                    Ausgestellt für {sharedCertificate.recipientName} am{" "}
                    {formatCertificateDate(sharedCertificate.issuedAt)} · Die digitale Signatur wurde
                    lokal im Browser erfolgreich gegen den öffentlichen BAYRS-Schlüssel geprüft.
                  </span>
                </div>
              </div>
            ) : (
              <div className="cert-verify-banner is-unverified" role="status">
                <span className="cert-verify-dot" aria-hidden="true" />
                <div>
                  <strong>Warnung: Nicht verifiziertes Zertifikat</strong>
                  <span>
                    Angezeigt für {sharedCertificate.recipientName} am{" "}
                    {formatCertificateDate(sharedCertificate.issuedAt)} · Dieser Link enthält keine
                    gültige digitale Signatur (z. B. veralteter oder veränderter Link) und gilt
                    daher nicht als verifizierter Leistungsnachweis.
                  </span>
                </div>
              </div>
            )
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
              certificate={displayedCertificate}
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
            <a className="account-button cert-cta-link" href="./quiz.html">
              Zum BAYRS-Quiz ↗
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
