/* Objetos que solo salen en la caja de herramientas, y la caja.
   La caja se paga con las monedas que ganas jugando, nunca toca nada repetido y las posibilidades se ven antes de abrirla. */
const RAREZAS = {
  comun: { n: 'COMÚN', c: '#5fd35a', o: '#256b2a' },
  raro: { n: 'RARO', c: '#4aa8ff', o: '#1b4f8f' },
  epico: { n: 'ÉPICO', c: '#c46bff', o: '#5d2391' },
  legendario: { n: 'LEGENDARIO', c: '#ffc83a', o: '#9a5a08' }
};
/* Las tres cajas. pesos = posibilidades de cada rareza, en tanto por ciento; seguro = como mucho, cuántas de esa caja hasta que toca un legendario
   color = [base, luz, sombra, herrajes, sombra de los herrajes] */
const CAJAS = [
  { id: 'roja', n: 'CAJA OXIDADA', oxido: true, precio: 250, seguro: 35, pesos: { comun: 70, raro: 23, epico: 6, legendario: 1 }, color: ['#96492a', '#bd6c3e', '#5e2a18', '#8f8579', '#5f564c'] },
  { id: 'plata', n: 'CAJA DE PLATA', precio: 600, seguro: 12, pesos: { comun: 30, raro: 43, epico: 21, legendario: 6 }, color: ['#aeb7c6', '#eef2f7', '#6c7588', '#3a78c0', '#1c4584'] },
  { id: 'oro', n: 'CAJA DE ORO', precio: 1500, seguro: 4, pesos: { raro: 35, epico: 40, legendario: 25 }, color: ['#f0b429', '#fff0a0', '#a86a0c', '#ce211e', '#8f1210'] }
];
let cualCaja = 0;
const CAJA = () => CAJAS[cualCaja], sinLeg = () => (cartera.sinLeg || {})[CAJA().id] || 0;

