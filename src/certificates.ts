import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export interface BayrsCertificate {
  id: string;
  recipientName: string;
  issuedAt: string;
  score: number;
  totalQuestions: number;
  difficulty: "hard";
  edition?: string;
  nameLocked?: boolean;
  verified: boolean;
}

const STORAGE_PREFIX = "bayrs-certificate-";

export function isValidCertificate(value: unknown): value is BayrsCertificate {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    record.id.trim().length > 0 &&
    typeof record.recipientName === "string" &&
    typeof record.issuedAt === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(record.issuedAt) &&
    record.score === 100 &&
    record.totalQuestions === 100 &&
    record.difficulty === "hard" &&
    (record.edition === undefined || typeof record.edition === "string") &&
    (record.nameLocked === undefined || typeof record.nameLocked === "boolean") &&
    typeof record.verified === "boolean"
  );
}

export function getDefaultUserDisplayName(user: User | null): string {
  if (!user) return "";
  if (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) {
    return user.user_metadata.full_name.trim();
  }
  if (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim()) {
    return user.user_metadata.name.trim();
  }
  return "";
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function generateCertificateId(userId: string, issuedAt: string): string {
  const year = issuedAt.slice(0, 4) || String(new Date().getFullYear());
  let hash = 2166136261;
  const seed = `${userId}:${issuedAt}:bayrs-100`;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36).toUpperCase().padStart(4, "0").slice(-4);
  return `BAYRS-${year}-${suffix}`;
}

export function loadStoredCertificate(user: User | null): BayrsCertificate | null {
  if (!user) return null;

  const metaCert = user.user_metadata?.bayrs_certificate;
  if (isValidCertificate(metaCert)) {
    return metaCert;
  }

  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${user.id}`);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidCertificate(parsed)) return parsed;
    }
  } catch {
    // Ignore storage access errors
  }

  return null;
}

export async function persistCertificate(
  user: User | null,
  cert: BayrsCertificate,
): Promise<{ syncedToCloud: boolean }> {
  if (!user) return { syncedToCloud: false };

  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${user.id}`, JSON.stringify(cert));
  } catch {
    // Ignore storage quota or private browsing errors
  }

  if (!supabase) return { syncedToCloud: false };
  try {
    const { error } = await supabase.auth.updateUser({
      data: { bayrs_certificate: cert },
    });
    return { syncedToCloud: !error };
  } catch {
    return { syncedToCloud: false };
  }
}

export async function removeStoredCertificate(
  user: User | null,
): Promise<{ syncedToCloud: boolean }> {
  if (!user) return { syncedToCloud: false };

  try {
    window.localStorage.removeItem(`${STORAGE_PREFIX}${user.id}`);
  } catch {
    // Ignore storage access errors
  }

  if (!supabase) return { syncedToCloud: false };
  try {
    const { error } = await supabase.auth.updateUser({
      data: { bayrs_certificate: null },
    });
    return { syncedToCloud: !error };
  } catch {
    return { syncedToCloud: false };
  }
}

export function formatCertificateDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("de-AT", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function buildCertificateVerifyUrl(cert: BayrsCertificate): string {
  const params = new URLSearchParams({
    id: cert.id,
    name: cert.recipientName.trim() || "BAYRS-Mitglied",
    date: cert.issuedAt,
  });
  return `https://bayrs.eu/zertifikat.html?${params.toString()}`;
}

export function buildLinkedInAddToProfileUrl(cert: BayrsCertificate): string {
  const [yearStr, monthStr] = cert.issuedAt.split("-");
  const issueYear = String(Number(yearStr) || new Date().getFullYear());
  const issueMonth = String(Number(monthStr) || new Date().getMonth() + 1);
  const params = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: "BAYRS Allgemeinwissen-Meister (100/100 Schwer)",
    organizationName: "BAYRS",
    issueYear,
    issueMonth,
    certUrl: buildCertificateVerifyUrl(cert),
    certId: cert.id,
  });
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

