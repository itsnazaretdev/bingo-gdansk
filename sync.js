/* Sincronización con Supabase: progreso compartido entre la tripulación.
   Si no hay configuración o código de vuelo, la app funciona solo en local. */
(function () {
  "use strict";
  const CFG = window.GDN_CONFIG || {};
  const enabled = !!(CFG.supabaseUrl && CFG.supabaseKey && window.supabase);
  const K_CODE = "gdn-flight-code", K_TRIP = "gdn-trip-id", K_OUT = "gdn-outbox";

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };

  let sb = null, trip = store.get(K_TRIP), channel = null;
  let handlers = { progress() {}, status() {} };
  let outbox = [];
  try { outbox = JSON.parse(store.get(K_OUT) || "[]"); if (!Array.isArray(outbox)) outbox = []; } catch (e) { outbox = []; }
  const saveOutbox = () => store.set(K_OUT, JSON.stringify(outbox.slice(-200)));

  function status(state, text) { handlers.status(state, text); }
  const isNetErr = (e) => !navigator.onLine || /fetch|network|Failed to fetch|Load failed/i.test(String(e && (e.message || e)));

  function takeCodeFromUrl() {
    const m = location.hash.match(/^#vuelo=([A-Za-z0-9-]{6,40})$/);
    if (m) {
      store.set(K_CODE, m[1].toUpperCase());
      history.replaceState(null, "", location.pathname + location.search);
    }
  }

  async function ensureSession() {
    const { data } = await sb.auth.getSession();
    if (data.session) return data.session;
    const r = await sb.auth.signInAnonymously();
    if (r.error) throw r.error;
    return r.data.session;
  }

  async function join(code) {
    code = String(code || "").trim().toUpperCase();
    if (!/^[A-Z0-9-]{6,40}$/.test(code)) throw new Error("El código tiene letras, números y guiones.");
    await ensureSession();
    const { data, error } = await sb.rpc("join_trip", { p_code: code });
    if (error) {
      if (error.code === "P0002" || /incorrecto/i.test(error.message)) throw new Error("Ese código de vuelo no existe. Revisa que esté bien escrito.");
      throw error;
    }
    trip = data; store.set(K_TRIP, trip); store.set(K_CODE, code);
    await afterJoin();
    return trip;
  }

  // Aplica encima los cambios que aún no han llegado al servidor,
  // para que nunca desaparezca lo que se acaba de marcar.
  function overlay(st) {
    const bingo = new Set(st.bingo), retos = new Set(st.retos);
    const quizBy = st.quizBy ? JSON.parse(JSON.stringify(st.quizBy)) : undefined;
    for (const op of outbox) {
      const a = op.args;
      if (op.fn === "toggle_bingo") a.p_on ? bingo.add(a.p_cell) : bingo.delete(a.p_cell);
      else if (op.fn === "toggle_reto") a.p_on ? retos.add(a.p_reto) : retos.delete(a.p_reto);
      else if (op.fn === "answer_quiz_by" && quizBy) {
        quizBy[a.p_person] = quizBy[a.p_person] || {};
        if (!(a.p_q in quizBy[a.p_person])) quizBy[a.p_person][a.p_q] = a.p_opt;
      } else if (op.fn === "reset_progress") { bingo.clear(); retos.clear(); if (quizBy) for (const k in quizBy) quizBy[k] = {}; }
    }
    const out = { bingo: [...bingo], retos: [...retos] };
    if (quizBy) out.quizBy = quizBy;
    return out;
  }

  async function fetchProgress() {
    let { data, error } = await sb.from("progress").select("bingo,retos,quiz_by").eq("trip_id", trip).maybeSingle();
    if (error && error.code === "42703") {
      // Base de datos sin la columna de respuestas por persona: seguir con lo demás
      ({ data, error } = await sb.from("progress").select("bingo,retos").eq("trip_id", trip).maybeSingle());
    }
    if (error) throw error;
    if (data) {
      const st = { bingo: data.bingo || [], retos: data.retos || [] };
      if ("quiz_by" in data) st.quizBy = data.quiz_by || {};
      handlers.progress(overlay(st));
    }
  }

  function subscribe() {
    if (channel) sb.removeChannel(channel);
    channel = sb.channel("trip-" + trip)
      .on("postgres_changes", { event: "*", schema: "public", table: "progress", filter: "trip_id=eq." + trip }, () => { fetchProgress().catch(() => {}); })
      .subscribe();
  }

  let flushing = false;
  async function flush() {
    if (!sb || !trip || flushing) return;
    flushing = true;
    try {
      const later = [];
      while (outbox.length) {
        const op = outbox[0];
        const { error } = await sb.rpc(op.fn, { p_trip: trip, ...op.args });
        if (error) {
          if (isNetErr(error)) throw error;
          // Función aún no creada en Supabase: se reintenta en la próxima sincronización
          if (error.code === "PGRST202" || error.code === "42883") later.push(op);
          else console.warn("Operación descartada", op, error.message);
        }
        outbox.shift(); saveOutbox();
      }
      outbox = later.concat(outbox); saveOutbox();
      await fetchProgress();
      status("ok", later.length ? "Sincronizado (las respuestas se guardan en este móvil)" : "Sincronizado con la tripulación");
    } catch (e) {
      status(isNetErr(e) ? "offline" : "error", isNetErr(e) ? "Sin conexión. Se enviará al volver la cobertura." : "No se pudo sincronizar. Se reintentará.");
    } finally { flushing = false; }
  }

  function queue(fn, args) {
    if (!enabled || !trip) return;
    // Deja solo la última operación sobre el mismo elemento
    const idOf = (f, a) => f + JSON.stringify(Object.entries(a).filter(([k]) => k !== "p_on" && k !== "p_opt"));
    const key = idOf(fn, args);
    outbox = outbox.filter((o) => idOf(o.fn, o.args) !== key);
    if (fn === "reset_progress") outbox = [];
    outbox.push({ fn, args }); saveOutbox();
    flush();
  }

  // Comprueba que la sesión guardada sigue siendo miembro del viaje
  // (por ejemplo, si se borraron los usuarios en Supabase).
  async function stillMember() {
    const u = await sb.auth.getUser();
    if (u.error || !u.data.user) return false;
    const { data, error } = await sb.from("progress").select("trip_id").eq("trip_id", trip).maybeSingle();
    if (error) { if (isNetErr(error)) throw error; return false; }
    return !!data;
  }

  // Empieza de nuevo: sesión nueva y entrada en el viaje con el código
  async function rejoin(code) {
    await sb.auth.signOut({ scope: "local" }).catch(() => {});
    trip = null; store.del(K_TRIP);
    if (code) await join(code);
  }

  async function afterJoin() {
    status("syncing", "Sincronizando…");
    subscribe();
    await flush();
  }

  async function init(h) {
    handlers = { ...handlers, ...h };
    if (!enabled) { status("local", "Guardado solo en este móvil"); return { enabled: false, joined: false }; }
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: "gdn-auth" },
    });
    takeCodeFromUrl();
    addEventListener("online", () => {
      const c = store.get(K_CODE) || CFG.flightCode;
      if (!trip && c) join(c).then(() => handlers.joined && handlers.joined()).catch(() => {});
      else flush();
    });
    addEventListener("offline", () => status("offline", "Sin conexión. Se enviará al volver la cobertura."));
    const code = store.get(K_CODE) || CFG.flightCode;
    try {
      if (trip) {
        await ensureSession();
        if (!(await stillMember())) { await rejoin(code); }
        else await afterJoin();
      }
      else if (code) { await join(code); }
    } catch (e) {
      if (isNetErr(e)) status("offline", "Sin conexión. Se enviará al volver la cobertura.");
      else { status("error", "No se pudo entrar en el vuelo."); if (!trip && !CFG.flightCode) store.del(K_CODE); }
    }
    return { enabled: true, joined: !!trip };
  }

  function inviteLink() {
    const code = store.get(K_CODE) || CFG.flightCode;
    return code ? location.origin + location.pathname + "#vuelo=" + encodeURIComponent(code) : "";
  }

  window.Sync = {
    get enabled() { return enabled; },
    get joined() { return !!trip; },
    init, join, inviteLink,
    // Pide los datos nuevos sin recargar la página
    refresh: async () => { if (sb && trip) await flush(); },
    toggleBingo: (cell, on) => queue("toggle_bingo", { p_cell: cell, p_on: on }),
    toggleReto: (id, on) => queue("toggle_reto", { p_reto: id, p_on: on }),
    answer: (person, q, opt) => queue("answer_quiz_by", { p_person: person, p_q: q, p_opt: opt }),
    reset: () => queue("reset_progress", {}),
  };
})();
