/* La partida guardada de cada jugador, a su nombre: monedas, mejoras, compras, premios de las cajas, misiones, nivel, álbum y récords.
   Siempre se guarda en este aparato y, si hay nube, también en ella:
     - en el enlace de Claude, en el espacio privado de quien juega;
     - en la web, en Supabase, protegida con la clave secreta de cada jugador (ver poner en internet/ranking.sql). */

/* Modo de pruebas (probar.html): monedas infinitas, su propia partida guardada y sin apuntar marcas en el ranking.
   Solo funciona en el ordenador donde está el juego; en internet se ignora. */
const PRUEBA = /[?&]probar/.test(location.search) && (location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname));

const Partidas = (() => {
  // La primera es de antes de que las partidas fueran a nombre de cada uno: la hereda el primer nombre que juegue
  const SIN_NOMBRE = PRUEBA ? 'villaride-cartera-prueba' : 'villaride-cartera', DE = n => (PRUEBA ? 'villaride-prueba:' : 'villaride-partida:') + n;
  const memoria = {}; // por si el navegador no deja guardar
  const lee = k => { try { const t = localStorage.getItem(k); if (t) return JSON.parse(t); } catch (e) {} return memoria[k] ? JSON.parse(memoria[k]) : null; };
  const pone = (k, d) => { memoria[k] = JSON.stringify(d); try { localStorage.setItem(k, memoria[k]); } catch (e) {} };
  const quita = k => { delete memoria[k]; try { localStorage.removeItem(k); } catch (e) {} };
  const copia = d => JSON.parse(JSON.stringify(d));

  /* f = lo guardado del jugador en marcha. v = versión de la nube de la que parte; sucia = hay cambios sin subir;
     base = monedas y puntos que había en esa versión, para sumar bien si se jugó a la vez en dos aparatos */
  let nombre = '', f = null, juego = null, reloj = 0, cola = Promise.resolve(), estado = 'local', sinNube = false;
  const nueva = () => ({ cartera: null, marcas: {}, v: 0, sucia: false, base: { monedas: 0, px: 0 } });
  const saldo = c => ({ monedas: c.monedas || 0, px: c.px || 0 });

  function fusionar(nube, aqui, base) {
    const a = nube.cartera || {}, b = aqui.cartera, c = copia((b.px || 0) > (a.px || 0) ? b : a);
    for (const k of ['monedas', 'px']) c[k] = Math.max(0, (a[k] || 0) + (b[k] || 0) - (base[k] || 0));
    for (const k of ['taller', 'album', 'hechas']) { c[k] = { ...a[k] }; for (const i in b[k]) c[k][i] = Math.max(c[k][i] || 0, b[k][i]); }
    c.mias = {}; for (const m of [a.mias || {}, b.mias || {}]) for (const k in m) c.mias[k] = [...new Set([...(c.mias[k] || []), ...m[k]])];
    return { cartera: c, marcas: nube.marcas };
  }

  /* ---------- Nubes: las dos saben leer(n) -> {v, datos} o null, y escribir(n, v, datos) -> versión nueva, o 0 si otro aparato se adelantó ---------- */
  async function nubeClaude() {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]), id = user && await user.id();
    if (!db || !id) return null;
    const doc = n => db.doc('data/users/' + id + '/' + n), clave = n => 'p_' + n.replace(/Ñ/g, '~').replace(/ /g, '+');
    const mira = async n => { const s = await doc(n).get(); if (s.metadata.fromCache) throw new Error('sin confirmar'); return s.exists ? copia(s.data()) : null; };
    const leer = n => mira(clave(n));
    return {
      leer,
      async escribir(n, v, datos) { const r = await leer(n); if ((r ? r.v : 0) !== v && r) return 0; await doc(clave(n)).set({ v: v + 1, datos: copia(datos) }); return v + 1; },
      async activo() { const r = await mira('activo'); return r ? r.nombre : ''; },
      ponActivo: n => doc('activo').set({ nombre: n })
    };
  }
  const nubeWeb = {
    leer: n => Ranking.llamar('leer_partida', { p_nombre: n }),
    async escribir(n, v, datos) { const r = await Ranking.llamar('guardar_partida', { p_nombre: n, p_v: v, p_datos: datos }); if (r === null) throw new Error('no admitida'); return r; }
  };
  const nube = PRUEBA ? Promise.resolve(null) : window.claude && claude.use ? nubeClaude().catch(() => null) : Promise.resolve(SERVIDOR.url ? nubeWeb : null);

  const apunta = () => { if (nombre && f) pone(DE(nombre), f); };
  function luego(s) { clearTimeout(reloj); reloj = setTimeout(sincronizar, s * 1000); }
  function sincronizar() {
    clearTimeout(reloj);
    return cola = cola.then(async () => {
      const n = nombre, N = await nube, q = f;
      if (!N || sinNube || !n || n !== nombre || !q) return;
      try {
        const r = await N.leer(n);
        if (n !== nombre) return;
        if (r && r.v !== q.v) {
          if (q.intento && r.datos.id === q.intento.id) { q.v = r.v; q.base = q.intento.base; } // era nuestra: se guardó aunque no llegó la respuesta
          else {
            if (juego.ocupado()) { luego(5); return; }
            const d = q.sucia ? fusionar(r.datos, q, q.base) : r.datos;
            q.v = r.v; q.base = saldo(r.datos.cartera); q.cartera = d.cartera; juego.traer(d);
          }
        }
        if (q.sucia) {
          const id = Math.random().toString(36).slice(2), base = saldo(q.cartera);
          q.sucia = false; q.intento = { id, base }; apunta();
          let v = 0;
          try { v = await N.escribir(n, q.v, { id, cartera: q.cartera, marcas: juego.marcas() }); } finally { if (!v) { q.sucia = true; if (n === nombre) apunta(); } }
          if (!v) { luego(2); return; }
          q.v = v; q.base = base;
        }
        if (n === nombre) apunta(); else pone(DE(n), q);
        estado = q.sucia ? 'guardando' : 'nube';
      } catch (e) {
        estado = 'local'; if (e && e.falta) { sinNube = true; return; } // la base de datos aún no tiene las partidas
        luego(15);
      }
    }).catch(() => {});
  }

  return {
    get estado() { return estado; },
    /* juego = { traer(datos), marcas(), ocupado() } */
    conectar(j) {
      juego = j;
      document.addEventListener('visibilitychange', () => { sincronizar(); });
      addEventListener('online', sincronizar);
      // Un aparato que no recuerda quién jugaba lo pregunta a la nube
      nube.then(async N => { if (N && N.activo && !Ranking.nombre) { const n = await N.activo(); if (n) Ranking.entrarComo(n); } }).catch(() => {});
    },
    /* Pasa a la partida de este nombre y devuelve su cartera, o null si empieza de cero */
    abrir(n) {
      nombre = n; estado = 'local'; f = n ? lee(DE(n)) : null;
      if (n && !f) { f = nueva(); const vieja = lee(SIN_NOMBRE); if (vieja) { f.cartera = vieja; f.sucia = true; quita(SIN_NOMBRE); apunta(); } }
      if (n) nube.then(N => N && N.ponActivo && nombre === n && N.ponActivo(n)).catch(() => {});
      return n ? f.cartera : lee(SIN_NOMBRE);
    },
    /* Suelta la partida para que entre otro. La que había sigue guardada a su nombre */
    async cerrar() {
      await Promise.race([sincronizar(), new Promise(r => setTimeout(r, 4000))]);
      nombre = ''; f = null;
      nube.then(N => N && N.ponActivo && !nombre && N.ponActivo('')).catch(() => {});
    },
    /* Al jugador le han retirado el nombre: lo suyo espera al nombre que elija */
    suelta(cartera) { nombre = ''; f = null; pone(SIN_NOMBRE, cartera); },
    guardar(cartera) {
      if (!nombre) return;
      f.cartera = copia(cartera); f.sucia = true; apunta(); if (estado === 'nube') estado = 'guardando'; luego(1);
    },
    sincronizar
  };
})();