export function buildLinkedInSharePostUrl(cert: BayrsCertificate): string {
  const verifyUrl = buildCertificateVerifyUrl(cert);
  const text = `Ich habe alle 100 schweren Fragen im BAYRS-Allgemeinwissen-Quiz fehlerfrei bestanden (100/100)! Zertifikat-ID: ${cert.id} — ${verifyUrl}`;
  const params = new URLSearchParams({
    shareActive: "true",
    mini: "true",
    text,
  });
  return `https://www.linkedin.com/feed/?${params.toString()}`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function renderCertificateCanvas(cert: BayrsCertificate): HTMLCanvasElement {
  const width = 2400;
  const height = 1697;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas konnte nicht initialisiert werden.");

  const fontStack = '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const monoStack = '"SFMono-Regular", Consolas, "Liberation Mono", monospace';
  const padX = 160;

  // Deep Ocean Pulse (1A) background (full-bleed A4 landscape)
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#071229");
  bg.addColorStop(1, "#0d1f42");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Top-right Glacier Cyan ambient glow
  const cyanGlow = ctx.createRadialGradient(width * 0.88, height * 0.12, 20, width * 0.88, height * 0.12, 860);
  cyanGlow.addColorStop(0, "rgba(6, 182, 212, 0.28)");
  cyanGlow.addColorStop(1, "rgba(6, 182, 212, 0)");
  ctx.fillStyle = cyanGlow;
  ctx.fillRect(0, 0, width, height);

  // Bottom-left Emerald Mint ambient glow
  const mintGlow = ctx.createRadialGradient(width * 0.12, height * 0.88, 20, width * 0.12, height * 0.88, 760);
  mintGlow.addColorStop(0, "rgba(52, 211, 153, 0.2)");
  mintGlow.addColorStop(1, "rgba(52, 211, 153, 0)");
  ctx.fillStyle = mintGlow;
  ctx.fillRect(0, 0, width, height);

  // Crisp single cyan-tinted hairline border
  ctx.save();
  drawRoundedRect(ctx, 64, 64, width - 128, height - 128, 40);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.42)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Top bar: Wordmark (left) & Verified pill (right)
  ctx.textBaseline = "middle";
  ctx.font = `800 64px ${fontStack}`;
  ctx.fillStyle = "#f8fafc";
  ctx.textAlign = "left";
  ctx.fillText("bayrs", padX, 195);
  const bayrsWidth = ctx.measureText("bayrs").width;
  ctx.fillStyle = "#22d3ee";
  ctx.fillText(".", padX + bayrsWidth, 195);

  const pillText = "VERIFIZIERTES ZERTIFIKAT";
  ctx.font = `600 22px ${fontStack}`;
  const pillTextW = ctx.measureText(pillText).width;
  const pillW = pillTextW + 96;
  const pillX = width - padX - pillW;
  drawRoundedRect(ctx, pillX, 165, pillW, 60, 30);
  const pillGrad = ctx.createLinearGradient(pillX, 165, pillX + pillW, 225);
  pillGrad.addColorStop(0, "rgba(6, 182, 212, 0.22)");
  pillGrad.addColorStop(1, "rgba(52, 211, 153, 0.22)");
  ctx.fillStyle = pillGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(103, 232, 249, 0.42)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(pillX + 34, 195, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#34d399";
  ctx.fill();

  ctx.fillStyle = "#a5f3fc";
  ctx.textAlign = "left";
  ctx.fillText(pillText, pillX + 56, 196);

  // Main editorial block (left-aligned)
  const kickerText = cert.edition
    ? `${cert.edition.toUpperCase()} · ALLGEMEINWISSEN-ZERTIFIKAT`
    : "ALLGEMEINWISSEN-ZERTIFIKAT";
  ctx.font = `600 24px ${monoStack}`;
  ctx.fillStyle = "#67e8f9";
  ctx.fillText(kickerText, padX, 445);

  const displayName = cert.recipientName.trim() || "BAYRS-Mitglied";
  let nameFontSize = 130;
  ctx.font = `800 ${nameFontSize}px ${fontStack}`;
  while (ctx.measureText(displayName).width > width - padX * 2 && nameFontSize > 56) {
    nameFontSize -= 4;
    ctx.font = `800 ${nameFontSize}px ${fontStack}`;
  }
  const nameGrad = ctx.createLinearGradient(padX, 510, padX + 900, 620);
  nameGrad.addColorStop(0, "#ffffff");
  nameGrad.addColorStop(0.65, "#cffafe");
  nameGrad.addColorStop(1, "#a7f3d0");
  ctx.fillStyle = nameGrad;
  ctx.fillText(displayName, padX, 575);

  ctx.font = `450 40px ${fontStack}`;
  ctx.fillStyle = "#bae6fd";
  ctx.fillText(
    "Alle 100 schweren Fragen des BAYRS-Quiz fehlerfrei bestanden.",
    padX,
    695,
  );

  // Hairline divider above specs
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, 920);
  ctx.lineTo(width - padX, 920);
  ctx.stroke();

  // 4-column clean spec row (no boxed cards)
  const specY = 1015;
  const colW = (width - padX * 2) / 4;
  const specs = [
    { label: "ERGEBNIS", value: `${cert.score} / ${cert.totalQuestions}`, color: "#f8fafc", mono: false },
    { label: "STUFE", value: "Schwer", color: "#67e8f9", mono: false },
    { label: "DATUM", value: formatCertificateDate(cert.issuedAt), color: "#f8fafc", mono: false },
    { label: "ID", value: cert.id, color: "#6ee7b7", mono: true },
  ];

  specs.forEach((item, index) => {
    const cx = padX + index * colW;
    ctx.textAlign = "left";
    ctx.font = `600 22px ${monoStack}`;
    ctx.fillStyle = "#7dd3fc";
    ctx.fillText(item.label, cx, specY);

    ctx.font = `700 38px ${item.mono ? monoStack : fontStack}`;
    ctx.fillStyle = item.color;
    ctx.fillText(item.value, cx, specY + 62);
  });

  // Hairline divider above footer
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX, 1275);
  ctx.lineTo(width - padX, 1275);
  ctx.stroke();

  // Minimal Footer: Issuer (left) & Verified mark (right)
  const footerY = 1430;
  ctx.textAlign = "left";
  ctx.font = `650 34px ${fontStack}`;
  ctx.fillStyle = "#f8fafc";
  ctx.fillText("Michael Bayr", padX, footerY - 12);
  ctx.font = `500 24px ${fontStack}`;
  ctx.fillStyle = "#9fb6d4";
  ctx.fillText("Gründer, bayrs.eu", padX, footerY + 32);

  // Right verified mark
  const markX = width - padX - 150;
  ctx.beginPath();
  ctx.arc(markX, footerY + 6, 24, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(52, 211, 153, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(markX - 9, footerY + 7);
  ctx.lineTo(markX - 2, footerY + 14);
  ctx.lineTo(markX + 11, footerY - 1);
  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.textAlign = "right";
  ctx.font = `600 28px ${fontStack}`;
  ctx.fillStyle = "#d1fae5";
  ctx.fillText("bayrs.eu", width - padX, footerY + 8);

  return canvas;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportCertificatePng(cert: BayrsCertificate): Promise<void> {
  const canvas = renderCertificateCanvas(cert);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error("PNG-Export fehlgeschlagen."));
    }, "image/png");
  });
  triggerBlobDownload(blob, `BAYRS-Zertifikat-${cert.id}.png`);
}

