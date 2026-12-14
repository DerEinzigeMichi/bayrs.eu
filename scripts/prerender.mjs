import fs from "node:fs";
import path from "node:path";
import { createServer } from "vite";

const distDir = path.resolve("dist");
const assetsDir = path.join(distDir, "assets");

const publicPages = [
  "index.html",
  "about.html",
  "contact.html",
  "impressum.html",
  "datenschutz.html",
  "nutzungsbedingungen.html",
];

function buildAssetMap() {
  const map = new Map();
  if (!fs.existsSync(assetsDir)) return map;

  for (const filename of fs.readdirSync(assetsDir)) {
    const match = /^(.+)-[A-Za-z0-9_-]+(\.[a-z0-9]+)$/i.exec(filename);
    if (match) {
      const originalName = `${match[1]}${match[2]}`;
      map.set(`/src/assets/${originalName}`, `./assets/${filename}`);
    }
  }
  return map;
}

const assetMap = buildAssetMap();
const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "error",
});

try {
  const { renderPage } = await server.ssrLoadModule("/src/entry-prerender.tsx");

  for (const page of publicPages) {
    const filePath = path.join(distDir, page);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing built HTML file: ${filePath}`);
    }

    let rendered = renderPage(page);
    for (const [devPath, distPath] of assetMap.entries()) {
      rendered = rendered.split(devPath).join(distPath);
    }

    if (rendered.length < 500) {
      throw new Error(`Pre-rendered HTML for ${page} is unexpectedly short (${rendered.length} chars)`);
    }
    if (rendered.includes("/src/assets/")) {
      throw new Error(`Unresolved /src/assets/ path remained in ${page}`);
    }

    const template = fs.readFileSync(filePath, "utf8");
    const marker = '<div id="root"></div>';
    if (!template.includes(marker)) {
      throw new Error(`Root mount marker not found in ${filePath}`);
    }

    const updated = template.replace(marker, `<div id="root">${rendered}</div>`);
    fs.writeFileSync(filePath, updated, "utf8");
    console.log(`Pre-rendered ${page} (${rendered.length} chars)`);
  }
} finally {
  await server.close();
}
