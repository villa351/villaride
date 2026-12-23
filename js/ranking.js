/* Nombre del jugador y ranking de monedas ganadas (las gastadas en la tienda también cuentan).
   Los datos pueden estar en dos sitios: en la base de datos del enlace de Claude, o en la de js/servidor.js.
   Sin ninguna de las dos el juego funciona igual, pero solo te ves a ti. */

const Ranking = (() => {
  const MAX = 10, enClaude = !!(window.claude && claude.use), publico = !enClaude && !!SERVIDOR.url;
  let datos = null, estado = 'conectando', lista = [], cola = Promise.resolve(), alEntrar = () => {};
  let ficha = { nombre: '', ganadas: 0, pendiente: 0, reservado: false, clave: '' };
  try { ficha = { ...ficha, ...JSON.parse(localStorage.getItem('villaride-jugador')) }; } catch (e) {}
  const guarda = () => { try { localStorage.setItem('villaride-jugador', JSON.stringify(ficha)); } catch (e) {} };
  const limpia = n => String(n || '').toUpperCase().replace(/[ÁÉÍÓÚÜ]/g, l => 'AEIOUU'['ÁÉÍÓÚÜ'.indexOf(l)]).replace(/[^A-ZÑ0-9 -]/g, '').slice(0, MAX);
  const entero = v => Math.max(0, Math.floor(Number(v) || 0));
  const espera = (p, s) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('tarda')), s * 1000))]);

  /* Cada fuente: reservar(nombre) → 'ok' | 'cogido' | 'malo'; sumar(n) → cuántas se han apuntado; refrescar() */
  async function fuenteClaude() {
    const [db, u] = await espera(Promise.all([claude.use('db'), claude.use('user')]), 12);
    const yo = u && await u.id();
    if (!db || !yo) throw 0;
    const ficha0 = (await espera(db.doc('jugadores/' + yo).get(), 10)).data();
    if (ficha0 && ficha0.nombre) { ficha.nombre = limpia(ficha0.nombre); ficha.reservado = true; guarda(); }
    db.collection('jugadores').orderBy('monedas', 'desc').limit(100).onSnapshot(s => {
      lista = s.docs.map(q => { const v = q.data() || {}; return { nombre: limpia(v.nombre), monedas: entero(v.monedas), yo: q.id === yo }; }).filter(q => q.nombre).map((q, i) => ({ ...q, puesto: i + 1 }));
    }, () => { estado = 'local'; });
    return {
      refrescar: async () => {},
      // Se pide turno sobre el nombre para que dos a la vez no se lo queden
      async reservar(n) {
        const doc = db.doc('nombres/' + n.replace(/Ñ/g, '~').replace(/ /g, '_'));
        if (!(await espera(doc.acquire({ holder: yo + Math.random(), ttlMs: 8000 }), 10)).acquired) return 'cogido';
        const v = (await espera(doc.get(), 10)).data();
        if (v && v.dueno && v.dueno !== yo) return 'cogido';
        await espera(doc.set({ dueno: yo }), 10);
        await espera(db.doc('jugadores/' + yo).set({ nombre: n, monedas: 0 }), 10);
        return 'ok';
      },
      async sumar(n) {
        const doc = db.doc('jugadores/' + yo), v = (await espera(doc.get(), 10)).data() || {};
        await espera(doc.set({ nombre: ficha.nombre, monedas: entero(v.monedas) + n }), 10);
        return n;
      }
    };
  }
  async function fuentePublica() {
    const llama = async (f, d) => {
      const r = await espera(fetch(SERVIDOR.url.replace(/\/+$/, '') + '/rest/v1/rpc/' + f, { method: 'POST', headers: { apikey: SERVIDOR.clave, 'Content-Type': 'application/json' }, body: JSON.stringify(d) }), 10);
      if (!r.ok) throw new Error('servidor ' + r.status);
      return r.json();
    };
    if (!ficha.clave) { // clave secreta de este jugador, sin letras que se confundan
      const L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', v = new Uint32Array(MAX);
      crypto.getRandomValues(v); ficha.clave = [...v].map(x => L[x % L.length]).join(''); guarda();
    }
    const F = {
      async refrescar() { lista = (await llama('ver_ranking', { p_nombre: ficha.nombre || '' })).map(q => ({ nombre: limpia(q.nombre), monedas: entero(q.monedas), puesto: entero(q.puesto), yo: q.nombre === ficha.nombre })); },
      async reservar(n, clave = ficha.clave) { const r = await llama('coger_nombre', { p_nombre: n, p_clave: clave }); if (r === 'lleno') throw 0; return r; },
      // El servidor admite 300 por envío; el resto queda pendiente
      async sumar(n) { n = Math.min(n, 300); return await llama('sumar_monedas', { p_nombre: ficha.nombre, p_clave: ficha.clave, p_monedas: n }) === null ? 0 : n; }
    };
    await F.refrescar();
    return F;
  }

  const listo = (async () => {
    try {
      if (!enClaude && !publico) throw 0;
      const f = await (enClaude ? fuenteClaude() : fuentePublica());
      datos = f; estado = 'linea';
      // Nombre elegido sin conexión, o vetado después: si no se puede usar, hay que elegir otro
      if (ficha.nombre && (publico || !ficha.reservado)) {
        if (await f.reservar(ficha.nombre) === 'ok') ficha.reservado = true;
        else { ficha.nombre = ''; ficha.reservado = false; ficha.pendiente = ficha.ganadas; }
        guarda();
      }
      subir();
    } catch (e) { if (!datos) estado = 'local'; }
    alEntrar();
  })();

  function subir() {
    cola = cola.then(async () => {
      if (!datos || !ficha.reservado) return;
      if (ficha.pendiente) {
        const n = await datos.sumar(ficha.pendiente);
        ficha.pendiente -= n; guarda();
        if (n && ficha.pendiente) setTimeout(subir, 9000);
      }
      await datos.refrescar();
    }).catch(() => {}); // si falla, se queda pendiente para la próxima
    return cola;
  }

  return {
    MAX, limpia, usaClave: publico,
    get nombre() { return ficha.nombre; },
    get clave() { return publico && ficha.reservado ? ficha.clave : ''; },
    get estado() { return estado; },
    get lista() { return lista.length ? lista : ficha.nombre ? [{ nombre: ficha.nombre, monedas: ficha.ganadas, yo: true, puesto: 1 }] : []; },
    alEntrar(f) { alEntrar = f; },
    refrescar: subir,
    empezarCon(n) { if (!ficha.ganadas && n) { ficha.ganadas = ficha.pendiente = n; guarda(); } }, // quien ya tenía monedas de antes
    sumar(n) { ficha.ganadas += n; ficha.pendiente += n; guarda(); subir(); },
    /* Devuelve 'ok', 'cogido', 'malo' o 'fallo'. Con clave, entra con un nombre que ya era tuyo */
    async elegir(n, clave) {
      n = limpia(n).trim();
      await listo;
      if (ficha.nombre) return 'ok';
      if (clave && !datos) return 'fallo';
      if (datos) {
        try { const r = clave ? await datos.reservar(n, clave) : await datos.reservar(n); if (r !== 'ok') return r; } catch (e) { return 'fallo'; }
        ficha.reservado = true; if (clave) ficha.clave = clave;
      }
      ficha.nombre = n; guarda(); subir();
      return 'ok';
    }
  };
})();
