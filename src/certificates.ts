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

export async function exportCertificatePng(cert: BayrsCertificate): Promise<void> {
  const width = 2400;
  const height = 1700;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas konnte nicht initialisiert werden.");

  const fontStack = '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const monoStack = '"SFMono-Regular", Consolas, "Liberation Mono", monospace';

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#0b1322");
  bg.addColorStop(0.52, "#132238");
  bg.addColorStop(1, "#1a2e4a");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Ambient glows
  const blueGlow = ctx.createRadialGradient(width * 0.82, height * 0.2, 40, width * 0.82, height * 0.2, 780);
  blueGlow.addColorStop(0, "rgba(163, 197, 255, 0.22)");
  blueGlow.addColorStop(1, "rgba(163, 197, 255, 0)");
  ctx.fillStyle = blueGlow;
  ctx.fillRect(0, 0, width, height);

  const coralGlow = ctx.createRadialGradient(width * 0.16, height * 0.86, 40, width * 0.16, height * 0.86, 680);
  coralGlow.addColorStop(0, "rgba(255, 149, 104, 0.14)");
  coralGlow.addColorStop(1, "rgba(255, 149, 104, 0)");
  ctx.fillStyle = coralGlow;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural orbital rings
  ctx.save();
  ctx.strokeStyle = "rgba(163, 197, 255, 0.08)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.52, 860, 420, -0.22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.52, 680, 560, 0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer frame & inner hairline
  ctx.save();
  drawRoundedRect(ctx, 72, 72, width - 144, height - 144, 44);
  ctx.strokeStyle = "rgba(214, 184, 118, 0.55)";
  ctx.lineWidth = 3;
  ctx.stroke();

  drawRoundedRect(ctx, 98, 98, width - 196, height - 196, 30);
  ctx.strokeStyle = "rgba(163, 197, 255, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Top bar: Wordmark, Pill, Certificate ID
  ctx.textBaseline = "middle";
  ctx.font = `750 64px ${fontStack}`;
  ctx.fillStyle = "#f5f7fc";
  ctx.textAlign = "left";
  ctx.fillText("bayrs", 160, 195);
  const bayrsWidth = ctx.measureText("bayrs").width;
  ctx.fillStyle = "#a3c5ff";
  ctx.fillText(".", 160 + bayrsWidth, 195);

  // Center pill
  const pillText = "OFFIZIELLES MEISTER-ZERTIFIKAT";
  ctx.font = `600 22px ${monoStack}`;
  const pillTextWidth = ctx.measureText(pillText).width;
  const pillW = pillTextWidth + 68;
  const pillX = (width - pillW) / 2;
  drawRoundedRect(ctx, pillX, 165, pillW, 58, 29);
  ctx.fillStyle = "rgba(214, 184, 118, 0.12)";
  ctx.fill();
  ctx.strokeStyle = "rgba(214, 184, 118, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#f3d999";
  ctx.textAlign = "center";
  ctx.fillText(pillText, width / 2, 195);

  // Right ID
  ctx.textAlign = "right";
  ctx.font = `600 24px ${monoStack}`;
  ctx.fillStyle = "#a3c5ff";
  ctx.fillText(`ID: ${cert.id}`, width - 160, 195);

  // Edition badge (if present)
  let centerOffsetY = 0;
  if (cert.edition) {
    const edText = `✦ ${cert.edition.toUpperCase()}`;
    ctx.font = `600 22px ${monoStack}`;
    const edW = ctx.measureText(edText).width + 64;
    drawRoundedRect(ctx, (width - edW) / 2, 290, edW, 50, 25);
    ctx.fillStyle = "rgba(255, 149, 104, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 149, 104, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#ffb58f";
    ctx.textAlign = "center";
    ctx.fillText(edText, width / 2, 316);
    centerOffsetY = 48;
  }

  // Recipient block
  ctx.textAlign = "center";
  ctx.font = `600 24px ${monoStack}`;
  ctx.fillStyle = "#9fc4f6";
  ctx.fillText("VERLIEHEN AN", width / 2, 430 + centerOffsetY);

  const displayName = cert.recipientName.trim() || "BAYRS-Mitglied";
  let nameFontSize = 116;
  ctx.font = `750 ${nameFontSize}px ${fontStack}`;
  while (ctx.measureText(displayName).width > width - 420 && nameFontSize > 52) {
    nameFontSize -= 4;
    ctx.font = `750 ${nameFontSize}px ${fontStack}`;
  }
  ctx.fillStyle = "#ffffff";
  ctx.fillText(displayName, width / 2, 555 + centerOffsetY);

  // Divider line under name
  const lineGrad = ctx.createLinearGradient(width / 2 - 280, 0, width / 2 + 280, 0);
  lineGrad.addColorStop(0, "rgba(163, 197, 255, 0)");
  lineGrad.addColorStop(0.5, "rgba(214, 184, 118, 0.7)");
  lineGrad.addColorStop(1, "rgba(163, 197, 255, 0)");
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 280, 640 + centerOffsetY);
  ctx.lineTo(width / 2 + 280, 640 + centerOffsetY);
  ctx.stroke();

  // Statement
  ctx.font = `500 38px ${fontStack}`;
  ctx.fillStyle = "#d8e4f5";
  ctx.fillText(
    "für das fehlerfreie Bestehen aller 100 schweren Fragen",
    width / 2,
    720 + centerOffsetY,
  );
  ctx.fillText(
    "im BAYRS-Allgemeinwissen-Quiz",
    width / 2,
    776 + centerOffsetY,
  );

  // 3 Metadata Cards
  const cardY = 935;
  const cardW = 620;
  const cardH = 180;
  const gap = 50;
  const startX = (width - (cardW * 3 + gap * 2)) / 2;
  const metaItems = [
    { label: "ERGEBNIS", value: "100 / 100 (100 %)" },
    { label: "SCHWIERIGKEIT", value: "Schwer" },
    { label: "AUSGESTELLT AM", value: formatCertificateDate(cert.issuedAt) },
  ];

  metaItems.forEach((item, index) => {
    const cx = startX + index * (cardW + gap);
    drawRoundedRect(ctx, cx, cardY, cardW, cardH, 24);
    ctx.fillStyle = "rgba(13, 22, 37, 0.68)";
    ctx.fill();
    ctx.strokeStyle = "rgba(163, 197, 255, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.font = `600 21px ${monoStack}`;
    ctx.fillStyle = "#96adc9";
    ctx.fillText(item.label, cx + cardW / 2, cardY + 58);

    ctx.font = `700 34px ${fontStack}`;
    ctx.fillStyle = "#f5f8fd";
    ctx.fillText(item.value, cx + cardW / 2, cardY + 116);
  });

  // Footer: Signature (left), Seal (center), Verify URL (right)
  const footerY = 1390;

  // Signature stroke
  ctx.save();
  ctx.strokeStyle = "#a3c5ff";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(165, footerY - 38);
  ctx.bezierCurveTo(190, footerY - 82, 210, footerY - 12, 232, footerY - 58);
  ctx.bezierCurveTo(255, footerY - 96, 274, footerY - 22, 305, footerY - 46);
  ctx.bezierCurveTo(340, footerY - 70, 365, footerY - 25, 425, footerY - 44);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = "rgba(163, 197, 255, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(160, footerY - 10);
  ctx.lineTo(470, footerY - 10);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.font = `650 26px ${fontStack}`;
  ctx.fillStyle = "#f5f7fc";
  ctx.fillText("Michael Bayr", 160, footerY + 28);
  ctx.font = `500 20px ${monoStack}`;
  ctx.fillStyle = "#96adc9";
  ctx.fillText("GRÜNDER · BAYRS.EU", 160, footerY + 64);

  // Geometric verification seal in center
  const sealX = width / 2;
  const sealY = footerY + 12;
  ctx.save();
  ctx.strokeStyle = "rgba(214, 184, 118, 0.72)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = "rgba(163, 197, 255, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.font = `700 24px ${monoStack}`;
  ctx.fillStyle = "#f3d999";
  ctx.fillText("BAYRS", sealX, sealY - 24);
  ctx.font = `750 28px ${monoStack}`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("100/100", sealX, sealY + 8);
  ctx.font = `600 16px ${monoStack}`;
  ctx.fillStyle = "#66c59c";
  ctx.fillText("VERIFIZIERT", sealX, sealY + 38);

  // Right verification URL
  ctx.textAlign = "right";
  ctx.font = `600 22px ${monoStack}`;
  ctx.fillStyle = "#a3c5ff";
  ctx.fillText("VERIFIZIERUNG", width - 160, footerY - 6);
  ctx.font = `500 22px ${monoStack}`;
  ctx.fillStyle = "#d8e4f5";
  ctx.fillText("bayrs.eu/zertifikat.html", width - 160, footerY + 30);
  ctx.font = `500 19px ${monoStack}`;
  ctx.fillStyle = "#96adc9";
  ctx.fillText(cert.id, width - 160, footerY + 64);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error("PNG-Export fehlgeschlagen."));
    }, "image/png");
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `BAYRS-Zertifikat-${cert.id}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
