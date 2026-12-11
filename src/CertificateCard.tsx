import { useRef, useState } from "react";
import {
  buildCertificateVerifyUrl,
  buildLinkedInAddToProfileUrl,
  buildLinkedInSharePostUrl,
  exportCertificatePdf,
  exportCertificatePng,
  formatCertificateDate,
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
  const kickerText = certificate.edition
    ? `${certificate.edition} · Allgemeinwissen-Zertifikat`
    : "Allgemeinwissen-Zertifikat";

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

        <header className="bayrs-cert-top">
          <span className="bayrs-cert-wordmark">
            bayrs<span>.</span>
          </span>
          <span className="bayrs-cert-status">
            <span className="bayrs-cert-status-dot" aria-hidden="true" />
            Verifiziertes Zertifikat
          </span>
        </header>

        <div className="bayrs-cert-main">
          <span className="bayrs-cert-kicker">{kickerText}</span>
          <h3 className="bayrs-cert-name" id={titleId}>
            {displayName}
          </h3>
          <p className="bayrs-cert-statement">
            Alle 100 schweren Fragen des BAYRS-Quiz fehlerfrei bestanden.
          </p>
        </div>

        <dl className="bayrs-cert-meta">
          <div className="bayrs-cert-meta-item">
            <dt>Ergebnis</dt>
            <dd>{certificate.score} / {certificate.totalQuestions}</dd>
          </div>
          <div className="bayrs-cert-meta-item">
            <dt>Stufe</dt>
            <dd>Schwer</dd>
          </div>
          <div className="bayrs-cert-meta-item">
            <dt>Datum</dt>
            <dd>{formattedDate}</dd>
          </div>
          <div className="bayrs-cert-meta-item">
            <dt>ID</dt>
            <dd className="is-mono">{certificate.id}</dd>
          </div>
        </dl>

        <footer className="bayrs-cert-footer">
          <div className="bayrs-cert-issuer">
            <strong>Michael Bayr</strong>
            <span>Gründer, bayrs.eu</span>
          </div>

          <div className="bayrs-cert-verified-mark">
            <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" fill="none">
              <circle cx="10" cy="10" r="9" fill="rgba(48, 209, 88, 0.14)" stroke="#30d158" strokeWidth="1.4" />
              <path
                d="M6.4 10.2l2.3 2.3 4.9-5"
                stroke="#30d158"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>bayrs.eu</span>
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
