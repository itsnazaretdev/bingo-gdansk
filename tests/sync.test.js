// Tests contra el Supabase real: sincronización y reglas de seguridad.
// Usan el código de vuelo de config.js (o FLIGHT_CODE si se pasa).
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createClient } = require("@supabase/supabase-js");
const { startServer, launch, newPage, ROOT } = require("./helpers");

const cfgSrc = fs.readFileSync(path.join(ROOT, "config.js"), "utf8");
const CODE = process.env.FLIGHT_CODE || (cfgSrc.match(/flightCode:\s*"([^"]+)"/) || [])[1];
const URL_ = cfgSrc.match(/supabaseUrl:\s*"([^"]+)"/)[1];
const KEY = cfgSrc.match(/supabaseKey:\s*"([^"]+)"/)[1];
const skip = !CODE && "falta el código de vuelo";

let server, browser;
before(async () => { if (skip) return; server = await startServer(); browser = await launch(); });
after(async () => { await browser?.close(); server?.srv.close(); });

const client = () => createClient(URL_, KEY, { auth: { persistSession: false } });

// Una sola sesión anónima para todas las pruebas de reglas:
// Supabase limita los accesos anónimos nuevos por hora y conexión.
let shared;
async function signedIn() {
  if (shared) return shared;
  const sb = client();
  const { error } = await sb.auth.signInAnonymously();
  if (error && error.status === 429) throw new Error("Supabase ha limitado los accesos anónimos (429). Espera una hora y repite.");
  assert.equal(error, null);
  return (shared = sb);
}

test("un usuario sin unirse no ve ningún viaje ni progreso", { skip }, async () => {
  const sb = await signedIn();
  const trips = await sb.from("trips").select("id");
  const prog = await sb.from("progress").select("*");
  assert.deepEqual(trips.data, []);
  assert.deepEqual(prog.data, []);
});

test("sin sesión no se puede llamar a las funciones", { skip }, async () => {
  const { error } = await client().rpc("join_trip", { p_code: CODE });
  assert.ok(error);
});

test("un código falso se rechaza", { skip }, async () => {
  const sb = await signedIn();
  const { error } = await sb.rpc("join_trip", { p_code: "GDN27-FALSO-0000" });
  assert.match(error.message, /incorrecto/);
});

test("con el código se entra, y las reglas bloquean lo no permitido", { skip }, async () => {
  const sb = await signedIn();
  const { data: trip, error } = await sb.rpc("join_trip", { p_code: CODE.toLowerCase() });
  assert.equal(error, null, "acepta el código en minúsculas");
  assert.equal((await sb.from("trips").select("id")).data.length, 1, "solo ve su viaje");
  const w = await sb.from("progress").update({ bingo: [0, 1, 2] }).eq("trip_id", trip).select();
  assert.ok(w.error || !w.data.length, "no puede escribir directamente en la tabla");
  assert.ok((await sb.rpc("toggle_bingo", { p_trip: trip, p_cell: 42, p_on: true })).error, "rechaza casillas inexistentes");
  assert.ok((await sb.rpc("toggle_reto", { p_trip: trip, p_reto: "<script>", p_on: true })).error, "rechaza retos inventados");
  assert.ok((await sb.rpc("answer_quiz", { p_trip: trip, p_q: 0, p_opt: 9 })).error, "rechaza respuestas inventadas");
  const other = "00000000-0000-0000-0000-000000000000";
  assert.ok((await sb.rpc("reset_progress", { p_trip: other })).error, "no puede tocar otros viajes");
});

test("dos móviles: lo que marca uno lo ve el otro al momento", { skip }, async () => {
  const A = await newPage(browser), B = await newPage(browser);
  // Cada móvil ya ha elegido tripulante (sin la pantalla de bienvenida)
  await A.evaluateOnNewDocument(() => localStorage.setItem("gdn-me", "adrian"));
  await B.evaluateOnNewDocument(() => localStorage.setItem("gdn-me", "mari"));
  const ok = (p) => p.waitForFunction(() => document.querySelector("#sync").dataset.state === "ok", { timeout: 20000 });
  await A.goto(server.url + "#vuelo=" + CODE, { waitUntil: "networkidle0" });
  await ok(A);
  assert.equal(A.url().includes("vuelo"), false, "el código se quita de la dirección");
  await B.goto(server.url, { waitUntil: "networkidle0" });
  await ok(B); // entra solo, sin escribir nada
  assert.equal(await B.$eval("#join", (e) => e.hidden), true);
  // Usa la casilla 8 y la deja como estaba
  const was = (await A.$eval("#cell-8", (e) => e.getAttribute("aria-pressed"))) === "true";
  await A.click("#cell-8");
  await B.waitForFunction((v) => document.querySelector("#cell-8").getAttribute("aria-pressed") === String(v), { timeout: 15000 }, !was);
  await B.click("#cell-8");
  await A.waitForFunction((v) => document.querySelector("#cell-8").getAttribute("aria-pressed") === String(v), { timeout: 15000 }, was);
  assert.deepEqual([...A.errors, ...B.errors], []);
});

test("si la sesión guardada ya no es válida, vuelve a entrar sola", { skip }, async () => {
  const P = await newPage(browser);
  await P.evaluateOnNewDocument(() => localStorage.setItem("gdn-me", "antonio"));
  const ok = () => P.waitForFunction(() => document.querySelector("#sync").dataset.state === "ok", { timeout: 20000 });
  await P.goto(server.url, { waitUntil: "networkidle0" });
  await ok();
  // Simula un usuario borrado: sesión rota y viaje guardado que ya no le pertenece
  await P.evaluate(() => {
    localStorage.setItem("gdn-auth", JSON.stringify({ access_token: "x.y.z", refresh_token: "nope", expires_at: 9999999999, user: { id: "00000000-0000-0000-0000-000000000000" } }));
  });
  await P.reload({ waitUntil: "networkidle0" });
  await ok();
  assert.equal(await P.$eval("#sync", (e) => e.textContent), "Sincronizado con la tripulación");
});
