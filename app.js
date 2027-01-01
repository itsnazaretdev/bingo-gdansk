/* Bingo Gdańsk: lógica de la interfaz. */
(function () {
  "use strict";

  const BINGO = [
    ["img/neptuno.jpg", "Fuente de Neptuno", "En la plaza principal, Długi Targ. Neptuno está ahí desde 1633."],
    ["img/zuraw.jpg", "Grúa Żuraw", "Grúa medieval del puerto, junto al río. El símbolo de Gdańsk."],
    ["img/mariacka.jpg", "Calle Mariacka", "La calle antigua más bonita: ámbar, terrazas y gárgolas."],
    ["img/pierogi.jpg", "Comer pierogi", "Las empanadillas polacas. Probad las «ruskie», de queso y patata."],
    ["img/malbork.jpg", "Castillo de Malbork", "El castillo más grande del mundo. Una hora en tren."],
    ["img/avion.jpg", "Ver despegar un avión", "En el aeropuerto de Gdańsk. Adrián dice qué modelo es."],
    ["img/maluch.jpg", "Ver un Fiat «Maluch»", "El cochecito polaco de toda la vida. Foto obligatoria."],
    ["img/lago.jpg", "Un lago en Casubia", "Lagos y bosques a menos de una hora. Pura naturaleza."],
    ["img/sopot.jpg", "Muelle de Sopot", "500 metros de muelle de madera sobre el mar Báltico."],
  ];

  const RETOS = [
    ["Foto de los tres imitando a Neptuno", "Un paraguas vale como tridente."],
    ["Pedir una cerveza en polaco: «Jedno piwo, proszę»", "Se dice «YED-no PI-vo, PRO-she». Y al brindar: «Na zdrowie» (na ZDRO-vie), ¡salud!"],
    ["Adrián explica qué modelo es el primer avión que veáis allí", "Modelo, aerolínea y cómo lo ha sabido."],
    ["Antonio y Mari eligen el mejor banco con vistas", "Sitio oficial de descanso."],
    ["Pedir la cuenta en polaco: «Poproszę rachunek»", "Se dice «po-PRO-she ra-JU-nek». Al irse: «Dziękuję, do widzenia» (yen-KU-ye, do vi-DZE-ña), gracias y adiós."],
  ];

  // Preguntas distintas para cada tripulante: [pregunta, opciones, correcta, explicación]
  const QUIZZES = {
    adrian: [
      ["¿Cómo se llama el aeropuerto de Gdańsk?", ["Chopin", "Lech Wałęsa", "Juan Pablo II"], 1, "Lech Wałęsa, el electricista del astillero que llegó a presidente de Polonia y ganó el Nobel de la Paz. Chopin es el de Varsovia y Juan Pablo II, el de Cracovia."],
      ["El barrio de Zaspa está construido encima de…", ["Un antiguo aeropuerto", "Un lago", "Un puerto"], 0, "Era el aeropuerto de la ciudad antes de la guerra. Una calle sigue el trazado de la vieja pista y los bloques tienen murales gigantes."],
      ["¿Cuál es el código IATA del aeropuerto de Gdańsk?", ["GDA", "GDK", "GDN"], 2, "GDN. El de Málaga es AGP. Tú ya lo sabías, capitán."],
      ["¿Qué apodo tiene el Fiat 126p en Polonia?", ["Żaba (la rana)", "Maluch (el pequeñajo)", "Rakieta (el cohete)"], 1, "«Maluch». Se fabricaron millones en Polonia y fue el coche de casi todas las familias en los años 70 y 80."],
      ["¿Qué coche polaco se llama como un baile tradicional?", ["Syrena", "Polonez", "Warszawa"], 1, "El FSO Polonez, por la polonesa, un baile de salón polaco. Se fabricó entre 1978 y 2002."],
    ],
    antonio: [ // las de siempre (tiene respuestas guardadas)
      ["¿Cómo se llama el aeropuerto de Gdańsk?", ["Chopin", "Lech Wałęsa", "Juan Pablo II"], 1, "Lech Wałęsa, el electricista del astillero que llegó a presidente de Polonia y ganó el Nobel de la Paz."],
      ["El barrio de Zaspa está construido encima de…", ["Un antiguo aeropuerto", "Un lago", "Un puerto"], 0, "Era el aeropuerto antiguo de la ciudad. Una calle sigue el trazado de la vieja pista."],
      ["¿Dónde empezó la Segunda Guerra Mundial?", ["En Westerplatte, en Gdańsk", "En Varsovia", "En Berlín"], 0, "El 1 de septiembre de 1939, en la península de Westerplatte."],
      ["¿Qué es el ámbar?", ["Una piedra volcánica", "Resina fósil de árboles", "Cristal"], 1, "Resina de pinos de hace unos 40 millones de años. A veces tiene insectos dentro."],
      ["Los enanitos de bronce por las calles son de…", ["Gdańsk", "Wrocław", "Cracovia"], 1, "¡Trampa! Son de Wrocław. En Gdańsk abundan los leones del escudo."],
    ],
    mari: [
      ["¿Quién construyó el castillo de Malbork?", ["Los vikingos", "Los Caballeros Teutónicos", "Los romanos"], 1, "Los Caballeros Teutónicos, en el siglo XIII. Es el castillo más grande del mundo por superficie."],
      ["¿Qué es el ámbar?", ["Una piedra volcánica", "Cristal coloreado", "Resina fósil de árboles"], 2, "Resina de pinos de hace unos 40 millones de años. A veces tiene insectos atrapados dentro."],
      ["¿De qué están rellenos los pierogi «ruskie»?", ["De carne", "De queso y patata", "De col"], 1, "De queso fresco y patata, a veces con cebolla frita por encima. Son los más populares."],
      ["¿Cómo se llama la región de lagos y bosques cerca de Gdańsk?", ["Casubia (Kaszuby)", "Mazuria", "Silesia"], 0, "Casubia. Tiene su propio idioma, el casubio, y en Szymbark hay una casa construida boca abajo."],
      ["¿Cuánto mide más o menos el muelle de Sopot?", ["100 metros", "500 metros", "2 kilómetros"], 1, "Unos 511 metros. Es el muelle de madera más largo de Europa."],
    ],
  };
  const QUIZ = QUIZZES.adrian; // mismo tamaño para todos (5 preguntas, 3 opciones)
  const quizOf = (p) => QUIZZES[p] || QUIZ;

  const CREW = {
    adrian: { name: "Adrián", role: "Capitán" },
    antonio: { name: "Antonio", role: "Copiloto" },
    mari: { name: "Mari", role: "Cabin crew" },
  };
  const K_ME = "gdn-me";
  let ME = null;
  try { ME = localStorage.getItem(K_ME); } catch (e) {}
  if (!CREW[ME]) ME = null;

  const QV = 2; // versión de las preguntas
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const KEY = "gdansk-bingo-v2";
  const $ = (s) => document.querySelector(s);
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    kids.forEach((c) => c != null && n.append(c));
    return n;
  };
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ───── Estado (validado al cargar y al recibirlo del servidor) ─────
  function clean(raw) {
    const r = raw && typeof raw === "object" ? raw : {};
    const bingo = [...new Set((Array.isArray(r.bingo) ? r.bingo : []).filter((n) => Number.isInteger(n) && n >= 0 && n < BINGO.length))];
    const retos = [...new Set((Array.isArray(r.retos) ? r.retos : []).filter((x) => typeof x === "string" && /^0-[0-4]$/.test(x)))];
    const quizBy = {};
    const src = r.quizBy && typeof r.quizBy === "object" ? r.quizBy : {};
    for (const p of Object.keys(CREW)) {
      quizBy[p] = {};
      const m = src[p];
      if (!m || typeof m !== "object") continue;
      for (const [k, v] of Object.entries(m)) {
        const q = Number(k);
        if (Number.isInteger(q) && q >= 0 && q < QUIZ.length && Number.isInteger(v) && v >= 0 && v < QUIZ[q][1].length) quizBy[p][q] = v;
      }
    }
    return { bingo, retos, quizBy, qv: QV };
  }
  let S = clean(null);
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    // Preguntas cambiadas para Adrián y Mari: sus respuestas antiguas fuera (Antonio conserva las suyas)
    if (raw && raw.qv !== QV && raw.quizBy) raw.quizBy = { antonio: raw.quizBy.antonio };
    S = clean(raw);
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

  // Vuelve a poner el foco en el mismo elemento tras redibujar
  function keepFocus(fn) {
    const id = document.activeElement && document.activeElement.id;
    fn();
    if (id) { const n = document.getElementById(id); if (n) n.focus({ preventScroll: true }); }
  }

  let toastTimer;
  function toast(text) {
    const t = $("#toast"); t.textContent = text;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.textContent = ""; }, 3000);
  }

  // ───── Pestañas con teclado (flechas, Inicio, Fin) ─────
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  function selectTab(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    const SC = $("#scroller");
    const top = panel.getBoundingClientRect().top - SC.getBoundingClientRect().top + SC.scrollTop - 16;
    if (SC.scrollTop > top) SC.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => selectTab(t, false));
    t.addEventListener("keydown", (e) => {
      const map = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
      if (!(e.key in map)) return;
      e.preventDefault();
      selectTab(tabs[(map[e.key] + tabs.length) % tabs.length], true);
    });
  });

  // ───── Carrusel de billetes ─────
  const PS = $("#passes"), PD = [...document.querySelectorAll("#pdots button")];
  const passStep = () => PS.firstElementChild.getBoundingClientRect().width + 12;
  PS.addEventListener("scroll", () => {
    const k = Math.round(PS.scrollLeft / passStep());
    PD.forEach((d, i) => d.setAttribute("aria-current", i === k));
  }, { passive: true });
  const goPass = (i) => PS.scrollTo({ left: i * passStep(), behavior: reduceMotion ? "auto" : "smooth" });
  PD.forEach((d, i) => d.addEventListener("click", () => goPass(i)));
  PS.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const k = Math.round(PS.scrollLeft / passStep()) + (e.key === "ArrowRight" ? 1 : -1);
    goPass(Math.max(0, Math.min(PD.length - 1, k)));
  });

  // ───── Bingo ─────
  let lastLines = -1, selected = -1;
  function renderBingo() {
    const g = $("#grid"); g.replaceChildren();
    const on = (i) => S.bingo.includes(i);
    const done = LINES.filter((l) => l.every(on));
    const win = new Set(done.flat());
    BINGO.forEach((d, i) => {
      const b = el("button", {
        type: "button", id: "cell-" + i,
        class: "cell" + (on(i) ? " on" : "") + (win.has(i) ? " win" : "") + (i === selected ? " sel" : ""),
        "aria-pressed": on(i),
        onclick: () => toggleCell(i),
      });
      b.style.backgroundImage = `url("${d[0]}")`;
      if (on(i)) b.append(el("span", { class: "stamp", "aria-hidden": "true" }, el("b", { text: "✓" })));
      b.append(el("span", { class: "lbl", text: d[1] }));
      g.append(b);
    });
    const n = S.bingo.length;
    document.querySelectorAll(".stubN").forEach((e) => { e.textContent = n; });
    const ban = $("#banner");
    ban.textContent = n === BINGO.length ? "¡BINGO! Gdańsk conquistado" : done.length ? `¡${done.length} línea${done.length > 1 ? "s" : ""}!` : "";
    if (lastLines !== -1 && done.length > lastLines && !reduceMotion) { ban.classList.remove("pop"); void ban.offsetWidth; ban.classList.add("pop"); }
    lastLines = done.length;
    renderPanel();
  }
  function renderPanel() {
    const p = $("#panel");
    if (selected < 0) return;
    const d = BINGO[selected], on = S.bingo.includes(selected);
    p.replaceChildren(
      el("h3", { id: "panelTitle", text: d[1] + (on ? " ✓ hecho" : "") }),
      el("p", { text: d[2] })
    );
  }
  function toggleCell(i) {
    const on = !S.bingo.includes(i);
    S.bingo = on ? [...S.bingo, i] : S.bingo.filter((x) => x !== i);
    selected = i; save();
    window.Sync && Sync.toggleBingo(i, on);
    keepFocus(renderBingo);
  }

  // ───── Retos ─────
  function renderRetos() {
    const l = $("#retoList"); l.replaceChildren();
    RETOS.forEach((it, ii) => {
      const id = "0-" + ii, on = S.retos.includes(id);
      l.append(el("button", {
        type: "button", id: "reto-" + id, class: "reto" + (on ? " on" : ""), "aria-pressed": on,
        onclick: () => {
          const nowOn = !S.retos.includes(id);
          S.retos = nowOn ? [...S.retos, id] : S.retos.filter((x) => x !== id);
          save(); window.Sync && Sync.toggleReto(id, nowOn);
          keepFocus(renderRetos);
        },
      },
        el("span", { class: "box", "aria-hidden": "true", text: on ? "✓" : "" }),
        el("span", { class: "txt" }, it[0], el("small", { text: it[1] }))
      ));
    });
  }

  // ───── Preguntas ─────
  function renderQuiz(focusWhy) {
    const root = $("#qList"); root.replaceChildren();
    let ok = 0, answered = 0;
    const mine = (ME && S.quizBy[ME]) || {};
    const QS = quizOf(ME);
    $("#quizIntro").textContent = ME ? `Cinco preguntas solo para ti, ${CREW[ME].name}.` : "Cinco preguntas sobre Gdańsk.";
    QS.forEach((q, qi) => {
      const a = mine[qi], has = a !== undefined;
      if (has) { answered++; if (a === q[2]) ok++; }
      const card = el("div", { class: "q", role: "group", "aria-labelledby": "qh-" + qi },
        el("div", { class: "n", text: `Pregunta ${qi + 1} de ${QS.length}` }),
        el("h3", { id: "qh-" + qi, text: q[0] })
      );
      const opts = el("div", { class: "opts" });
      q[1].forEach((t, oi) => {
        const cls = "opt" + (has && oi === q[2] ? " right" : "") + (has && oi === a && a !== q[2] ? " wrong" : "");
        const label = t + (has && oi === q[2] ? " (correcta)" : "") + (has && oi === a && a !== q[2] ? " (tu respuesta)" : "");
        opts.append(el("button", {
          type: "button", id: `q${qi}-o${oi}`, class: cls, "aria-disabled": has, "aria-label": label,
          onclick: () => {
            if (!ME || S.quizBy[ME][qi] !== undefined) return;
            S.quizBy[ME][qi] = oi; save(); window.Sync && Sync.answer(ME, qi, oi);
            renderQuiz(qi);
          },
        }, t));
      });
      card.append(opts);
      if (has) card.append(el("p", { class: "why", id: "why-" + qi, tabindex: "-1", text: (a === q[2] ? "¡Correcto! " : "Casi. ") + q[3] }));
      root.append(card);
    });
    $("#score").textContent = `${ME ? "Tus aciertos, " + CREW[ME].name + ": " : ""}${ok} de ${answered} respondidas`;
    if (focusWhy !== undefined) { const w = document.getElementById("why-" + focusWhy); if (w) w.focus(); }
  }

  // ───── Empezar de cero (confirmación en la página) ─────
  function renderReset(ask) {
    const r = $("#resetArea");
    if (!ask) {
      const b = el("button", { type: "button", class: "reset", id: "resetBtn", text: "Empezar de cero", onclick: () => renderReset(true) });
      r.replaceChildren(b);
      return b;
    }
    const shared = window.Sync && Sync.joined;
    const no = el("button", { type: "button", id: "noBtn", text: "Cancelar", onclick: () => renderReset(false).focus() });
    r.replaceChildren(el("div", { class: "confirm-box", role: "group", "aria-labelledby": "resetQ" },
      el("span", { id: "resetQ", text: shared ? "¿Borrar bingo, retos y las respuestas de los tres para toda la tripulación?" : "¿Borrar bingo, retos y respuestas?" }),
      el("button", { type: "button", class: "yes", id: "yesBtn", text: "Borrar todo", onclick: () => {
        S = clean(null); save(); lastLines = -1; selected = -1;
        window.Sync && Sync.reset();
        renderAll(); renderReset(false).focus(); toast("Borrado. A empezar de nuevo.");
      } }),
      no
    ));
    no.focus();
  }

  function renderAll() { renderMe(); renderBingo(); renderRetos(); renderQuiz(); }

  // ───── Quién usa la app ─────
  function renderMe() {
    $("#hello").hidden = !ME;
    if (!ME) return;
    $("#meName").textContent = CREW[ME].name;
    const mine = $(`#passes .pass[data-p="${ME}"]`);
    PS.prepend(mine);
    PS.scrollLeft = 0;
    PD.forEach((d, i) => {
      const p = PS.children[i].dataset.p;
      d.setAttribute("aria-label", "Billete de " + CREW[p].name);
      d.setAttribute("aria-current", i === 0);
    });
  }

  // ───── Bienvenida: Empezar viaje → ¿Quién eres? → Imprimiendo billetes ─────
  const onb = $("#onb");
  const outside = [document.querySelector(".scroller"), document.querySelector(".tabs")];
  function showStep(id) {
    ["#onbStart", "#onbWho", "#onbPrint"].forEach((s) => { $(s).hidden = s !== id; });
    const h = $(id).querySelector("h2"); if (h) h.focus();
  }
  function openOnb(step) {
    onb.hidden = false; outside.forEach((n) => { n.inert = true; });
    document.documentElement.style.overflow = "hidden";
    showStep(step);
  }
  function closeOnb() {
    onb.hidden = true; outside.forEach((n) => { n.inert = false; });
    document.documentElement.style.overflow = "";
    $("#hello p").focus();
  }
  const PRINT = reduceMotion ? { out: 0, hold: 1200 } : { out: 1000, hold: 1800 };
  let printTimers = [];
  function printPasses(person) {
    printTimers.forEach(clearTimeout); printTimers = [];
    const later = (fn, ms) => printTimers.push(setTimeout(fn, ms));
    showStep("#onbPrint");
    const title = $("#onbPrintTitle");
    title.textContent = "Imprimiendo billetes…";
    const holder = $("#onbPasses"); holder.replaceChildren();
    const go = $("#onbGo"); go.hidden = true;
    const order = Object.keys(CREW).filter((p) => p !== person).concat(person); // el suyo, el último
    let t = 300;
    order.forEach((p, i) => {
      const c = document.querySelector(`#passes .pass[data-p="${p}"]`).cloneNode(true);
      c.removeAttribute("aria-label"); c.removeAttribute("role"); c.removeAttribute("aria-roledescription");
      holder.append(c);
      const last = i === order.length - 1;
      later(() => {
        title.textContent = `Imprimiendo billete ${i + 1} de 3: ${CREW[p].name}`;
        c.classList.add("out");
      }, t);
      t += PRINT.out + PRINT.hold;
      if (!last) later(() => c.classList.add("away"), t - 350);
    });
    later(() => {
      holder.lastElementChild.append(el("span", { class: "stampd", text: "Embarque confirmado" }));
      const f = document.querySelector(".printer .fly"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go");
      title.textContent = `¡A bordo, ${CREW[person].name}!`;
      go.hidden = false; go.focus();
    }, t - PRINT.hold + 400);
  }
  $("#onbBegin").addEventListener("click", () => showStep("#onbWho"));
  document.querySelectorAll(".who button").forEach((b) => b.addEventListener("click", () => {
    ME = b.dataset.p;
    try { localStorage.setItem(K_ME, ME); } catch (e) {}
    printPasses(ME);
  }));
  $("#onbGo").addEventListener("click", () => { renderAll(); closeOnb(); });
  const changeMe = () => openOnb("#onbWho");
  $("#changeMe").addEventListener("click", changeMe);
  $("#replayBtn").addEventListener("click", () => openOnb("#onbStart"));
  $("#inviteBtn").addEventListener("click", async () => {
    const link = location.origin + location.pathname;
    try {
      if (navigator.share) await navigator.share({ title: "Bingo Gdańsk", text: "Bingo de la tripulación para el viaje a Gdańsk", url: link });
      else { await navigator.clipboard.writeText(link); toast("Enlace copiado. Pégalo en WhatsApp."); }
    } catch (e) { if (e && e.name !== "AbortError") toast(link); }
  });

  // ───── Aviso de instalación (solo una vez) ─────
  (function () {
    const box = $("#install"), btn = $("#installBtn"), msg = $("#installMsg");
    const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    let seen = false; try { seen = localStorage.getItem("gdn-install-seen") === "1"; } catch (e) {}
    if (standalone || seen) return;
    const markSeen = () => { try { localStorage.setItem("gdn-install-seen", "1"); } catch (e) {} };
    const ua = navigator.userAgent, ios = /iphone|ipad|ipod/i.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
    if (ios) {
      msg.textContent = "Toca Compartir (el cuadrado con la flecha) y luego «Añadir a pantalla de inicio».";
      box.hidden = false; markSeen();
    }
    let evt = null;
    addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); evt = e; btn.hidden = false; box.hidden = false; markSeen(); });
    btn.addEventListener("click", async () => { if (!evt) return; evt.prompt(); const r = await evt.userChoice; evt = null; if (r.outcome === "accepted") box.hidden = true; });
    addEventListener("appinstalled", () => { box.hidden = true; });
    $("#installX").addEventListener("click", () => { box.hidden = true; markSeen(); $("#passes").focus(); });
  })();

  // ───── Recargar app ─────
  async function reloadApp() {
    $("#reloadBtn").textContent = "Recargando…";
    try {
      if ("caches" in window) for (const k of await caches.keys()) await caches.delete(k);
      if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.update();
    } catch (e) {}
    location.reload();
  }
  $("#reloadBtn").addEventListener("click", reloadApp);

  // ───── Deslizar hacia abajo para recargar (como en las apps) ─────
  (function () {
    const ptr = $("#ptr"), txt = $("#ptrTxt"), LIMIT = 80;
    let y0 = null, x0 = 0, pull = 0, busy = false;
    const set = (px) => {
      pull = px;
      ptr.style.setProperty("--pull", Math.min(px, LIMIT + 20) + "px");
      ptr.style.setProperty("--ptr-o", px > 10 ? 1 : 0);
      ptr.classList.toggle("ready", px >= LIMIT);
      txt.textContent = px >= LIMIT ? "Suelta para recargar" : "Desliza para recargar";
    };
    addEventListener("touchstart", (e) => {
      if (busy || !onb.hidden || $("#scroller").scrollTop > 0 || e.touches.length !== 1) { y0 = null; return; }
      y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; ptr.classList.add("dragging");
    }, { passive: true });
    addEventListener("touchmove", (e) => {
      if (y0 === null) return;
      const dy = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0);
      if (dy <= 0 || dx > dy || $("#scroller").scrollTop > 0) { set(0); return; }
      if (e.cancelable) e.preventDefault();
      set(dy * 0.5);
    }, { passive: false });
    addEventListener("touchend", () => {
      if (y0 === null) return;
      y0 = null; ptr.classList.remove("dragging");
      if (pull >= LIMIT) {
        busy = true; ptr.classList.add("loading"); txt.textContent = "Actualizando…";
        ptr.style.setProperty("--pull", "80px");
        const started = Date.now();
        const work = window.Sync ? Sync.refresh() : Promise.resolve();
        // Busca también versión nueva de la app, en segundo plano
        if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {});
        work.catch(() => {}).then(() => {
          setTimeout(() => {
            ptr.classList.remove("loading"); busy = false; set(0);
            const st = $("#sync").dataset.state;
            toast(st === "ok" ? "Actualizado" : st === "offline" ? "Sin conexión. Se actualizará al volver la cobertura." : "Actualizado en este móvil");
          }, Math.max(0, 600 - (Date.now() - started)));
        });
      } else set(0);
    });
  })();

  // ───── Tripulación (Supabase) ─────
  function setSync(state, text) { const s = $("#sync"); s.dataset.state = state; s.textContent = text; }
  function showJoined(joined) {
    const auto = !!(window.GDN_CONFIG || {}).flightCode;
    $("#join").hidden = !window.Sync || !Sync.enabled || joined || auto;
  }
  $("#join").addEventListener("submit", async (e) => {
    e.preventDefault();
    const err = $("#joinError"), btn = $("#joinBtn"), input = $("#joinCode");
    err.textContent = ""; btn.disabled = true; btn.textContent = "Entrando…";
    try {
      await Sync.join(input.value);
      showJoined(true); toast("¡Ya estás a bordo! Compartís el bingo con la tripulación.");
    } catch (ex) {
      err.textContent = ex.message || "No se pudo entrar. Inténtalo otra vez.";
      input.setAttribute("aria-invalid", "true"); input.focus();
    } finally { btn.disabled = false; btn.textContent = "Unirme"; }
  });
  $("#joinCode").addEventListener("input", (e) => e.target.removeAttribute("aria-invalid"));

  renderAll(); renderReset(false);
  if (!ME) openOnb("#onbStart");

  if (window.Sync) {
    Sync.init({
      progress(remote) {
        // Si el servidor no trae respuestas por persona, se conservan las del móvil
        const next = clean({ ...remote, quizBy: remote.quizBy === undefined ? S.quizBy : remote.quizBy });
        const sameList = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
        const bingoCh = !sameList(next.bingo, S.bingo), retosCh = !sameList(next.retos, S.retos);
        const quizCh = JSON.stringify(next.quizBy) !== JSON.stringify(S.quizBy);
        if (!bingoCh && !retosCh && !quizCh) return; // nada nuevo: no se toca la pantalla
        S = next; save();
        keepFocus(() => { if (bingoCh) renderBingo(); if (retosCh) renderRetos(); if (quizCh) renderQuiz(); });
      },
      status: setSync,
      joined: () => showJoined(true),
    }).then((r) => showJoined(r.joined));
  }

  if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
})();
