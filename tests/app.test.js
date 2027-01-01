// Tests de la app sin conexión a Supabase: funcionamiento, accesibilidad y seguridad del navegador.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { startServer, launch, newPage, ROOT } = require("./helpers");

let server, browser;
before(async () => { server = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); server?.srv.close(); });

// Por defecto, el móvil ya ha elegido tripulante (Adrián)
const open = async ({ me = "adrian", ...opts } = {}) => {
  const page = await newPage(browser, { offline: true, ...opts });
  if (me) await page.evaluateOnNewDocument((m) => { if (!localStorage.getItem("gdn-me")) localStorage.setItem("gdn-me", m); }, me);
  await page.goto(server.url, { waitUntil: "networkidle0" });
  return page;
};
const pressed = (page, id) => page.$eval(id, (e) => e.getAttribute("aria-pressed"));

// ───────── Funcionamiento ─────────

test("carga sin errores y muestra 9 casillas, 5 retos y 5 preguntas", async () => {
  const page = await open();
  assert.equal(await page.$$eval(".cell", (c) => c.length), 9);
  assert.equal(await page.$$eval(".reto", (c) => c.length), 5);
  assert.equal(await page.$$eval(".q", (c) => c.length), 5);
  assert.equal(await page.$$eval(".pass", (c) => c.length), 3);
  assert.deepEqual(page.errors, []);
});

test("los billetes muestran la tripulación correcta", async () => {
  const page = await open();
  const names = await page.$$eval("#passes .pass .name", (n) => n.map((x) => x.textContent.trim()));
  assert.deepEqual(names, ["PilotoGUTIÉRREZ ADRIÁN", "CopilotoGUTIÉRREZ ANTONIO", "Cabin crewMARTÍN MARI"]);
  const seats = await page.$$eval("#passes .pass .seat b", (n) => n.map((x) => x.textContent.trim()));
  assert.deepEqual(seats, ["Piloto al mando", "Segundo al mando", "Jump seat"]);
});

test("marcar una casilla actualiza el contador, el estado y la pista", async () => {
  const page = await open();
  await page.click("#cell-0");
  assert.equal(await pressed(page, "#cell-0"), "true");
  assert.deepEqual(await page.$$eval(".stubN", (n) => n.map((x) => x.textContent)), ["1", "1", "1"]);
  assert.match(await page.$eval("#panelTitle", (e) => e.textContent), /Fuente de Neptuno/);
  await page.click("#cell-0");
  assert.equal(await pressed(page, "#cell-0"), "false");
});

test("tres en raya muestra «¡1 línea!» y las nueve muestran «¡BINGO!»", async () => {
  const page = await open();
  for (const i of [0, 1, 2]) await page.click(`#cell-${i}`);
  assert.equal(await page.$eval("#banner", (e) => e.textContent), "¡1 línea!");
  for (const i of [3, 4, 5, 6, 7, 8]) await page.click(`#cell-${i}`);
  assert.match(await page.$eval("#banner", (e) => e.textContent), /BINGO/);
});

test("el progreso se guarda al recargar", async () => {
  const page = await open();
  await page.click("#cell-4");
  await page.reload({ waitUntil: "networkidle0" });
  assert.equal(await pressed(page, "#cell-4"), "true");
});

test("retos: se marcan y desmarcan", async () => {
  const page = await open();
  await page.click("#t-retos");
  await page.click("#reto-0-2");
  assert.equal(await pressed(page, "#reto-0-2"), "true");
  await page.click("#reto-0-2");
  assert.equal(await pressed(page, "#reto-0-2"), "false");
});

test("preguntas: responder muestra la explicación y no deja cambiar la respuesta", async () => {
  const page = await open();
  await page.click("#t-quiz");
  await page.click("#q0-o1"); // correcta: Lech Wałęsa
  assert.match(await page.$eval("#why-0", (e) => e.textContent), /^¡Correcto!/);
  assert.equal(await page.evaluate(() => document.activeElement.id), "why-0", "el foco va a la explicación");
  await page.click("#q0-o0");
  assert.match(await page.$eval("#why-0", (e) => e.textContent), /^¡Correcto!/, "la respuesta no cambia");
  await page.click("#q4-o0"); // incorrecta
  assert.match(await page.$eval("#why-4", (e) => e.textContent), /^Casi/);
  assert.equal(await page.$eval("#score", (e) => e.textContent), "Tus aciertos, Adrián: 1 de 2 respondidas");
});

