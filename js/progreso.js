/* Lo que se va acumulando partida a partida: misiones, nivel de motero y álbum de vehículos.
   Se guarda en la cartera, junto a las monedas. */

/* Misiones: siempre hay tres. n = cantidades, cada vez más difíciles; suma = cuenta entre varias partidas (si no, hay que hacerlo en una) */
const MISIONES = [
  { id: 'metros', t: n => 'LLEGA A ' + metros(n), n: [800, 1500, 2500, 3500, 5000, 7000, 10000, 15000] },
  { id: 'limpio', t: n => metros(n) + ' SIN UN GOLPE', n: [500, 900, 1400, 2000, 3000, 4500, 6000] },
  { id: 'monedas', t: n => 'COGE ' + n + ' MONEDAS', n: [40, 80, 130, 200, 300, 450, 700] },
  { id: 'racha', t: n => 'RACHA DE ' + n + ' MONEDAS', n: [25, 50, 90, 140, 200, 300] },
  { id: 'uys', t: n => 'ESQUIVA ' + n + ' DE CERCA', n: [2, 4, 7, 10, 15, 22, 30] },
  { id: 'sucesos', t: n => 'SUPERA ' + n + (n > 1 ? ' SUCESOS' : ' SUCESO'), n: [1, 2, 3, 4, 6, 8] },
  { id: 'adelantas', suma: true, t: n => 'ADELANTA A ' + n, n: [40, 90, 160, 250, 400, 700, 1200] },
  { id: 'kms', suma: true, t: n => 'HAZ ' + n / 1000 + ' KM EN TOTAL', n: [5000, 12000, 25000, 50000, 100000, 200000] },
  { id: 'nuevos', suma: true, t: n => 'DESCUBRE ' + n + ' VEHÍCULOS', n: [6, 6, 6, 4, 3] },
  { id: 'ayudas', suma: true, t: n => 'COGE ' + n + ' AYUDAS', n: [4, 9, 16, 25, 40, 70] },
  { id: 'bicis', suma: true, t: n => 'PASA A ' + n + ' CICLISTAS', n: [5, 12, 25, 45, 80, 150] }
];
const misionDe = id => MISIONES.find(m => m.id === id);
const metaDe = q => { const l = misionDe(q.id).n; return l[Math.min(q.k, l.length - 1)]; };
const premioDe = q => 30 + 20 * q.k;
function prepararProgreso() {
  const c = cartera; c.album = c.album || {}; c.px = c.px || 0; c.hechas = c.hechas || {};
  c.misiones = (c.misiones || []).filter(q => misionDe(q.id));
  if (!c.misiones.length && !c.px) c.misiones = ['metros', 'monedas', 'nuevos'].map(id => ({ id, k: 0, va: 0 })); // las primeras, facilitas
  while (c.misiones.length < 3) c.misiones.push(misionNueva());
}
function misionNueva(quitada) {
  const l = MISIONES.filter(m => m.id !== quitada && !cartera.misiones.some(q => q.id === m.id) && (m.id !== 'nuevos' || quedanNuevos() >= metaDe({ id: m.id, k: cartera.hechas.nuevos || 0 })));
  const m = l[Math.floor(Math.random() * l.length)];
  return { id: m.id, k: cartera.hechas[m.id] || 0, va: 0 };
}
const vistos = () => VEHICULOS.filter(v => cartera.album[v.n]).length, quedanNuevos = () => VEHICULOS.length - vistos();
/* Lo que llevas de una misión contando la partida en marcha */
const llevas = (q, g) => Math.min(metaDe(q), (q.va || 0) + (g ? Math.floor(g.cuentas[q.id] || 0) : 0));

/* Nivel de motero: suben los metros y las misiones; cada nivel da monedas */
const RANGOS = ['NOVATO', 'DOMINGUERO', 'RUTERO', 'CURVERO', 'MOTERO', 'QUEMADO', 'VETERANO', 'LEYENDA'];
const pideNivel = n => 60 + 45 * n;
function nivelMotero(px) { let n = 1; while (px >= pideNivel(n)) px -= pideNivel(n++); return { n, va: px, pide: pideNivel(n), rango: RANGOS[Math.min(RANGOS.length - 1, Math.floor((n - 1) / 3))] }; }
const premioNivel = n => 20 + 10 * n;

