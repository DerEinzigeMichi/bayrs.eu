import { useRef, useState } from "react";
import {
  buildCertificateVerifyUrl,
  buildLinkedInAddToProfileUrl,
  buildLinkedInSharePostUrl,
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
      rx: (0.5 - y) * 5.5,
      ry: (x - 0.5) * 7,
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
        <div className="bayrs-cert-ambient" aria-hidden="true">
          <svg className="bayrs-cert-orbits" viewBox="0 0 800 540" fill="none">
            <ellipse
              cx="400"
              cy="270"
              rx="340"
              ry="160"
              transform="rotate(-14 400 270)"
              stroke="rgba(163, 197, 255, 0.11)"
              strokeWidth="1"
            />
            <ellipse
              cx="400"
              cy="270"
              rx="255"
              ry="210"
              transform="rotate(24 400 270)"
              stroke="rgba(214, 184, 118, 0.1)"
              strokeWidth="1"
            />
          </svg>
        </div>
        <div className="bayrs-cert-sheen" aria-hidden="true" />
        <div className="bayrs-cert-inner-frame" aria-hidden="true" />

        <header className="bayrs-cert-top">
          <span className="bayrs-cert-wordmark">
            bayrs<span>.</span>
          </span>
          <span className="bayrs-cert-badge">OFFIZIELLES MEISTER-ZERTIFIKAT</span>
          <span className="bayrs-cert-id">ID: {certificate.id}</span>
        </header>

        <div className="bayrs-cert-main">
          {certificate.edition && (
            <div className="bayrs-cert-edition">
              <span aria-hidden="true">✦</span> {certificate.edition}
            </div>
          )}
          <span className="bayrs-cert-kicker">VERLIEHEN AN</span>
          <h3 className="bayrs-cert-name" id={titleId}>
            {displayName}
          </h3>
          <div className="bayrs-cert-rule" aria-hidden="true" />
          <p className="bayrs-cert-statement">
            für das fehlerfreie Bestehen aller <strong>100 schweren Fragen</strong> im
            BAYRS-Allgemeinwissen-Quiz
          </p>
        </div>

        <div className="bayrs-cert-meta">
          <div className="bayrs-cert-meta-card">
            <span>ERGEBNIS</span>
            <strong>{certificate.score} / {certificate.totalQuestions}</strong>
          </div>
          <div className="bayrs-cert-meta-card">
            <span>SCHWIERIGKEIT</span>
            <strong>Schwer (100 %)</strong>
          </div>
          <div className="bayrs-cert-meta-card">
            <span>AUSGESTELLT AM</span>
            <strong>{formattedDate}</strong>
          </div>
        </div>

        <footer className="bayrs-cert-footer">
          <div className="bayrs-cert-signature">
            <svg className="bayrs-cert-sig-svg" viewBox="0 0 180 42" fill="none" aria-hidden="true">
              <path
                d="M8 31 C18 9, 26 35, 36 17 C45 4, 54 32, 67 21 C78 11, 88 28, 102 22 C117 16, 134 25, 166 19"
                stroke="#a3c5ff"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="bayrs-cert-sig-line" />
            <strong>Michael Bayr</strong>
            <span>Gründer · bayrs.eu</span>
          </div>

          <div className="bayrs-cert-seal" aria-hidden="true">
            <svg viewBox="0 0 104 104" fill="none">
              <circle cx="52" cy="52" r="47" stroke="rgba(214, 184, 118, 0.78)" strokeWidth="1.8" />
              <circle
                cx="52"
                cy="52"
                r="39"
                stroke="rgba(163, 197, 255, 0.45)"
                strokeWidth="1.2"
                strokeDasharray="3.5 3.5"
              />
              <text
                x="52"
                y="38"
                textAnchor="middle"
                fill="#f3d999"
                fontSize="10"
                fontWeight="700"
                letterSpacing="1.8"
                fontFamily="monospace"
              >
                BAYRS
              </text>
              <text
                x="52"
                y="55"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="13"
                fontWeight="700"
                fontFamily="monospace"
              >
                100/100
              </text>
              <text
                x="52"
                y="70"
                textAnchor="middle"
                fill="#66c59c"
                fontSize="7.5"
                fontWeight="600"
                letterSpacing="1.2"
                fontFamily="monospace"
              >
                VERIFIZIERT
              </text>
            </svg>
          </div>

          <div className="bayrs-cert-verify">
            <span>VERIFIZIERUNG</span>
            <strong>bayrs.eu/zertifikat.html</strong>
            <small>{certificate.id}</small>
          </div>
        </footer>
      </article>
    </div>
  );
}

interface CertificateActionsProps {
  certificate: BayrsCertificate;
  onToast?: (message: string) => void;
}

export function CertificateActions({ certificate, onToast }: CertificateActionsProps) {
  const [exportingPng, setExportingPng] = useState(false);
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
        onClick={() => window.print()}
        type="button"
      >
        Als PDF drucken
      </button>

      <button
        className="cert-action-btn cert-secondary-btn"
        onClick={() => void handleCopyLink()}
        type="button"
      >
        {copiedLink ? "Link kopiert ✓" : "Link kopieren"}
      </button>

      <p className="cert-privacy-note">
        Hinweis: Die LinkedIn-Buttons sind normale externe Links ohne Tracking-Skripte. Erst beim
        Anklicken werden Zertifikat-ID, Datum und dein gewählter Anzeigename über die URL an
        LinkedIn übergeben.
      </p>
    </div>
  );
}
