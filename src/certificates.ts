import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import michaelSignatureUrl from "./assets/michael-signature.png";

export type CertificateTier = "bronze" | "silver" | "gold";

export interface BayrsCertificate {
  id: string;
  recipientName: string;
  issuedAt: string;
  score: number;
  totalQuestions: number;
  difficulty: "easy" | "medium" | "hard";
  tier?: CertificateTier;
  edition?: string;
  nameLocked?: boolean;
  signature?: string;
  verified: boolean;
}

export function getCertificateTier(
  cert: Pick<BayrsCertificate, "tier" | "totalQuestions" | "difficulty">,
): CertificateTier {
  if (cert.tier === "bronze" || cert.tier === "silver" || cert.tier === "gold") {
    return cert.tier;
  }
  if (cert.totalQuestions === 25 || cert.difficulty === "easy") return "bronze";
  if (cert.totalQuestions === 50 || cert.difficulty === "medium") return "silver";
  return "gold";
}

export function getCertificateTierRank(tier: CertificateTier): number {
  return tier === "gold" ? 3 : tier === "silver" ? 2 : 1;
}

export const certificateTierInfo: Record<
  CertificateTier,
  {
    label: string;
    badge: string;
    difficultyLabel: string;
    totalQuestions: 25 | 50 | 100;
    difficulty: "easy" | "medium" | "hard";
    accentColor: string;
    statement: string;
  }
> = {
  bronze: {
    label: "Bronze",
    badge: "BRONZE-ZERTIFIKAT",
    difficultyLabel: "Einfach · 25 Fragen",
    totalQuestions: 25,
    difficulty: "easy",
    accentColor: "#f59e0b",
    statement: "Hat alle 25 einfachen Fragen des BAYRS-Allgemeinwissen-Quiz erfolgreich bestanden.",
  },
  silver: {
    label: "Silber",
    badge: "SILBER-ZERTIFIKAT",
    difficultyLabel: "Mittel · 50 Fragen",
    totalQuestions: 50,
    difficulty: "medium",
    accentColor: "#cbd5e1",
    statement: "Hat alle 50 mittleren Fragen des BAYRS-Allgemeinwissen-Quiz erfolgreich bestanden.",
  },
  gold: {
    label: "Gold",
    badge: "GOLD-MEISTER-ZERTIFIKAT",
    difficultyLabel: "Schwer · 100 Fragen",
    totalQuestions: 100,
    difficulty: "hard",
    accentColor: "#67e8f9",
    statement: "Hat alle 100 schweren Fragen des BAYRS-Allgemeinwissen-Quiz erfolgreich bestanden.",
  },
};

const STORAGE_PREFIX = "bayrs-certificate-";
const MULTI_STORAGE_PREFIX = "bayrs-certificates-";
export type StoredCertificatesMap = Partial<Record<CertificateTier, BayrsCertificate>>;
const DEFAULT_CERT_VERIFY_PUBLIC_KEY_JWK =
  '{"key_ops":["verify"],"ext":true,"kty":"EC","x":"n3d-FFhAdO18K1-uqqDlAZYcgNrTzMOGNoH_bwh2I2I","y":"ruHvtfRygKiDqfkEoCzJO6124nduB11uYnVcOGZuZ6I","crv":"P-256"}';
const CERT_VERIFY_PUBLIC_KEY_JWK =
  import.meta.env.VITE_CERT_VERIFY_PUBLIC_KEY_JWK || DEFAULT_CERT_VERIFY_PUBLIC_KEY_JWK;

