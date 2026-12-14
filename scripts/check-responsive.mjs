import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import net from "node:net";
import { spawn, execSync } from "node:child_process";

const ROOT_DIR = process.cwd();
const DIST_DIR = path.join(ROOT_DIR, "dist");

const PAGES = {
  index: "index.html",
  about: "about.html",
  contact: "contact.html",
  quiz: "quiz.html",
  konto: "konto.html",
  zertifikat: "zertifikat.html",
  datenschutz: "datenschutz.html",
  impressum: "impressum.html",
  nutzungsbedingungen: "nutzungsbedingungen.html",
};

const VIEWPORTS = [
  { name: "mobile", width: 360, height: 800, mobile: true },
  { name: "tablet-portrait", width: 768, height: 1024, mobile: true },
  { name: "tablet-landscape", width: 1024, height: 768, mobile: false },
  { name: "laptop", width: 1280, height: 800, mobile: false },
  { name: "full-hd", width: 1920, height: 1080, mobile: false },
  { name: "ultrawide", width: 2560, height: 1440, mobile: false },
];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error("Kein lokaler Chrome/Edge-Browser gefunden. Setze optional CHROME_PATH.");
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const address = srv.address();
      const port = typeof address === "object" && address ? address.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

function startStaticServer(distDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = (req.url || "/").split("?")[0];
      let relPath = decodeURIComponent(reqUrl);
      if (relPath === "/") relPath = "/index.html";

      const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, "");
      let filePath = path.join(distDir, safePath);
      if (!filePath.startsWith(distDir)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }

      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }

      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });

    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      resolve({ server, port });
    });
  });
}

