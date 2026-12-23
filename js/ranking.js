/* Nombre del jugador y marcas: cada mapa guarda tu mejor distancia y la última, y tiene su propio ranking.
   El ranking de todos está en la base de datos de js/servidor.js. Sin ella el juego funciona igual, pero solo te ves a ti. */

const Ranking = (() => {
  const MAX = 10, publico = !!SERVIDOR.url, vacia = () => ({ mejor: 0, ultima: 0, subida: 0 });
  let datos = null, estado = 'conectando', cola = Promise.resolve(), alEntrar = () => {};
  const listas = {}; // una por mapa
  const enBlanco = () => ({ nombre: '', reservado: false, clave: '', vista: false, marcas: {} }); // vista: ya se le ha enseñado su clave
  let ficha = enBlanco();
  // Los que ya han jugado en este aparato: vuelven a entrar solo con escribir su nombre
  let fichas = {}; try { fichas = JSON.parse(localStorage.getItem('villaride-jugadores')) || {}; } catch (e) {}
  const guardaFichas = () => { try { localStorage.setItem('villaride-jugadores', JSON.stringify(fichas)); } catch (e) {} };
  try { const g = JSON.parse(localStorage.getItem('villaride-jugador')) || {}; for (const k in ficha) if (g[k]) ficha[k] = g[k]; } catch (e) {}
  const guarda = () => { try { localStorage.setItem('villaride-jugador', JSON.stringify(ficha)); } catch (e) {} };
  const limpia = n => String(n || '').toUpperCase().replace(/[ÁÉÍÓÚÜ]/g, l => 'AEIOUU'['ÁÉÍÓÚÜ'.indexOf(l)]).replace(/[^A-ZÑ0-9 -]/g, '').slice(0, MAX);
  const entero = v => Math.max(0, Math.floor(Number(v) || 0));
  const espera = (p, s) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('tarda')), s * 1000))]);
  const marca = mapa => ficha.marcas[mapa] || vacia();

  function ponClave() { // clave secreta de cada jugador, sin letras que se confundan
    if (ficha.clave) return;
    const L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', v = new Uint32Array(MAX);
    crypto.getRandomValues(v); ficha.clave = [...v].map(x => L[x % L.length]).join(''); guarda();
  }
  async function conectar() {
    const llama = async (f, d) => {
      const r = await espera(fetch(SERVIDOR.url.replace(/\/+$/, '') + '/rest/v1/rpc/' + f, { method: 'POST', headers: { apikey: SERVIDOR.clave, 'Content-Type': 'application/json' }, body: JSON.stringify(d) }), 10);
      if (!r.ok) { const e = new Error('servidor ' + r.status); e.falta = r.status === 404; throw e; }
      return r.json();
    };
    ponClave();
    const F = {
      llama,
      async refrescar(mapa) {
        listas[mapa] = (await llama('ver_ranking', { p_mapa: mapa, p_nombre: ficha.nombre || '' })).map(q => ({ nombre: limpia(q.nombre), metros: entero(q.metros), puesto: entero(q.puesto) }));
      },
      // 'ok' | 'cogido' | 'malo'
      async reservar(n, clave = ficha.clave) { const r = await llama('coger_nombre', { p_nombre: n, p_clave: clave }); if (r === 'lleno') throw 0; return r; },
      // Devuelve tu mejor marca en ese mapa, o null si el servidor aún no la admite
      marca: (de, mapa, m) => llama('guardar_marca', { p_mapa: mapa, p_nombre: de.nombre, p_clave: de.clave, p_metros: m })
    };
    await F.refrescar(NIVEL.id);
    return F;
  }

  const listo = (async () => {
    try {
      if (!publico) throw 0;
      const f = await conectar();
      datos = f; estado = 'linea';
      // Nombre elegido sin conexión, o vetado después: si no se puede usar, hay que elegir otro
      if (ficha.nombre) {
        if (await f.reservar(ficha.nombre) === 'ok') ficha.reservado = true;
        else { ficha.nombre = ''; ficha.reservado = false; ficha.vista = false; ficha.clave = ''; ponClave(); for (const k in ficha.marcas) ficha.marcas[k].subida = 0; }
        guarda();
      }
      subir();
    } catch (e) { if (!datos) estado = 'local'; }
    alEntrar();
  })();

  /* Sube las marcas que falten y trae el ranking del mapa. Lo que falle se queda para la próxima */
  function subir(mapa = NIVEL.id) {
    cola = cola.then(async () => {
      if (!datos) return;
      const f = ficha; // si entra otro jugador mientras tanto, esto sigue siendo del primero
      if (f.reservado) for (const k in f.marcas) {
        const m = f.marcas[k];
        if (m.mejor <= m.subida) continue;
        const r = await datos.marca(f, k, m.mejor);
        if (r !== null) { m.subida = entero(r); m.mejor = Math.max(m.mejor, m.subida); guarda(); }
      }
      await datos.refrescar(mapa);
      if (f !== ficha) return;
      // Tu marca de otro aparato también cuenta
      const yo = listas[mapa].find(q => q.nombre === ficha.nombre), m = marca(mapa);
      if (yo && yo.metros > m.mejor) { ficha.marcas[mapa] = { ...m, mejor: yo.metros, subida: yo.metros }; guarda(); }
    }).catch(() => {});
    return cola;
  }

  return {
    MAX, limpia, usaClave: publico, marca,
    get nombre() { return ficha.nombre; },
    get clave() { return publico && ficha.reservado ? ficha.clave : ''; },
    get estado() { return estado; },
    /* Hay que enseñarle su clave: la tiene y aún no ha dicho que la ha guardado */
    get faltaVerClave() { return publico && ficha.reservado && !ficha.vista; },
    claveVista() { ficha.vista = true; guarda(); },
    lista(mapa) {
      // Si tu récord aún no ha llegado al servidor, se coloca aquí en su sitio
      const m = marca(mapa).mejor, de = (listas[mapa] || []).map(q => ({ ...q, yo: !!ficha.nombre && q.nombre === ficha.nombre })), yo = de.find(q => q.yo);
      if (!ficha.nombre || !m || (yo && yo.metros >= m)) return de;
      const resto = de.filter(q => !q.yo), i = resto.findIndex(q => q.metros < m);
      if (i < 0 && resto.length >= 10) return de;
      resto.splice(i < 0 ? resto.length : i, 0, { nombre: ficha.nombre, metros: m, yo: true });
      return resto.map((q, k) => ({ ...q, puesto: k + 1 }));
    },
    alEntrar(f) { alEntrar = f; },
    /* Récords para la partida guardada, y récords que vienen de ella */
    get marcas() { return Object.fromEntries(Object.entries(ficha.marcas).map(([k, m]) => [k, { mejor: m.mejor, ultima: m.ultima }])); },
    traerMarcas(l) {
      for (const k in l || {}) { const m = marca(k); ficha.marcas[k] = { ...m, ultima: m.ultima || entero(l[k].ultima), mejor: Math.max(m.mejor, entero(l[k].mejor)) }; }
      guarda();
    },
    /* Llama a la base de datos como este jugador */
    async llamar(f, d) { await listo; if (!datos || !ficha.reservado || ficha.nombre !== d.p_nombre) throw new Error('sin conexión'); return datos.llama(f, { ...d, p_clave: ficha.clave }); },
    /* Entra con un nombre que ya se sabe suyo (enlace de Claude) */
    entrarComo(n) { if (ficha.nombre || publico) return; ficha = fichas[n] || { ...enBlanco(), nombre: limpia(n) }; guarda(); alEntrar(); },
    salir() { if (ficha.nombre) { fichas[ficha.nombre] = ficha; guardaFichas(); } ficha = enBlanco(); if (publico) ponClave(); guarda(); },
    refrescar: subir,
    /* Guarda una partida. Devuelve true si es récord */
    guardarMarca(mapa, metros) {
      const m = marca(mapa), record = metros > m.mejor;
      ficha.marcas[mapa] = { ...m, ultima: metros, mejor: Math.max(m.mejor, metros) };
      guarda(); subir(mapa);
      return record;
    },
    /* Devuelve 'ok', 'cogido', 'malo' o 'fallo'. Con clave, entra con un nombre que ya era tuyo */
    async elegir(n, clave) {
      n = limpia(n).trim();
      await listo;
      if (ficha.nombre) return 'ok';
      if (!clave && fichas[n] && (fichas[n].reservado || !publico)) { ficha = fichas[n]; guarda(); subir(); return 'ok'; }
      if (clave && !datos) return 'fallo';
      if (datos) {
        try { const r = clave ? await datos.reservar(n, clave) : await datos.reservar(n); if (r !== 'ok') return r; } catch (e) { return 'fallo'; }
        ficha.reservado = true; if (clave) { ficha.clave = clave; ficha.vista = true; }
      }
      ficha.nombre = n; guarda(); subir();
      return 'ok';
    }
  };
})();
