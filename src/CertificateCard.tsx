import { useRef, useState } from "react";
import michaelSignature from "./assets/michael-signature.png";
import {
  buildCertificateVerifyUrl,
  buildLinkedInAddToProfileUrl,
  buildLinkedInSharePostUrl,
  certificateTierInfo,
  exportCertificatePdf,
  exportCertificatePng,
  formatCertificateDate,
  getCertificateTier,
  type BayrsCertificate,
} from "./certificates";

interface CertificateCardProps {
  certificate: BayrsCertificate;
  interactive?: boolean;
  titleId?: string;
}

export function CertificateCard({ certificate, interactive = true, titleId }: CertificateCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50, active: false });

  function handlePointerMove(event: React.PointerEvent<HTMLElement>) {
    if (!interactive || event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const node = cardRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 3,
      ry: (x - 0.5) * 4,
      mx: Math.round(x * 100),
      my: Math.round(y * 100),
      active: true,
    });
  }

  function handlePointerLeave() {
    setTilt({ rx: 0, ry: 0, mx: 50, my: 50, active: false });
  }

  const displayName = certificate.recipientName.trim() || "BAYRS-Mitglied";
  const formattedDate = formatCertificateDate(certificate.issuedAt);
  const tier = getCertificateTier(certificate);
  const tierMeta = certificateTierInfo[tier];
  const isVerified = certificate.verified === true;
  const isSample = certificate.edition === "Muster-Ansicht";
  const statusLabel = isVerified
    ? `Offizielles ${tierMeta.label}-Zertifikat`
    : isSample
      ? "Muster-Vorschau"
      : "Nicht verifiziert";
  const kickerText = certificate.edition
    ? `${certificate.edition} · ${tierMeta.badge}`
    : tierMeta.badge;

  return (
    <div className="bayrs-cert-stage">
      <article
        ref={cardRef}
        aria-label={`BAYRS-Zertifikat für ${displayName}`}
        className={`bayrs-cert-card${tilt.active ? " is-tilting" : ""}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={
          {
            "--rx": `${tilt.rx.toFixed(2)}deg`,
            "--ry": `${tilt.ry.toFixed(2)}deg`,
            "--mx": `${tilt.mx}%`,
            "--my": `${tilt.my}%`,
          } as React.CSSProperties
        }
      >
        <div className="bayrs-cert-sheen" aria-hidden="true" />
        <div className="bayrs-cert-frame" aria-hidden="true">
          <span className="cert-corner tl" />
          <span className="cert-corner tr" />
          <span className="cert-corner bl" />
          <span className="cert-corner br" />
        </div>
        <div className="bayrs-cert-watermark" aria-hidden="true">B.</div>

        <header className="bayrs-cert-top">
          <div className="bayrs-cert-brand">
            <span className="bayrs-cert-wordmark">
              bayrs<span>.</span>
            </span>
            <span className="bayrs-cert-subbrand">EXCELLENCE AWARD</span>
          </div>
          <span className={`bayrs-cert-status${isVerified ? "" : " is-unverified"}`}>
            <span className="bayrs-cert-status-dot" aria-hidden="true" />
            <span>{statusLabel}</span>
          </span>
        </header>

        <div className="bayrs-cert-main">
          <span className="bayrs-cert-kicker">✦ {kickerText}</span>
          <h3 className="bayrs-cert-name" id={titleId}>
            {displayName}
          </h3>
          <p className="bayrs-cert-statement">
            {tierMeta.statement}
          </p>
        </div>

        <dl className="bayrs-cert-meta">
          <div className="bayrs-cert-meta-item">
            <dt>Status</dt>
            <dd>Bestanden</dd>
          </div>
          <div className="bayrs-cert-meta-item">
            <dt>Stufe</dt>
            <dd>{tierMeta.label} ({tierMeta.totalQuestions})</dd>
          </div>
          <div className="bayrs-cert-meta-item">
            <dt>Ausgestellt</dt>
            <dd>{formattedDate}</dd>
          </div>
          <div className="bayrs-cert-meta-item">
            <dt>Zertifikat-ID</dt>
            <dd className="is-mono">{certificate.id}</dd>
          </div>
        </dl>

        <footer className="bayrs-cert-footer">
          <div className="bayrs-cert-signature-block">
            <img
              src={michaelSignature}
              alt="Digitale Gründer-Signatur Michael Bayr"
              className="bayrs-cert-signature-img"
            />
            <div className="bayrs-cert-signature-line" aria-hidden="true" />
            <div className="bayrs-cert-issuer">
              <strong>Michael Bayr</strong>
              <span>Gründer, bayrs.eu</span>
            </div>
          </div>

          <div
            className={`bayrs-cert-seal${isVerified ? "" : " is-unverified"}`}
            aria-label={isVerified ? "Offiziell verifiziert von bayrs.eu" : "Nicht kryptografisch signierte Vorschau"}
          >
            {isVerified ? (
              <svg aria-hidden="true" viewBox="0 0 88 88" width="76" height="76" fill="none">
                <defs>
                  <linearGradient id="bayrsSealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#67e8f9" />
                    <stop offset="55%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
                <circle cx="44" cy="44" r="41" stroke="url(#bayrsSealGrad)" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7" />
                <circle cx="44" cy="44" r="34" fill="rgba(6, 182, 212, 0.12)" stroke="url(#bayrsSealGrad)" strokeWidth="1.8" />
                <circle cx="44" cy="44" r="25" fill="rgba(52, 211, 153, 0.14)" stroke="rgba(52, 211, 153, 0.55)" strokeWidth="1.2" />
                <path
                  d="M34 44.5l6.8 6.8 13.7-14.2"
                  stroke="#34d399"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 88 88" width="76" height="76" fill="none">
                <circle cx="44" cy="44" r="41" stroke="rgba(159, 182, 212, 0.45)" strokeWidth="1.5" strokeDasharray="3 3" />
                <circle cx="44" cy="44" r="34" fill="rgba(15, 23, 42, 0.35)" stroke="rgba(159, 182, 212, 0.55)" strokeWidth="1.8" />
                <circle cx="44" cy="44" r="10" stroke="#9fb6d4" strokeWidth="2.4" />
              </svg>
            )}
            <div className="bayrs-cert-seal-text">
              <strong>{isVerified ? "VERIFIZIERT" : isSample ? "VORSCHAU" : "NICHT VERIFIZIERT"}</strong>
              <span>bayrs.eu</span>
            </div>
          </div>
        </footer>
      </article>
    </div>
  );
}

interface CertificateActionsProps {
  certificate: BayrsCertificate;
  mode?: "owner" | "public";
  onToast?: (message: string) => void;
}

export function CertificateActions({
  certificate,
  mode = "owner",
  onToast,
}: CertificateActionsProps) {
  const [exportingPng, setExportingPng] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  async function handleExportPng() {
    if (exportingPng) return;
    setExportingPng(true);
    try {
      await exportCertificatePng(certificate);
      onToast?.(`PNG-Zertifikat (${certificate.id}) wurde heruntergeladen.`);
    } catch {
      onToast?.("PNG-Export konnte nicht erstellt werden.");
    } finally {
      setExportingPng(false);
    }
  }

  async function handleExportPdf() {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportCertificatePdf(certificate);
      onToast?.(`PDF-Zertifikat (${certificate.id}) wurde heruntergeladen.`);
    } catch {
      onToast?.("PDF-Export konnte nicht erstellt werden.");
    } finally {
      setExportingPdf(false);
    }
  }

  async function handleCopyLink() {
    const url = buildCertificateVerifyUrl(certificate);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      onToast?.("Verifizierungslink in die Zwischenablage kopiert.");
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      onToast?.(`Link: ${url}`);
    }
  }

  return (
    <div className="cert-actions" role="group" aria-label="Zertifikat teilen und exportieren">
      {mode === "owner" && (
        <>
          <a
            className="cert-action-btn cert-linkedin-btn"
            href={buildLinkedInAddToProfileUrl(certificate)}
            rel="noopener noreferrer"
            target="_blank"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
            </svg>
            <span>Zu LinkedIn hinzufügen</span>
          </a>

          <a
            className="cert-action-btn cert-secondary-btn"
            href={buildLinkedInSharePostUrl(certificate)}
            rel="noopener noreferrer"
            target="_blank"
          >
            <span>Beitrag auf LinkedIn teilen ↗</span>
          </a>

          <button
            className="cert-action-btn cert-secondary-btn"
            disabled={exportingPng}
            onClick={() => void handleExportPng()}
            type="button"
          >
            {exportingPng ? "PNG wird erstellt …" : "Als PNG speichern"}
          </button>

          <button
            className="cert-action-btn cert-secondary-btn"
            disabled={exportingPdf}
            onClick={() => void handleExportPdf()}
            type="button"
          >
            {exportingPdf ? "PDF wird erstellt …" : "Als PDF speichern"}
          </button>
        </>
      )}

      <button
        className="cert-action-btn cert-secondary-btn"
        onClick={() => void handleCopyLink()}
        type="button"
      >
        {copiedLink ? "Link kopiert ✓" : "Link kopieren"}
      </button>

      {mode === "owner" && (
        <p className="cert-privacy-note">
          Hinweis: Die LinkedIn-Buttons sind normale externe Links ohne Tracking-Skripte. Erst beim
          Anklicken werden Zertifikat-ID, Datum und dein gewählter Anzeigename über die URL an
          LinkedIn übergeben.
        </p>
      )}
    </div>
  );
}