function buildSinglePageA4PdfFromJpeg(
  jpegBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number,
): Blob {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let byteLength = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    byteLength += bytes.length;
  };
  const pushText = (text: string) => {
    pushBytes(encoder.encode(text));
  };

  pushText("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  const startObject = (id: number) => {
    offsets[id] = byteLength;
    pushText(`${id} 0 obj\n`);
  };

  // 1: Catalog
  startObject(1);
  pushText("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // 2: Pages
  startObject(2);
  pushText("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  // 3: Page (A4 Landscape: 841.89 x 595.28 pt)
  startObject(3);
  pushText(
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
  );

  // 4: Image XObject (DCTDecode / JPEG)
  startObject(4);
  pushText(
    `<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`,
  );
  pushBytes(jpegBytes);
  pushText("\nendstream\nendobj\n");

  // 5: Content stream drawing full-bleed image
  const contentStream = "q 841.89 0 0 595.28 0 0 cm /Im0 Do Q\n";
  startObject(5);
  pushText(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  const xrefOffset = byteLength;
  pushText(`xref\n0 ${offsets.length}\n`);
  pushText("0000000000 65535 f \n");
  for (let i = 1; i < offsets.length; i += 1) {
    pushText(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  pushText(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  );

  return new Blob(chunks as BlobPart[], { type: "application/pdf" });
}

export async function exportCertificatePdf(cert: BayrsCertificate): Promise<void> {
  const canvas = renderCertificateCanvas(cert);
  const jpegBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error("PDF-Export fehlgeschlagen."));
      },
      "image/jpeg",
      0.96,
    );
  });

  const jpegBuffer = await jpegBlob.arrayBuffer();
  const pdfBlob = buildSinglePageA4PdfFromJpeg(
    new Uint8Array(jpegBuffer),
    canvas.width,
    canvas.height,
  );
  triggerBlobDownload(pdfBlob, `BAYRS-Zertifikat-${cert.id}.pdf`);
}