test("empezar de cero pide confirmación y borra todo", async () => {
  const page = await open();
  await page.click("#cell-1");
  await page.click(".more summary");
  await page.click("#resetBtn");
  assert.equal(await page.evaluate(() => document.activeElement.id), "noBtn", "el foco va a Cancelar");
  await page.click("#noBtn");
  assert.equal(await pressed(page, "#cell-1"), "true", "cancelar no borra");
  await page.click("#resetBtn");
  await page.click("#yesBtn");
  assert.equal(await pressed(page, "#cell-1"), "false");
  assert.equal(await page.evaluate(() => document.activeElement.id), "resetBtn");
});

test("no pide código de vuelo, y sin cobertura sigue funcionando", async () => {
  const page = await open();
  assert.equal(await page.$eval("#join", (e) => e.hidden), true, "sin formulario de código");
  await page.click("#cell-5");
  assert.equal(await pressed(page, "#cell-5"), "true", "se puede marcar sin conexión");
  assert.notEqual(await page.$eval("#sync", (e) => e.dataset.state), "ok", "avisa de que no está sincronizado");
});

test("deslizar hacia abajo actualiza sin recargar la página", async () => {
  const page = await open();
  await page.evaluate(() => { window.__marca = 1; });
  await page.touchscreen.touchStart(200, 150);
  for (let y = 160; y <= 420; y += 20) await page.touchscreen.touchMove(200, y);
  assert.equal(await page.$eval("#ptrTxt", (e) => e.textContent), "Suelta para recargar");
  await page.touchscreen.touchEnd();
  await page.waitForFunction(() => document.querySelector("#toast").textContent !== "", { timeout: 10000 });
  assert.equal(await page.evaluate(() => window.__marca), 1, "no ha recargado la página");
  assert.equal(await page.$eval("#ptr", (e) => e.classList.contains("loading")), false, "el indicador se recoge");
});

test("un deslizamiento corto no recarga", async () => {
  const page = await open();
  await page.evaluate(() => { window.__marca = 1; });
  await page.touchscreen.touchStart(200, 150);
  await page.touchscreen.touchMove(200, 200);
  await page.touchscreen.touchEnd();
  await new Promise((r) => setTimeout(r, 800));
  assert.equal(await page.evaluate(() => window.__marca), 1);
});

// ───────── Tripulante y bienvenida ─────────

test("primera vez: Empezar el embarque → ¿Quién eres? → imprime los billetes", async () => {
  const page = await open({ me: null });
  assert.equal(await page.$eval("#onb", (e) => e.hidden), false, "sale la bienvenida");
  assert.equal(await page.$eval(".scroller", (e) => e.inert), true, "el resto de la app queda inactivo");
  await page.click("#onbBegin");
  assert.equal(await page.evaluate(() => document.activeElement.id), "onbWhoTitle");
  await page.click('.who button[data-p="mari"]');
  await page.waitForFunction(() => /billete 1 de 3/.test(document.querySelector("#onbPrintTitle").textContent));
  await page.waitForFunction(() => /billete 2 de 3/.test(document.querySelector("#onbPrintTitle").textContent), { timeout: 5000 });
  await page.waitForSelector("#onbGo:not([hidden])", { timeout: 15000 });
  assert.equal(await page.$$eval("#onbPasses .pass", (p) => p.length), 3, "imprime los tres billetes");
  assert.equal(await page.$eval("#onbPasses .pass:last-child", (p) => p.dataset.p), "mari", "el suyo queda encima");
  assert.ok(await page.$("#onbPasses .stampd"), "sello de embarque confirmado");
  assert.equal(await page.$eval("#onbPrintTitle", (e) => e.textContent), "¡A bordo, Mari!");
  await page.click("#onbGo");
  assert.equal(await page.$eval("#onb", (e) => e.hidden), true);
  assert.equal(await page.$eval("#meName", (e) => e.textContent), "Mari");
  assert.equal(await page.$eval("#passes .pass:first-child", (p) => p.dataset.p), "mari", "su billete, el primero");
  assert.equal(await page.$(".me-tag"), null, "sin etiqueta «Tú»");
  assert.equal(await page.$$eval("#passes .pass", (p) => p.length), 3, "se ven los tres billetes");
  await page.reload({ waitUntil: "networkidle0" });
  assert.equal(await page.$eval("#onb", (e) => e.hidden), true, "no vuelve a salir");
  await page.click("#replayBtn");
  assert.equal(await page.$eval("#onbStart", (e) => e.hidden), false, "se puede volver a ver con el botón");
});