function runGit(command) {
  try {
    return execSync(command, { cwd: ROOT_DIR, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

function detectChangedPages() {
  const statusOut = runGit("git status --porcelain");
  const changedFiles = [];
  let diffSource = "";

  if (statusOut) {
    for (const line of statusOut.split(/\r?\n/)) {
      const trimmed = line.slice(3).trim();
      if (trimmed) changedFiles.push(trimmed.replace(/^.* -> /, ""));
    }
    diffSource = runGit("git diff --unified=0 -- src/style.css src/App.tsx");
  } else {
    const lastCommitFiles = runGit("git diff --name-only HEAD~1..HEAD");
    for (const file of lastCommitFiles.split(/\r?\n/)) {
      if (file.trim()) changedFiles.push(file.trim());
    }
    diffSource = runGit("git diff --unified=0 HEAD~1..HEAD -- src/style.css src/App.tsx");
  }

  const selected = new Set();

  for (const file of changedFiles) {
    const f = file.toLowerCase();
    if (f === "about.html" || f.includes("michael-mountain") || f.includes("michael-peak") || f.includes("michael-signature")) {
      selected.add("about");
    }
    if (f === "contact.html" || f.includes("michael-contact")) {
      selected.add("contact");
    }
    if (f === "index.html" || f.includes("michael-bayr") || f.includes("bayrs-logo")) {
      selected.add("index");
    }
    if (f === "quiz.html" || f.includes("quizpage") || f.includes("quizquestions")) {
      selected.add("quiz");
    }
    if (f === "konto.html" || f.includes("authpage") || f.includes("supabase")) {
      selected.add("konto");
    }
    if (f === "zertifikat.html" || f.includes("certificate")) {
      selected.add("zertifikat");
    }
    if (f === "datenschutz.html") selected.add("datenschutz");
    if (f === "impressum.html") selected.add("impressum");
    if (f === "nutzungsbedingungen.html") selected.add("nutzungsbedingungen");
  }

  if (diffSource) {
    if (/\.about-|AboutPage/i.test(diffSource)) selected.add("about");
    if (/\.contact-|ContactPage/i.test(diffSource)) selected.add("contact");
    if (/\.home-|\.profile-|\.hero|HomePage/i.test(diffSource)) selected.add("index");
    if (/\.quiz-|QuizPage/i.test(diffSource)) selected.add("quiz");
    if (/\.account-|AuthPage/i.test(diffSource)) selected.add("konto");
    if (/\.cert-|\.bayrs-cert-|CertificatePage/i.test(diffSource)) selected.add("zertifikat");
    if (/\.legal-|PrivacyPage/i.test(diffSource)) selected.add("datenschutz");
    if (/\.legal-|ImprintPage/i.test(diffSource)) selected.add("impressum");
    if (/\.legal-|TermsPage/i.test(diffSource)) selected.add("nutzungsbedingungen");
  }

  if (selected.size === 0) {
    return ["index", "about", "contact"];
  }
  return [...selected];
}

function resolveRequestedPages(args) {
  const cleanArgs = args.filter((a) => a !== "--");
  if (cleanArgs.length === 0 || cleanArgs.includes("--changed")) {
    return { pages: detectChangedPages(), mode: "auto (--changed)" };
  }
  if (cleanArgs.includes("all")) {
    return { pages: Object.keys(PAGES), mode: "all" };
  }

  const pages = [];
  for (const raw of cleanArgs) {
    const key = raw.replace(/\.html$/i, "").toLowerCase();
    if (!PAGES[key]) {
      throw new Error(`Unbekannte Seite "${raw}". Verfügbar: ${Object.keys(PAGES).join(", ")}, all, --changed`);
    }
    if (!pages.includes(key)) pages.push(key);
  }
  return { pages, mode: "explicit" };
}

async function waitForDevToolsTarget(debugPort, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const pageTarget = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (pageTarget) return pageTarget.webSocketDebuggerUrl;
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  throw new Error(`DevTools WebSocket auf Port ${debugPort} nicht rechtzeitig erreichbar.`);
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();

    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener("open", () => resolve());
      this.ws.addEventListener("error", (err) => reject(err));
    });

    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) {
          fn(msg.params || {});
        }
      }
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  waitForEvent(method, timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Timeout beim Warten auf ${method}`));
      }, timeoutMs);
      const handler = (params) => {
        clearTimeout(timer);
        const list = this.listeners.get(method) || [];
        this.listeners.set(method, list.filter((f) => f !== handler));
        resolve(params);
      };
      this.on(method, handler);
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

async function checkPageViewport(cdp, baseUrl, pageKey, viewport) {
  const file = PAGES[pageKey];
  const url = `${baseUrl}/${file}`;
  const runtimeErrors = [];
  const failedRequests = [];

  const onException = (p) => {
    const desc = p?.exceptionDetails?.exception?.description || p?.exceptionDetails?.text || "Runtime exception";
    runtimeErrors.push(desc.split("\n")[0]);
  };
  const onLog = (p) => {
    if (p?.entry?.level === "error") {
      runtimeErrors.push(p.entry.text || "Console error");
    }
  };
  const onResponse = (p) => {
    const respUrl = p?.response?.url || "";
    const status = p?.response?.status || 0;
    if (respUrl.startsWith(baseUrl) && status >= 400) {
      failedRequests.push(`${status} ${respUrl.replace(baseUrl, "")}`);
    }
  };

  cdp.on("Runtime.exceptionThrown", onException);
  cdp.on("Log.entryAdded", onLog);
  cdp.on("Network.responseReceived", onResponse);

  try {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: viewport.width,
      height: viewport.height,
      deviceScaleFactor: 1,
      mobile: viewport.mobile,
    });

    const loadPromise = cdp.waitForEvent("Page.loadEventFired", 10000);
    await cdp.send("Page.navigate", { url });
    await loadPromise;

    const evalRes = await cdp.send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;

        window.scrollTo(0, document.body.scrollHeight);
        await new Promise((r) => setTimeout(r, 120));
        const imgs = Array.from(document.querySelectorAll("img"));
        for (const img of imgs) {
          if (img.loading === "lazy" && (!img.complete || img.naturalWidth === 0)) {
            img.scrollIntoView({ block: "center" });
            await new Promise((r) => setTimeout(r, 60));
          }
        }
        await Promise.all(imgs.map((img) => (img.complete && img.naturalWidth > 0) ? Promise.resolve() : new Promise((res) => {
          img.addEventListener("load", res, { once: true });
          img.addEventListener("error", res, { once: true });
          setTimeout(res, 2500);
        })));
        window.scrollTo(0, 0);
        await new Promise((r) => setTimeout(r, 120));

        const innerW = window.innerWidth;
        const docScrollW = document.documentElement.scrollWidth;
        let maxRight = 0;
        let overflowEl = null;

        const all = document.querySelectorAll("body *");
        for (const el of all) {
          const style = getComputedStyle(el);
          if (style.display === "none" || style.visibility === "hidden") continue;
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          if (rect.right > maxRight) maxRight = rect.right;
          if (!overflowEl && rect.right > innerW + 1.5) {
            overflowEl = el.tagName.toLowerCase() + (el.className ? "." + String(el.className).trim().split(/\\s+/).join(".") : "");
          }
        }

        const brokenImgs = imgs
          .filter((img) => {
            const st = getComputedStyle(img);
            return st.display !== "none" && (!img.complete || img.naturalWidth === 0);
          })
          .map((img) => img.getAttribute("src") || img.alt || "img");

        const hiddenCheckSelectors = ["main", ".legal-copy", ".about-letter-card", ".contact-page"];
        const invisibleBlocks = [];
        for (const sel of hiddenCheckSelectors) {
          const el = document.querySelector(sel);
          if (el) {
            const op = parseFloat(getComputedStyle(el).opacity || "1");
            if (op < 0.9) invisibleBlocks.push(sel + " (opacity=" + op + ")");
          }
        }

        let centerDiff = null;
        const layoutW = document.documentElement.clientWidth || innerW;
        if (innerW >= 1920) {
          const headerInner = document.querySelector(".header-inner");
          if (headerInner) {
            const hr = headerInner.getBoundingClientRect();
            centerDiff = Math.abs(hr.left - (layoutW - hr.right));
          }
        }

        return {
          innerW,
          docScrollW,
          maxRight: Math.round(maxRight * 10) / 10,
          overflowEl,
          brokenImgs,
          invisibleBlocks,
          centerDiff: centerDiff === null ? null : Math.round(centerDiff * 10) / 10,
        };
      })()`,
    });

    const data = evalRes?.result?.value;
    const issues = [];
    if (!data) {
      issues.push("Keine Auswertungsdaten erhalten");
    } else {
      if (data.docScrollW > data.innerW + 1) {
        issues.push(`scrollWidth ${data.docScrollW} > innerWidth ${data.innerW}`);
      }
      if (data.overflowEl) {
        issues.push(`Element ragt rechts heraus: ${data.overflowEl} (maxRight=${data.maxRight})`);
      }
      if (data.brokenImgs.length > 0) {
        issues.push(`Defekte Bilder: ${data.brokenImgs.join(", ")}`);
      }
      if (data.invisibleBlocks.length > 0) {
        issues.push(`Unsichtbare Blöcke: ${data.invisibleBlocks.join(", ")}`);
      }
      if (data.centerDiff !== null && data.centerDiff > 2.5) {
        issues.push(`Header nicht zentriert (diff=${data.centerDiff}px)`);
      }
    }
    if (runtimeErrors.length > 0) {
      issues.push(`JS/Console-Fehler: ${runtimeErrors[0]}`);
    }
    if (failedRequests.length > 0) {
      issues.push(`Fehlgeschlagene Requests: ${failedRequests.join(", ")}`);
    }

    return {
      page: file,
      viewport: `${viewport.width}x${viewport.height}`,
      ok: issues.length === 0,
      issues,
      scrollW: data?.docScrollW ?? 0,
      innerW: data?.innerW ?? viewport.width,
    };
  } finally {
    cdp.listeners.set("Runtime.exceptionThrown", (cdp.listeners.get("Runtime.exceptionThrown") || []).filter((f) => f !== onException));
    cdp.listeners.set("Log.entryAdded", (cdp.listeners.get("Log.entryAdded") || []).filter((f) => f !== onLog));
    cdp.listeners.set("Network.responseReceived", (cdp.listeners.get("Network.responseReceived") || []).filter((f) => f !== onResponse));
  }
}