export function hasControlCharacters(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

export function isValidCertificateSignatureFormat(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{60,200}$/.test(value);
}

export function isValidCertificate(value: unknown): value is BayrsCertificate {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const validCombo =
    (record.totalQuestions === 25 && record.difficulty === "easy" && record.score === 25) ||
    (record.totalQuestions === 50 && record.difficulty === "medium" && record.score === 50) ||
    (record.totalQuestions === 100 && record.difficulty === "hard" && record.score === 100);

  return (
    typeof record.id === "string" &&
    /^[A-Za-z0-9-]{4,40}$/.test(record.id.trim()) &&
    typeof record.recipientName === "string" &&
    record.recipientName.trim().length <= 60 &&
    !hasControlCharacters(record.recipientName) &&
    typeof record.issuedAt === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(record.issuedAt) &&
    validCombo &&
    (record.tier === undefined || record.tier === "bronze" || record.tier === "silver" || record.tier === "gold") &&
    (record.edition === undefined || typeof record.edition === "string") &&
    (record.nameLocked === undefined || typeof record.nameLocked === "boolean") &&
    (record.signature === undefined || isValidCertificateSignatureFormat(record.signature)) &&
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

export function generateCertificateId(
  userId: string,
  issuedAt: string,
  tier: CertificateTier = "gold",
): string {
  const year = issuedAt.slice(0, 4) || String(new Date().getFullYear());
  let hash = 2166136261;
  const seed = tier === "gold" ? `${userId}:${issuedAt}:bayrs-100` : `${userId}:${issuedAt}:bayrs-${tier}`;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36).toUpperCase().padStart(4, "0").slice(-4);
  return `BAYRS-${year}-${suffix}`;
}

export function getHighestStoredCertificate(
  certs: StoredCertificatesMap,
): BayrsCertificate | null {
  return certs.gold ?? certs.silver ?? certs.bronze ?? null;
}

export function loadStoredCertificates(user: User | null): StoredCertificatesMap {
  if (!user) return {};
  const result: StoredCertificatesMap = {};

  const mergeEntry = (candidate: unknown) => {
    if (!isValidCertificate(candidate)) return;
    const tier = getCertificateTier(candidate);
    const existing = result[tier];
    if (!existing || (!existing.signature && candidate.signature)) {
      result[tier] = { ...candidate, tier };
    }
  };

  try {
    const rawMulti = window.localStorage.getItem(`${MULTI_STORAGE_PREFIX}${user.id}`);
    if (rawMulti) {
      const parsed: unknown = JSON.parse(rawMulti);
      if (typeof parsed === "object" && parsed !== null) {
        const record = parsed as Record<string, unknown>;
        mergeEntry(record.bronze);
        mergeEntry(record.silver);
        mergeEntry(record.gold);
      }
    }
  } catch {
    // Ignore storage access errors
  }

  try {
    const rawSingle = window.localStorage.getItem(`${STORAGE_PREFIX}${user.id}`);
    if (rawSingle) {
      mergeEntry(JSON.parse(rawSingle));
    }
  } catch {
    // Ignore storage access errors
  }

  const metaMulti = user.user_metadata?.bayrs_certificates;
  if (typeof metaMulti === "object" && metaMulti !== null) {
    const record = metaMulti as Record<string, unknown>;
    mergeEntry(record.bronze);
    mergeEntry(record.silver);
    mergeEntry(record.gold);
  }

  mergeEntry(user.user_metadata?.bayrs_certificate);
  return result;
}

export function loadStoredCertificate(user: User | null): BayrsCertificate | null {
  return getHighestStoredCertificate(loadStoredCertificates(user));
}

export async function persistCertificateForTier(
  user: User | null,
  cert: BayrsCertificate,
  existingMap: StoredCertificatesMap,
): Promise<{ nextMap: StoredCertificatesMap; syncedToCloud: boolean }> {
  const tier = getCertificateTier(cert);
  const nextMap: StoredCertificatesMap = {
    ...existingMap,
    [tier]: { ...cert, tier },
  };
  if (!user) return { nextMap, syncedToCloud: false };

  try {
    window.localStorage.setItem(`${MULTI_STORAGE_PREFIX}${user.id}`, JSON.stringify(nextMap));
    window.localStorage.setItem(`${STORAGE_PREFIX}${user.id}`, JSON.stringify(nextMap[tier]));
  } catch {
    // Ignore storage quota or private browsing errors
  }

  if (!supabase) return { nextMap, syncedToCloud: false };
  try {
    const { error } = await supabase.auth.updateUser({
      data: {
        bayrs_certificates: nextMap,
        bayrs_certificate: nextMap[tier],
      },
    });
    return { nextMap, syncedToCloud: !error };
  } catch {
    return { nextMap, syncedToCloud: false };
  }
}

export async function removeStoredCertificateForTier(
  user: User | null,
  tier: CertificateTier,
  existingMap: StoredCertificatesMap,
): Promise<{ nextMap: StoredCertificatesMap; syncedToCloud: boolean }> {
  const nextMap: StoredCertificatesMap = { ...existingMap };
  delete nextMap[tier];
  const fallbackCert = getHighestStoredCertificate(nextMap);
  if (!user) return { nextMap, syncedToCloud: false };

  try {
    if (Object.keys(nextMap).length === 0) {
      window.localStorage.removeItem(`${MULTI_STORAGE_PREFIX}${user.id}`);
    } else {
      window.localStorage.setItem(`${MULTI_STORAGE_PREFIX}${user.id}`, JSON.stringify(nextMap));
    }
    if (fallbackCert) {
      window.localStorage.setItem(`${STORAGE_PREFIX}${user.id}`, JSON.stringify(fallbackCert));
    } else {
      window.localStorage.removeItem(`${STORAGE_PREFIX}${user.id}`);
    }
  } catch {
    // Ignore storage access errors
  }

  if (!supabase) return { nextMap, syncedToCloud: false };
  try {
    const { error } = await supabase.auth.updateUser({
      data: {
        bayrs_certificates: nextMap,
        bayrs_certificate: fallbackCert,
      },
    });
    return { nextMap, syncedToCloud: !error };
  } catch {
    return { nextMap, syncedToCloud: false };
  }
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

export function canonicalCertificatePayload(
  cert: Pick<BayrsCertificate, "id" | "recipientName" | "issuedAt" | "totalQuestions" | "difficulty">,
): string {
  const total = cert.totalQuestions || 100;
  const diff = cert.difficulty || "hard";
  return [
    "bayrs-cert-v1",
    cert.id.trim(),
    cert.recipientName.trim(),
    cert.issuedAt.trim(),
    String(total),
    String(total),
    diff,
  ].join("|");
}

function fromBase64Url(value: string): Uint8Array | null {
  try {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export async function requestCertificateSignature(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.functions.invoke("sign-certificate", {
      body: {},
    });
    if (error || typeof data !== "object" || data === null) return null;
    const signature = (data as Record<string, unknown>).signature;
    return isValidCertificateSignatureFormat(signature) ? signature : null;
  } catch {
    return null;
  }
}

export async function verifyCertificateSignature(
  cert: Pick<BayrsCertificate, "id" | "recipientName" | "issuedAt" | "totalQuestions" | "difficulty" | "signature">,
): Promise<boolean> {
  if (!CERT_VERIFY_PUBLIC_KEY_JWK || !isValidCertificateSignatureFormat(cert.signature)) {
    return false;
  }
  if (typeof crypto === "undefined" || !crypto.subtle) {
    return false;
  }
  const signatureBytes = fromBase64Url(cert.signature);
  if (!signatureBytes) return false;

  try {
    const publicKeyJwk = JSON.parse(CERT_VERIFY_PUBLIC_KEY_JWK) as JsonWebKey;
    const publicKey = await crypto.subtle.importKey(
      "jwk",
      publicKeyJwk,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
    const payloadBytes = new TextEncoder().encode(canonicalCertificatePayload(cert));
    const sigBuffer = new Uint8Array(signatureBytes).buffer;
    return await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      publicKey,
      sigBuffer,
      payloadBytes,
    );
  } catch {
    return false;
  }
}

export function buildCertificateVerifyUrl(cert: BayrsCertificate): string {
  const tier = getCertificateTier(cert);
  const params = new URLSearchParams({
    id: cert.id,
    name: cert.recipientName.trim() || "BAYRS-Mitglied",
    date: cert.issuedAt,
  });
  if (tier !== "gold") {
    params.set("tier", tier);
  }
  if (isValidCertificateSignatureFormat(cert.signature)) {
    params.set("sig", cert.signature);
  }
  return `https://bayrs.eu/zertifikat.html?${params.toString()}`;
}

export function buildLinkedInAddToProfileUrl(cert: BayrsCertificate): string {
  const tier = getCertificateTier(cert);
  const tierMeta = certificateTierInfo[tier];
  const [yearStr, monthStr] = cert.issuedAt.split("-");
  const issueYear = String(Number(yearStr) || new Date().getFullYear());
  const issueMonth = String(Number(monthStr) || new Date().getMonth() + 1);
  const params = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: `BAYRS Allgemeinwissen-Zertifikat (${tierMeta.label})`,
    organizationName: "BAYRS",
    issueYear,
    issueMonth,
    certUrl: buildCertificateVerifyUrl(cert),
    certId: cert.id,
  });
  return `https://www.linkedin.com/profile/add?${params.toString()}`;
}

export function buildLinkedInSharePostUrl(cert: BayrsCertificate): string {
  const tier = getCertificateTier(cert);
  const tierMeta = certificateTierInfo[tier];
  const verifyUrl = buildCertificateVerifyUrl(cert);
  const text = `Ich habe das BAYRS-Allgemeinwissen-Quiz in der Stufe ${tierMeta.label} (${tierMeta.totalQuestions} Fragen) erfolgreich bestanden! Zertifikat-ID: ${cert.id} — ${verifyUrl}`;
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

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function renderCertificateCanvas(cert: BayrsCertificate): Promise<HTMLCanvasElement> {
  const width = 2400;
  const height = 1697;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas konnte nicht initialisiert werden.");

  const signatureImg = await loadImage(michaelSignatureUrl);
  const fontStack = '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const monoStack = '"SFMono-Regular", Consolas, "Liberation Mono", monospace';
  const padX = 168;

  // Deep Ocean Pulse Prestige background (full-bleed A4 landscape)
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#061026");
  bg.addColorStop(0.52, "#0b1b3b");
  bg.addColorStop(1, "#0e244c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Triple Aurora Glows
  const cyanGlow = ctx.createRadialGradient(width * 0.86, height * 0.12, 20, width * 0.86, height * 0.12, 920);
  cyanGlow.addColorStop(0, "rgba(6, 182, 212, 0.36)");
  cyanGlow.addColorStop(1, "rgba(6, 182, 212, 0)");
  ctx.fillStyle = cyanGlow;
  ctx.fillRect(0, 0, width, height);

  const mintGlow = ctx.createRadialGradient(width * 0.12, height * 0.88, 20, width * 0.12, height * 0.88, 820);
  mintGlow.addColorStop(0, "rgba(52, 211, 153, 0.24)");
  mintGlow.addColorStop(1, "rgba(52, 211, 153, 0)");
  ctx.fillStyle = mintGlow;
  ctx.fillRect(0, 0, width, height);

  const midGlow = ctx.createRadialGradient(width * 0.48, height * 0.44, 40, width * 0.48, height * 0.44, 980);
  midGlow.addColorStop(0, "rgba(59, 130, 246, 0.16)");
  midGlow.addColorStop(1, "rgba(59, 130, 246, 0)");
  ctx.fillStyle = midGlow;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural "B." watermark on right
  ctx.save();
  ctx.font = `800 540px ${fontStack}`;
  ctx.fillStyle = "rgba(103, 232, 249, 0.045)";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText("B.", width - 120, height * 0.48);
  ctx.restore();

  // Outer prestige frame + inner hairline frame
  ctx.save();
  drawRoundedRect(ctx, 52, 52, width - 104, height - 104, 44);
  ctx.strokeStyle = "rgba(103, 232, 249, 0.44)";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  drawRoundedRect(ctx, 78, 78, width - 156, height - 156, 32);
  ctx.strokeStyle = "rgba(103, 232, 249, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 4 glowing geometric corner brackets
  const bx1 = 78, by1 = 78, bx2 = width - 78, by2 = height - 78, blen = 48;
  ctx.strokeStyle = "rgba(103, 232, 249, 0.72)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  const corners: [number, number, number, number][] = [
    [bx1, by1, 1, 1],
    [bx2, by1, -1, 1],
    [bx1, by2, 1, -1],
    [bx2, by2, -1, -1],
  ];
  corners.forEach(([cx, cy, dx, dy]) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * blen);
    ctx.lineTo(cx, cy + dy * 18);
    ctx.quadraticCurveTo(cx, cy, cx + dx * 18, cy);
    ctx.lineTo(cx + dx * blen, cy);
    ctx.stroke();
  });
  ctx.restore();

  // Top bar: Wordmark + Subbrand (left) & Official Master Pill (right)
  ctx.textBaseline = "middle";
  ctx.font = `800 68px ${fontStack}`;
  ctx.fillStyle = "#f8fafc";
  ctx.textAlign = "left";
  ctx.fillText("bayrs", padX, 204);
  const bayrsWidth = ctx.measureText("bayrs").width;
  ctx.fillStyle = "#22d3ee";
  ctx.fillText(".", padX + bayrsWidth, 204);

  ctx.font = `600 20px ${monoStack}`;
  ctx.fillStyle = "rgba(125, 211, 252, 0.74)";
  ctx.fillText("EXCELLENCE AWARD", padX + bayrsWidth + 46, 212);

  const pillText = "OFFIZIELLES MEISTER-ZERTIFIKAT";
  ctx.font = `650 22px ${fontStack}`;
  const pillTextW = ctx.measureText(pillText).width;
  const pillW = pillTextW + 104;
  const pillX = width - padX - pillW;
  drawRoundedRect(ctx, pillX, 172, pillW, 64, 32);
  const pillGrad = ctx.createLinearGradient(pillX, 172, pillX + pillW, 236);
  pillGrad.addColorStop(0, "rgba(6, 182, 212, 0.26)");
  pillGrad.addColorStop(1, "rgba(52, 211, 153, 0.24)");
  ctx.fillStyle = pillGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(103, 232, 249, 0.48)";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(pillX + 36, 204, 8, 0, Math.PI * 2);
  ctx.fillStyle = "#34d399";
  ctx.fill();

  ctx.fillStyle = "#ecfeff";
  ctx.textAlign = "left";
  ctx.fillText(pillText, pillX + 60, 205);

  // Main editorial block
  const tier = getCertificateTier(cert);
  const tierMeta = certificateTierInfo[tier];
  const kickerText = cert.edition
    ? `✦ ${cert.edition.toUpperCase()} · ${tierMeta.badge}`
    : `✦ ${tierMeta.badge}`;
  ctx.font = `650 25px ${monoStack}`;
  ctx.fillStyle = tierMeta.accentColor;
  ctx.fillText(kickerText, padX, 420);

  const displayName = cert.recipientName.trim() || "BAYRS-Mitglied";
  let nameFontSize = 136;
  ctx.font = `800 ${nameFontSize}px ${fontStack}`;
  while (ctx.measureText(displayName).width > width - padX * 2 && nameFontSize > 56) {
    nameFontSize -= 4;
    ctx.font = `800 ${nameFontSize}px ${fontStack}`;
  }
  const nameGrad = ctx.createLinearGradient(padX, 485, padX + 980, 610);
  nameGrad.addColorStop(0, "#ffffff");
  nameGrad.addColorStop(0.58, "#a5f3fc");
  nameGrad.addColorStop(1, "#6ee7b7");
  ctx.save();
  ctx.shadowColor = "rgba(34, 211, 238, 0.28)";
  ctx.shadowBlur = 28;
  ctx.fillStyle = nameGrad;
  ctx.fillText(displayName, padX, 558);
  ctx.restore();

  ctx.font = `450 40px ${fontStack}`;
  ctx.fillStyle = "#cbdcf2";
  ctx.fillText(tierMeta.statement, padX, 682);

  // 4-column glass spec cards
  const cardTop = 835;
  const cardH = 196;
  const cardGap = 28;
  const cardW = (width - padX * 2 - cardGap * 3) / 4;
  const specs = [
    { label: "STATUS", value: "Bestanden", color: "#f8fafc", mono: false },
    { label: "STUFE", value: `${tierMeta.label} (${tierMeta.totalQuestions})`, color: tierMeta.accentColor, mono: false },
    { label: "AUSGESTELLT", value: formatCertificateDate(cert.issuedAt), color: "#f8fafc", mono: false },
    { label: "ZERTIFIKAT-ID", value: cert.id, color: "#6ee7b7", mono: true },
  ];

  specs.forEach((item, index) => {
    const cx = padX + index * (cardW + cardGap);
    drawRoundedRect(ctx, cx, cardTop, cardW, cardH, 28);
    ctx.fillStyle = "rgba(7, 16, 36, 0.56)";
    ctx.fill();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.24)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.font = `600 22px ${monoStack}`;
    ctx.fillStyle = "#7dd3fc";
    ctx.fillText(item.label, cx + 34, cardTop + 62);

    ctx.font = `700 ${item.mono ? 34 : 40}px ${item.mono ? monoStack : fontStack}`;
    ctx.fillStyle = item.color;
    ctx.fillText(item.value, cx + 34, cardTop + 132);
  });

  // Footer: Founder Signature (left) & Official Circular Seal (right)
  const sigLineY = 1385;
  if (signatureImg) {
    const sigTargetW = 460;
    const sigTargetH = (signatureImg.height / signatureImg.width) * sigTargetW;
    ctx.save();
    ctx.shadowColor = "rgba(34, 211, 238, 0.32)";
    ctx.shadowBlur = 18;
    ctx.drawImage(signatureImg, padX - 10, sigLineY - sigTargetH + 14, sigTargetW, sigTargetH);
    ctx.restore();
  }

  const lineGrad = ctx.createLinearGradient(padX, sigLineY, padX + 460, sigLineY);
  lineGrad.addColorStop(0, "rgba(103, 232, 249, 0.62)");
  lineGrad.addColorStop(1, "rgba(52, 211, 153, 0.14)");
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, sigLineY);
  ctx.lineTo(padX + 460, sigLineY);
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.font = `650 34px ${fontStack}`;
  ctx.fillStyle = "#f8fafc";
  ctx.fillText("Michael Bayr", padX, sigLineY + 46);
  ctx.font = `500 24px ${fontStack}`;
  ctx.fillStyle = "#9fb6d4";
  ctx.fillText("Gründer, bayrs.eu", padX, sigLineY + 86);

  // Official BAYRS Seal Pill on right
  const sealPillW = 410;
  const sealPillH = 148;
  const sealPillX = width - padX - sealPillW;
  const sealPillY = sigLineY - 46;
  drawRoundedRect(ctx, sealPillX, sealPillY, sealPillW, sealPillH, 74);
  ctx.fillStyle = "rgba(7, 18, 41, 0.64)";
  ctx.fill();
  ctx.strokeStyle = "rgba(52, 211, 153, 0.38)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const sealCx = sealPillX + 78;
  const sealCy = sealPillY + sealPillH / 2;
  ctx.save();
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.arc(sealCx, sealCy, 56, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(103, 232, 249, 0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.arc(sealCx, sealCy, 46, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(6, 182, 212, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(sealCx, sealCy, 34, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(52, 211, 153, 0.18)";
  ctx.fill();
  ctx.strokeStyle = "rgba(52, 211, 153, 0.6)";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(sealCx - 14, sealCy + 1);
  ctx.lineTo(sealCx - 4, sealCy + 11);
  ctx.lineTo(sealCx + 16, sealCy - 10);
  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = "left";
  ctx.font = `700 22px ${monoStack}`;
  ctx.fillStyle = "#6ee7b7";
  ctx.fillText("VERIFIZIERT", sealCx + 76, sealCy - 16);
  ctx.font = `650 34px ${fontStack}`;
  ctx.fillStyle = "#f8fafc";
  ctx.fillText("bayrs.eu", sealCx + 76, sealCy + 24);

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
  const canvas = await renderCertificateCanvas(cert);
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
  const canvas = await renderCertificateCanvas(cert);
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