test("la respuesta se queda guardada aunque el servidor no la acepte todavía", async () => {
  const page = await newPage(browser);
  await page.evaluateOnNewDocument(() => localStorage.setItem("gdn-me", "adrian"));
  await page.setRequestInterception(true);
  // Simula un Supabase sin la columna ni la función de respuestas por persona
  page.on("request", (r) => {
    const u = r.url();
    if (u.includes("/rest/v1/rpc/answer_quiz_by")) return r.respond({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202", message: "Could not find the function" }) });
    if (u.includes("/rest/v1/progress") && u.includes("quiz_by")) return r.respond({ status: 400, contentType: "application/json", body: JSON.stringify({ code: "42703", message: "column progress.quiz_by does not exist" }) });
    r.continue();
  });
  await page.goto(server.url, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => ["ok", "error", "offline"].includes(document.querySelector("#sync").dataset.state), { timeout: 20000 });
  await page.click("#t-quiz");
  await page.click("#q1-o0");
  await new Promise((r) => setTimeout(r, 3000)); // deja que sincronice
  assert.ok(await page.$("#why-1"), "la respuesta sigue marcada");
  await page.reload({ waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 3000));
  await page.click("#t-quiz");
  assert.ok(await page.$("#why-1"), "y sigue tras recargar");
});

test("cada tripulante tiene sus propias preguntas", async () => {
  const page = await open();
  await page.click("#t-quiz");
  const first = () => page.$eval("#qh-0", (e) => e.textContent);
  assert.match(await first(), /aeropuerto/, "Adrián: aviones");
  assert.match(await page.$eval("#quizIntro", (e) => e.textContent), /Adrián/);
  for (const [p, re] of [["mari", /Malbork/], ["antonio", /aeropuerto/]]) {
    await page.click("#changeMe");
    await page.click(`.who button[data-p="${p}"]`);
    await page.waitForSelector("#onbGo:not([hidden])", { timeout: 15000 });
    await page.click("#onbGo");
    assert.match(await first(), re, p);
  }
});

test("las respuestas de antes del cambio de preguntas se descartan", async () => {
  const page = await open();
  await page.evaluate(() => localStorage.setItem("gdansk-bingo-v2", JSON.stringify({ bingo: [1], retos: [], quizBy: { adrian: { 0: 1 }, antonio: { 2: 0 } } })));
  await page.reload({ waitUntil: "networkidle0" });
  await page.click("#t-quiz");
  assert.equal(await page.$("#why-0"), null, "Adrián: sin respuestas antiguas");
  const st = await page.evaluate(() => JSON.parse(localStorage.getItem("gdansk-bingo-v2")).quizBy.antonio);
  assert.deepEqual(st, { 2: 0 }, "Antonio conserva las suyas");
  assert.equal(await page.$eval("#cell-1", (e) => e.getAttribute("aria-pressed")), "true", "el bingo se conserva");
});

test("cada tripulante guarda sus propias respuestas", async () => {
  const page = await open();
  await page.click("#t-quiz");
  await page.click("#q0-o1");
  await page.click("#changeMe");
  await page.click('.who button[data-p="antonio"]');
  await page.waitForSelector("#onbGo:not([hidden])", { timeout: 15000 });
  await page.click("#onbGo");
  assert.equal(await page.$("#why-0"), null, "Antonio no ve las respuestas de Adrián");
  assert.equal(await page.$eval("#score", (e) => e.textContent), "Tus aciertos, Antonio: 0 de 0 respondidas");
  await page.click("#q0-o0");
  assert.match(await page.$eval("#why-0", (e) => e.textContent), /^Casi/);
});

test("axe-core: la bienvenida también es accesible", async () => {
  const page = await newPage(browser, { offline: true });
  await page.setBypassCSP(true);
  await page.goto(server.url, { waitUntil: "networkidle0" });
  await page.addScriptTag({ path: require.resolve("axe-core") });
  const run = () => page.evaluate(async () => (await axe.run(document.querySelector("#onb"), { runOnly: ["wcag2a", "wcag2aa", "wcag22aa"] })).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`));
  assert.deepEqual(await run(), []);
  await page.click("#onbBegin");
  assert.deepEqual(await run(), []);
});

// ───────── Accesibilidad ─────────

test("axe-core: sin problemas de accesibilidad (WCAG 2.2 AA) en las tres secciones", async () => {
  const page = await newPage(browser, { offline: true });
  await page.evaluateOnNewDocument(() => localStorage.setItem("gdn-me", "adrian"));
  await page.setBypassCSP(true); // solo para inyectar axe
  await page.goto(server.url, { waitUntil: "networkidle0" });
  await page.addScriptTag({ path: require.resolve("axe-core") });
  const run = () => page.evaluate(async () => {
    const r = await axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] });
    return r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} · ${v.nodes[0]?.target}`);
  });
  await page.click("#cell-0");
  for (const tab of ["#t-bingo", "#t-retos", "#t-quiz"]) {
    await page.click(tab);
    if (tab === "#t-quiz") await page.click("#q0-o1");
    assert.deepEqual(await run(), [], `problemas en ${tab}`);
  }
});