async function main() {
  const startedAt = Date.now();
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error("dist/ existiert nicht. Bitte zuerst `npm run build` ausführen.");
  }

  const { pages, mode } = resolveRequestedPages(process.argv.slice(2));
  const browserPath = findBrowserExecutable();
  const debugPort = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "bayrs-resp-"));
  const { server, port: serverPort } = await startStaticServer(DIST_DIR);
  const baseUrl = `http://127.0.0.1:${serverPort}`;

  let browserProc = null;
  let cdp = null;

  try {
    browserProc = spawn(
      browserPath,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-first-run",
        "--no-default-browser-check",
        `--remote-debugging-port=${debugPort}`,
        `--user-data-dir=${userDataDir}`,
        "about:blank",
      ],
      { stdio: "ignore" }
    );

    const wsUrl = await waitForDevToolsTarget(debugPort);
    cdp = new CDPClient(wsUrl);
    await cdp.ready;
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");
    await cdp.send("Network.enable");

    console.log(`Responsive-Check [${mode}] -> Seiten: ${pages.map((p) => PAGES[p]).join(", ")}`);
    const results = [];
    for (const pageKey of pages) {
      for (const vp of VIEWPORTS) {
        const res = await checkPageViewport(cdp, baseUrl, pageKey, vp);
        results.push(res);
        const tag = res.ok ? "PASS" : "FAIL";
        const detail = res.ok ? `${res.scrollW}/${res.innerW}px` : res.issues.join(" | ");
        console.log(`[${tag}] ${res.page.padEnd(24)} ${res.viewport.padEnd(10)} ${detail}`);
      }
    }

    const failed = results.filter((r) => !r.ok);
    const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(2);
    console.log(`\nErgebnis: ${results.length - failed.length}/${results.length} bestanden in ${elapsedSec}s`);

    if (failed.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    if (cdp) cdp.close();
    if (browserProc && !browserProc.killed) {
      browserProc.kill("SIGTERM");
    }
    server.close();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup lock
    }
  }
}

main().catch((err) => {
  console.error("Fehler im Responsive-Check:", err.message || err);
  process.exit(1);
});