/* Colores que cambian: n = 0 color base, 1 luz, 2 sombra; f = fotograma de 0 a 7 */
const TONO = [0, 0.35, -0.4];
const claro = (c, n) => { const k = TONO[n]; return '#' + [1, 3, 5].map(i => { const v = parseInt(c.substr(i, 2), 16); return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0'); }).join(''); };
const tono = (h, l = 58) => { const a = 0.9 * Math.min(l, 100 - l) / 100, f = n => { const k = (n + ((h % 360 + 360) % 360) / 30) % 12; return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
const manchas = (x, y, g, s = 0) => Math.sin(x / g + s) + Math.sin(y / g * 1.3 + s * 2) + Math.sin((x + y) / g * 0.8 + 1 + s);
const PIELES = {
  camuflaje: (x, y, n) => { const m = manchas(x, y, 1.7); return claro(m > 0.9 ? '#2f3a22' : m > -0.1 ? '#6b7a3a' : m > -1 ? '#8f7a4a' : '#46562c', n); },
  // Comunes: tirando a feotes
  barro: (x, y, n) => claro(manchas(x, y, 1.9, 1) > 0.2 ? '#5a3d22' : ruido(x * 3.1 + y * 5.7) > 0.8 ? '#6e4d2c' : '#9b8a6c', n),
  oxido: (x, y, n) => claro(manchas(x, y, 1.5, 3) > 0.4 ? '#8a3f16' : manchas(x, y, 1.5, 3) > -0.5 ? '#b5622a' : '#8b8c8a', n),
  carton: (x, y, n) => claro(x % 13 === 6 ? '#e0cfa6' : y % 4 === 0 ? '#a47c4c' : '#b98f5c', n),
  moco: (x, y, n) => ['#8f9a3a', '#b6c25a', '#666f22'][n],
  mostaza: (x, y, n) => ['#b08a1c', '#d2ae48', '#7a5e0e'][n],
  lana: (x, y, n) => claro(y % 6 < 3 ? ((x + y) % 2 ? '#a8574a' : '#8f4438') : ((x + y) % 2 ? '#c9b48a' : '#b59f74'), n),
  remiendos: (x, y, n) => { const a = Math.floor(x / 6), b = Math.floor(y / 5); return (x % 6 === 0 || y % 5 === 0) && (x + y) % 2 ? '#26262c' : claro(['#7a7a86', '#8a6a4a', '#5a6a7a', '#7a5a6a'][(a * 3 + b * 5) % 4], n); },
  mantel: (x, y, n) => claro([['#f4f2ec', '#e08a84'], ['#e08a84', '#c0302a']][Math.floor(y / 3) % 2][Math.floor(x / 3) % 2], n === 1 ? 0 : n),
  periodico: (x, y, n) => claro(y % 3 === 0 && x % 12 > 1 && ruido(x + y * 9) > 0.2 ? '#7a7872' : '#d9d6c8', n),
  nevera: (x, y, n) => claro(y % 28 < 13 ? '#eef2f5' : '#3a78c0', n),
  lunares: (x, y, n) => { const a = x % 6 - 3, b = (y + (Math.floor(x / 6) % 2) * 3) % 6 - 3; return a * a + b * b < 4 ? '#f4f2ec' : claro('#8a5a7a', n); },
  // Raros
  sandia: (x, y, n) => Math.sin(x * 1.05 + Math.sin(y * 0.8) * 0.7) > 0.25 ? claro('#1f6a2c', n) : claro('#7cc85a', n),
  balon: (x, y, n) => { const a = (x + (Math.floor(y / 8) % 2) * 5) % 10 - 5, b = y % 8 - 4; return a * a + b * b < 7 ? '#22222a' : claro('#f4f2ec', n === 1 ? 0 : n); },
  marinero: (x, y, n) => claro(y % 5 < 2 ? '#1f3f8f' : '#f4f2ec', n === 1 ? 0 : n),
  cebra: (x, y, n) => Math.sin(y * 1.1 + Math.sin(x * 0.45) * 2.4) > 0.1 ? '#22222a' : claro('#f4f2ec', n === 1 ? 0 : n),
  vaquera: (x, y, n) => x % 9 === 3 && y % 2 ? '#e8b45e' : claro((x + y) % 2 ? '#3f6296' : '#36558a', n),
  // Épicos
  hielo: (x, y, n) => { const m = manchas(x + y * 0.6, y, 1.6, 2); return claro(m > 1.1 ? '#ffffff' : m > 0 ? '#c8f0ff' : m > -1 ? '#8ccdf0' : '#5a9fd8', n); },
  circuito: (x, y, n) => x % 8 === 3 && y % 8 === 3 ? '#ffe36a' : (x % 8 === 3 && y % 16 < 11) || (y % 8 === 3 && x % 16 > 4) ? '#6affa0' : claro('#0f5a34', n),
  vaca: (x, y, n) => manchas(x, y, 2.1, 2) > 0.5 ? claro('#2b221f', n) : ['#f4f0e6', '#ffffff', '#c9c2b2'][n],
  madera: (x, y, n) => claro(y % 5 === 0 ? '#5e3216' : (x * 3 + Math.floor(y / 5) * 7) % 11 < 2 ? '#8a4b22' : '#a8642f', n),
  cuadros: (x, y, n) => claro((Math.floor(x / 3) + Math.floor(y / 3)) % 2 ? '#f4f2ec' : '#22222a', n === 1 ? 0 : n),
  tigre: (x, y, n) => Math.sin(y * 1.25 + Math.abs(x - 23) * 0.55) > 0.45 ? '#241a14' : claro('#f28a1a', n),
  llamas: (x, y, n) => { const a = Math.sin(x * 1.15) * 2.6 + Math.sin(x * 0.5 + 1) * 1.6, v = y % 24 + a; return claro(v > 19 ? '#ffe36a' : v > 15 ? '#ff9a1f' : v > 11 ? '#d8231f' : '#22222a', n); },
  pirata: (x, y, n) => n === 1 ? '#fff0a0' : x % 9 === 4 || x % 9 === 5 || n === 2 ? '#f0b429' : y % 4 === 0 ? '#4a2510' : '#8a4b22',
  // Legendarios: se mueven
  galaxia: (x, y, n, f) => { const e = ruido(x * 13.1 + y * 7.7); if (e > 0.9) return (f + Math.floor(e * 1000)) % 8 < 5 ? '#ffffff' : '#9ab8ff'; const m = manchas(x, y, 2.6, Math.sin(f * Math.PI / 4) * 0.5); return claro(m > 1 ? '#e04ac0' : m > 0 ? '#7a35d0' : m > -1 ? '#3a2a9a' : '#141440', n); },
  arcoiris: (x, y, n, f) => claro(tono((x + y) * 13 - f * 45), n),
  neon: (x, y, n, f) => (x + y * 2 - f * 2 + 160) % 16 < 3 ? '#ffffff' : claro(['#00f0ff', '#28b4ff', '#7a70ff', '#d43cff', '#ff2fb0', '#d43cff', '#7a70ff', '#28b4ff'][(f + Math.floor(y / 5)) % 8], n),
  lava: (x, y, n, f) => { const m = Math.abs(manchas(x, y, 2, Math.sin(f * Math.PI / 4) * 0.35)); return m < 0.28 ? '#fff0a0' : m < 0.6 ? '#ff9a1f' : m < 0.95 ? '#d8231f' : claro('#2a1614', n); },
  diamante: (x, y, n, f) => { const t = (x + y * 2 - f * 4 + 320) % 32; if (t < 2) return '#ffffff'; const k = (Math.floor((x + y) / 4) + Math.floor((x - y + 80) / 4)) % 3; return claro(['#8fe8ff', '#d6f8ff', '#54bfe8'][k], n); }
};
const MOVIDAS = ['galaxia', 'arcoiris', 'neon', 'lava', 'diamante'];
const CAJERO = [
  // k = dónde va, id = dibujo (o tubo, en los escapes), n = nombre, r = rareza
  ...Object.entries({ camuflaje: 'CASCO DE CAMUFLAJE', barro: 'CASCO EMBARRADO', oxido: 'CASCO OXIDADO', carton: 'CASCO DE CARTÓN', moco: 'CASCO VERDE MOCO', mostaza: 'CASCO MOSTAZA', lana: 'CASCO DE LA ABUELA' }).map(([id, n]) => ({ k: 'casco', id, n, r: 'comun' })),
  ...Object.entries({ camuflaje: 'MOTO DE CAMUFLAJE', barro: 'MOTO SIN LAVAR', oxido: 'MOTO OXIDADA', moco: 'MOTO VERDE MOCO', mostaza: 'MOTO MOSTAZA', remiendos: 'MOTO A PARCHES' }).map(([id, n]) => ({ k: 'moto', id, n, r: 'comun' })),
  ...Object.entries({ camuflaje: 'MALETA DE CAMUFLAJE', carton: 'CAJA DE CARTÓN', oxido: 'MALETA OXIDADA', barro: 'MALETA EMBARRADA', mantel: 'CESTA DE PICNIC', periodico: 'MALETA DE PERIÓDICO', nevera: 'NEVERA DE PLAYA', lunares: 'MALETA DE LUNARES' }).map(([id, n]) => ({ k: 'maleta', id, n, r: 'comun' })),
  ...Object.entries({ lata: 'LATA DE TOMATE', tuberia: 'TUBERÍA DE COBRE', cinta: 'ESCAPE CON CINTA' }).map(([id, n]) => ({ k: 'escape', id, n, r: 'comun' })),
  ...Object.entries({ sandia: 'CASCO SANDÍA', balon: 'CASCO DE FÚTBOL', marinero: 'CASCO MARINERO' }).map(([id, n]) => ({ k: 'casco', id, n, r: 'raro' })),
  ...Object.entries({ vaca: 'MOTO VACA', cebra: 'MOTO CEBRA', cuadros: 'MOTO DE CARRERAS', vaquera: 'MOTO VAQUERA' }).map(([id, n]) => ({ k: 'moto', id, n, r: 'raro' })),
  ...Object.entries({ madera: 'MALETA DE MADERA', cuadros: 'MALETA DE CARRERAS', sandia: 'MALETA SANDÍA' }).map(([id, n]) => ({ k: 'maleta', id, n, r: 'raro' })),
  ...Object.entries({ tractor: 'ESCAPE DE TRACTOR', trompeta: 'ESCAPE TROMPETA' }).map(([id, n]) => ({ k: 'escape', id, n, r: 'raro' })),
  { k: 'moto', id: 'hielo', n: 'MOTO DE HIELO', r: 'epico' }, { k: 'maleta', id: 'circuito', n: 'MALETA ROBOT', r: 'epico' },
  { k: 'casco', id: 'tigre', n: 'CASCO TIGRE', r: 'epico' }, { k: 'casco', id: 'llamas', n: 'CASCO EN LLAMAS', r: 'epico' }, { k: 'moto', id: 'tigre', n: 'MOTO TIGRE', r: 'epico' },
  { k: 'maleta', id: 'pirata', n: 'COFRE PIRATA', r: 'epico' }, { k: 'escape', id: 'cohete', n: 'ESCAPE COHETE', r: 'epico' },
  { k: 'casco', id: 'galaxia', n: 'CASCO GALAXIA', r: 'legendario' }, { k: 'casco', id: 'arcoiris', n: 'CASCO ARCOÍRIS', r: 'legendario' }, { k: 'moto', id: 'neon', n: 'MOTO DE NEÓN', r: 'legendario' }, { k: 'moto', id: 'lava', n: 'MOTO DE LAVA', r: 'legendario' },
  { k: 'maleta', id: 'diamante', n: 'MALETA DE DIAMANTE', r: 'legendario' }, { k: 'escape', id: 'dragon', n: 'ESCAPE DRAGÓN', r: 'legendario' }, { k: 'escape', id: 'estela', n: 'ESCAPE ARCOÍRIS', r: 'legendario' }
].map(o => ({ ...o, caja: true, precio: 0, piel: o.k === 'escape' ? null : o.id, mueve: MOVIDAS.includes(o.id) }));

/* Color del fuego del escape [resplandor, fuera, medio, dentro]; los demás echan fuego normal */
const FUEGOS = { cohete: ['60,150,255', '#1b4fd0', '#3aa0ff', '#bff0ff'], dragon: ['70,255,110', '#0f7a2a', '#3de05a', '#d8ff8a'], estela: ['255,120,230', null, null, '#ffffff'] };
const fuego = () => { const F = FUEGOS[aspecto.escape]; return !F ? ['255,140,40', '#ce211e', '#ff8a1f', ORO] : F[1] ? F : [F[0], tono(tiempo * 500), tono(tiempo * 500 + 90), F[3]]; };
/* Chispas que va soltando la moto en marcha con los escapes especiales */
function estelaEscape(g, dt, x) {
  const e = aspecto.escape;
  if (!FUEGOS[e] || g.fin || g.vel < 5 || g.chispas.length > 120) return;
  if (Math.random() < dt * (e === 'estela' ? 60 : 26)) g.chispas.push({ x: x + 9 + Math.random() * 5, y: suelo - 12 + Math.random() * 5, vx: (Math.random() - 0.5) * 26, vy: -10 - Math.random() * 30, v: 0.45, g: e === 'estela' ? 3 : 2, c: e === 'estela' ? tono(tiempo * 420) : fuego()[1 + Math.floor(Math.random() * 3)] });
}

/* Los dibujos se hacen con unos colores clave que luego se cambian píxel a píxel por la piel */
const CLAVE = { casco: ['#01f001', '#01f002', '#01f003'], moto: ['#02f001', '#02f002', '#02f003'], maleta: ['#03f001', '#03f002', '#03f003'] };
function pintarPiel(s, pieles, f) {
  const c = nuevoLienzo(s.width, s.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(s, 0, 0);
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 1] === 240 && d[i] > 0 && d[i] < 4 && d[i + 2] > 0 && d[i + 2] < 4) {
    const fn = PIELES[pieles[['casco', 'moto', 'maleta'][d[i] - 1]]]; if (!fn) continue;
    const p = i / 4, v = parseInt(fn(p % c.width, Math.floor(p / c.width), d[i + 2] - 1, f).slice(1), 16);
    d[i] = v >> 16; d[i + 1] = v >> 8 & 255; d[i + 2] = v & 255;
  }
  x.putImageData(im, 0, 0); return c;
}

/* Cada objeto suelto, para la caja y el álbum */
const PIEZAS = {
  casco: (p, [A, L, S]) => p.o(A, 16, 13, 14, 13).r(S, 5, 20, 23, 5).r(A, 5, 17, 23, 4).o(L, 11, 5, 5, 2.5).p('#17171d', [[2, 11], [28, 11], [27, 19], [4, 19]]).p('#4a5a70', [[5, 12], [16, 12], [13, 17], [6, 17]]).r('#26262c', 7, 24, 19, 2),
  moto: (p, [A, L, S]) => {
    for (const x of [7, 33]) p.o('#17171d', x, 21, 7, 7).o('#8b8c9b', x, 21, 4, 4).o('#33333e', x, 21, 2, 2);
    p.r('#33333e', 13, 15, 14, 9).r('#6a6a78', 15, 18, 10, 3).l('#8b8c9b', 28, 6, 33, 20, 2).l('#26262c', 25, 4, 30, 3, 2).r('#26262c', 6, 9, 12, 4);
    p.p(A, [[15, 8], [27, 6], [31, 11], [26, 16], [15, 15]]).p(L, [[17, 8], [26, 6], [27, 8], [17, 10]]).p(S, [[15, 13], [27, 13], [25, 16], [15, 15]]).p(A, [[2, 9], [9, 8], [12, 13], [3, 13]]).p(A, [[27, 14], [39, 11], [38, 15], [28, 17]]).r(FARO, 32, 6, 3, 4).r(PILOTO, 1, 9, 2, 3);
  },
  maleta: (p, [A, L, S]) => p.r('#33333e', 10, 0, 12, 2).r('#33333e', 10, 0, 2, 5).r('#33333e', 20, 0, 2, 5).r(A, 0, 4, 32, 22).r(L, 1, 8, 30, 2).r(S, 0, 21, 32, 5).r('#26262c', 0, 14, 32, 1).r('#d3d4dd', 6, 12, 4, 5).r('#d3d4dd', 22, 12, 4, 5),
  escape: (p, [A, L, S], id) => {
    p.l('#8b8c9b', 0, 20, 9, 16, 4).p(A, [[8, 12], [29, 4], [33, 13], [12, 22]]).p(L, [[9, 13], [29, 5], [30, 7], [10, 15]]).p(S, [[11, 20], [32, 11], [33, 13], [12, 22]]).l(L, 29, 4, 33, 12, 2).o('#17171d', 32, 8, 2, 4);
    const F = { cohete: ['#1b4fd0', '#3aa0ff', '#bff0ff'], dragon: ['#0f7a2a', '#3de05a', '#d8ff8a'], estela: ['#ff3a6a', '#ffd23f', '#4affc0'], tractor: ['#4a4a56', '#6a6a78', '#8b8c9b'] }[id];
    if (F) p.p(F[0], [[33, 3], [45, 0], [41, 5], [46, 8], [36, 13]]).p(F[1], [[34, 5], [41, 3], [40, 8], [36, 11]]).p(F[2], [[34, 6], [38, 6], [35, 9]]);
  }
};
Object.assign(COLOR, { tuboLata: ['#d8322c', '#f4f2ec', '#8f98a6'], tuboTuberia: ['#c0703a', '#f0b080', '#7a3e18'], tuboCinta: ['#8b8c9b', '#d9c86a', '#5c5c6b'], tuboTrompeta: ['#f0b429', '#fff0a0', '#a86a0c'], tuboTractor: ['#8a3a1a', '#c9703a', '#5a2410'], tuboCohete: ['#e4e9f0', '#ffffff', '#8f98a6'], tuboDragon: ['#2a5a34', '#5aa860', '#163a1e'], tuboEstela: ['#ff5fae', '#ffd0e6', '#a8306e'] });
const colorTubo = id => COLOR['tubo' + id[0].toUpperCase() + id.slice(1)];
const piezas = {};
function piezaDe(o, quieta) {
  const f = o.mueve && !quieta && !quieto ? Math.floor(tiempo * 9) % 8 : 0, clave = o.k + o.id + f;
  if (!piezas[clave]) {
    const base = piezas[o.k + o.id] || (piezas[o.k + o.id] = sprite(o.k === 'moto' ? 41 : o.k === 'escape' ? 46 : 32, 28, p => PIEZAS[o.k](p, o.piel ? CLAVE[o.k] : colorTubo(o.id), o.id)));
    piezas[clave] = o.piel ? pintarPiel(base, { [o.k]: o.piel }, f) : base;
  }
  return piezas[clave];
}

/* ---------- La caja ---------- */
const tengo = o => (cartera.mias[o.k] || []).includes(o.id), faltan = r => CAJERO.filter(o => !tengo(o) && (!r || o.r === r));
/* Posibilidades de verdad, en tanto por ciento: si ya tienes todo lo de un tipo, se reparten entre los demás. Vacío: esa caja ya no tiene nada nuevo */
function posibilidades() {
  const P = CAJA().pesos, l = Object.keys(P).filter(r => faltan(r).length);
  if (l.includes('legendario') && sinLeg() >= CAJA().seguro - 1) return { legendario: 100 };
  const t = l.reduce((a, r) => a + P[r], 0);
  return Object.fromEntries(l.map(r => [r, P[r] / t * 100]));
}
const quedaAlgo = () => Object.keys(posibilidades()).length > 0;
const porciento = v => (v < 0.95 ? '<1' : Math.round(v)) + '%';
function sacarPremio() {
  let t = Math.random() * 100, r = null;
  for (const [k, v] of Object.entries(posibilidades())) { r = k; if ((t -= v) < 0) break; }
  const l = faltan(r); return l[Math.floor(Math.random() * l.length)];
}
let caja = null; // { t, o, pasos } mientras se abre
const ABRE = 1.9, SALE = 2.7;
function abrirCaja() {
  if (!quedaAlgo() || !pagar(CAJA().precio)) return;
  // El premio se decide y se guarda antes de la animación: si cierras el juego a medias, ya es tuyo
  const o = sacarPremio(); (cartera.mias[o.k] = cartera.mias[o.k] || []).push(o.id);
  cartera.sinLeg = { ...cartera.sinLeg, [CAJA().id]: o.r === 'legendario' ? 0 : sinLeg() + 1 }; guardar();
  caja = { t: 0, o, golpes: 0, chispas: [] }; mensaje = null; foco = 0;
}
function avanzarCaja(dt) {
  const c = caja; if (!c) return;
  const antes = c.t; c.t += dt;
  // Tembleques cada vez más seguidos y con el color subiendo hasta el de su rareza
  const n = [0.15, 0.6, 1, 1.3, 1.5, 1.65, 1.78].filter(q => q <= c.t).length;
  if (n > c.golpes) { c.golpes = n; Sonido.toca('llave', n); }
  if (antes < ABRE && c.t >= ABRE) {
    Sonido.toca('abre', Object.keys(RAREZAS).indexOf(c.o.r)); const cuantas = { comun: 14, raro: 26, epico: 46, legendario: 90 }[c.o.r];
    for (let i = 0; i < cuantas; i++) { const a = -Math.PI * Math.random(), v = 60 + Math.random() * 150; c.chispas.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, v: 0.9 + Math.random() * 1.3, g: 2 + Math.floor(Math.random() * 2), c: c.o.r === 'legendario' && i % 3 === 0 ? tono(i * 47) : i % 4 ? RAREZAS[c.o.r].c : BLANCO }); }
  }
  if (c.o.r === 'legendario' && c.t > SALE && Math.random() < dt * 14) c.chispas.push({ x: (Math.random() - 0.5) * 120, y: -70 + (Math.random() - 0.5) * 70, vx: 0, vy: -14, v: 0.7, g: 2, c: Math.random() < 0.5 ? BLANCO : ORO, flota: true });
  for (const k of c.chispas) { k.x += k.vx * dt; k.y += k.vy * dt; if (!k.flota) k.vy += 190 * dt; k.v -= dt; }
  c.chispas = c.chispas.filter(k => k.v > 0);
}
for (const q of CAJAS) {
  const [A, L, S, M, MS] = q.color;
  // Óxido: manchas irregulares, restos de la pintura roja vieja, chorretones y picaduras
  const mancha = (p, c, x, y, w, h) => p.r(c, x + 1, y, w - 2, h).r(c, x, y + 1, w, h - 2);
  q.cuerpo = sprite(72, 34, p => {
    p.r(A, 0, 0, 72, 34).r(L, 0, 0, 72, 3).r(S, 0, 28, 72, 6).r(S, 0, 13, 72, 2).r(S, 0, 3, 2, 31).r(S, 70, 3, 2, 31);
    p.r(M, 27, 6, 18, 4).r(MS, 27, 9, 18, 1).r(M, 27, 19, 18, 4).r(MS, 27, 22, 18, 1);
    for (const x of [9, 57]) p.r(M, x, 0, 6, 9).r(MS, x, 6, 6, 3).r('#26262c', x + 2, 3, 2, 2);
    for (const [x, y] of [[3, 30], [67, 30], [3, 16], [67, 16]]) p.r(L, x, y, 2, 2);
    if (q.oxido) {
      for (const [x, y, w, h] of [[17, 4, 8, 6], [47, 16, 9, 6], [6, 18, 9, 7], [48, 4, 7, 4]]) mancha(p, '#a03428', x, y, w, h);
      for (const [x, y, w, h] of [[20, 7, 7, 5], [51, 19, 10, 6], [4, 23, 7, 5], [31, 24, 9, 4], [64, 5, 5, 6]]) mancha(p, '#ae602c', x, y, w, h);
      for (const [x, y, w, h] of [[22, 9, 4, 3], [54, 21, 5, 4], [34, 25, 4, 3], [66, 7, 3, 4]]) mancha(p, '#c47a38', x, y, w, h);
      for (const [x, y, h] of [[12, 9, 5], [59, 9, 7], [29, 10, 6], [42, 23, 7], [24, 12, 9], [57, 25, 6]]) p.r('#7a3a1c', x, y, 1, h);
      for (const [x, y] of [[18, 20], [27, 17], [45, 11], [62, 18], [14, 27], [38, 30], [50, 29], [23, 31]]) p.r('#3a1a10', x, y, 2, 1);
      p.r('#26150f', 60, 30, 5, 2).r('#26150f', 61, 29, 3, 4); // un agujero
    }
  });
  q.tapa = sprite(76, 26, p => {
    p.r('#33333e', 20, 0, 36, 4).r('#5c5c6b', 20, 0, 36, 1).r('#33333e', 20, 0, 4, 11).r('#33333e', 52, 0, 4, 11);
    p.p(A, [[0, 26], [0, 17], [8, 9], [68, 9], [76, 17], [76, 26]]).p(L, [[8, 9], [68, 9], [71, 12], [5, 12]]).r(S, 0, 23, 76, 3);
    if (q.oxido) {
      for (const [x, y, w, h] of [[14, 13, 12, 6], [44, 15, 10, 6]]) mancha(p, '#a03428', x, y, w, h);
      for (const [x, y, w, h] of [[20, 15, 9, 6], [58, 12, 9, 7], [5, 17, 6, 5], [38, 13, 6, 4]]) mancha(p, '#ae602c', x, y, w, h);
      for (const [x, y, w, h] of [[23, 17, 4, 3], [61, 14, 4, 4]]) mancha(p, '#c47a38', x, y, w, h);
      for (const [x, y, h] of [[18, 19, 5], [48, 20, 5], [63, 18, 6], [33, 12, 5]]) p.r('#7a3a1c', x, y, 1, h);
      for (const [x, y] of [[12, 21], [35, 20], [55, 21], [68, 20], [41, 19]]) p.r('#3a1a10', x, y, 2, 1);
      p.r('#8a4a26', 27, 0, 7, 2).r('#8a4a26', 52, 5, 4, 3).r('#8a4a26', 20, 7, 3, 3); // el asa también
    }
  });
  q.mini = sprite(17, 14, p => { p.r('#8b8c9b', 5, 0, 7, 1).r('#8b8c9b', 5, 0, 1, 4).r('#8b8c9b', 11, 0, 1, 4).r(A, 0, 3, 17, 11).r(L, 0, 3, 17, 1).r(S, 0, 7, 17, 1).r(M, 7, 6, 3, 4).r(S, 0, 12, 17, 2);
    if (q.oxido) p.r('#c9772f', 2, 4, 3, 2).r('#a8302a', 12, 5, 3, 2).r('#c9772f', 11, 9, 4, 2).r('#e09a45', 3, 9, 2, 2).r('#3a1a10', 6, 11, 1, 1); });
}
function rayos(x, y, r, c, giro, n = 12) {
  for (let i = 0; i < n; i++) { const a = giro + i / n * 6.2832, b = 6.2832 / n * 0.25; pin.p(c, [[x, y], [x + Math.cos(a - b) * r, y + Math.sin(a - b) * r], [x + Math.cos(a + b) * r, y + Math.sin(a + b) * r]]); }
}
function pintarCaja(cx, base) {
  const c = caja, t = c ? c.t : 0, x = Math.round(cx - 37), y = base - 36, abierta = c && t >= ABRE;
  const nivel = c ? Object.keys(RAREZAS).indexOf(c.o.r) : 0, sube = Math.min(nivel, Math.floor(t / ABRE * (nivel + 1))), col = c ? Object.values(RAREZAS)[sube].c : ORO;
  if (!abierta) {
    let dx = 0, dy = 0;
    if (c && !quieto) { const g = t / ABRE; dx = Math.round(Math.sin(t * 70) * 3 * g); dy = -Math.round(Math.abs(Math.sin(t * 23)) * 4 * g); }
    else if (!quieto && tiempo % 2.4 < 0.35) dx = Math.round(Math.sin(tiempo * 60));
    pin.o('rgba(0,0,0,.45)', cx, base, 42, 5);
    if (c) { ctx.save(); ctx.globalAlpha = 0.25 + 0.5 * t / ABRE; rayos(cx + dx, y + dy + 4, 40 + 50 * t / ABRE, col, t * 2, 10); ctx.restore(); }
    ctx.drawImage(CAJA().cuerpo, x + dx, y + dy);
    if (c) pin.r(col, x + dx + 3, y + dy - 2, 68, 3); // la luz que se escapa por la rendija
    ctx.drawImage(CAJA().tapa, x + dx - 2, y + dy - 26 - (c ? 1 + Math.floor(Math.abs(Math.sin(t * 23)) * 3 * t / ABRE) : -2));
    if (!c && cualCaja && !quieto) for (let i = 0; i < cualCaja * 3; i++) { // destellos en la de plata y la de oro
      const f = (tiempo * 0.8 + i * 0.37) % 1, n = Math.floor(tiempo * 0.8 + i * 0.37) * 7 + i, bx = Math.round(x + 4 + ruido(n) * 66), by = Math.round(y - 14 + ruido(n + 3) * 44), g = f < 0.25 || f > 0.5 ? 1 : 2;
      if (f < 0.75) pin.r(BLANCO, bx - g, by, g * 2 + 1, 1).r(BLANCO, bx, by - g, 1, g * 2 + 1);
    }
    return;
  }
  const a = t - ABRE, R = RAREZAS[c.o.r], k = Math.min(1, a / (SALE - ABRE)), s = piezaDe(c.o), sale = 1 - (1 - k) ** 3, px = cx, py = y - 8 - 58 * sale;
  ctx.save(); ctx.globalAlpha = 0.55 * k; rayos(px, py, 34 + 66 * k, R.c, tiempo * 0.7, 14); ctx.globalAlpha = 0.5 * k; if (nivel) rayos(px, py, 80 * k, BLANCO, -tiempo * 0.5, nivel * 5); ctx.restore();
  pin.o('rgba(0,0,0,.45)', cx, base, 42, 5);
  if (a < 0.9) ctx.drawImage(CAJA().tapa, Math.round(x - 2 + a * 130), Math.round(y - 26 - 170 * a + 330 * a * a)); // la tapa sale volando
  pin.r('#241314', x + 1, y - 3, 72, 5).r(R.c, x + 5, y - 2, 64, 3); ctx.drawImage(CAJA().cuerpo, x, y);
  const e = 0.4 + 1.9 * sale + (k < 1 ? Math.sin(k * Math.PI) * 0.6 : 0), w = Math.round(s.width * e), h = Math.round(s.height * e);
  pin.o(R.o, px, py, 34 * k, 30 * k); ctx.drawImage(s, Math.round(px - w / 2), Math.round(py - h / 2 + (k >= 1 && !quieto ? Math.sin(tiempo * 3) * 2 : 0)), w, h);
  for (const q of c.chispas) pin.r(q.c, cx + q.x, y + q.y, q.g, q.g);
  if (a < 0.25 && !quieto) pin.r(`rgba(255,255,255,${0.85 * (1 - a / 0.25)})`, 0, 0, W, H);
}
const verCajas = () => ir('cajas', () => { caja = null; mensaje = null; cartera.sinLeg = cartera.sinLeg || { roja: cartera.sinLegendario || 0 }; delete cartera.sinLegendario; vestir(); Sonido.musica(nv.musica); });
const pantallasCaja = {
  cajas() {
    demo.sinMoto = true; pintarMundo(demo); demo.sinMoto = false; oscurecer();
    const c = caja, fuera = !c || c.t > SALE + 0.2, bajo = H > W, base = Math.round(bajo ? Math.min(H * 0.56, H - 118) : H - 78), tiene = CAJERO.length - faltan().length, lista = !c;
    if (c && c.t < ABRE && c.o.r === 'legendario' && c.t > 1.2 && !quieto) ctx.translate(Math.round((Math.random() - 0.5) * 4), 0);
    pintarCaja(Math.round(W / 2), base); ctx.setTransform(FINO, 0, 0, FINO, 0, 0);
    if (!fuera) { botones.push({ x: 0, y: 0, w: W, h: H, fn: () => { if (caja && caja.t < ABRE) caja.t = ABRE - 0.01; }, extra: true }); chipMonedas(); return; }
    if (lista) {
      titulo(CAJA().n, 60, 2);
      if (quedaAlgo()) {
        const P = posibilidades(), l = Object.entries(P), sig = CAJA().seguro - sinLeg(), y = base + 12;
        // En vertical, las posibilidades en fila; en apaisado, a los lados no estorban
        if (bajo) { let q = W / 2 - (l.reduce((a, [r]) => a + anchoTexto(RAREZAS[r].n) + 12, -12)) / 2; l.forEach(([r, v]) => { const x = q + anchoTexto(RAREZAS[r].n) / 2; q += anchoTexto(RAREZAS[r].n) + 12; texto(ctx, RAREZAS[r].n, x, y, RAREZAS[r].c, { alinea: 0.5 }); texto(ctx, porciento(v), x, y + 11, BLANCO, { alinea: 0.5 }); }); }
        else l.forEach(([r, v], i) => { texto(ctx, RAREZAS[r].n + ' ' + porciento(v), W / 2 - 62, base - 50 + i * 14, RAREZAS[r].c, { alinea: 1 }); });
        const av = P.legendario && l.length === 1 && sinLeg() >= CAJA().seguro - 1 ? '¡LEGENDARIO SEGURO!' : P.legendario ? 'LEGENDARIO SEGURO EN ' + sig + ' CAJAS' : 'NUNCA TOCA NADA REPETIDO';
        if (bajo) { centrado(av, y + 27, ORO); if (P.legendario) centrado('NUNCA TOCA NADA REPETIDO', y + 39, '#cdb9b7'); }
        else { partir(av, 120).forEach((f, i) => texto(ctx, f, W / 2 + 62, base - 44 + i * 12, ORO)); partir('NUNCA TOCA NADA REPETIDO', 100).forEach((f, i) => texto(ctx, f, W / 2 + 62, base - 14 + i * 12, '#cdb9b7')); }
      } else centrado(faltan().length ? 'YA TIENES TODO LO DE ESTA CAJA' : '¡YA LO TIENES TODO!', base + 16, ORO);
      if (mensaje && mensaje.hasta > tiempo) { const a = anchoTexto(mensaje.txt) + 20, y = base - 30; pin.r(mensaje.c, (W - a) / 2 - 1, y - 1, a + 2, 26).r(NEGRO, (W - a) / 2, y, a, 24); centrado(mensaje.txt, y + 9, mensaje.c); }
      const hay = quedaAlgo();
      if (hay) boton('ABRIR POR ' + CAJA().precio, W / 2 - 86, H - 32, 112, abrirCaja, cartera.monedas < CAJA().precio);
      boton('VOLVER', hay ? W / 2 + 30 : W / 2 - 28, H - 32, 56, () => ir('portada'), true);
      CAJAS.forEach((q, i) => { // las tres, para elegir
        const x = Math.round(W / 2 - 91 + i * 62), on = i === cualCaja;
        botones.push({ x: x - 1, y: 27, w: 61, h: 26, fn: () => { cualCaja = i; mensaje = null; }, extra: true });
        pin.r(on ? BLANCO : '#5a3a3a', x, 28, 58, 23).r(on ? '#4a1514' : NEGRO, x + 1, 29, 56, 21); ctx.drawImage(q.mini, x + 5, 31); texto(ctx, q.precio, x + 41, 36, on ? ORO : BLANCO, { alinea: 0.5 });
      });
    } else {
      const R = RAREZAS[c.o.r], brilla = c.o.r === 'legendario' && !quieto && Math.floor(tiempo * 6) % 2, y = bajo ? 34 : 9;
      for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [-2, 2], [2, -2], [0, 4], [2, 4]]) texto(ctx, '¡' + R.n + '!', W / 2 + a, y + b, '#17100f', { k: 2, alinea: 0.5 });
      texto(ctx, '¡' + R.n + '!', W / 2, y, brilla ? BLANCO : R.c, { k: 2, alinea: 0.5 });
      centrado(c.o.n, base + 14, BLANCO); if (bajo) centrado('GUARDADO EN TIENDA Y ÁLBUM', base + 28, '#cdb9b7');
      const b = Math.round(W / 2 - 88);
      boton('PONER', b, H - 32, 52, () => { cartera.puesto[c.o.k] = c.o.id; guardar(); vestir(); Sonido.toca('vida'); if (c.o.k === 'escape') Sonido.toca('petardo'); caja = null; mensaje = { txt: '¡PUESTO!', c: '#7dff8a', hasta: tiempo + 1.5 }; });
      boton('OTRA CAJA', b + 55, H - 32, 66, () => { caja = null; }, true); boton('VOLVER', b + 124, H - 32, 52, () => ir('portada'), true);
    }
    const t = tiene + ' DE ' + CAJERO.length; if (lista) conBorde(t, Math.round((W - anchoTexto(t)) / 2), 12, BLANCO);
    chipMonedas(); botonSonido();
  }
};