test("axe-core: también sin problemas en modo oscuro", async () => {
  const page = await newPage(browser, { offline: true });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]);
  await page.evaluateOnNewDocument(() => localStorage.setItem("gdn-me", "adrian"));
  await page.setBypassCSP(true);
  await page.goto(server.url, { waitUntil: "networkidle0" });
  await page.addScriptTag({ path: require.resolve("axe-core") });
  const v = await page.evaluate(async () => (await axe.run(document, { runOnly: ["wcag2aa"] })).violations.map((x) => x.id));
  assert.deepEqual(v, []);
});

test("pestañas manejables con las flechas del teclado", async () => {
  const page = await open();
  await page.focus("#t-bingo");
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.evaluate(() => document.activeElement.id), "t-retos");
  assert.equal(await page.$eval("#retos", (e) => e.hidden), false);
  await page.keyboard.press("End");
  assert.equal(await page.evaluate(() => document.activeElement.id), "t-quiz");
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.evaluate(() => document.activeElement.id), "t-bingo", "vuelve al principio");
});

test("el foco se mantiene en la casilla al marcarla con el teclado", async () => {
  const page = await open();
  await page.focus("#cell-3");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "cell-3");
  assert.equal(await pressed(page, "#cell-3"), "true");
});

test("botones con tamaño táctil suficiente (mínimo 24 px)", async () => {
  const page = await open();
  const small = await page.$$eval("button:not([hidden])", (bs) => bs
    .filter((b) => b.offsetParent !== null)
    .map((b) => ({ id: b.id || b.textContent.trim().slice(0, 20), r: b.getBoundingClientRect() }))
    .filter((x) => x.r.width < 24 || x.r.height < 24).map((x) => x.id));
  assert.deepEqual(small, []);
});

