// Servidor estático y navegador para los tests.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const puppeteer = require("puppeteer-core");

const ROOT = path.resolve(__dirname, "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
      if (p.endsWith("/")) p += "index.html";
      const file = path.join(ROOT, p);
      if (!file.startsWith(ROOT) || file.includes(`${path.sep}tests${path.sep}`)) { res.writeHead(403); return res.end(); }
      fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); return res.end("404"); }
        res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
        res.end(data);
      });
    });
    srv.listen(0, "127.0.0.1", () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/` }));
  });
}

const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const launch = () => puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--no-sandbox"] });

// Página con móvil de 390 px. Recoge errores de consola y violaciones de CSP.
async function newPage(browser, { offline = false } = {}) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    // Sin conexión, los fallos de red hacia Supabase son esperados
    if (offline && (m.text().startsWith("Failed to load resource") || m.text() === "JSHandle@error")) return;
    page.errors.push(m.text());
  });
  await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
  if (offline) {
    // Bloquea Supabase para que los tests locales no toquen el servidor real
    await page.setRequestInterception(true);
    page.on("request", (r) => (r.url().includes("supabase.co") ? r.abort() : r.continue()));
  }
  return page;
}

module.exports = { startServer, launch, newPage, ROOT };