/* Durante la partida */
function contar(g, k, n = 1) { g.cuentas[k] = (g.cuentas[k] || 0) + n; }
function mirarMisiones(g) {
  g.cuentas.metros = g.cuentas.kms = g.pos; g.cuentas.monedas = g.cogidas; g.cuentas.racha = Math.max(g.cuentas.racha || 0, g.racha); if (!g.golpes) g.cuentas.limpio = g.pos;
  for (const q of cartera.misiones) if (!q.hecha && llevas(q, g) >= metaDe(q)) {
    q.hecha = true; g.premios += premioDe(q); g.px += 25 + 10 * q.k;
    letrero(g, '¡MISIÓN! +' + premioDe(q), '#7dff8a', W / 2); Sonido.toca('objetivo');
  }
}
function vehiculoVisto(g, o) {
  if (o.v.bici) contar(g, 'bicis');
  if (o.f < 1) contar(g, 'adelantas');
  const nuevo = !cartera.album[o.v.n];
  cartera.album[o.v.n] = (cartera.album[o.v.n] || 0) + 1;
  if (nuevo) { contar(g, 'nuevos'); g.premios += 5; g.nuevos++; letrero(g, '¡NUEVO! ' + o.v.n, ORO, W / 2); Sonido.toca('ayuda'); }
}
/* Al terminar: suma lo que llevabas, sube el nivel y cambia las misiones hechas por otras */
function cerrarProgreso(g) {
  mirarMisiones(g);
  const antes = nivelMotero(cartera.px); cartera.px += Math.floor(g.pos / 20) + g.px;
  const ahora = nivelMotero(cartera.px); g.nivel = { antes, ahora }; g.subidas = 0;
  for (let n = antes.n + 1; n <= ahora.n; n++) g.subidas += premioNivel(n);
  g.misiones = cartera.misiones.map(q => ({ ...q, lleva: q.hecha ? metaDe(q) : llevas(q, g) }));
  cartera.misiones.forEach((q, i) => {
    if (q.hecha) { cartera.hechas[q.id] = q.k + 1; cartera.misiones[i] = misionNueva(q.id); }
    else if (misionDe(q.id).suma) q.va = llevas(q, g);
  });
  cartera.monedas += g.premios + g.subidas;
}