test("cada billete se ve entero al deslizar, también el último", async () => {
  const page = await open();
  for (const i of [0, 1, 2]) {
    await page.click(`#pd-${i}`);
    await new Promise((r) => setTimeout(r, 700));
    const ok = await page.$eval("#passes", (ps, i) => {
      const c = ps.getBoundingClientRect(), p = ps.children[i].getBoundingClientRect();
      return p.left >= c.left - 1 && p.right <= c.right + 1;
    }, i);
    assert.equal(ok, true, `billete ${i + 1} entero`);
  }
});

test("sin scroll horizontal en un móvil de 320 px", async () => {
  const page = await open();
  await page.setViewport({ width: 320, height: 700 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  assert.equal(await page.$eval("#scroller", (e) => e.scrollWidth <= e.clientWidth), true);
});

test("el menú de abajo se queda pegado abajo al hacer scroll", async () => {
  const page = await open();
  const pos = () => page.$eval(".tabs", (t) => Math.round(innerHeight - t.getBoundingClientRect().bottom));
  assert.equal(await pos(), 0, "pegado al borde inferior");
  assert.equal(await page.$eval(".tabs", (t) => getComputedStyle(t).position), "relative", "no es un elemento flotante");
  await page.$eval("#scroller", (s) => s.scrollTo(0, 99999));
  assert.equal(await pos(), 0, "sigue abajo tras hacer scroll");
  await page.setViewport({ width: 390, height: 600 }); // barra del navegador que aparece
  assert.equal(await pos(), 0, "y cuando cambia el alto de la pantalla");
});

// ───────── Seguridad ─────────

test("datos guardados corruptos no rompen la app", async () => {
  const page = await open();
  await page.evaluate(() => localStorage.setItem("gdansk-bingo-v2", JSON.stringify({ qv: 2, bingo: [99, "x", -1, 2, 2], retos: ["<img src=x onerror=alert(1)>", "0-1"], quizBy: { adrian: { 0: 7, hack: 1 }, intruso: { 0: 1 } } })));
  await page.reload({ waitUntil: "networkidle0" });
  assert.equal(await pressed(page, "#cell-2"), "true", "conserva los datos válidos");
  assert.equal(await page.$$eval(".cell.on", (c) => c.length), 1, "descarta los inválidos");
  assert.equal(await page.$("img[src=x]"), null, "no inyecta HTML");
  await page.evaluate(() => localStorage.setItem("gdansk-bingo-v2", "{no es json"));
  await page.reload({ waitUntil: "networkidle0" });
  assert.equal(await page.$$eval(".cell", (c) => c.length), 9);
  assert.deepEqual(page.errors, []);
});

test("la política CSP está activa y bloquea scripts externos", async () => {
  const page = await open();
  const blocked = await page.evaluate(() => new Promise((res) => {
    document.addEventListener("securitypolicyviolation", () => res(true), { once: true });
    const s = document.createElement("script"); s.src = "https://example.com/x.js"; document.head.append(s);
    setTimeout(() => res(false), 2000);
  }));
  assert.equal(blocked, true);
});

test("la página no carga nada de terceros (ni Google Fonts)", async () => {
  const page = await newPage(browser);
  await page.evaluateOnNewDocument(() => localStorage.setItem("gdn-me", "adrian"));
  const external = [];
  page.on("request", (r) => { const u = new URL(r.url()); if (u.hostname !== "127.0.0.1" && !u.hostname.endsWith("supabase.co")) external.push(u.hostname); });
  await page.goto(server.url, { waitUntil: "networkidle0" });
  assert.deepEqual(external, []);
});

test("el código no usa innerHTML ni eval, ni claves secretas", () => {
  for (const f of ["app.js", "sync.js", "sw.js"]) {
    const src = fs.readFileSync(path.join(ROOT, f), "utf8");
    assert.doesNotMatch(src, /innerHTML|eval\(|new Function/, f);
  }
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), /style="|<script>|onclick=/, "sin estilos ni scripts en línea");
  const cfg = fs.readFileSync(path.join(ROOT, "config.js"), "utf8");
  assert.doesNotMatch(cfg, /service_role|sb_secret_/, "config.js solo lleva la clave pública");
});