/* ---------- Dibujos ---------- */
function barraNivel(N, x, y, w) {
  texto(ctx, 'NIVEL ' + N.n + ' ' + N.rango, x, y, ORO); 
  pin.r('#5a3a3a', x, y + 12, w, 6).r(NEGRO, x + 1, y + 13, w - 2, 4).r('#7dff8a', x + 1, y + 13, Math.round((w - 2) * N.va / N.pide), 4);
}
function filaMision(q, lleva, x, y, w) {
  const m = metaDe(q), hecha = q.hecha || lleva >= m, corto = n => m >= 1000 ? (n / 1000).toFixed(1).replace('.0', '').replace('.', ',') + 'K' : n;
  texto(ctx, misionDe(q.id).t(m), x, y, hecha ? '#7dff8a' : BLANCO);
  pin.r('#5a3a3a', x, y + 12, w - 62, 4).r(hecha ? '#7dff8a' : ORO, x, y + 12, Math.round((w - 62) * lleva / m), 4);
  texto(ctx, hecha ? '¡HECHA!' : corto(lleva) + '/' + corto(m), x + w, y + 10, hecha ? '#7dff8a' : '#cdb9b7', { alinea: 1 });
}
const siluetas = new Map();
function silueta(s) {
  if (!siluetas.has(s)) { const c = nuevoLienzo(s.width, s.height), x = c.getContext('2d'); x.drawImage(s, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#4a3436'; x.fillRect(0, 0, s.width, s.height); siluetas.set(s, c); }
  return siluetas.get(s);
}
let fichaAlbum = 0, hojaAlbum = 0; // hoja 0: vehículos; 1: objetos de la caja
const pantallasProgreso = {
  misiones() {
    pintarMundo(demo); oscurecer(); titulo('MISIONES', 30, 2);
    const w = Math.min(W - 12, 210), x = Math.round((W - w) / 2), y = 54, N = nivelMotero(cartera.px), alto = Math.min(44, Math.floor((H - y - 32 - 40) / 3));
    panel(x, y, w, 27); barraNivel(N, x + 8, y + 5, w - 16);
    cartera.misiones.forEach((q, i) => {
      const yf = y + 32 + i * alto; panel(x, yf, w, alto - 5);
      const a = yf + Math.max(3, Math.round((alto - 5 - 20) / 2)); filaMision(q, llevas(q), x + 8, a, w - 60);
      ctx.drawImage(SPRITES.moneda[0], x + w - 42, yf + Math.round((alto - 5 - SPRITES.moneda[0].height) / 2)); texto(ctx, premioDe(q), x + w - 6, a + 6, ORO, { alinea: 1 });
    });
    boton('VOLVER', W / 2 - 50, H - 32, 100, () => ir('portada'));
    chipMonedas(); botonSonido();
  },
  album() {
    pintarMundo(demo); oscurecer();
    const objetos = hojaAlbum === 1, L = objetos ? CAJERO : VEHICULOS, n = L.length, y0 = 56, hueco = H - y0 - 52, tope = objetos ? 58 : 46; let col = objetos ? 4 : 5;
    ['VEHÍCULOS', 'OBJETOS'].forEach((t, i) => {
      const x = Math.round(W / 2 - 84 + i * 86), on = i === hojaAlbum;
      botones.push({ x, y: 28, w: 82, h: 24, fn: () => { hojaAlbum = i; fichaAlbum = 0; }, extra: true });
      pin.r(on ? BLANCO : '#5a3a3a', x, 28, 82, 22).r(on ? ROJO : NEGRO, x + 1, 29, 80, 20); texto(ctx, t, x + 41, 36, BLANCO, { alinea: 0.5 });
    });
    // Tantas columnas como dejen las casillas más cuadradas
    for (let c = col, mejor = 0; c <= 18; c++) { const l = Math.min((W - 8) / c, hueco / Math.ceil(n / c), tope); if (l > mejor + 0.5) { mejor = l; col = c; } }
    const filas = Math.ceil(n / col), a = Math.min(tope, Math.floor((W - 8) / col)), b = Math.min(tope - 2, Math.floor(hueco / filas)), x0 = Math.round((W - col * a) / 2);
    L.forEach((v, i) => {
      const x = x0 + i % col * a, y = y0 + Math.floor(i / col) * b, visto = objetos ? tengo(v) : cartera.album[v.n], on = i === fichaAlbum, R = objetos && RAREZAS[v.r];
      let s = objetos ? piezaDe(v, !visto) : v.modelos[0].va; if (Array.isArray(s)) s = s[0];
      botones.push({ x, y, w: a, h: b, fn: () => { fichaAlbum = i; }, extra: true });
      pin.r(on ? BLANCO : R ? R.c : '#5a3a3a', x + 1, y + 1, a - 2, b - 2).r(visto ? (R ? R.o : '#3a3f4c') : NEGRO, x + 2, y + 2, a - 4, b - 4);
      const e = Math.min(1, (a - 7) / s.width, (b - 7) / s.height), sw = Math.round(s.width * e), sh = Math.round(s.height * e);
      ctx.drawImage(visto ? s : silueta(s), Math.round(x + (a - sw) / 2), Math.round(y + (b - sh) / 2), sw, sh);
      if (!visto) texto(ctx, '?', x + a / 2 + 0.5, y + b / 2 - 3, R ? R.c : '#cdb9b7', { alinea: 0.5 });
    });
    const v = L[fichaAlbum], c = objetos ? tengo(v) : cartera.album[v.n];
    if (objetos) centrado(c ? v.n : RAREZAS[v.r].n + ': SALE EN LAS CAJAS', H - 46, RAREZAS[v.r].c);
    else centrado(c ? v.n + ': ' + c + (c > 1 ? ' VECES' : ' VEZ') : '¿QUÉ SERÁ? BÚSCALO', H - 46, c ? ORO : '#cdb9b7');
    if (objetos) { boton('VOLVER', W / 2 - 84, H - 32, 82, () => ir('portada')); boton('ABRIR CAJAS', W / 2 + 2, H - 32, 82, verCajas, true); } else boton('VOLVER', W / 2 - 50, H - 32, 100, () => ir('portada'));
    const t = (objetos ? n - faltan().length : vistos()) + ' DE ' + n; conBorde(t, Math.round((W - anchoTexto(t)) / 2), 12, BLANCO);
    chipMonedas(); botonSonido();
  }
};
