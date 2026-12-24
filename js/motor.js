/* Motor del juego: carretera, partida y pantallas.
   Todo lo que cambia de un sitio a otro está en el archivo del nivel (carpeta niveles). */

const ROJO = '#ce211e', ROSA = '#f2b8b5', BLANCO = '#ffffff', NEGRO = '#111111', ORO = '#ffd23f';
const lienzo = document.getElementById('juego'), ctx = lienzo.getContext('2d'), pin = new Pincel(ctx);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nv = NIVEL;
let W, H, ESC, DPR, horizonte, suelo;
let FINO = 1; // el lienzo tiene FINO x FINO puntos reales por cada punto del juego: así lo que está lejos se ve definido

/* Tamaño del juego: en vertical caben al menos 194 x 300 puntos y tumbado, 390 x 232. Todas las pantallas están hechas para eso */
let medida = '';
const medidaAhora = () => innerWidth + 'x' + innerHeight + 'x' + (window.devicePixelRatio || 1);
function ajustar() {
  medida = medidaAhora(); DPR = window.devicePixelRatio || 1;
  const vw = Math.max(120, innerWidth) * DPR, vh = Math.max(120, innerHeight) * DPR;
  const k = vh > vw ? Math.min(vw / 194, vh / 300) : Math.min(vw / 390, vh / 232);
  // Si hay poco sitio se afina de medio en medio punto (o lo justo), para que nada quede cortado ni diminuto
  const q = k >= 4 ? Math.floor(k) : Math.floor(k * 2) / 2;
  ESC = q < k * 0.9 ? k : q;
  W = Math.ceil(vw / ESC); H = Math.ceil(vh / ESC);
  const e = Math.floor(ESC + 0.01); FINO = e <= 5 ? Math.max(1, e) : Math.ceil(e / 2);
  lienzo.width = W * FINO; lienzo.height = H * FINO;
  lienzo.style.width = W * ESC / DPR + 'px'; lienzo.style.height = H * ESC / DPR + 'px';
  ctx.setTransform(FINO, 0, 0, FINO, 0, 0); ctx.imageSmoothingEnabled = false;
  horizonte = Math.round(H * (H > W ? 0.36 : 0.42)); suelo = H - Math.min(34, Math.round(H * 0.09));
}
addEventListener('resize', ajustar);
addEventListener('orientationchange', () => { for (const t of [60, 300, 800]) setTimeout(() => { scrollTo(0, 0); ajustar(); }, t); });


/* ---------- Mundo en perspectiva ---------- */
const CERCA = 16, LEJOS = 170, MEDIA = 100; // MEDIA: media calzada en píxeles junto a la moto
let tiempo = 0;
const perspectiva = z => CERCA / (z + CERCA);
const curva = pos => nv.curvas * (0.019 * Math.sin(pos / 170) + 0.012 * Math.sin(pos / 63));
const lateral = carril => (carril + 0.5) / nv.carriles * 2 - 1;
const arcos = {};
const arco = (txt, sub = '') => arcos[txt + sub] || (arcos[txt + sub] = portico(txt, sub));

/* Dificultad según los metros recorridos */
const tramoDe = z => { let i = nv.tramos.length - 1; while (i && z < nv.tramos[i].desde) i--; return i; };
const velocidadEn = z => { const v = nv.velocidad; return v.tope - (v.tope - v.salida) * Math.exp(-z / v.acelera); };
const segundosEn = z => {
  const i = tramoDe(z), T = nv.tramos[i], A = nv.aprieta;
  return i < nv.tramos.length - 1 ? T.segundos : Math.max(A.minimo, T.segundos - (z - T.desde) / 1000 * A.cadaKm);
};


/* ---------- Paisajes: salen de los colores del nivel, así valen para cualquier sitio ---------- */
const PAISAJES = {
  dia: {},
  tarde: { cielo: ['#3b2a63', '#6d3a78', '#a84a78', '#dd6a5e', '#f5964f', '#ffcf73'], tinte: ['#b8452c', 0.26], astro: '#fff0b0' },
  noche: { cielo: ['#070a1e', '#0b1029', '#101736', '#172044', '#1f2b54', '#2b3a66'], tinte: ['#0a0f2c', 0.64], astro: '#e8ecf7', farolas: true, estrellas: true },
  nieve: { cielo: ['#8fa3b8', '#9fb1c4', '#b0c0d0', '#c2cfdc', '#d4dee8', '#e4ebf1'], tinte: ['#dfe8f2', 0.3], hierba: ['#e3ebf3', '#ebf1f7'], arcen: '#c5cfda', copos: true }
};
const rgb = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16));
const mezcla = (a, b, k) => { const B = rgb(b); return '#' + rgb(a).map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const NIVELES_LUZ = 6;
/* Qué se ve de fondo: el sitio del mapa al jugar; en el inicio y los menús, siempre el mismo paisaje */
const sitio = () => pantalla === 'juego' || pantalla === 'intro' || pantalla === 'fin' ? nv : INICIO;
function crearPaisaje(id, S) {
  const P = PAISAJES[id], C = S.colores, [tc, k] = P.tinte || ['#000000', 0], m = (c, f = 1) => k ? mezcla(c, tc, k * f) : c;
  const R = { ...P, k, tc, sprites: new Map(), cielo: P.cielo || C.cielo, hierba: P.hierba || C.hierba.map(c => m(c)), arcen: P.arcen || m(C.arcen), asfalto: C.asfalto.map(c => m(c, 0.75)), linea: m(C.linea, 0.45), centro: m(C.centro, 0.35), polvo: m(C.polvo, 0.6), agua: C.agua && C.agua.map(c => m(c)), espuma: C.agua && m(C.espuma), orilla: C.agua && m(C.orilla, 0.8) };
  // De noche, el suelo tiene varios grados de luz (cerca de las farolas y del faro)
  const grados = (base, luz) => base.map(c => Array.from({ length: NIVELES_LUZ }, (_, i) => mezcla(c, luz, i / (NIVELES_LUZ - 1) * 0.62)));
  if (P.farolas) { R.asfaltoLuz = grados(R.asfalto, '#b59a6c'); R.hierbaLuz = grados(R.hierba, '#7a8a4a'); }
  R.fondo = nuevoLienzo(640, 130);
  const x = R.fondo.getContext('2d');
  S.fondo(new Pincel(x));
  if (k) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = k * 0.9; x.fillStyle = tc; x.fillRect(0, 0, 640, 130); }
  return R;
}
const paisajes = new Map();
let otraLuz = null; // paisaje que impone un suceso del recorrido
const paisaje = () => { const id = otraLuz || aspecto.paisaje, S = sitio(); if (!paisajes.has(S)) paisajes.set(S, {}); const l = paisajes.get(S); return l[id] || (l[id] = crearPaisaje(id, S)); };

/* Tiñe un dibujo según la hora, menos lo que da luz: faros, pilotos y bombillas */
const ENCENDIDO = [FARO, PILOTO, '#ffe9a8', '#ff2a26', '#5ff0ff'].map(c => rgb(c).join());
function tenir(s, P, f = 0.8) {
  if (!P.k) return s;
  const hecho = P.sprites.get(s);
  if (hecho) return hecho;
  const c = nuevoLienzo(s.width, s.height), x = c.getContext('2d', { willReadFrequently: true }), T = rgb(P.tc), k = P.k * f;
  x.drawImage(s, 0, 0);
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] && !ENCENDIDO.includes(d[i] + ',' + d[i + 1] + ',' + d[i + 2])) for (let j = 0; j < 3; j++) d[i + j] += (T[j] - d[i + j]) * k;
  x.putImageData(im, 0, 0);
  P.sprites.set(s, c);
  return c;
}

function pintarCielo(m, P) {
  const c = P.cielo, h = m.hor;
  c.forEach((color, i) => {
    const a = Math.round(h * i / c.length), b = Math.round(h * (i + 1) / c.length);
    pin.r(color, 0, a, W, b - a);
    if (i) for (let k = 0; k < W; k += 2) { ctx.fillRect(k, a - 1, 1, 1); if (k % 4 === 0) ctx.fillRect(k + 1, a - 3, 1, 1); }
  });
  if (P.estrellas) for (let i = 0; i < 46; i++) pin.r(i % 5 ? '#8f9cc4' : '#ffffff', ((ruido(i) * 640 - m.giro * 0.4) % 640 + 640) % 640 * Math.max(1, W / 640), ruido(i + 50) * h * 0.8, 1, 1);
  let fx = Math.round(W / 2 - 320 - m.giro) % 640;
  if (fx > 0) fx -= 640;
  for (let x = fx; x < W; x += 640) {
    const sx = x + sitio().sol[0], sy = h - 130 + sitio().sol[1];
    if (!P.copos) pin.o(P.astro || '#fff6cf', sx, sy, 14, 14).o('#ffffff', sx - 2, sy - 2, 10, 10);
    if (P.estrellas) pin.o('#c6cde0', sx + 4, sy + 3, 3, 2.5).o('#c6cde0', sx - 5, sy - 3, 2, 2);
    ctx.drawImage(P.fondo, x, h - 130);
  }
}
/* Copias reducidas de cada dibujo, con el color medio y el borde limpio. Al encoger el original a lo bruto se perdían
   filas enteras (el contorno, las ruedas, los faros) y de lejos quedaba una mancha */
const REDUCIDAS = [0.25, 0.375, 0.5, 0.75], reducidas = new WeakMap();
function reducir(s, k) {
  const w = Math.max(1, Math.round(s.width * k)), h = Math.max(1, Math.round(s.height * k)), c = nuevoLienzo(w, h), x = c.getContext('2d');
  const d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data, im = x.createImageData(w, h), kx = s.width / w, ky = s.height / h;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let R = 0, G = 0, B = 0, A = 0, T = 0;
    for (let b = Math.floor(j * ky); b < (j + 1) * ky; b++) for (let a = Math.floor(i * kx); a < (i + 1) * kx; a++) {
      if (a >= s.width || b >= s.height) continue;
      const g = (Math.min(a + 1, (i + 1) * kx) - Math.max(a, i * kx)) * (Math.min(b + 1, (j + 1) * ky) - Math.max(b, j * ky)), n = (b * s.width + a) * 4, v = g * d[n + 3];
      R += d[n] * v; G += d[n + 1] * v; B += d[n + 2] * v; A += v; T += g;
    }
    const n = (j * w + i) * 4;
    if (A / T > 100) { im.data[n] = R / A; im.data[n + 1] = G / A; im.data[n + 2] = B / A; im.data[n + 3] = 255; }
  }
  x.putImageData(im, 0, 0);
  return c;
}
/* El dibujo que toca según lo grande que se vaya a ver (k: puntos reales por punto del dibujo) */
function nitido(s, k) {
  const i = REDUCIDAS.findIndex(q => k <= q);
  if (i < 0) return s;
  let l = reducidas.get(s);
  if (!l) reducidas.set(s, l = []);
  return l[i] || (l[i] = reducir(s, REDUCIDAS[i]));
}

function proyectar(m, u, z) {
  const p = perspectiva(z);
  return { p, x: W / 2 + curva(m.pos) * z * z / 2 * p + (u * MEDIA - m.camara) * p, y: m.hor + (suelo - m.hor) * p };
}
/* El tráfico se mueve: lo que viene de frente se acerca más deprisa que la carretera; lo que va contigo, más despacio */
const FRENTE = 1.6, IGUAL = 0.62, VISTA = 230;
const distancia = (o, m) => (o.z - m.pos) * (o.f || 1);
const PASO_FAROLA = 34;

/* Lagunas junto a la carretera. Devuelve dónde empieza el agua (1 = borde del asfalto) a esa altura del mapa, o 0 si no hay */
let seco = -999; // donde se pone la Guardia Civil, la orilla derecha se aparta para hacerle sitio
function orilla(mundo, lado) {
  const A = nv.agua;
  if (!A) return 0;
  const z = mundo + (lado > 0 ? A.cada * 0.55 : 0) + 60, n = Math.floor(z / A.cada), q = z - n * A.cada, largo = A.largo * (0.55 + ruido(n * 2 + (lado > 0 ? 1 : 0) + 0.3) * 0.45);
  if (q > largo) return 0;
  const t = q / largo * 2 - 1, punta = 1 - t * t; // en las puntas la orilla se aleja
  const aparta = lado > 0 ? Math.max(0, 1 - Math.abs(mundo - seco) / 90) * 2.2 : 0;
  return aparta + 1.42 + 0.1 * Math.sin(mundo / 11) + 0.07 * Math.sin(mundo / 4.3) + 0.28 / Math.max(0.04, punta) - 0.28;
}
const hayAgua = (z, lado) => [-32, -16, 0, 18].some(d => orilla(z + d, lado)); // para no poner una escena del arcén dentro de una laguna
function pintarAgua(C, mundo, cx, r, p, y, z, g = 1) {
  for (const d of [-1, 1]) {
    const o = orilla(mundo, d);
    if (!o) continue;
    const x = cx + d * o * r, ancho = d < 0 ? x : W - x;
    if (ancho <= 0) continue;
    const tira = (c, a, b) => { const i = d < 0 ? Math.max(0, x - b) : x + a, f = d < 0 ? x - a : Math.min(W, x + b); if (f > i) pin.r(c, i, y, f - i, g); }; // de a a b píxeles agua adentro
    tira(C.orilla, -5 * p, 3 * p); tira(C.agua[0], 3 * p, 14 * p); tira(C.agua[1], 14 * p, 44 * p); tira(C.agua[z > 60 ? 1 : 2], 44 * p, 9999);
    // Brillos que se mueven y espuma en el borde
    const f = Math.floor(mundo / 1.6), v = quieto ? 0 : Math.sin(tiempo * 1.6 + f) * 6;
    if (f % 2) tira(C.espuma, (3 + Math.sin(tiempo * 2 + f) * 1.5) * p, (6 + Math.sin(tiempo * 2 + f) * 1.5) * p);
    if (p > 0.05) for (let i = 0; i < 4; i++) if (ruido(f + i * 17) > 0.62) { const a = (24 + ruido(f * 3 + i) * 210 + v) * p; tira(i % 2 ? C.espuma : C.agua[0], a, a + (8 + ruido(f + i) * 16) * p); }
  }
}

function pintarMundo(m) {
  m.hor = horizonte + Math.round(Math.sin(m.pos / 95) * 3);
  m.camara = m.u * MEDIA * 0.32;
  const deco = sitio().decorado, C = paisaje(), hor = m.hor, c = curva(m.pos), N = nv.carriles;
  const haz = 60 + 25 * nivelDe('faros'); // hasta dónde alumbra el faro de la moto
  pintarCielo(m, C);
  if (m.heli) { const h = m.heli, s = tenir(SPRITES.heli[Math.floor(tiempo * 14) % 2], C, 0.5), a = 1 - h.t / h.d; ctx.drawImage(s, Math.round(-45 + a * (W + 50)), Math.round(hor * 0.5 + Math.sin(tiempo * 2.2) * 3 - s.height / 2)); }
  const parados = m.objetos.filter(o => o.tipo === 'escena' && o.lado < 9);
  const charcos = m.objetos.filter(o => o.s === 'aceite' && o.z - m.pos > -9 && o.z - m.pos < 130);

  // La parte lejana de la carretera se pinta con filas más finas
  const finas = hor + Math.round((suelo - hor) * 0.36);
  for (let y = hor, g1 = 1; y < H; y += g1) {
    pin.f = y < finas ? FINO : 1; g1 = 1 / pin.f;
    const p = Math.max(0.03, (y - hor + g1 / 2) / (suelo - hor)), z = CERCA / p - CERCA, mundo = m.pos + z;
    const cx = W / 2 + c * z * z / 2 * p - m.camara * p, r = MEDIA * p, x0 = Math.round((cx - r) * pin.f) / pin.f, x1 = Math.round((cx + r) * pin.f) / pin.f;
    const b = z > LEJOS ? 0 : Math.floor(mundo / 9) & 1, borde = Math.max(pin.f > 1 ? 0.6 : 1, Math.round(4 * p * pin.f) / pin.f);
    let hierba = C.hierba[b], asfalto = C.asfalto[b];
    if (C.farolas) {
      const d = Math.abs(((mundo % PASO_FAROLA) + PASO_FAROLA) % PASO_FAROLA - PASO_FAROLA / 2) / (PASO_FAROLA / 2); // 1 junto a la farola
      const l = Math.round(d * d * (NIVELES_LUZ - 1) * (z > 120 ? 0.6 : 1));
      asfalto = C.asfaltoLuz[b][l]; hierba = C.hierbaLuz[b][Math.max(0, l - 2)];
    }
    pin.r(hierba, 0, y, W, g1);
    if (C.agua) pintarAgua(C, mundo, cx, r, p, y, z, g1);
    if ((y - hor + g1 / 2) / (suelo - hor) < 0.045) continue; // la carretera se pierde a lo lejos
    pin.r(C.arcen, x0 - 8 * p, y, 2 * r + 16 * p, g1).r(asfalto, x0, y, x1 - x0, g1);
    if (C.farolas && z > 2 && z < haz) { // haz del faro de la moto
      const w = (16 + z * 1.1) * p, xm = cx + m.u * MEDIA * p;
      pin.r(`rgba(255,240,190,${(0.26 + 0.05 * nivelDe('faros')) * (1 - z / haz)})`, xm - w, y, w * 2, g1);
    }
    if (p > 0.06) pin.r(C.linea, x0 + borde, y, borde, g1).r(C.linea, x1 - 2 * borde, y, borde, g1);
    // Doble línea central: a la izquierda vienen, a la derecha van
    const g = Math.max(pin.f > 1 ? 0.6 : 1, Math.round(2.2 * p * pin.f) / pin.f);
    pin.r(C.centro, cx - g * 1.5, y, g, g1); if (p > 0.12) pin.r(C.centro, cx + g * 0.8, y, g, g1);
    if (z < LEJOS && (((mundo % 12) + 12) % 12) < 5) for (let k = 1; k < N; k++) if (k !== N / 2) pin.r(C.linea, x0 + 2 * r * k / N - 1.2 * p, y, Math.max(pin.f > 1 ? 0.6 : 1, 2.4 * p), g1);
    for (const o of charcos) pintarCharco(o, mundo, cx + lateral(o.carril) * r, y, p, C, g1);
  }
  pin.f = 1;

  // Todo lo que está de pie, de lejos a cerca
  const cosas = [{ z: m.avance, moto: true }];
  for (let i = Math.floor((m.pos - 10) / 10); i < (m.pos + LEJOS) / 10; i++) for (const lado of [-1, 1]) {
    const n = i * 2 + (lado > 0 ? 1 : 0);
    if (ruido(n * 3.3) < 0.2) continue;
    const d = deco[Math.floor(ruido(n + 0.5) * deco.length)];
    if (parados.some(o => o.lado * lado > 0 && Math.abs(o.z - i * 10 - 3) < 16)) continue; // sin árboles encima de una escena
    const zd = i * 10 + ruido(n) * 7, ag = C.agua ? orilla(zd, lado) : 0; let s = SPRITES[d.s], u = d.d[0] + ruido(n + 0.9) * (d.d[1] - d.d[0]);
    if (ag && u + 0.35 > ag) { s = SPRITES[nv.agua.orilla[Math.floor(ruido(n + 0.7) * nv.agua.orilla.length)]]; u = ag + 0.02; } // en el agua no crecen árboles: la orilla
    cosas.push({ z: zd - m.pos, s, u: lado * u });
  }
  if (C.farolas) for (let z = Math.ceil((m.pos - 10) / PASO_FAROLA) * PASO_FAROLA; z < m.pos + LEJOS; z += PASO_FAROLA) for (const d of [0, 1]) cosas.push({ z: z - m.pos, s: SPRITES.farola[d], u: d ? 1.2 : -1.2, farola: d ? -1 : 1 });
  for (const o of m.objetos) {
    if (o.cogida || o.s === 'aceite' || o.lado > 9) continue;
    const z = distancia(o, m);
    if (z < -11 || z > VISTA) continue;
    let s = o.dib || SPRITES[o.s];
    if (Array.isArray(s)) s = s[Math.floor(o.tipo === 'moneda' ? tiempo * 7 : tiempo * 8 + o.z) % s.length];
    const alto = o.salto ? Math.abs(Math.sin(tiempo * 6 + o.z)) * o.salto : o.tipo === 'moneda' ? 8 : o.tipo === 'ayuda' ? 11 + Math.sin(tiempo * 5) * 2 : 0;
    cosas.push({ z, s, u: o.borde ? o.borde * (1 - 2 / N + s.width / 2 / MEDIA) : o.lado || lateral(o.carril), sombra: !o.lado || o.tipo === 'escena', alto, o });
  }
  for (const a of m.arcos || []) if (a.z > m.pos) cosas.push({ z: a.z - m.pos, s: arco(a.txt, a.sub), u: 0 });
  cosas.sort((a, b) => b.z - a.z);
  for (const q0 of cosas) {
    if (q0.z < -11 || q0.z > VISTA) continue;
    if (q0.moto) { if (!m.sinMoto) pintarMoto(m, C); continue; }
    const { o } = q0, q = proyectar(m, q0.u, q0.z), brilla = o && (o.tipo === 'moneda' || o.tipo === 'ayuda'), s = brilla ? q0.s : tenir(q0.s, C);
    const en = v => Math.round(v * FINO) / FINO, w = Math.max(1, en(s.width * q.p)), h = Math.max(1, en(s.height * q.p)), x = en(q.x - w / 2), y = en(q.y - h - (q0.alto || 0) * q.p);
    if (q.x + w < 0 || q.x - w > W) continue;
    if (q0.sombra && q.p > 0.12) pin.o('rgba(10,8,14,.4)', q.x, q.y, w * 0.48, Math.max(1, (o.tipo === 'obstaculo' ? 4 : 2.5) * q.p));
    ctx.drawImage(nitido(s, q.p * FINO), x, y, w, h);
    if (q0.farola && q.p > 0.1) pintarLuzFarola(q, q0.farola);
    if (o && o.f && !(o.v && (o.v.grito || o.v.vuela))) pintarLuces(o, C, q, x, y, w, h, q0.z);
    if (o && o.luces) for (const [a, b, c, fase] of o.luces) if (Math.floor(tiempo * 5) % 2 === fase) {
      const lx = x + (a + 1) * q.p, ly = y + (b + 1) * q.p;
      pin.o(`rgba(${c},.35)`, lx, ly, 13 * q.p, 11 * q.p).o(`rgba(${c},.75)`, lx, ly, 6 * q.p, 5 * q.p).o('#ffffff', lx, ly, 2.5 * q.p, 2 * q.p);
    }
  }
  if (C.copos) for (let i = 0; i < 34; i++) {
    const v = 0.6 + ruido(i) * 0.8, g = 1 + (i % 4 === 0);
    pin.r('#ffffff', ((ruido(i + 9) * W + Math.sin(tiempo + i) * 9 - m.u * 20) % W + W) % W, (ruido(i + 40) * H + tiempo * 70 * v) % H, g, g);
  }
  if (m.niebla > 0) pintarNiebla(m);
  pintarEfectos(m);
}
/* Niebla: tapa sobre todo lo que está lejos, pero deja adivinar las siluetas */
function pintarNiebla(m) {
  const alto = suelo - m.hor, k = 0.8 * m.niebla * (1 - 0.2 * nivelDe('faros'));
  pin.r(`rgba(205,212,220,${k})`, 0, 0, W, m.hor);
  for (let y = 0; y < alto * 0.62; y += 2) pin.r(`rgba(205,212,220,${k * (1 - y / (alto * 0.62))})`, 0, m.hor + y, W, 2);
}

/* Mancha de aceite: va pintada en el suelo, línea a línea, con el borde irregular y brillo de arcoíris */
const LARGO_CHARCO = 2.7;
function pintarCharco(o, mundo, x, y, p, C, g = 1) {
  const t = (mundo - o.z) / LARGO_CHARCO; // de -1 a 1
  if (Math.abs(t) > 1.45) return;
  const s = o.z, banda = (k, dx) => { // media anchura de la mancha a escala k
    const q = t / k; if (Math.abs(q) >= 1) return 0;
    return Math.sqrt(1 - q * q) * (20 + 3 * Math.sin(q * 5 + s + dx) + 2 * Math.sin(q * 11 + s * 2 + dx)) * k * p;
  };
  const tira = (c, k, dx = 0) => { const a = banda(k, 0), b = banda(k, 2); if (a > 0.4) pin.r(c, x + dx * p - a, y, a + b, g); };
  tira('#17161c', 1.12); tira('#08070b', 1);
  if (p > 0.14) {
    tira('#3a2147', 0.8, -2); tira('#1f4a63', 0.7, -2); tira('#2b6a58', 0.6, -2); tira('#6a5a26', 0.51, -2); tira('#0b0a0f', 0.43, -1);
    if (t > 0.42 && t < 0.62) pin.r('#c9dbe8', x - 9 * p, y, 9 * p, g);
    if (t > 0.3 && t < 0.42) pin.r('#7f97aa', x - 11 * p, y, 5 * p, g);
    // gotas sueltas alrededor
    for (const [gx, gt, r] of [[25, -0.6, 2.6], [-26, 0.35, 2], [17, 1.25, 2.4], [-14, -1.28, 2.6]]) { const d = 1 - ((t - gt) / 0.17) ** 2; if (d > 0) pin.r('#08070b', x + (gx - r * Math.sqrt(d)) * p, y, 2 * r * Math.sqrt(d) * p, g); }
  }
}
function pintarLuzFarola(q, d) {
  const x = q.x + d * 14 * q.p, y = q.y - 142 * q.p, n = 5;
  for (let i = 0; i < n; i++) pin.p(`rgba(255,226,150,${0.035 + 0.012 * i})`, [[x - 6 * q.p, y], [x + 6 * q.p, y], [x + (34 - i * 5) * q.p, q.y], [x - (34 - i * 5) * q.p, q.y]]);
  pin.o('rgba(255,233,168,.35)', x, y, 12 * q.p, 9 * q.p);
}
/* De noche, el resplandor de los faros */
function pintarLuces(o, C, q, x, y, w, h, z) {
  if (C.farolas) {
    const frente = o.f > 1;
    for (const d of [-1, 1]) pin.o(frente ? 'rgba(255,248,210,.28)' : 'rgba(255,50,40,.25)', q.x + d * w * 0.33, y + h * 0.6, Math.max(2, 11 * q.p), Math.max(2, 9 * q.p));
    if (q.p < 0.16) for (const d of [-1, 1]) pin.r(frente ? FARO : PILOTO, q.x + d * w * 0.33 - (d < 0), y + h * 0.55, 1, 1);
  }
}

/* ---------- Efectos: explosiones, restos, humo, letreros y velocidad ---------- */
function pintarEfectos(m) {
  for (const k of m.humo || []) pin.o(`rgba(70,66,74,${Math.min(0.6, k.v)})`, k.x, k.y, k.r, k.r);
  for (const k of m.restos || []) ctx.drawImage(k.s, Math.round(k.x - k.s.width / 2), Math.round(k.y - k.s.height));
  if (m.boom) {
    const a = 1 - m.boom.t / m.boom.d, r = m.boom.r * (0.35 + 0.65 * Math.sqrt(a)), { x, y } = m.boom;
    const capas = a < 0.3 ? [['#ce211e', 1], ['#ff6a1f', 0.85], [ORO, 0.65], [BLANCO, 0.42]] : a < 0.6 ? [['#8f1210', 1], ['#ce211e', 0.8], ['#ff6a1f', 0.55], [ORO, 0.25]] : [['rgba(60,52,56,.65)', 1], ['rgba(143,18,16,.7)', 0.55]];
    for (const [c, k] of capas) for (let i = 0; i < 7; i++) { const g = i * 0.9 + a; pin.o(c, x + Math.cos(g) * r * 0.45, y + Math.sin(g) * r * 0.4, r * k * 0.6, r * k * 0.6); }
  }
  for (const k of m.chispas) pin.r(k.c, k.x, k.y, k.g, k.g);
  if (m.vel > 60 && !quieto) {
    const n = Math.round((m.vel - 57) * 0.7);
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < n; i++) {
      const q = ruido(i + Math.floor(tiempo * 16) * 31), a = q * 6.283, r0 = Math.max(W, H) * (0.42 + ruido(i * 7 + Math.floor(tiempo * 16)) * 0.2), l = 10 + q * 18;
      for (let j = 0; j < l; j += 2) ctx.fillRect(Math.round(W / 2 + Math.cos(a) * (r0 + j)), Math.round(m.hor + Math.sin(a) * (r0 + j)), 2, 1);
    }
  }
  for (const k of m.letreros || []) conBorde(k.txt, Math.round(k.x - anchoTexto(k.txt) / 2), Math.round(k.y), k.c);
  if (m.destello > 0 && !quieto) pin.r(`rgba(255,240,200,${m.destello * 3})`, 0, 0, W, H);
}
function moverEfectos(g, dt) {
  for (const k of g.humo) { k.x += k.vx * dt; k.y -= 26 * dt; k.r += 9 * dt; k.v -= dt; }
  for (const k of g.restos) { k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 420 * dt; k.v -= dt; }
  for (const k of g.letreros) { k.y -= 26 * dt; k.v -= dt; }
  for (const l of ['humo', 'restos', 'letreros']) g[l] = g[l].filter(k => k.v > 0);
  if (g.boom && (g.boom.t -= dt) <= 0) g.boom = null;
  g.destello = Math.max(0, g.destello - dt); g.llama = Math.max(0, g.llama - dt);
}
function letrero(g, txt, c, x) {
  const m = anchoTexto(txt) / 2 + 5; let y = suelo - 92;
  while (g.letreros.some(k => Math.abs(k.y - y) < 11)) y -= 11; // que no se pisen
  g.letreros.push({ txt, c, x: Math.max(m, Math.min(W - m, x)), y, v: 1.1 });
}

/* Petardazo del escape: llamarada, chispas y humo */
function petardear(g, x) {
  g.llama = 0.25;
  chispear(g, x + 10, suelo - 9, FUEGOS[aspecto.escape] ? 14 : 7, FUEGOS[aspecto.escape] ? [...fuego().slice(1), BLANCO] : [ORO, '#ff6a1f', BLANCO], 55);
  g.humo.push({ x: x + 11, y: suelo - 8, vx: 8 + Math.random() * 14, r: 3, v: 0.7 }, { x: x + 9, y: suelo - 6, vx: -6, r: 2, v: 0.5 });
  Sonido.toca('petardo');
}
/* Vueltas del motor: cada marcha sube y al cambiar cae un instante. Al subir de marcha, el escape petardea */
const MARCHAS = [0, 13, 25, 36, 42, 47, 52, 57, 62, 67, 72, 77, 82, 87, 92, 100]; // cortas, para que cambie (y petardee) a menudo
function motorDeLaMoto(g, dt, x) {
  if (g.fin === 'averia') { Sonido.motor(null); return; }
  if (g.cuenta > 0) { // acelerones en la cuenta atrás
    Sonido.motor(Math.max(0, Math.sin(g.cuenta * 6.283)) * 0.6, 1);
    return;
  }
  const n = MARCHAS.findIndex((m, i) => g.vel >= m && g.vel < MARCHAS[i + 1]), r = (g.vel - MARCHAS[n]) / (MARCHAS[n + 1] - MARCHAS[n]);
  if (n > g.marcha) {
    g.corte = 0.14;
    if (ESCAPES[aspecto.escape].petardos && tiempo - (g.petardo || -9) > 0.6) { g.petardo = tiempo; petardear(g, x); }
  }
  g.marcha = n; g.corte = Math.max(0, (g.corte || 0) - dt);
  Sonido.motor(0.42 + n * 0.009 + r * 0.42 + Math.sin(tiempo * 1.7) * 0.015, g.corte ? 0.35 : 1);
}

function pintarMoto(m, P) {
  if (m.inmune > 0 && Math.floor(tiempo * 14) % 2) return;
  const s = tenir(motoDe(aspecto), P, 0.35), q = proyectar(m, m.u, m.avance), k = q.p, h = s.height;
  const y = Math.round(q.y - (Math.floor(m.pos / 2.4) & 1) * k);
  pin.o('rgba(15,8,8,.4)', q.x, q.y, 19 * k, 4 * k);
  if (k < 0.99) { ctx.drawImage(s, Math.round(q.x - s.width * k / 2), Math.round(y - h * k), Math.ceil(s.width * k), Math.ceil(h * k)); return; }
  if (m.efectos.escudo) { pin.o('rgba(124,196,255,.3)', q.x, y - h / 2, 31, 42); for (let i = 0; i < 10; i++) { const a = tiempo * 2 + i * 0.628; pin.r('#d6efff', q.x + Math.cos(a) * 31, y - h / 2 + Math.sin(a) * 42, 2, 2); } }
  if (m.efectos.aceite) q.x += Math.sin(tiempo * 16) * 2;
  // Al inclinarse se desplaza fila a fila, así los píxeles no se emborronan
  for (let f = 0; f < h; f++) ctx.drawImage(s, 0, f, s.width, 1, Math.round(q.x - s.width / 2 + m.inclina * (h - f) / h * 15), y - h + f, s.width, 1);
  if (m.llama > 0) {
    const r = 9 + Math.floor(tiempo * 40) % 3 * 3, x = q.x + 10, y2 = y - 9;
const [F0, F1, F2, F3] = fuego();
    pin.o(`rgba(${F0},.35)`, x, y2 + 4, r * 2.4, r * 1.7).o(F1, x + 1, y2, r, r + 1).o(F2, x, y2, r * 0.75, r * 0.8).o(F3, x, y2, r * 0.5, r * 0.55).o(BLANCO, x, y2 - 1, r * 0.25, r * 0.3);
  }
}

/* ---------- Ayudas y trampas: segundos que duran y qué se lee al cogerlas ---------- */
const AYUDAS = {
  iman: { t: 8, n: 'IMÁN', que: 'ATRAE LAS MONEDAS' },
  escudo: { t: 0, n: 'ESCUDO', que: 'AGUANTA UN GOLPE' },
  doble: { t: 10, n: 'X2', que: 'MONEDAS DOBLES' }
};
const TRAMPAS = { aceite: { t: 2.2, n: 'ACEITE', que: '¡LA MOTO PATINA!' } };

/* ---------- Mejoras: piezas que ayudan a llegar más lejos. Se compran una vez y se quedan para siempre. Un precio por nivel ---------- */
const MEJORAS = [
  { id: 'chasis', n: 'CHASIS DURO', que: 'UN CORAZÓN MÁS', precios: [1500, 4000] },
  { id: 'manillar', n: 'MANILLAR DEPORTIVO', que: 'CAMBIAS ANTES DE CARRIL', precios: [150, 300, 600] },
  { id: 'defensas', n: 'DEFENSAS', que: 'LOS GOLPES FRENAN MENOS', precios: [120, 250, 500] },
  { id: 'ruedas', n: 'RUEDAS CON AGARRE', que: 'EL ACEITE RESBALA MENOS', precios: [80, 180, 350] },
  { id: 'faros', n: 'FAROS ANTINIEBLA', que: 'VES MÁS CON NIEBLA', precios: [100, 220, 400] },
  { id: 'cofre', n: 'COFRE GRANDE', que: 'GANAS MÁS MONEDAS', precios: [200, 450, 900] }
];

/* ---------- Cartera y tienda: aquí todo es solo de aspecto ---------- */
const TIENDA = {
  casco: { n: 'CASCO', cosas: [
    { id: 'blanco', n: 'BLANCO', precio: 0, c: ['#f4f2ec', '#ffffff', '#c9c7c4'] },
    { id: 'negro', n: 'NEGRO', precio: 100, c: ['#2c2c36', '#6d6d7c', '#17171d'] },
    { id: 'rojo', n: 'ROJO', precio: 150, c: ['#d8231f', '#ff8a80', '#8f1210'] },
    { id: 'azul', n: 'AZUL', precio: 150, c: ['#2b7fd6', '#9fd4ff', '#1c4f94'] },
    { id: 'fluor', n: 'AMARILLO FLÚOR', precio: 250, c: ['#d6f02a', '#f8ffb0', '#93a815'] },
    { id: 'rosa', n: 'ROSA CHICLE', precio: 250, c: ['#ff6fae', '#ffc2dc', '#b83a75'] },
    { id: 'oro', n: 'DE ORO', precio: 800, c: ['#f0b429', '#fff0a0', '#a86a0c'] }] },
  moto: { n: 'MOTO', cosas: [
    { id: 'negra', n: 'NEGRA', precio: 0, c: ['#33333e', '#5c5c6b', '#1b1b22'] },
    { id: 'blanca', n: 'BLANCA', precio: 150, c: ['#eceae4', '#ffffff', '#aaa8a2'] },
    { id: 'roja', n: 'ROJA', precio: 200, c: ['#d8231f', '#ff7a6b', '#8f1210'] },
    { id: 'verde', n: 'VERDE', precio: 200, c: ['#4d9a3c', '#97d97f', '#2d6122'] },
    { id: 'azul', n: 'AZUL', precio: 200, c: ['#2b6fd6', '#86bcff', '#1a438a'] },
    { id: 'naranja', n: 'NARANJA', precio: 300, c: ['#f47b16', '#ffc07a', '#a84c06'] },
    { id: 'oro', n: 'DE ORO', precio: 1000, c: ['#f0b429', '#fff0a0', '#a86a0c'] }] },
  maleta: { n: 'MALETA', cosas: [
    { id: 'plata', n: 'PLATA', precio: 0, c: ['#b9bac6', '#d3d4dd', '#8b8c9b'] },
    { id: 'sin', n: 'SIN MALETA', precio: 50, c: null },
    { id: 'negra', n: 'NEGRA', precio: 80, c: ['#3a3a46', '#62626f', '#22222a'] },
    { id: 'roja', n: 'ROJA', precio: 100, c: ['#ce211e', '#f0605a', '#8f1210'] },
    { id: 'azul', n: 'AZUL', precio: 100, c: ['#2b7fd6', '#7cc4ff', '#1c4f94'] },
    { id: 'verde', n: 'VERDE', precio: 200, c: ['#5b8f3a', '#9ccc6a', '#3a5f26'] },
    { id: 'oro', n: 'DE ORO', precio: 500, c: ['#f0b429', '#fff0a0', '#b5740f'] }] },
  escape: { n: 'ESCAPE', cosas: [
    { id: 'serie', n: 'DE SERIE', precio: 0 },
    { id: 'deportivo', n: 'DEPORTIVO', precio: 300 },
    { id: 'custom', n: 'CUSTOM GRAVE', precio: 450 },
    { id: 'dostiempos', n: 'DOS TIEMPOS', precio: 600 },
    { id: 'electrico', n: 'ELÉCTRICO', precio: 900 }] }
};
// Lo que solo sale en la caja de herramientas va detrás de lo que se vende
for (const o of CAJERO) TIENDA[o.k].cosas.push(o);
const DE_SERIE = { casco: 'blanco', moto: 'negra', maleta: 'plata', escape: 'serie', paisaje: 'dia' };
if (PRUEBA) Ranking.guardarMarca = () => false;
const carteraNueva = () => ({ monedas: 0, mias: {}, taller: {}, puesto: { ...DE_SERIE } });
let cartera = carteraNueva(), jugador = ''; // jugador: de quién es la cartera
function cargarCartera(g) {
  cartera = carteraNueva();
  if (g) {
    for (const k of ['album', 'px', 'hechas', 'misiones', 'sinLeg', 'sinLegendario', 'aMedias']) if (g[k] !== undefined) cartera[k] = g[k];
    cartera.monedas = g.monedas || 0; cartera.mias = g.mias || {}; cartera.taller = g.taller || {};
    // Los paisajes ya no se venden: los pone cada mapa. Se devuelve lo que costaron
    for (const id of cartera.mias.paisaje || []) cartera.monedas += { tarde: 250, noche: 400, nieve: 600 }[id] || 0;
    delete cartera.mias.paisaje;
    // Mejoras retiradas: se devuelve lo que costaron
    for (const [k, l] of Object.entries({ iman: [80, 180, 350], doble: [100, 220, 400], escudo: [700], deposito: [100, 200, 350, 600, 1000] })) { for (const p of l.slice(0, cartera.taller[k] || 0)) cartera.monedas += p; delete cartera.taller[k]; } cartera.puesto = { ...DE_SERIE, ...g.puesto, paisaje: 'dia' };
    if (g.maletas) { cartera.mias.maleta = g.maletas; cartera.puesto.maleta = g.maleta || 'plata'; }
    // Las mejoras de la primera versión eran otras: se devuelve lo que costaron
    const antes = { vida: [150, 400], iman: [80, 160, 300], doble: [80, 160, 300], ruedas: [120], salida: [350] };
    for (const k in g.mejoras || {}) for (const p of (antes[k] || []).slice(0, g.mejoras[k])) cartera.monedas += p;
    for (const k in TIENDA) if (!TIENDA[k].cosas.some(c => c.id === cartera.puesto[k])) cartera.puesto[k] = DE_SERIE[k];
  }
  prepararProgreso();
}
function guardar() { if (PRUEBA) cartera.monedas = 999999; Partidas.guardar(cartera); }
cargarCartera(Partidas.abrir(jugador = Ranking.nombre)); if (PRUEBA) guardar();
function desbloquearTodo() {
  for (const k in TIENDA) cartera.mias[k] = TIENDA[k].cosas.map(c => c.id);
  for (const m of MEJORAS) cartera.taller[m.id] = m.precios.length;
  for (const v of VEHICULOS) cartera.album[v.n] = cartera.album[v.n] || 1;
  guardar(); Sonido.toca('ganar');
}
function vaciarPrueba() {
  cargarCartera(null); guardar(); vestir(); Sonido.toca('trampa');
}
let aspecto = { ...cartera.puesto }; // lo que se ve ahora: lo puesto o lo que se está probando
const motos = {};
const cosaDe = (k, id) => TIENDA[k].cosas.find(c => c.id === id);
function motoDe(a) {
  const P = {}, C = {}; let mueve = false;
  for (const k of ['casco', 'moto', 'maleta']) { const c = cosaDe(k, a[k]); if (c.piel) { P[k] = c.piel; C[k] = CLAVE[k]; mueve = mueve || c.mueve; } else C[k] = c.c; }
  const clave = a.casco + '/' + a.moto + '/' + a.maleta + '/' + a.escape, base = motos[clave] || (motos[clave] = dibujarMoto({ ...C, escape: a.escape, carenado: !!P.moto }));
  if (!Object.keys(P).length) return base;
  const f = mueve && !quieto ? Math.floor(tiempo * 9) % 8 : 0;
  return motos[clave + f] || (motos[clave + f] = pintarPiel(base, P, f));
}
const nivelDe = id => cartera.taller[id] || 0;
const vidasMax = () => 3 + nivelDe('chasis');
let elegida = 0; // mejora marcada en su pantalla
let seccion = 'casco', mensaje = null, acelera = 0;
const esMia = (k, c) => !c.precio && !c.caja || (cartera.mias[k] || []).includes(c.id);
const puesta = () => TIENDA[seccion].cosas.find(c => c.id === aspecto[seccion]);
function vestir() { aspecto = { ...cartera.puesto }; Sonido.escape(aspecto.escape); }
function verSeccion(k) { vestir(); seccion = k; mensaje = null; if (k === 'escape') acelera = 1.6; }
function probar(c) {
  aspecto[seccion] = c.id; mensaje = null;
  if (seccion === 'escape') { Sonido.escape(aspecto.escape); acelera = 1.6; }
}
function pasarCosa(d) { const l = TIENDA[seccion].cosas.filter(c => !c.caja || esMia(seccion, c)); probar(l[(l.indexOf(puesta()) + d + l.length) % l.length]); }
function pagar(precio) {
  if (cartera.monedas < precio) { mensaje = { txt: 'TE FALTAN ' + (precio - cartera.monedas), c: '#ff8f7a', hasta: tiempo + 2 }; Sonido.toca('trampa'); return false; }
  cartera.monedas -= precio; return true;
}
function mejorar() {
  const m = MEJORAS[elegida], n = nivelDe(m.id);
  if (n >= m.precios.length || !pagar(m.precios[n])) return;
  cartera.taller[m.id] = n + 1; guardar();
  mensaje = { txt: '¡MONTADO PARA SIEMPRE!', c: '#7dff8a', hasta: tiempo + 1.5 }; Sonido.toca('vida');
}
function comprar() {
  const c = puesta();
  if (!esMia(seccion, c)) {
    if (!pagar(c.precio)) return;
    (cartera.mias[seccion] = cartera.mias[seccion] || []).push(c.id);
    mensaje = { txt: '¡COMPRADO Y PUESTO!', c: '#7dff8a', hasta: tiempo + 2 }; Sonido.toca('vida');
  }
  cartera.puesto[seccion] = c.id; guardar();
}
Sonido.escape(aspecto.escape);

/* ---------- Recorrido: todo al azar, pero siempre con salida ----------
   Se fabrica fila a fila. Antes de dar por buena una fila se comprueba que, estés en el carril que estés,
   tienes un hueco al que da tiempo a llegar; por eso nunca hay un muro ni un callejón sin salida.
   Como no tiene final, se va fabricando por delante de la moto: hasta(z) lo alarga y olvida(z) tira lo que quedó atrás. */
function crearRecorrido() {
  const rnd = azar(nv.semilla || Math.floor(Math.random() * 1e9)), N = nv.carriles, TODOS = [...Array(N).keys()], R = { objetos: [], filas: [], sucesos: [], arcos: [] };
  const elige = l => l[Math.floor(rnd() * l.length)], entre = (a, b) => a + rnd() * (b - a);
  const baraja = l => l.map(q => [rnd(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
  // Saca las cosas de una lista en orden aleatorio y sin repetir hasta que han salido todas
  const bolsa = l => { let q = [], ult = null; return () => { if (!q.length) { q = baraja(l); if (q.length > 1 && q[0] === ult) q.push(q.shift()); } return ult = q.shift(); }; };
  const alguno = pesos => { const l = Object.entries(pesos).filter(q => q[1] > 0); let t = rnd() * l.reduce((a, q) => a + q[1], 0); for (const [k, v] of l) if ((t -= v) <= 0) return k; return l.length ? l[l.length - 1][0] : null; };
  const pon = (tipo, s, zz, carril, mas) => R.objetos.push({ tipo, s, z: zz, carril, ...mas });
  const hilera = (zz, carril, n) => { for (let i = 0; i < n; i++) pon('moneda', 'moneda', zz + (i - (n - 1) / 2) * 4.5, carril); };

  // Vehículos: unos son normales y otros especiales; los especiales salen por turno.
  // En cada partida solo circulan unos cuantos, elegidos al azar: así cada viaje es distinto y el álbum no se llena de golpe
  const especiales = {}, normales = VEHICULOS.filter(v => v.modelos.length > 1 && !v.bici), hoy = baraja(VEHICULOS.filter(v => !normales.includes(v) && !v.bici)).slice(0, nv.especiales);
  for (const lado of ['va', 'viene']) for (const c of [false, true]) especiales[lado + c] = bolsa(hoy.filter(v => v.modelos[0][lado] && (!c || v.camion)));
  function vehiculo(c, camion) {
    const lado = c < N / 2 ? 'viene' : 'va';
    let v = null;
    if (rnd() < nv.sorpresas) { v = especiales[lado + camion](); if (v && rnd() > (v.peso || 1)) v = null; }
    if (!v) v = elige(normales.filter(q => camion ? q.camion : !q.camion || rnd() < 0.3).concat(camion ? [] : normales[0]));
    return v;
  }
  // Un coche rápido no puede atravesar a la vista algo más lento que tenga delante en su carril
  const cuerpos = [];
  const cabe = (c, f, zf) => !cuerpos.some(o => o.c === c && o.f > f && (zf - o.z) * f * o.f / (o.f - f) < (c < N / 2 ? 150 : 95));
  const ocupa = (c, f, zf) => { cuerpos.push({ c, f, z: zf }); if (cuerpos.length > 60) cuerpos.shift(); };
  function meter(v, c, zf) {
    const lado = c < N / 2 ? 'viene' : 'va', f = c < N / 2 ? (v.f > 0.7 ? 1.35 : FRENTE) : v.f || IGUAL;
    if (!cabe(c, f, zf)) return false;
    pon('obstaculo', 'vehiculo', zf, c, { f, dib: elige(v.modelos)[lado], v, luces: v.luces, salto: v.vuela ? 5 : 0 }); ocupa(c, f, zf); return true;
  }

  let z = 125, zAntes = 40, alcanza = TODOS, vago = 2, quedan = 2, unico = false, animales = [0, 0], km = 1, suceso = null;
  let sigSuceso = entre(...nv.primerSuceso), regalo = nv.regalos.cada * entre(0.5, 1), corazon = nv.corazones.primero * entre(0.8, 1.3);
  const otroSuceso = bolsa(nv.sucesos), otroRegalo = bolsa(nv.regalos.lista), otroAnimal = bolsa(nv.animales), otroParado = bolsa(nv.parados);
  // Carriles que da tiempo a cruzar entre dos filas, con margen para pensárselo
  const carrilesEn = t => t >= 0.95 ? 3 : t >= 0.55 ? 2 : 1;

  function filaNueva(T) {
    const mov = carrilesEn((z - zAntes) / velocidadEn(z)), E = suceso || {}, un = unico ? 0 : E.un ?? T.un, dos = E.dos ?? T.dos, q = rnd();
    const huecos = q < un ? 1 : q < un + dos ? 2 : 3, molesta = rnd() < T.acoso;
    let libres = null;
    for (let i = 0; i < 40 && !libres; i++) {
      const l = baraja(TODOS).slice(0, i < 30 ? huecos : 3);
      if (molesta && i < 15 && l.includes(vago)) continue; // casi siempre hay algo en tu camino, para que no valga quedarse quieto
      if (alcanza.every(a => l.some(c => Math.abs(a - c) <= mov))) libres = l;
    }
    if (!libres) libres = TODOS; // no debería pasar nunca; si pasa, fila vacía
    unico = libres.length === 1;
    const M = { ...(E.mezcla || T.mezcla) }, tapa = TODOS.filter(c => !libres.includes(c)), hechos = new Set();
    let bichos = 0;
    if (M.obra && rnd() < M.obra) for (const c of [0, 2]) if (tapa.includes(c) && tapa.includes(c + 1) && !hechos.size && cabe(c, 1, z) && cabe(c + 1, 1, z)) {
      pon('obstaculo', 'obra', z, c + 0.5, { ancho: true }); pon('senal', 'senalObra', z - 75, 0, { lado: 1.32 });
      for (const k of [c, c + 1]) { ocupa(k, 1, z); hechos.add(k); }
    }
    delete M.obra;
    for (const c of tapa) {
      if (hechos.has(c)) continue;
      const P = { ...M }, quieto1 = cabe(c, 1, z);
      if (animales[0] + animales[1] + bichos >= 2) P.animal = 0; // de uno en uno o de dos en dos
      if (!quieto1) P.parado = P.arbol = P.aceite = 0;
      if (c && c < N - 1) P.arbol = 0;
      if (c < N / 2) P.ciclista = 0;
      let k = alguno(P), listo = false;
      if (k === 'animal') { const s = otroAnimal(); if (!bichos) pon('senal', 'senalAnimal', z - 75, 0, { lado: 1.32 }); bichos++; pon('obstaculo', s, z, c, { salto: s === 'ciervo' || s === 'cabra' ? 10 : 2, cruza: c < N / 2 ? 1 : -1, llega: c, ...(c < N / 2 && SPRITES[s + 'Der'] ? { dib: SPRITES[s + 'Der'] } : {}) }); /* los que van de perfil miran hacia donde andan */ listo = true; }
      else if (k === 'parado') { pon('obstaculo', otroParado(), z, c); ocupa(c, 1, z); listo = true; }
      else if (k === 'arbol') { pon('obstaculo', 'arbolCaido', z, c, { borde: c ? 1 : -1, dib: SPRITES.arbolCaido[c ? 1 : 0] }); ocupa(c, 1, z); listo = true; }
      else if (k === 'aceite') { pon('trampa', 'aceite', z, c); listo = true; }
      else if (k === 'ciclista') listo = meter(VEHICULOS.find(v => v.bici), c, z);
      else if (k) for (let i = 0; i < 4 && !listo; i++) listo = meter(vehiculo(c, k === 'camion'), c, z);
      // Si lo que tocaba no cabe, algo que quepa siempre
      if (!listo) { if (quieto1) { pon('obstaculo', otroParado(), z, c); ocupa(c, 1, z); } else meter(VEHICULOS[0], c, z); }
    }
    animales = [animales[1], bichos];
    R.filas.push({ z, t: new Set(tapa) });
    alcanza = libres; // el siguiente hueco tiene que valer para cualquier carril libre de esta fila
    vago = [...libres].sort((a, b) => Math.abs(a - vago) - Math.abs(b - vago))[0];
    if (rnd() < 0.3) hilera(z, elige(alcanza), 3 + Math.floor(rnd() * 3));
    zAntes = z;
  }
  let serpiente = 1;
  function trozoNuevo() {
    if (suceso && z > suceso.fin) { suceso = null; sigSuceso = z + entre(...nv.cadaSuceso); }
    if (!suceso && z >= sigSuceso) { const s = otroSuceso(); suceso = { ...s, ini: z, fin: z + s.dura * entre(0.75, 1.3) }; R.sucesos.push(suceso); }
    while (z >= km * 1000) { R.arcos.push({ z: km * 1000, txt: km + ' KM' }); km++; }
    const T = nv.tramos[tramoDe(z)], v = velocidadEn(z), sep = v * segundosEn(z) * (suceso ? suceso.ritmo : 1);
    if (suceso && suceso.monedas) { // lluvia: hileras que serpentean y otras sueltas
      serpiente = Math.max(0, Math.min(N - 1, serpiente + Math.floor(rnd() * 3) - 1)); hilera(z, serpiente, 4);
      if (rnd() < 0.55) hilera(z, (serpiente + 1 + Math.floor(rnd() * (N - 1))) % N, 4);
      z += v * 0.5; alcanza = TODOS; zAntes = z - v * 0.5; return;
    }
    filaNueva(T);
    if (--quedan > 0) { z += sep * entre(0.92, 1.25); return; }
    // Respiro cada pocas filas, con un regalo o una hilera de monedas; siempre deja tiempo para volver
    quedan = 1 + Math.ceil(rnd() * T.largo); z += sep;
    if (z > corazon) { pon('ayuda', 'vida', z, elige(alcanza)); corazon = z + nv.corazones.cada * entre(0.7, 1.3); }
    else if (z > regalo) { pon('ayuda', otroRegalo(), z, elige(alcanza)); regalo = z + nv.regalos.cada * entre(0.6, 1.3); }
    else if (rnd() < 0.5) hilera(z, Math.floor(rnd() * N), 6);
    z += Math.max(sep * T.respiro * entre(0.8, 1.4), v * 0.5); alcanza = TODOS;
  }
  // Escenas del arcén y del cielo: en orden aleatorio. La foto, aparte: una vez por partida y en su margen de metros
  const otraEscena = bolsa(nv.escenas.lista);
  let escena = nv.escenas.primera * entre(0.8, 1.3), toca = otraEscena(), foto = nv.escenas.foto[0] + 20 + rnd() * (nv.escenas.foto[1] - nv.escenas.foto[0]) * 0.8; seco = -999;
  const libre = (zz, lado) => !R.objetos.some(o => Math.abs(o.z - zz) < 32 && ((o.lado || 0) * lado > 0 || o.borde === lado)) && !R.arcos.some(a => Math.abs(a.z - zz) < 30);
  function ponEscena() {
    const k = toca, E = ESCENAS[k];
    if (E) {
      const lado = E.izquierda ? -1 : 1;
      if (!libre(escena, lado) || hayAgua(escena, lado)) { escena += 15; return; }
      pon('escena', k, escena, 0, { dib: E.dib, luces: E.luces, lado: lado * (1.09 + E.dib.width / 2 / MEDIA) });
      if (E.delante) pon('escena', 'delante', escena + 13, 0, { dib: E.delante, lado: lado * (1.09 + E.delante.width / 2 / MEDIA) });
      if (E.triangulo) pon('escena', 'triangulo', escena - 24, 0, { lado: 1.24 });
    } else R.objetos.push({ tipo: 'escena', s: k, z: escena, lado: 99 }); // en el cielo: solo marca dónde empieza
    toca = otraEscena(); escena += nv.escenas.cada * entre(0.6, 1.4);
  }
  function ponFoto() {
    if (!libre(foto, 1)) { foto += 10; return; }
    seco = foto; const E = ESCENAS.radar;
    pon('escena', 'radar', foto, 0, { dib: E.dib, luces: E.luces, lado: 1.09 + E.dib.width / 2 / MEDIA }); foto = Infinity;
  }
  R.hasta = lejos => { while (z < lejos) trozoNuevo(); while (escena < z - 130) ponEscena(); while (foto < z - 130) ponFoto(); };
  R.olvida = atras => {
    R.objetos = R.objetos.filter(o => o.z > atras); R.arcos = R.arcos.filter(a => a.z > atras); R.sucesos = R.sucesos.filter(s => s.fin > atras);
    R.filas = R.filas.filter(f => f.z > atras);
  };
  return R;
}

/* ---------- Partida ---------- */
let pantalla = 'inicio', juego = null, pausado = false, foco = 0, botones = [], cortina = 0, trasCortina = null, desde = 0;
const demo = { pos: 0, u: 0, vel: 0, giro: 0, inclina: 0, avance: 0, inmune: 0, objetos: [], chispas: [], efectos: {} };

function ir(p, antes) {
  if (trasCortina) return;
  cortina = 1;
  trasCortina = () => { if (antes) antes(); pantalla = p; foco = 0; desde = tiempo; pausado = false; };
}
function empezar() {
  cerrarPartida(juego); // si reinicias a medias, lo hecho también cuenta
  const carril = Math.floor(nv.carriles / 2), record = Ranking.marca(nv.id).mejor;
  otraLuz = null;
  juego = {
    recorrido: crearRecorrido(), objetos: [], arcos: [], pos: 0, giro: 0, carril, u: lateral(carril), inclina: 0, vel: 0, freno: 0, vidas: vidasMax(), golpes: 0,
    cogidas: 0, racha: 0, inmune: 0, cuenta: 3, avance: 0, fin: null, finT: 0, chispas: [], aviso: null, temblor: 0, humo: [], restos: [], letreros: [], boom: null, destello: 0, llama: 0, marcha: 0, cambio: { t: -9, de: 0 },
    cuentas: {}, premios: 0, px: 0, nuevos: 0, combo: 0,
    efectos: {}, record, suceso: null, niebla: 0, corazones: 1, repaso: 0,
    // Gente a la que puedes adelantar en este mapa, de menos a más metros
    rivales: Ranking.lista(nv.id).filter(q => !q.yo).sort((a, b) => a.metros - b.metros)
  };
  alargar(juego);
  Sonido.pausa(false); Sonido.musica(nv.musica); Sonido.toca('cuenta');
}
/* Fabrica carretera por delante y olvida la de atrás */
function alargar(g) {
  const R = g.recorrido;
  R.hasta(g.pos + 420); R.olvida(g.pos - 60);
  g.objetos = R.objetos;
  g.arcos = g.record > 100 && g.pos < g.record + 20 ? [...R.arcos, { z: g.record, txt: 'TU RÉCORD', sub: metros(g.record) }] : R.arcos;
}
/* Apunta los metros y las monedas, una sola vez por partida */
function cerrarPartida(g) {
  if (!g || g.cerrado) return;
  g.cerrado = true; delete cartera.aMedias; g.metros = Math.floor(g.pos);
  g.extra = Math.round(g.cogidas * 0.15 * nivelDe('cofre'));
  cartera.monedas += g.cogidas + g.extra; cerrarProgreso(g); guardar();
  if (g.metros > 0) g.esRecord = Ranking.guardarMarca(nv.id, g.metros);
}
/* Si se cierra el juego a mitad de una partida, lo que llevabas no se pierde: se apunta cada pocos segundos y se cobra al volver */
function apuntarPartida() {
  const g = juego;
  if (pantalla !== 'juego' || !g || g.cerrado || g.pos < 1) return;
  cartera.aMedias = {}; for (const k of ['pos', 'cogidas', 'racha', 'golpes', 'cuentas', 'premios', 'px', 'nuevos']) cartera.aMedias[k] = g[k];
  guardar();
}
function cobrarAMedias() { const g = cartera.aMedias; if (g) cerrarPartida({ letreros: [], ...g }); }
/* Pone la partida guardada del jugador que ha entrado */
function ponJugador() {
  const n = Ranking.nombre;
  if (n === jugador) return;
  if (!n) Partidas.suelta(cartera); else { cargarCartera(Partidas.abrir(n)); if (PRUEBA) guardar(); }
  jugador = n; juego = null; cobrarAMedias(); vestir(); Partidas.sincronizar();
}
async function otroJugador() {
  if (comprobando) return;
  comprobando = true; await Partidas.cerrar(); comprobando = false;
  Ranking.salir(); jugador = ''; juego = null; cargarCartera(null); vestir();
  escrito = nombreDado = ''; avisoNombre = ''; vuelve = true; ir('nombre');
}
/* Cada kilómetro pasa algo; también se avisa de tu récord y de a quién adelantas */
function mirarMarcas(g) {
  const s = g.recorrido.sucesos.find(q => g.pos > q.ini - 70 && g.pos < q.fin) || null;
  if (s !== g.suceso) {
    if (g.suceso) contar(g, 'sucesos');
    g.suceso = s;
    if (s) { g.aviso = { txt: s.n, c: ORO, t: 2.4 }; Sonido.toca('objetivo'); }
    const nueva = s && s.paisaje ? s.paisaje : null;
    if (nueva !== otraLuz) { otraLuz = nueva; g.destello = 0.12; }
  }
  if (g.pos >= g.corazones * nv.vidaCada) {
    g.corazones++;
    if (g.vidas < vidasMax()) { g.vidas++; letrero(g, '+1 CORAZÓN', '#7dff8a', W / 2); Sonido.toca('vida'); }
  }
  if (g.record && !g.superado && g.pos > g.record) { g.superado = true; g.aviso = { txt: '¡NUEVO RÉCORD!', c: '#7dff8a', t: 2.2 }; Sonido.toca('ganar'); }
  while (g.rivales.length && g.pos > g.rivales[0].metros) { const q = g.rivales.shift(); letrero(g, '¡PASAS A ' + q.nombre + '!', '#7cf0ff', W / 2); Sonido.toca('objetivo'); }
}
function mover(d) {
  if (pantalla !== 'juego' || pausado || juego.fin) return;
  juego.yaSabe = true; // al primer toque se quitan las indicaciones
  const c = Math.max(0, Math.min(nv.carriles - 1, juego.carril + d));
  if (c !== juego.carril) { juego.cambio = { t: tiempo, de: juego.carril }; juego.carril = c; Sonido.toca('carril'); }
}
function chispear(m, x, y, n, colores, f) {
  for (let i = 0; i < n; i++) m.chispas.push({ x, y, vx: (Math.random() - 0.5) * f * 2, vy: -Math.random() * f * 1.5, v: 0.3 + Math.random() * 0.35, g: 1 + Math.floor(Math.random() * 3), c: colores[i % colores.length] });
}

function lanzar(g, o, x) {
  let s = o.borde ? SPRITES.tronco : o.dib || SPRITES[o.s]; if (Array.isArray(s)) s = s[0];
  const lado = o.carril > (g.u + 1) / 2 * nv.carriles - 0.5 ? 1 : o.carril === g.carril ? (Math.random() < 0.5 ? -1 : 1) : -1;
  g.restos.push({ s, x: x + lado * 10, y: suelo - 10, vx: lado * (90 + Math.random() * 60), vy: -210, v: 1.3 });
}

function alPasarPor(g, o) {
  if (o.s === 'radar') g.tomaFoto = true; // la foto se hace al pintar, con lo que haya en pantalla
  if (o.s === 'heli') { g.heli = { t: 9, d: 9 }; Sonido.toca('heli'); }
  if (o.s === 'motero') { letrero(g, "¡V'SSS!", '#7cf0ff', W / 2); Sonido.toca('claxon'); }
}
/* Foto del radar: recorta tu moto de la pantalla y la enseña como una instantánea */
function hacerFoto(g) {
  const c = nuevoLienzo(48, 70), x = Math.round(proyectar(g, g.u, 0).x);
  c.getContext('2d').drawImage(lienzo, (x - 24) * FINO, (suelo - 80) * FINO, 48 * FINO, 70 * FINO, 0, 0, 48, 70);
  g.tomaFoto = false; g.foto = { c, t: 3, d: 3, kmh: Math.round(g.vel * 1.55) }; g.destello = 0.22; Sonido.toca('foto');
}
function pintarFoto(g) {
  const f = g.foto, a = f.d - f.t, sale = Math.min(1, a / 0.25, f.t / 0.25), x = Math.round(W - 62 * sale), y = 62;
  pin.r('rgba(0,0,0,.35)', x + 2, y + 2, 56, 92).r('#f4f2ec', x, y, 56, 92); ctx.drawImage(f.c, x + 4, y + 4);
  texto(ctx, f.kmh + ' KM/H', x + 28, y + 82, f.kmh > 90 ? '#ce211e' : '#1b5a55', { alinea: 0.5 });
}

function actualizar(dt) {
  const g = juego, N = nv.carriles;
  if (g.cuenta > 0) {
    const a = Math.ceil(g.cuenta); g.cuenta -= dt; const b = Math.ceil(g.cuenta);
    if (a !== b) Sonido.toca(b <= 0 ? 'ya' : 'cuenta');
  }
  const tope = velocidadEn(g.pos);
  if (g.fin === 'averia') g.vel *= 1 - Math.min(1, dt * 3);
  else if (g.cuenta <= 0) g.vel += (tope * (1 - g.freno) - g.vel) * Math.min(1, dt * 3);
  g.freno = Math.max(0, g.freno - dt * 0.6);
  g.pos += g.vel * dt;
  if (g.pos > g.repaso) { g.repaso = g.pos + 20; alargar(g); }
  if (!g.fin) { mirarMarcas(g); mirarMisiones(g); }
  g.niebla += ((g.suceso && g.suceso.niebla ? 1 : 0) - g.niebla) * Math.min(1, dt * 1.5);
  g.giro += curva(g.pos) * g.vel * dt * 9;
  g.inmune = Math.max(0, g.inmune - dt); g.temblor = Math.max(0, g.temblor - dt);
  if (g.aviso && (g.aviso.t -= dt) <= 0) g.aviso = null;
  for (const k of ['heli', 'foto']) if (g[k] && (g[k].t -= dt) <= 0) g[k] = null;

  for (const e in g.efectos) if (e !== 'escudo' && (g.efectos[e] -= dt) <= 0) delete g.efectos[e];

  const falta = lateral(g.carril) - g.u;
  g.u += falta * (1 - Math.exp(-dt * (g.efectos.aceite ? 4.5 + 2.5 * nivelDe('ruedas') : 15 + 4 * nivelDe('manillar'))));
  g.inclina += (Math.max(-1, Math.min(1, falta * N / 2 * 1.3)) - g.inclina) * Math.min(1, dt * 20);
  for (const k of g.chispas) { k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 230 * dt; k.v -= dt; }
  g.chispas = g.chispas.filter(k => k.v > 0);
  const moto = proyectar({ ...g, hor: horizonte, camara: g.u * MEDIA * 0.32 }, g.u, 0);
  moverEfectos(g, dt); motorDeLaMoto(g, dt, moto.x); estelaEscape(g, dt, moto.x);
  if (!g.fin && g.vel > 5 && Math.random() < dt * 4) chispear(g, moto.x, suelo - 1, 1, [paisaje().polvo], 14);

  const mio = (g.u + 1) / 2 * N - 0.5;
  for (const o of g.objetos) {
    const z = o.z - g.pos, d = z * (o.f || 1);
    if (o.tipo === 'escena') { if (z < 7 && !o.visto && !g.fin) { o.visto = true; alPasarPor(g, o); } continue; }
    if (o.cruza) o.carril = o.llega - o.cruza * d * 0.035;
    if (o.f > 1 && !o.pito && d < 60 && d > 0 && !g.fin && Math.abs(o.carril - mio) < 0.5) { o.pito = true; if (g.pos - (g.claxon || -200) > 130) { g.claxon = g.pos; Sonido.toca('claxon'); } }
    if (o.v && o.v.sirena && !o.pito && d < 110 && !g.fin) { o.pito = true; Sonido.toca('sirena'); }
    if (o.f && !o.paso && z < 0) { o.paso = true; if (o.v && !g.fin) vehiculoVisto(g, o); if (!g.fin && Math.abs(o.carril - mio) < 1.6) Sonido.toca('pasa'); }
    // Te apartas en el último momento: premio
    if (o.tipo === 'obstaculo' && !o.pasado && z < -2) {
      o.pasado = true;
      if (!o.dado && !g.fin && tiempo - g.cambio.t < 0.42 && Math.abs(o.carril - g.cambio.de) < (o.ancho ? 1 : 0.5)) {
        // Si encadenas varios seguidos, cada uno vale más
        g.combo = tiempo - (g.ultimoUy || -9) < 5 ? Math.min(5, g.combo + 1) : 1; g.ultimoUy = tiempo; contar(g, 'uys');
        g.cogidas += 1 + g.combo; letrero(g, g.combo > 1 ? '¡UY X' + g.combo + '! +' + (1 + g.combo) : '¡UY! +2', '#7cf0ff', moto.x); Sonido.toca('pelos');
      }
    }
    if (g.efectos.iman && o.tipo === 'moneda' && !o.cogida && z > 0 && z < 26) o.carril += (mio - o.carril) * Math.min(1, dt * 9);
    const dx = Math.max(0, Math.abs(o.carril - mio) - (o.ancho ? 0.5 : 0));
    if (g.fin || o.cogida || o.dado || o.lado || z > (o.s === 'aceite' ? 4 : 1.6) || z < -2) continue;
    if (o.tipo === 'obstaculo') {
      if (dx > 0.58 || g.inmune > 0) continue;
      const grito = o.v && o.v.grito;
      if (g.efectos.escudo) {
        delete g.efectos.escudo; o.dado = o.cogida = true; if (grito) letrero(g, grito, '#7cf0ff', moto.x); else lanzar(g, o, moto.x); if (o.borde || grito) o.cogida = false; g.inmune = 1; g.temblor = 0.2;
        letrero(g, '¡SALVADO!', '#7cc4ff', moto.x);
        chispear(g, moto.x, suelo - 24, 18, ['#7cc4ff', BLANCO], 95); Sonido.toca('golpe'); continue;
      }
      o.dado = o.cogida = true; if (grito) letrero(g, grito, '#7cf0ff', moto.x); else lanzar(g, o, moto.x); if (o.borde || grito) o.cogida = false; g.vidas--; g.golpes++; g.racha = 0; g.inmune = 1.5 + 0.4 * nivelDe('defensas'); g.freno = 0.5 - 0.13 * nivelDe('defensas'); g.temblor = 0.35;
      chispear(g, moto.x, suelo - 24, 22, [ROJO, ORO, BLANCO, '#55555f'], 95);
      const ultima = g.vidas <= 0, d = ultima ? 0.9 : 0.5;
      g.boom = { x: moto.x, y: suelo - 26, r: ultima ? 62 : 38, t: d, d }; g.destello = 0.12;
      for (let i = 0; i < 6; i++) g.humo.push({ x: moto.x + (Math.random() - 0.5) * 30, y: suelo - 20 - Math.random() * 20, vx: (Math.random() - 0.5) * 40, r: 5, v: 0.9 });
      Sonido.toca('explosion');
      if (g.vidas <= 0) { g.fin = 'averia'; g.finT = 1.5; g.inmune = 0; g.aviso = null; }
      else letrero(g, '-1 CORAZÓN', '#ff8f7a', moto.x);
    } else if (dx < 0.6) {
      o[o.s === 'aceite' ? 'dado' : 'cogida'] = true;
      if (o.tipo === 'moneda') {
        g.cogidas += g.efectos.doble ? 2 : 1; g.racha++;
        chispear(g, moto.x, suelo - 22, 3, [ORO, '#fff3b0'], 40);
        Sonido.toca('moneda', g.racha);
        if (g.racha % 25 === 0) letrero(g, '¡RACHA DE ' + g.racha + '!', ORO, moto.x);
      } else if (o.s === 'vida') { // con todos los corazones llenos, da monedas
        const llena = g.vidas >= vidasMax();
        if (llena) g.cogidas += nv.corazones.monedas; else g.vidas++;
        letrero(g, llena ? '+' + nv.corazones.monedas + ' MONEDAS' : '+1 CORAZÓN', llena ? ORO : '#7dff8a', moto.x);
        chispear(g, moto.x, suelo - 24, 12, ['#ff6a60', BLANCO], 70); Sonido.toca('vida');
      } else {
        const ayuda = o.tipo === 'ayuda', d = (ayuda ? AYUDAS : TRAMPAS)[o.s];
        g.efectos[o.s] = d.t || 1; if (ayuda) contar(g, 'ayudas');
        letrero(g, '¡' + d.n + '!', ayuda ? '#7dff8a' : '#ff8f7a', moto.x);
        Sonido.toca(ayuda ? 'ayuda' : 'trampa');
      }
    }
  }
  if (g.fin) {
    if (Math.random() < dt * 30) g.chispas.push({ x: moto.x + (Math.random() - 0.5) * 16, y: suelo - 40, vx: (Math.random() - 0.5) * 20, vy: -70, v: 0.6, g: 3, c: '#8b8b95' });
    g.finT -= dt;
    if (g.finT <= 0 && !g.cerrado) {
      cerrarPartida(g);
      ir('fin', () => { otraLuz = null; Sonido.motor(null); Sonido.musica(null); Sonido.toca(g.esRecord ? 'ganar' : 'perder'); });
    }
  }
}

/* ---------- Pantallas ---------- */
/* Iconos del menú de inicio */
const ICONO_MENU = {
  JUGAR: sprite(12, 14, p => p.p('#ffffff', [[1, 0], [12, 7], [1, 14]]).p('#ffd9d6', [[1, 8], [10, 8], [1, 14]])),
  MISIONES: sprite(15, 15, p => p.o('#d8231f', 7.5, 7.5, 7.5, 7.5).o('#ffffff', 7.5, 7.5, 5.2, 5.2).o('#d8231f', 7.5, 7.5, 3, 3).l('#ffd23f', 8, 7, 13, 2, 2).r('#ffd23f', 12, 0, 3, 3)),
  'ÁLBUM': sprite(15, 14, p => p.r('#2f6fc9', 0, 0, 15, 14).r('#1c4584', 0, 0, 3, 14).r('#f4f2ec', 4, 2, 9, 8).r('#7dbcec', 5, 3, 7, 6).r('#d8231f', 5, 6, 7, 2).r('#d8231f', 7, 4, 3, 2).r('#17171d', 6, 8, 2, 1).r('#17171d', 9, 8, 2, 1).r('#ffd23f', 5, 11, 7, 1)),
  MEJORAS: sprite(15, 15, p => p.l('#c4ccd8', 3, 12, 10, 5, 3).o('#c4ccd8', 11, 4, 4, 4).r('#241314', 11, 0, 3, 4).o('#8f98a6', 3, 12, 2.6, 2.6).r('#241314', 2, 11, 2, 2)),
  TIENDA: sprite(14, 15, p => p.r('#c98a55', 4, 0, 6, 1).r('#c98a55', 3, 1, 1, 4).r('#c98a55', 10, 1, 1, 4).r('#ffd23f', 0, 4, 14, 11).r('#ffe583', 0, 4, 14, 2).r('#b5860f', 0, 13, 14, 2).r('#d8231f', 4, 7, 2, 2).r('#d8231f', 8, 7, 2, 2).r('#d8231f', 5, 9, 4, 2)),
  CAJAS: sprite(17, 14, p => p.r('#8b8c9b', 5, 0, 7, 1).r('#8b8c9b', 5, 0, 1, 4).r('#8b8c9b', 11, 0, 1, 4).r('#ce211e', 0, 3, 17, 11).r('#f0504a', 0, 3, 17, 1).r('#8f1210', 0, 7, 17, 1).r('#ffd23f', 7, 6, 3, 4).r('#8f1210', 0, 12, 17, 2)),
  RANKING: sprite(15, 14, p => p.r('#c98a1a', 0, 1, 15, 1).r('#c98a1a', 0, 1, 1, 4).r('#c98a1a', 14, 1, 1, 4).r('#c98a1a', 1, 5, 13, 1).r('#f5b921', 3, 0, 9, 6).r('#f5b921', 4, 6, 7, 2).r('#fff3a8', 4, 1, 2, 4).r('#c98a1a', 7, 8, 1, 3).r('#f5b921', 4, 11, 7, 1).r('#c98a1a', 3, 12, 9, 2))
};
function boton(txt, x, y, w, fn, flojo, icono) {
  const h = 24, activo = botones.length === foco;
  x = Math.round(x); y = Math.round(y);
  botones.push({ x, y, w, h, fn });
  pin.r(flojo ? NEGRO : '#6d0b0a', x + 2, y + 2, w, h).r(activo ? BLANCO : ROSA, x, y, w, h);
  pin.r(flojo ? '#241314' : ROJO, x + 1 + activo, y + 1 + activo, w - 2 - 2 * activo, h - 2 - 2 * activo);
  // Con icono, los dibujos quedan en columna a la izquierda; en los botones anchos, junto al texto
  if (icono) ctx.drawImage(icono, (w > 120 ? Math.round(x + w / 2 - anchoTexto(txt) / 2 - 9) : x + 14) - Math.round(icono.width / 2), y + 12 - Math.round(icono.height / 2));
  texto(ctx, txt, x + (icono ? w / 2 + 10 : w / 2), y + 9, BLANCO, { alinea: 0.5 });
}
function panel(x, y, w, h) { pin.r(ROJO, x + 2, y + 2, w, h).r(BLANCO, x, y, w, h).r(NEGRO, x + 1, y + 1, w - 2, h - 2); }
function oscurecer() { pin.r('rgba(17,8,8,.7)', 0, 0, W, H); }
function titulo(t, y, k) {
  const d = Math.ceil(k / 2);
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [d + 1, d], [d, d + 1]]) texto(ctx, t, W / 2 + a, y + b, '#2a0506', { k, alinea: 0.5 });
  for (let i = d; i > 0; i--) texto(ctx, t, W / 2 + i, y + i, ROJO, { k, alinea: 0.5 });
  texto(ctx, t, W / 2, y, ROSA, { k, alinea: 0.5 });
}
/* Trofeos de oro, plata y bronce: color, brillo y sombra */
const COPAS = [['#f5b921', '#fff3a8', '#a8690c'], ['#c3c9d6', '#ffffff', '#7b8296'], ['#cd7f3a', '#f4bd86', '#84461a']];
function copa(puesto, x, y) {
  const [c, luz, sombra] = COPAS[puesto - 1];
  pin.r(sombra, x, y + 1, 11, 1).r(sombra, x, y + 1, 1, 3).r(sombra, x + 10, y + 1, 1, 3).r(sombra, x + 1, y + 4, 9, 1); // asas
  pin.r(c, x + 2, y, 7, 5).r(c, x + 3, y + 5, 5, 1).r(c, x + 4, y + 6, 3, 1).r(sombra, x + 8, y, 1, 5).r(luz, x + 3, y + 1, 1, 3);
  pin.r(sombra, x + 5, y + 7, 1, 2).r(c, x + 3, y + 9, 5, 1).r(sombra, x + 2, y + 10, 7, 1);
}
const metros = m => String(m).replace(/\B(?=(\d{3})+$)/g, '.') + ' M';
function centrado(t, y, c = BLANCO) { texto(ctx, t, W / 2, y, c, { alinea: 0.5 }); }
/* Texto con borde oscuro alrededor: se lee sobre cualquier fondo sin necesidad de recuadro */
function conBorde(t, x, y, color) {
  for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, 2], [1, 2]]) texto(ctx, t, x + a, y + b, '#17100f');
  texto(ctx, t, x, y, color);
}
function chipMonedas(nombre) {
  const t = String(cartera.monedas);
  ctx.drawImage(SPRITES.moneda[0], 5, 6); conBorde(t, 25, 12, '#ffd23f');
  if (nombre) conBorde(nombre, 34 + anchoTexto(t), 12, BLANCO);
}
const ALTAVOZ = [false, true].map(mudo => sprite(18, 16, p => {
  p.r('#f4f2ec', 0, 5, 4, 6).p('#f4f2ec', [[3, 5], [9, 0], [9, 16], [3, 11]]).r('#b9bac6', 0, 9, 4, 2).p('#b9bac6', [[3, 9], [9, 9], [9, 16], [3, 11]]);
  if (mudo) p.l('#ff4a40', 12, 5, 17, 11, 2).l('#ff4a40', 17, 5, 12, 11, 2);
  else p.r('#f4f2ec', 12, 5, 2, 6).r('#f4f2ec', 16, 3, 2, 10);
}));
function botonSonido() {
  const x = W - 26, y = 4;
  botones.push({ x, y, w: 24, h: 24, fn: () => Sonido.alternar(), extra: true });
  ctx.drawImage(ALTAVOZ[Sonido.mudo ? 1 : 0], x + 1, y + 2);
}

/* Cómo se maneja: hasta que mueves la moto por primera vez (o unos segundos, si no la mueves) */
function pintarAyudaControles(g) {
  const quedan = 85 - g.pos;
  if (g.yaSabe || quedan <= 0) return;
  ctx.save(); ctx.globalAlpha = Math.min(1, quedan / 25);
  const late = Math.floor(tiempo * 3) % 2, y = Math.round(H * 0.6);
  const flecha = (x, d, c) => pin.p(c, [[x - d * 5, y - 9], [x + d * 6, y], [x - d * 5, y + 9]]);
  if (tactil) {
    for (const d of [-1, 1]) {
      const w = 40, x = d < 0 ? 0 : W - w, cx = x + w / 2, ya = Math.round(H * 0.44), h = Math.round(H * 0.34);
      pin.r(late ? 'rgba(206,33,30,.72)' : 'rgba(17,17,17,.6)', x, ya, w, h);
      pin.r(BLANCO, x, ya, w, 1).r(BLANCO, x, ya + h - 1, w, 1).r(BLANCO, d < 0 ? w - 1 : x, ya, 1, h);
      flecha(cx + (late ? d * 2 : 0), d, BLANCO);
      texto(ctx, 'TOCA', cx + 1, y + 20, BLANCO, { alinea: 0.5 });
    }
  } else {
    const tecla = (x, w, on) => pin.r('#17100f', x - 1, y - 14, w + 2, 32).r('#a9a6a0', x, y - 13, w, 30).r(on ? ROSA : BLANCO, x, y - 13 + on, w, 26);
    for (const d of [-1, 1]) {
      const x = Math.round(W / 2 + d * 68), on = late === (d > 0 ? 1 : 0) ? 1 : 0;
      tecla(x - 14, 28, on); flecha(x, d, NEGRO);
      pin.r(NEGRO, x - 25, y + 21, 50, 13); texto(ctx, d < 0 ? 'O LA A' : 'O LA D', x, y + 24, BLANCO, { alinea: 0.5 });
    }
  }
  ctx.restore();
}

/* Con el nombre ya puesto se va al inicio, pero antes se enseña la clave una vez */
const trasNombre = () => Ranking.faltaVerClave ? 'clave' : 'portada';
/* Los navegadores no dejan sonar nada hasta que tocas la página: por eso se empieza con un toque */
function entrar() {
  if (trasCortina) return;
  Sonido.arrancar(); Sonido.musica(nv.musica); Sonido.toca('boton');
  ir(Ranking.nombre ? trasNombre() : 'nombre');
}
/* ---------- Mapa de viajes: un camino con los niveles; los que faltan salen con una interrogación ---------- */
let mapaEn = 0, dibujoMapa = null;
const ALTO_FICHA = 84;
/* Punto del camino: t de 0 (primer mapa) a 1 (último). En vertical sube; en apaisado va hacia la derecha */
function puntoMapa(t) {
  const abajo = H - ALTO_FICHA, v = Math.sin(t * Math.PI * 2.6 + 0.5);
  return H > W ? [W / 2 + v * W * 0.27, abajo - 34 - t * (abajo - 104)] : [W * 0.12 + t * W * 0.76, (30 + abajo) / 2 + 6 - v * (abajo - 30) * 0.24];
}
function crearMapa() {
  const c = nuevoLienzo(W, H), x = c.getContext('2d'), p = new Pincel(x), abajo = H - ALTO_FICHA, abiertos = MAPAS.filter(Boolean).length;
  p.r('#5f9a4a', 0, 0, W, H);
  for (let i = 0; i < W * H / 260; i++) p.r(i % 3 ? '#6aa653' : '#548b42', ruido(i) * W, ruido(i + 0.5) * H, 3 + i % 4, 1);
  for (let i = 0; i < 9; i++) p.o(i % 2 ? '#6fae57' : '#558d43', ruido(i + 70) * W, ruido(i + 80) * H, 26 + ruido(i) * 24, 9 + ruido(i + 3) * 8);
  // Camino: hecho hasta donde se puede ir, de tierra en lo que falta
  const pasos = [];
  for (let i = -20; i <= 230; i++) pasos.push([i / 200, ...puntoMapa(i / 200)]);
  const hecho = (abiertos - 1) / (MAPAS.length - 1) + 0.02;
  for (const [t, a, b] of pasos) p.o(t < hecho ? '#c9b083' : '#8d8058', a, b, 9, 7);
  for (const [t, a, b] of pasos) p.o(t < hecho ? '#4b4b56' : '#b7a273', a, b, 7, 5);
  pasos.forEach(([t, a, b], i) => { if (i % 8 < 4) p.r(t < hecho ? '#f5c33b' : '#a08c60', a - 1, b - 1, 2, 2); });
  // Las lagunas de Ruidera, en los huecos libres más cercanos al primer punto: sin pisar el camino, los puntos ni la moto
  const lagos = [], [a0, b0] = puntoMapa(0);
  for (const [rx, ry] of [[25, 11], [18, 8], [13, 6]]) {
    let mejor = null, cerca = 95;
    for (let b = 40 + ry; b < abajo - ry - 5; b += 3) for (let a = rx + 5; a < W - rx - 5; a += 3) {
      const d = Math.hypot(a - a0, (b - b0) * 1.3);
      if (d >= cerca) continue;
      if (pasos.some(([, m, n]) => Math.abs(m - a) < rx + 12 && Math.abs(n - b) < ry + 10)) continue;
      if (MAPAS.some((q, k) => { const [m, n] = puntoMapa(k / (MAPAS.length - 1)); return Math.abs(m - a) < rx + 21 && Math.abs(n - b) < ry + 21; })) continue;
      if (a + rx > a0 + 14 && a - rx < a0 + 56 && b + ry > b0 - 36 && b - ry < b0 + 18) continue; // la moto
      if (lagos.some(l => Math.abs(l[0] - a) < l[2] + rx + 4 && Math.abs(l[1] - b) < l[3] + ry + 4)) continue;
      cerca = d; mejor = [a, b, rx, ry];
    }
    if (mejor) lagos.push(mejor);
  }
  for (const [a, b, rx, ry] of lagos) p.o('#e6d9b4', a, b, rx + 2, ry + 2).o('#2fb6b8', a, b, rx, ry).o('#7fd8d2', a - 3, b - 2, rx * 0.55, ry * 0.45).r('#d8f5ee', a - rx * 0.4, b - 2, 7, 1).r('#d8f5ee', a + 2, b + ry * 0.4, 6, 1);
  // Montañas, pinos y piedras donde no estorban, de arriba abajo
  const cosas = [];
  for (let i = 0; i < W * abajo / 420; i++) cosas.push([ruido(i + 200) * W, 34 + ruido(i + 300) * (abajo - 36), i]);
  for (const [a, b, i] of cosas.sort((q, k) => q[1] - k[1])) {
    if (pasos.some(([, m, n]) => Math.abs(m - a) < 25 && b - n > -9 && b - n < 34)) continue;
    if (lagos.some(([m, n, rx, ry]) => Math.abs(m - a) < rx + 17 && b > n - ry - 4 && b - 20 < n + ry + 4)) continue; // ni dentro de una laguna
    if (i % 6 === 0) p.p('#7f8a99', [[a - 14, b], [a, b - 20], [a + 14, b]]).p('#626d7d', [[a, b - 20], [a + 14, b], [a + 3, b]]).p('#ffffff', [[a - 5, b - 13], [a, b - 20], [a + 5, b - 13], [a + 1, b - 11]]);
    else p.r('#4a2f1c', a - 1, b - 3, 2, 3).p('#2f6b3e', [[a - 6, b - 3], [a, b - 15], [a + 6, b - 3]]).p('#3f8450', [[a - 6, b - 3], [a, b - 15], [a, b - 3]]);
  }
  c.clave = W + 'x' + H;
  return c;
}
/* Nubes gorditas de pixel art: borde, sombra por abajo, cuerpo y brillo por arriba */
const NUBES = [
  [[17, 22, 11, 8], [31, 15, 14, 13], [47, 19, 12, 10], [58, 24, 8, 6]],
  [[13, 23, 9, 7], [26, 18, 12, 11], [40, 13, 13, 12], [54, 21, 11, 8]],
  [[14, 22, 10, 8], [28, 17, 13, 11], [42, 23, 10, 7]]
].map(l => sprite(70, 34, p => {
  const capa = (c, dy, k) => { for (const [x, y, rx, ry] of l) p.o(c, x, y + dy, rx + k, ry + k); };
  capa('#6f8db3', 0, 1.6); capa('#a9c0dc', 0, 0); capa('#d5e3f2', -2, -1); capa('#ffffff', -4, -2.5);
  for (const [x, y, rx, ry] of l) if (rx > 11) p.o('#d5e3f2', x + 3, y + 1, rx * 0.5, ry * 0.4).o('#ffffff', x + 2, y - 1, rx * 0.5, ry * 0.4); // pliegues
}));
function pintarNubes() {
  for (const sombra of [true, false]) for (let i = 0; i < 7; i++) {
    const [a, b] = puntoMapa(0.38 + i * 0.115), s = NUBES[i % 3], va = quieto ? 0 : Math.sin(tiempo * 0.35 + i * 2) * 10;
    const x = Math.round(a + (i % 2 ? 46 : -46) + va - s.width / 2), y = Math.round(b + (i % 3) * 9 - 26);
    if (sombra) pin.o('rgba(20,45,20,.28)', x + 38, y + 42, 24, 6); else ctx.drawImage(s, x, y);
  }
}
/* Ranking de un mapa. Al volver se regresa a la pantalla desde la que se abrió */
let mapaRk = 0, vuelveA = 'portada';
function mirarRanking(i) { mapaRk = i; if (MAPAS[i]) Ranking.refrescar(MAPAS[i].id); }
const verRanking = (i, desdeDonde) => ir('ranking', () => { vuelveA = desdeDonde; mirarRanking(i); });
const verMejoras = () => ir('mejoras', () => { mensaje = null; Sonido.musica(nv.musica); });
const verTienda = () => ir('tienda', () => { verSeccion('casco'); Sonido.musica(nv.musica); });
/* Dibujos de cada mejora, en un cuadro de 18 x 18 */
const ICONOS = {
  chasis: (x, y) => { const c = SPRITES.corazon; ctx.drawImage(c, 0, 0, c.width, c.height, x, y + 1, 18, Math.round(18 * c.height / c.width)); },
  manillar: (x, y) => pin.r('#9a9caa', x + 3, y + 7, 12, 2).r('#9a9caa', x + 8, y + 7, 2, 8).r('#33333e', x, y + 5, 5, 4).r('#33333e', x + 13, y + 5, 5, 4).r(ROJO, x + 5, y + 10, 8, 4).r('#5c5c6b', x, y + 5, 5, 1).r('#5c5c6b', x + 13, y + 5, 5, 1),
  defensas: (x, y) => pin.p('#2b7fd6', [[x + 2, y + 2], [x + 16, y + 2], [x + 16, y + 10], [x + 9, y + 18], [x + 2, y + 10]]).p('#7cc4ff', [[x + 4, y + 4], [x + 9, y + 4], [x + 9, y + 15], [x + 4, y + 9]]),
  ruedas: (x, y) => pin.o('#4a4a56', x + 9, y + 9, 9, 9).o('#17171d', x + 9, y + 9, 7.5, 7.5).o('#b9bac6', x + 9, y + 9, 4, 4).o('#33333e', x + 9, y + 9, 1.5, 1.5),
  faros: (x, y) => pin.p('rgba(255,226,120,.55)', [[x + 8, y + 5], [x + 18, y + 1], [x + 18, y + 17], [x + 8, y + 13]]).r('#5c5c6b', x + 1, y + 6, 4, 6).r('#b9bac6', x + 4, y + 4, 4, 10).r('#fff3a8', x + 8, y + 5, 2, 8),
  cofre: (x, y) => ctx.drawImage(SPRITES.moneda[0], x - 1, y - 1)
};
const TUBOS = { serie: ['#8b8c9b', '#d3d4dd'], deportivo: ['#2c2c36', '#d8231f'], custom: ['#d3d4dd', '#ffffff'], dostiempos: ['#a86a0c', '#f5c33b'], electrico: ['#1c4f94', '#5ff0ff'] };
/* Muestra de cada cosa de la tienda */
function muestra(k, c, x, y, w, h) {
  if (c.caja) { // en miniatura, sobre el color de su rareza
    const s = piezaDe(c), e = Math.min(1, w / s.width, h / s.height), a = Math.round(s.width * e), b = Math.round(s.height * e);
    pin.r(RAREZAS[c.r].o, x, y, w, h); ctx.drawImage(s, Math.round(x + (w - a) / 2), Math.round(y + (h - b) / 2), a, b); return;
  }
  if (k === 'escape') {
    const [a, b] = TUBOS[c.id], yc = y + Math.round(h / 2), g = c.id === 'dostiempos' ? 5 : 3;
    pin.r('#241314', x, y, w, h).r(a, x + 3, yc - g, w - 9, g * 2).r(b, x + w - 7, yc - 4, 4, 8).r(b, x + 4, yc - g + 1, w - 12, 1);
    if (c.id === 'electrico') pin.p(ORO, [[x + 11, yc - 7], [x + 6, yc + 1], [x + 10, yc + 1], [x + 8, yc + 7], [x + 14, yc - 2], [x + 10, yc - 2]]);
  } else if (c.c) pin.r(c.c[0], x, y, w, h).r(c.c[1], x + 2, y + 2, w - 4, 3).r(c.c[2], x, y + h - 5, w, 5);
  else pin.r('#241314', x, y, w, h).l(ROJO, x + 4, y + 4, x + w - 5, y + h - 5).l(ROJO, x + w - 5, y + 4, x + 4, y + h - 5);
}
/* Cuentakilómetros de rodillos, como el de una moto clásica: cada cifra gira al cambiar y la última va en rojo */
function cuentaMetros(pos, y, record) {
  const m = Math.floor(pos), n = Math.max(5, String(m).length), a = 13, h = 17, w = n * a + 3, x = Math.round((W - w) / 2);
  pin.r(NEGRO, x - 1, y, w + 2, h + 5).r(record ? '#3fae4a' : '#8b8c9b', x, y, w, h + 4).r(record ? '#a5f0a0' : '#d3d4dd', x, y, w, 1).r('#17171d', x + 1, y + 2, w - 2, h);
  for (let i = 0; i < n; i++) {
    const e = n - 1 - i, p = 10 ** e, cx = x + 2 + i * a, cifra = Math.floor(m / p) % 10, ultima = !e;
    // Gira en los últimos metros antes de cambiar
    const tramo = [0, 4, 12, 20][Math.min(e, 3)], queda = p - pos % p, giro = tramo && queda < tramo ? Math.round((1 - queda / tramo) * h) : 0;
    const apagada = m < p && e > 0 && !giro, c = ultima ? BLANCO : apagada ? '#5a5a66' : '#f4f2ec';
    ctx.save(); ctx.beginPath(); ctx.rect(cx, y + 2, a - 1, h); ctx.clip();
    pin.r(ultima ? ROJO : '#26262f', cx, y + 2, a - 1, h);
    texto(ctx, cifra, cx + 1, y + 4 - giro, c, { k: 2 });
    if (giro) texto(ctx, (cifra + 1) % 10, cx + 1, y + 4 - giro + h, '#f4f2ec', { k: 2 });
    pin.r('rgba(0,0,0,.45)', cx, y + 2, a - 1, 2).r('rgba(0,0,0,.45)', cx, y + h, a - 1, 2); // curva del rodillo
    ctx.restore();
  }
  texto(ctx, 'M', x + w + 4, y + 8, BLANCO, { sombra: NEGRO });
}
const pantallas = {
  ...pantallasProgreso, ...pantallasCaja,
  inicio() {
    pintarMundo(demo);
    const ancho = W > 270, y = Math.max(ancho ? 20 : 31, Math.round(horizonte * 0.18));
    if (ancho) titulo('VILLA RIDE', y + 6, 4); else { titulo('VILLA', y, 5); titulo('RIDE', y + 41, 5); }
    botones.push({ x: 0, y: 0, w: W, h: H, fn: entrar, extra: true });
    if (quieto || Math.floor(tiempo * 1.6) % 2 === 0) {
      const t = tactil ? 'TOCA PARA EMPEZAR' : 'PULSA PARA EMPEZAR', w = anchoTexto(t) + 18, yt = horizonte + 34;
      pin.r(ROJO, (W - w) / 2 + 2, yt - 6, w, 21).r(NEGRO, (W - w) / 2, yt - 8, w, 21); centrado(t, yt, BLANCO);
    }
  },
  portada() {
    pintarMundo(demo);
    const ancho = W > 270, y = Math.max(ancho ? 20 : 31, Math.round(horizonte * 0.18));
    if (ancho) titulo('VILLA RIDE', y + 6, 4); else { titulo('VILLA', y, 5); titulo('RIDE', y + 41, 5); }
    const y0 = horizonte + (ancho ? 10 : 18), l = [['JUGAR', () => ir('mapas', () => { mapaEn = 0; })], ['MISIONES', () => ir('misiones')], ['ÁLBUM', () => ir('album')], ['MEJORAS', verMejoras], ['TIENDA', verTienda], ['CAJAS', verCajas], ['RANKING', () => verRanking(0, 'portada')]];
    l.forEach(([t, f], i) => boton(t, i % 2 || !i ? W / 2 - 82 : W / 2 + 2, y0 + Math.ceil(i / 2) * 29, i ? 80 : 164, f, i > 0, ICONO_MENU[t]));
    if (PRUEBA) {
      const x = ancho ? 6 : W / 2 - 82, y = ancho ? y0 : H - 30;
      boton('TODO', x, y, 80, desbloquearTodo, true); boton('VACIAR', ancho ? x : x + 84, ancho ? y + 29 : y, 80, vaciarPrueba, true);
      texto(ctx, 'MODO PRUEBAS', ancho ? 8 : W / 2, y - 12, ORO, { alinea: ancho ? 0 : 0.5, sombra: NEGRO });
    }
    chipMonedas();
    // Tu nombre: al tocarlo se ve lo que tienes guardado y se puede cambiar de jugador
    const xn = 31 + anchoTexto(String(cartera.monedas)), an = anchoTexto(Ranking.nombre) + 21;
    botones.push({ x: xn, y: 4, w: an, h: 24, fn: () => ir('jugador'), extra: true });
    pin.r('#f0b3b0', xn, 6, an, 19).r(NEGRO, xn + 1, 7, an - 2, 17).r(ORO, xn + 6, 10, 4, 4).r(ORO, xn + 4, 16, 8, 5).r(ORO, xn + 5, 15, 6, 1);
    texto(ctx, Ranking.nombre, xn + 16, 12, BLANCO);
    botonSonido();
  },
  /* La clave para recuperar la partida en otro móvil: sale una vez, al elegir el nombre */
  clave() {
    pintarMundo(demo); oscurecer();
    const w = 184, x = Math.round((W - w) / 2), y = Math.max(8, Math.round((H - 232) / 2)), late = Math.sin(tiempo * 5) > 0;
    titulo('TU CLAVE', y + 6, 3); centrado('ES SOLO TUYA, ' + Ranking.nombre, y + 36);
    pin.r(late ? BLANCO : ORO, x, y + 52, w, 42).r(NEGRO, x + 2, y + 54, w - 4, 38);
    texto(ctx, Ranking.clave, W / 2, y + 66, ORO, { k: 2, alinea: 0.5 });
    // Una cámara de fotos y el aviso
    const cx = Math.round(W / 2 - 76), cy = y + 105;
    pin.r('#f0b3b0', cx + 6, cy, 8, 4).r('#f0b3b0', cx, cy + 3, 24, 15).r(NEGRO, cx + 1, cy + 4, 22, 13).r(BLANCO, cx + 8, cy + 6, 8, 9).r(BLANCO, cx + 7, cy + 7, 10, 7).r('#4aa3ff', cx + 9, cy + 8, 6, 5).r(late ? ORO : '#8f5a58', cx + 19, cy + 6, 2, 2);
    texto(ctx, '¡HAZLE UNA CAPTURA!', cx + 32, cy + 7, '#7dff8a');
    partir('SI CAMBIAS DE MÓVIL O DE NAVEGADOR, CON ELLA RECUPERAS TODO LO TUYO. SI LA PIERDES, NO HAY OTRA FORMA.', 178).forEach((f, i) => centrado(f, y + 134 + i * 13, '#cdb9b7'));
    boton('YA LA TENGO', W / 2 - 60, H - 32, 120, () => { Ranking.claveVista(); ir('portada'); });
  },
  /* Lo que hay guardado a tu nombre */
  jugador() {
    pintarMundo(demo); oscurecer();
    const w = 176, x = Math.round((W - w) / 2), N = nivelMotero(cartera.px), objetos = CAJERO.filter(tengo).length;
    titulo(Ranking.nombre || '-', 14, 2); centrado('TODO ESTO ES TUYO', 36, '#cdb9b7');
    const l = [['NIVEL', N.n + ' ' + N.rango], ['MONEDAS', cartera.monedas], ['TU RÉCORD', metros(Math.max(0, ...MAPAS.filter(Boolean).map(m => Ranking.marca(m.id).mejor)))], ['MEJORAS', MEJORAS.reduce((a, m) => a + nivelDe(m.id), 0) + ' DE ' + MEJORAS.reduce((a, m) => a + m.precios.length, 0)], ['OBJETOS DE CAJAS', objetos + ' DE ' + CAJERO.length], ['VEHÍCULOS VISTOS', vistos() + ' DE ' + VEHICULOS.length]];
    panel(x, 50, w, l.length * 14 + 8);
    l.forEach(([t, v], i) => { texto(ctx, t, x + 8, 58 + i * 14, '#cdb9b7'); texto(ctx, v, x + w - 8, 58 + i * 14, ORO, { alinea: 1 }); });
    const e = Partidas.estado; centrado(e === 'nube' ? 'GUARDADO EN LA NUBE' : e === 'guardando' ? 'GUARDANDO...' : 'GUARDADO EN ESTE APARATO', 154, '#7dff8a');
    if (Ranking.clave) centrado('TU CLAVE: ' + Ranking.clave, 168, '#cdb9b7');
    boton('VOLVER', W / 2 - 86, H - 32, 64, () => ir('portada'));
    boton(comprobando ? 'GUARDANDO...' : 'OTRO JUGADOR', W / 2 - 18, H - 32, 104, otroJugador, true);
  },
  /* Tu nombre, como en las recreativas: solo sale la primera vez */
  nombre() {
    pintarMundo(demo); oscurecer();
    titulo(nombreDado ? 'TU CLAVE' : 'TU NOMBRE', 14, 2);
    const n = Ranking.MAX, a = 17, x0 = Math.round((W - n * a) / 2);
    for (let i = 0; i < n; i++) {
      const aqui = i === Math.min(escrito.length, n - 1) && escrito.length < n;
      pin.r(aqui && Math.floor(tiempo * 3) % 2 ? ORO : '#8f5a58', x0 + i * a + 2, 66, 13, 2);
      if (escrito[i]) texto(ctx, escrito[i], x0 + i * a + 4, 45, ORO, { k: 2 });
    }
    const m = comprobando ? ['COMPROBANDO...', BLANCO] : avisoNombre ? [avisoNombre, '#ff8f7a'] : [nombreDado ? 'LA DE ' + nombreDado : vuelve ? 'SI YA JUGASTE, PON EL MISMO' : 'TODO SE GUARDA A TU NOMBRE', '#cdb9b7'];
    centrado(m[0], 76, m[1]);
    TECLAS.forEach((l, i) => {
      const x = x0 + i % 10 * a, y = 92 + Math.floor(i / 10) * 24, on = !tactil && i === teclaEn;
      botones.push({ x, y, w: a, h: 24, fn: () => escribir(l), extra: true });
      pin.r(on ? BLANCO : '#5a3a3a', x + 1, y + 1, 15, 21).r(on ? ROJO : NEGRO, x + 2, y + 2, 13, 19);
      if (l === ' ') pin.r(BLANCO, x + 5, y + 14, 7, 1).r(BLANCO, x + 5, y + 12, 1, 2).r(BLANCO, x + 11, y + 12, 1, 2);
      else texto(ctx, l, x + 6, y + 8, l === '<' ? '#ff8f7a' : BLANCO);
    });
    foco = botones.length;
    if (Ranking.usaClave) {
      boton('LISTO', W / 2 - 86, H - 32, 80, confirmarNombre);
      boton(nombreDado ? 'VOLVER' : 'YA ERA MÍO', W / 2 + 2, H - 32, 84, cambiarAClave, true);
    } else boton('LISTO', W / 2 - 50, H - 32, 100, confirmarNombre);
  },
  ranking() {
    pintarMundo(demo); oscurecer();
    // Un botón por mapa: en vertical, en fila bajo el título; en apaisado, en columna a la izquierda
    const vertical = H > W, dy = vertical ? 28 : 0, m = MAPAS[mapaRk], w = 172, x = Math.round((W - w) / 2);
    titulo('RANKING', 12, 3);
    boton('VOLVER', W / 2 - 50, H - 32, 100, () => ir(vuelveA));
    MAPAS.forEach((q, i) => {
      const n = MAPAS.length, bx = vertical ? Math.round(W / 2 - n * 15) + i * 30 + 2 : x - 36, by = vertical ? 39 : 67 + i * 25, on = i === mapaRk;
      botones.push({ x: bx - 2, y: by - 2, w: 30, h: vertical ? 28 : 25, fn: () => mirarRanking(i), extra: true });
      pin.r(on ? BLANCO : '#5a3a3a', bx, by, 26, 22).r(on ? (q ? ROJO : '#4a4a56') : NEGRO, bx + 1, by + 1, 24, 20);
      texto(ctx, q ? i + 1 : '?', bx + 13, by + 8, q || on ? BLANCO : '#8b8c9b', { alinea: 0.5 });
    });
    centrado(m ? 'MAPA: ' + m.nombre : 'MAPA BLOQUEADO', 41 + dy, ORO);
    if (!m) { panel(x, 67 + dy, w, 44); partir(TEXTO_BLOQUEADO, w - 16).forEach((f, i) => centrado(f, 79 + dy + i * 13)); return; }
    centrado('METROS RECORRIDOS', 53 + dy);
    const M = Ranking.marca(m.id), l = Ranking.lista(m.id), alto = 15, caben = Math.min(10, Math.floor((H - 155 - dy) / alto)), mio = l.findIndex(q => q.yo);
    panel(x, 67 + dy, w, caben * alto + 9);
    const fila = (i, y) => {
      const q = l[i], c = q.yo ? ORO : i < 3 ? BLANCO : '#cdb9b7';
      if (q.yo) pin.r('#3a1a1a', x + 2, y - 4, w - 4, 14);
      if (q.puesto <= 3) copa(q.puesto, x + 4, y - 3);
      texto(ctx, q.puesto, x + 23 + (q.puesto > 99 ? 8 : 0), y, c, { alinea: 1 }); texto(ctx, q.nombre, x + (q.puesto > 99 ? 37 : 31), y, c); texto(ctx, metros(q.metros), x + w - 8, y, c, { alinea: 1 });
    };
    // Si no estás entre los primeros, tu puesto sale en la última fila
    for (let k = 0; k < Math.min(caben, l.length); k++) fila(k === caben - 1 && mio >= caben ? mio : k, 75 + dy + k * alto);
    if (!l.length) centrado('AÚN NO HA CORRIDO NADIE', 75 + dy);
    const yp = 67 + dy + caben * alto + 14;
    centrado('TU RÉCORD: ' + metros(M.mejor), yp, ORO); centrado('LA ÚLTIMA VEZ: ' + metros(M.ultima), yp + 12, BLANCO);
    if (Ranking.estado !== 'linea') centrado(Ranking.estado === 'local' ? 'SIN CONEXIÓN: SOLO TE VES TÚ' : 'CONECTANDO...', yp + 25, '#ff8f7a');
    else if (Ranking.clave) centrado('TU CLAVE: ' + Ranking.clave, yp + 25, '#cdb9b7');
  },
  mapas() {
    if (!dibujoMapa || dibujoMapa.clave !== W + 'x' + H) dibujoMapa = crearMapa();
    ctx.drawImage(dibujoMapa, 0, 0);
    const n = MAPAS.length, yp = H - ALTO_FICHA, m = MAPAS[mapaEn];
    // Nubes sobre lo que falta por descubrir
    pintarNubes();
    foco = 0;
    // La ficha de abajo va primero para que el teclado entre con Intro
    pin.r(NEGRO, 0, yp, W, ALTO_FICHA).r(ROJO, 0, yp, W, 2);
    const w = Math.min(W - 12, 260), x = Math.round((W - w) / 2);
    centrado(m ? m.nombre : '???', yp + 11, m ? ORO : '#cdb9b7');
    if (m) centrado('TU RÉCORD: ' + metros(Ranking.marca(m.id).mejor), yp + 29);
    else { const l = partir(TEXTO_BLOQUEADO, w); l.forEach((f, i) => centrado(f, yp + (l.length > 1 ? 24 : 30) + i * 12)); }
    if (m) { boton('JUGAR', x, H - 31, w - 118, () => ir('intro')); boton('RANKING', x + w - 114, H - 31, 58, () => verRanking(mapaEn, 'mapas'), true); }
    else boton('BLOQUEADO', x, H - 31, w - 58, () => Sonido.toca('trampa'), true);
    boton('VOLVER', x + w - 52, H - 31, 50, () => ir('portada'), true);
    MAPAS.forEach((q, i) => {
      const [a, b] = puntoMapa(i / (n - 1)).map(Math.round), on = i === mapaEn;
      botones.push({ x: a - 20, y: b - 20, w: 40, h: 40, fn: () => { mapaEn = i; }, extra: true });
      pin.o('rgba(20,20,10,.35)', a, b + 5, 17, 11);
      if (on) { const g = 17 + (Math.floor(tiempo * 3) % 2); pin.o(ORO, a, b, g, g); }
      pin.o(q ? BLANCO : '#2a2a32', a, b, 15, 15).o(q ? ROJO : '#6a6a78', a, b, 13, 13).o(q ? '#e8453f' : '#7d7d8c', a - 2, b - 2, 9, 9);
      texto(ctx, q ? i + 1 : '?', a + 1, b - 7, BLANCO, { k: 2, alinea: 0.5, sombra: q ? '#6d0b0a' : '#3a3a44' });
      if (!q) pin.r('#17171d', a + 7, b + 3, 11, 12).r(ORO, a + 8, b + 8, 9, 6).r('#d3d4dd', a + 9, b + 4, 1, 4).r('#d3d4dd', a + 15, b + 4, 1, 4).r('#d3d4dd', a + 10, b + 3, 5, 1).r('#17171d', a + 12, b + 10, 1, 2); // candado
    });
    // Tu moto, esperando en el último mapa abierto
    const [a, b] = puntoMapa((MAPAS.filter(Boolean).length - 1) / (n - 1)), s = motoDe(aspecto), sw = Math.round(s.width * 0.62), sh = Math.round(s.height * 0.62);
    ctx.drawImage(s, Math.round(a + 20), Math.round(b + 12 - sh + (quieto ? 0 : Math.floor(tiempo * 4) % 2)), sw, sh);
    const t = 'ELIGE TU VIAJE', libre = 28 + anchoTexto(String(cartera.monedas)); conBorde(t, Math.round(Math.max(libre, (W - anchoTexto(t)) / 2)), 12, BLANCO);
    chipMonedas(); botonSonido();
  },
  intro() {
    pintarMundo(demo); oscurecer();
    titulo(nv.nombre, 14, 2); centrado(nv.lugar, 35);
    const ancho = W > 300, w = 172, x1 = Math.round(ancho ? W / 2 - w - 5 : (W - w) / 2), x2 = ancho ? Math.round(W / 2 + 5) : x1, y2 = ancho ? 50 : 122, h1 = ancho ? 124 : 66;
    // Lo que hay que esquivar: solo dibujos
    panel(x1, 50, w, h1);
    ['¡TEN CUIDADO CON', 'LOS OBSTÁCULOS!'].forEach((t, i) => texto(ctx, t, x1 + w / 2, 58 + i * 11, '#ff8f7a', { alinea: 0.5 }));
    const cosas = [TRAFICO.igual[0], SPRITES.ciclistas[0][0], SPRITES.ciervo[0], SPRITES.valla, SPRITES.conos, SPRITES.arbolCaido[1]], cabe = ancho ? 3 : 6, cw = (w - 12) / cabe, lado = ancho ? 38 : 25;
    cosas.forEach((s, i) => {
      const e = Math.min(1, lado / s.height, (cw - 2) / s.width), cx = x1 + 6 + (i % cabe + 0.5) * cw, base = 50 + h1 - 9 - (ancho && i < 3 ? 46 : 0);
      ctx.drawImage(s, Math.round(cx - s.width * e / 2), Math.round(base - s.height * e), Math.round(s.width * e), Math.round(s.height * e));
    });
    const lista = [[SPRITES.vida, 'CORAZÓN', 'RECUPERAS UNA VIDA'], ...Object.entries(AYUDAS).map(([s, d]) => [SPRITES[s], d.n, d.que])], alto = 106 / lista.length;
    panel(x2, y2, w, 124); texto(ctx, 'COGE ESTO', x2 + 8, y2 + 6, '#7dff8a');
    lista.forEach(([s, a, b], i) => {
      const yf = y2 + 17 + i * alto + (alto - 26) / 2, e = Math.min(1, 24 / s.height);
      ctx.drawImage(s, Math.round(x2 + 20 - s.width * e / 2), Math.round(yf + 12 - s.height * e / 2), Math.round(s.width * e), Math.round(s.height * e));
      texto(ctx, a, x2 + 38, yf + 4, BLANCO); texto(ctx, b, x2 + 38, yf + 15, '#cdb9b7');
    });
    centrado('¡LLEGA LO MÁS LEJOS QUE PUEDAS!', H - 45, ORO);
    boton('ARRANCAR', W / 2 - 55, H - 32, 110, () => ir('juego', empezar));
  },
  /* Todas las mejoras a la vista: se marca una y se compra abajo */
  mejoras() {
    pintarMundo(demo); oscurecer();
    texto(ctx, 'MEJORAS', W / 2, 12, BLANCO, { alinea: 0.5, sombra: NEGRO });
    const col = W >= 360 ? 2 : 1, filas = Math.ceil(MEJORAS.length / col), w = Math.min(Math.floor((W - 8 - (col - 1) * 4) / col), 210), alto = Math.min(44, Math.floor((H - 66) / filas)), x0 = Math.round((W - col * w - (col - 1) * 4) / 2);
    const m = MEJORAS[elegida], n = nivelDe(m.id), precio = m.precios[n], yb = 29 + filas * alto + 4;
    foco = Math.min(foco, 1);
    boton(precio ? 'MEJORAR POR ' + precio : 'YA ESTÁ AL MÁXIMO', x0, yb, col * w + (col - 1) * 4 - 70, mejorar, !precio);
    boton('VOLVER', x0 + col * w + (col - 1) * 4 - 66, yb, 64, () => ir('portada'), true);
    MEJORAS.forEach((q, i) => {
      const x = x0 + (col > 1 ? Math.floor(i / filas) : 0) * (w + 4), y = 29 + i % filas * alto, h = alto - 3, on = i === elegida, k = nivelDe(q.id), p = q.precios[k], ty = y + Math.round((h - 30) / 2);
      botones.push({ x, y, w, h: alto, fn: () => { elegida = i; mensaje = null; }, extra: true });
      pin.r(on ? BLANCO : '#5a3a3a', x, y, w, h).r(on ? '#4a1514' : NEGRO, x + 1, y + 1, w - 2, h - 2);
      ICONOS[q.id](x + 5, ty + 6);
      texto(ctx, q.n, x + 29, ty + 4, BLANCO); texto(ctx, q.que, x + 29, ty + 14, '#cdb9b7');
      q.precios.forEach((_, j) => pin.r(j < k ? '#7dff8a' : '#5a3a3a', x + 29 + j * 13, ty + 24, 11, 4));
      if (p) texto(ctx, p, x + w - 6, ty + 23, cartera.monedas >= p ? ORO : '#ff8f7a', { alinea: 1 }); else texto(ctx, 'MÁXIMO', x + w - 6, ty + 23, '#7dff8a', { alinea: 1 });
    });
    if (mensaje && mensaje.hasta > tiempo) { const a = anchoTexto(mensaje.txt) + 20, y = 29 + Math.round(filas * alto / 2) - 14; pin.r(mensaje.c, (W - a) / 2 - 1, y - 1, a + 2, 26).r(NEGRO, (W - a) / 2, y, a, 24); centrado(mensaje.txt, y + 9, mensaje.c); }
    chipMonedas(); botonSonido();
  },
  /* Solo aspecto. La moto es la de verdad: lo que pruebas se ve tal cual */
  tienda() {
    demo.sinMoto = true; pintarMundo(demo); demo.sinMoto = false;
    const vertical = H > W, S = TIENDA[seccion], c = puesta(), mia = esMia(seccion, c), usada = cartera.puesto[seccion] === c.id, dosFilas = W < 330, alto = dosFilas ? 152 : 104, yp = H - alto;
    const k = vertical && yp > 210 ? 2 : 1, s = tenir(motoDe(aspecto), paisaje(), 0.35), y = yp - 8, cx = Math.round(W / 2);
    pin.o('rgba(10,8,14,.4)', cx, y, 19 * k, 4 * k);
    ctx.drawImage(s, Math.round(cx - s.width * k / 2), y - s.height * k + (acelera > 0 ? Math.floor(tiempo * 30) % 2 : 0), s.width * k, s.height * k);
    pin.r(NEGRO, 0, yp, W, alto).r(ROJO, 0, yp, W, 2);
    const w = Math.min(W - 12, 260), x = Math.round((W - w) / 2);
    // Primero los dos botones, para que el teclado compre con Intro
    foco = Math.min(foco, 1);
    boton(mia ? (usada ? 'PUESTO' : 'PONER') : 'COMPRAR POR ' + c.precio, x, H - 30, w - 70, comprar, usada);
    boton('VOLVER', x + w - 64, H - 30, 62, () => ir('portada', vestir), true);
    // Todo lo que hay en esta sección, a la vista
    // Lo que se vende, y lo de la caja en casillas más pequeñas: debajo en vertical, a la derecha en apaisado
    const venta = S.cosas.filter(q => !q.caja), deCaja = S.cosas.filter(q => q.caja), a = Math.min(dosFilas ? 38 : 30, Math.floor((W - 12) / (dosFilas ? 7 : 14)));
    let sello = null;
    const casilla = (q, tx, ty, th) => {
      const on = q === c, cerrada = q.caja && !esMia(seccion, q);
      botones.push({ x: tx - 1, y: ty - 2, w: a, h: th + (q.caja ? 3 : 18), fn: cerrada ? verCajas : () => probar(q), extra: true });
      pin.r(on ? BLANCO : q.caja ? RAREZAS[q.r].c : '#5a3a3a', tx, ty, a - 2, th);
      if (cerrada) { pin.r(NEGRO, tx + 1, ty + 1, a - 4, th - 2); texto(ctx, '?', tx + (a - 2) / 2 + 0.5, ty + th / 2 - 3, RAREZAS[q.r].c, { alinea: 0.5 }); } else muestra(seccion, q, tx + (q.caja ? 1 : 2), ty + (q.caja ? 1 : 2), a - (q.caja ? 4 : 6), th - (q.caja ? 2 : 4));
      // Lo que llevas puesto: marco verde y, en la esquina, un sello con una marca de verificación
      if (cartera.puesto[seccion] === q.id) {
        const v = '#35d65a', g = a - 2, d = on ? 1 : 0; // si además está elegido, se ve el borde blanco por fuera
        pin.r(v, tx + d, ty + d, g - 2 * d, 2).r(v, tx + d, ty + th - 2 - d, g - 2 * d, 2).r(v, tx + d, ty + d, 2, th - 2 * d).r(v, tx + g - 2 - d, ty + d, 2, th - 2 * d);
        sello = [tx + g - 4, ty + 3, q.caja ? 5 : 6];
      }
    };
    const xv = Math.round(dosFilas ? (W - a * venta.length) / 2 : W / 2 - a * venta.length - 2), xc = Math.round(dosFilas ? (W - a * 7) / 2 : W / 2 + 4);
    venta.forEach((q, i) => {
      const tx = xv + i * a + 1; casilla(q, tx, yp + 7, 28);
      if (cartera.puesto[seccion] === q.id) return;
      if (esMia(seccion, q)) texto(ctx, 'TUYO', tx + (a - 2) / 2, yp + 40, '#8fb896', { alinea: 0.5 });
      else texto(ctx, q.precio, tx + (a - 2) / 2, yp + 40, cartera.monedas >= q.precio ? ORO : '#ff8f7a', { alinea: 0.5 });
    });
    deCaja.forEach((q, i) => casilla(q, xc + i % 7 * a + 1, yp + (dosFilas ? 53 : 6) + Math.floor(i / 7) * 23, 21));
    if (sello) { const [sx, sy, n] = sello; pin.o(NEGRO, sx, sy, n + 1, n + 1).o('#35d65a', sx, sy, n, n).l(BLANCO, sx - 3, sy, sx - 1, sy + 2, 2).l(BLANCO, sx - 1, sy + 2, sx + 3, sy - 2, 2); }
    const yt = H - 46;
    if (mensaje && mensaje.hasta > tiempo) centrado(mensaje.txt, yt, mensaje.c);
    else centrado(c.n + (usada ? ': LO LLEVAS' : mia ? ': ES TUYO' : ''), yt, mia ? '#7dff8a' : BLANCO);
    const f = Object.keys(TIENDA), tw = Math.floor((W - 12 - (f.length - 1) * 3) / f.length);
    f.forEach((q, i) => {
      const tx = 6 + i * (tw + 3), on = q === seccion;
      botones.push({ x: tx, y: 30, w: tw, h: 24, fn: () => verSeccion(q), extra: true });
      pin.r(on ? BLANCO : '#5a3a3a', tx, 30, tw, 24).r(on ? ROJO : NEGRO, tx + 1, 31, tw - 2, 22); texto(ctx, TIENDA[q].n, tx + tw / 2, 39, BLANCO, { alinea: 0.5 });
    });
    texto(ctx, 'TIENDA', W / 2, 12, BLANCO, { alinea: 0.5, sombra: NEGRO });
    chipMonedas(); botonSonido();
  },
  juego() {
    const g = juego;
    ctx.save();
    if (g.temblor > 0 && !quieto) ctx.translate(Math.round((Math.random() - 0.5) * 6), Math.round((Math.random() - 0.5) * 6));
    pintarMundo(g);
    ctx.restore();
    if (g.tomaFoto) hacerFoto(g);
    if (g.foto) pintarFoto(g);
    // Arriba solo lo justo: vidas, monedas y metros
    const t = String(g.cogidas);
    for (let i = 0; i < vidasMax(); i++) ctx.drawImage(i < g.vidas ? SPRITES.corazon : SPRITES.corazonVacio, 6 + i * 10, 7);
    ctx.drawImage(SPRITES.moneda[0], 3, 18); texto(ctx, t, 22, 24, BLANCO, { sombra: NEGRO });
    cuentaMetros(g.pos, 2, g.superado);
    // El siguiente al que puedes adelantar, cuando ya lo tienes cerca
    const rival = g.rivales[0];
    if (rival && !g.aviso && !g.fin && rival.metros - g.pos < 300) texto(ctx, rival.nombre + ' A ' + metros(Math.ceil(rival.metros - g.pos)), W / 2, 33, '#7cf0ff', { alinea: 0.5, sombra: NEGRO });
    if (!g.fin && !pausado) {
      const x = W - 25;
      botones.push({ x: x - 5, y: 0, w: 30, h: 34, fn: () => pausar(true), extra: true });
      pin.r(ROSA, x, 4, 20, 20).r(NEGRO, x + 1, 5, 18, 18).r(BLANCO, x + 6, 9, 3, 10).r(BLANCO, x + 11, 9, 3, 10);
    }
    Object.keys(g.efectos).filter(e => AYUDAS[e]).forEach((e, i) => {
      const s = SPRITES[e], x = 5, y = 42 + i * 32, d = AYUDAS[e];
      ctx.drawImage(s, Math.round(x + 13 - s.width / 2), y);
      if (d.t) pin.r(NEGRO, x, y + 25, 26, 4).r('#7dff8a', x + 1, y + 26, 24 * g.efectos[e] / d.t, 2);
    });
    if (!pausado && !g.fin) pintarAyudaControles(g);
    const yc = Math.round(horizonte * 0.6);
    if (g.cuenta > 0) titulo(Math.ceil(g.cuenta), yc, 6); else if (g.pos < 22) titulo('¡DALE!', yc, 4);
    if (g.fin === 'averia') titulo('¡AVERÍA!', yc, 3);
    if (g.aviso) { const w = anchoTexto(g.aviso.txt) + 14; const x = Math.round((W - w) / 2); pin.r('#ffffff', x - 1, 37, w + 2, 19).r(AZUL_AUTOVIA, x, 38, w, 17); centrado(g.aviso.txt, 43, BLANCO); } // como un panel de autovía
    if (pausado) {
      oscurecer(); titulo('PAUSA', H / 2 - 62, 4);
      boton('VOLVER AL JUEGO', W / 2 - 57, H / 2 - 16, 114, () => pausar(false));
      // Lo hecho hasta aquí también cuenta: metros, monedas y misiones
      boton('INICIO', W / 2 - 57, H / 2 + 14, 114, () => ir('portada', () => { cerrarPartida(juego); otraLuz = null; Sonido.motor(null); Sonido.pausa(false); Sonido.musica(nv.musica); }), true);
      botonSonido();
    }
  },
  fin() {
    const g = juego, M = Ranking.marca(nv.id), L = Ranking.lista(nv.id), yo = L.find(q => q.yo), ancho = W > H, w = Math.min(ancho ? (W - 16) >> 1 : W - 12, 210), x1 = Math.round(ancho ? W / 2 - w - 4 : (W - w) / 2), x2 = ancho ? Math.round(W / 2 + 4) : x1;
    pintarMundo(demo); oscurecer();
    titulo(g.esRecord ? '¡RÉCORD!' : 'SE ACABÓ', 12, 3);
    const a = tiempo - desde, sube = n => Math.min(n, Math.floor(a * Math.max(90, n)));
    // Lo más cerca que te has quedado de algo: tu récord o el que tienes justo por delante
    const otro = L.filter(q => !q.yo && q.metros >= M.mejor).pop(), falta = M.mejor - g.metros;
    centrado(!g.esRecord && falta > 0 && falta < 600 ? '¡A SOLO ' + metros(falta) + ' DE TU RÉCORD!' : otro ? 'A ' + metros(otro.metros - M.mejor + 1) + ' DE PASAR A ' + otro.nombre : g.esRecord ? 'NUNCA HABÍAS LLEGADO TAN LEJOS' : 'LA MOTO DICE BASTA', 42, '#7cf0ff');
    const ganadas = g.cogidas + g.extra + g.premios + g.subidas;
    const filas = [['DISTANCIA', metros(sube(g.metros)), true], ['TU RÉCORD', metros(M.mejor)], ...(Ranking.estado === 'linea' && yo ? [['TU PUESTO', yo.puesto]] : []), ['MONEDAS GANADAS', '+' + sube(ganadas)], ...(g.nuevos ? [['VEHÍCULOS NUEVOS', g.nuevos]] : [])];
    const h1 = 9 + filas.length * 13, y2 = ancho ? 55 : 55 + h1 + 6;
    panel(x1, 55, w, h1);
    filas.forEach(([n, v, oro], i) => { texto(ctx, n, x1 + 8, 61 + i * 13, oro ? ORO : ROSA); texto(ctx, v, x1 + w - 8, 61 + i * 13, oro ? ORO : BLANCO, { alinea: 1 }); });
    const { antes, ahora } = g.nivel, subio = ahora.n > antes.n && a > 1;
    panel(x2, y2, w, 91);
    barraNivel(a > 1 ? { ...ahora, va: ahora.va * Math.min(1, a - 1) + (subio ? 0 : antes.va * Math.max(0, 2 - a)) } : antes, x2 + 8, y2 + 5, w - 16);
    if (subio && (a > 5 || Math.floor(tiempo * 4) % 2)) texto(ctx, '¡SUBES!', x2 + w - 8, y2 + 5, '#7dff8a', { alinea: 1 });
    g.misiones.forEach((q, i) => filaMision(q, q.lleva, x2 + 8, y2 + 28 + i * 21, w - 16));
    boton('OTRA VEZ', W / 2 - 62, H - 62, 124, () => ir('juego', empezar));
    [['MEJORAS', verMejoras], ['TIENDA', verTienda], ['INICIO', () => ir('portada', () => Sonido.musica(nv.musica))]].forEach(([t, f], i) => boton(t, W / 2 - 89 + i * 60, H - 32, 57, f, true));
  }
};

function pausar(si) {
  if (pantalla !== 'juego' || juego.fin || si === pausado || trasCortina) return;
  pausado = si; foco = 0; Sonido.pausa(si);
}

/* ---------- Escribir el nombre ---------- */
const TECLAS = [...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789- <']; // el último borra
let escrito = '', teclaEn = 0, avisoNombre = '', comprobando = false;
function escribir(l) {
  if (comprobando) return;
  avisoNombre = '';
  escrito = l === '<' ? escrito.slice(0, -1) : Ranking.limpia(escrito + l);
}
let vuelve = false; // acaba de salir un jugador para que entre otro
let nombreDado = ''; // al recuperar un nombre: primero el nombre y luego su clave
function cambiarAClave() {
  if (comprobando) return;
  if (nombreDado) { escrito = nombreDado; nombreDado = avisoNombre = ''; return; }
  if (escrito.replace(/[ -]/g, '').length < 3) { avisoNombre = 'ESCRIBE ANTES TU NOMBRE'; return; }
  nombreDado = escrito.trim(); escrito = avisoNombre = '';
}
async function confirmarNombre() {
  if (comprobando) return;
  if (escrito.replace(/[ -]/g, '').length < (nombreDado ? 10 : 3)) { avisoNombre = nombreDado ? 'LA CLAVE TIENE 10 LETRAS' : 'PON AL MENOS 3 LETRAS'; return; }
  escrito = escrito.trim(); comprobando = true;
  const r = nombreDado ? await Ranking.elegir(nombreDado, escrito) : await Ranking.elegir(escrito);
  // Si ese nombre ya tiene partida en la nube, se trae antes de seguir
  if (r === 'ok') { ponJugador(); await Promise.race([Partidas.sincronizar(), new Promise(q => setTimeout(q, 6000))]); }
  comprobando = false;
  if (r === 'ok') { Sonido.toca('vida'); ir(trasNombre()); }
  else avisoNombre = r === 'fallo' ? 'NO HAY CONEXIÓN, REPITE' : nombreDado ? 'ESA CLAVE NO ES' : r === 'malo' ? 'ESE NOMBRE NO VALE' : 'ESE NOMBRE YA TIENE DUEÑO';
}
function teclaNombre(k, e) {
  const m = { arrowleft: -1, arrowright: 1, arrowup: -10, arrowdown: 10 }[k];
  if (m) { teclaEn = (teclaEn + m + TECLAS.length) % TECLAS.length; usaFlechas = true; }
  else if (k === 'backspace') escribir('<');
  else if (k === 'enter') { if (usaFlechas) { Sonido.arrancar(); escribir(TECLAS[teclaEn]); } else confirmarNombre(); }
  else if (k.length === 1) { usaFlechas = false; escribir(k === '<' ? '' : k); }
  else return;
  e.preventDefault();
}
let usaFlechas = false;
// Al conectar puede que ya tengas nombre (otro aparato) o que el tuyo lo tenga otro
Ranking.alEntrar(() => {
  if (!comprobando) ponJugador();
  if (pantalla === 'nombre' && Ranking.nombre && !comprobando) ir(trasNombre());
  else if (pantalla === 'portada' && !Ranking.nombre) { avisoNombre = 'ELIGE OTRO NOMBRE'; ir('nombre'); }
});

/* ---------- Mandos: teclado, ratón y dedo ---------- */
let tactil = matchMedia('(pointer: coarse)').matches, dedo = null;
const bajo = e => { const x = e.clientX * DPR / ESC, y = e.clientY * DPR / ESC; return [...botones].reverse().find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); };
function pulsar(b) {
  if (trasCortina) return;
  if (pantalla === 'inicio') { entrar(); return; }
  Sonido.arrancar();
  if (pantalla === 'portada') Sonido.musica(nv.musica);
  Sonido.toca('boton'); b.fn();
}
lienzo.addEventListener('pointerdown', e => {
  tactil = e.pointerType !== 'mouse';
  dedo = { id: e.pointerId, x: e.clientX, b: bajo(e), movido: false };
  try { lienzo.setPointerCapture(e.pointerId); } catch (err) {}
  e.preventDefault(); lienzo.focus();
});
lienzo.addEventListener('pointermove', e => {
  if (!dedo) {
    const b = bajo(e);
    if (b && !b.extra) foco = botones.indexOf(b);
    lienzo.style.cursor = b ? 'pointer' : 'default';
  } else if (dedo.id === e.pointerId && Math.abs(e.clientX - dedo.x) > 26) {
    if (!dedo.b) mover(Math.sign(e.clientX - dedo.x));
    dedo.x = e.clientX; dedo.movido = true;
  }
});
lienzo.addEventListener('pointerup', e => {
  if (!dedo || dedo.id !== e.pointerId) return;
  const d = dedo; dedo = null;
  if (d.movido) return;
  if (d.b) pulsar(d.b); else mover(e.clientX < innerWidth / 2 ? -1 : 1);
});
lienzo.addEventListener('pointercancel', () => { dedo = null; });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase(), izq = k === 'arrowleft' || k === 'a', der = k === 'arrowright' || k === 'd';
  if (/^arrow|^ $/.test(k)) e.preventDefault();
  if (pantalla === 'inicio') { tactil = false; if (!e.repeat && k !== 'tab' && k !== 'shift') { e.preventDefault(); entrar(); } return; }
  if (pantalla === 'nombre') { tactil = false; if (!trasCortina) teclaNombre(k, e); return; }
  if (e.repeat) return;
  tactil = false;
  if (k === 'm') Sonido.alternar();
  else if (pantalla === 'juego' && !pausado) {
    if (izq) mover(-1); else if (der) mover(1); else if (k === 'p' || k === 'escape' || k === ' ') pausar(true);
  } else if (pausado && (k === 'p' || k === 'escape')) pausar(false);
  else {
    const l = botones.filter(b => !b.extra), n = l.length;
    if (!n) return;
    if (pantalla === 'mapas') {
      const d = der || k === 'arrowup' ? 1 : izq || k === 'arrowdown' ? -1 : 0;
      if (d) { mapaEn = Math.max(0, Math.min(MAPAS.length - 1, mapaEn + d)); Sonido.toca('boton'); return; }
      if (k === 'escape') { pulsar(l[l.length - 1]); return; }
      if (k === 'r' && MAPAS[mapaEn]) { pulsar(l[1]); return; }
      foco = 0;
    }
    if (pantalla === 'ranking') {
      const d = der ? 1 : izq ? -1 : 0, i = mapaRk + d;
      if (d) { if (MAPAS[i] !== undefined) { mirarRanking(i); Sonido.toca('boton'); } return; }
      if (k === 'escape') { pulsar(l[0]); return; }
    }
    if (pantalla === 'mejoras') {
      const c = MEJORAS.length, d = k === 'arrowup' ? -1 : k === 'arrowdown' ? 1 : izq ? -3 : der ? 3 : 0;
      if (d) { const i = elegida + d; if (i >= 0 && i < c) elegida = i; mensaje = null; Sonido.toca('boton'); return; }
      if (k === 'escape') { pulsar(l[1]); return; }
      foco = 0;
    }
    if (pantalla === 'tienda') {
      const s = Object.keys(TIENDA), i = s.indexOf(seccion);
      if (izq || der) { pasarCosa(der ? 1 : -1); Sonido.toca('boton'); return; }
      if (k === 'arrowup' || k === 'arrowdown') { verSeccion(s[(i + (k === 'arrowdown' ? 1 : s.length - 1)) % s.length]); Sonido.toca('boton'); return; }
      if (k === 'escape') { pulsar(l[1]); return; }
      foco = 0;
    }
    if (pantalla === 'cajas' && caja && caja.t < SALE) return;
    if (pantalla === 'cajas' && !caja && (izq || der)) { cualCaja = (cualCaja + (der ? 1 : 2)) % 3; mensaje = null; Sonido.toca('boton'); return; }
    if (pantalla === 'album' && (k === 'arrowup' || k === 'arrowdown')) { hojaAlbum = 1 - hojaAlbum; fichaAlbum = 0; Sonido.toca('boton'); return; }
    if (pantalla === 'album' && (izq || der)) { const c = hojaAlbum ? CAJERO.length : VEHICULOS.length; fichaAlbum = (fichaAlbum + (der ? 1 : c - 1)) % c; Sonido.toca('boton'); return; }
    if (izq || k === 'arrowup') foco = (foco + n - 1) % n;
    else if (der || k === 'arrowdown') foco = (foco + 1) % n;
    else if (k === 'enter' || k === ' ') pulsar(l[foco]);
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { pausar(true); apuntarPartida(); } });
addEventListener('pagehide', apuntarPartida);
Partidas.conectar({ traer(d) { cargarCartera(d.cartera); Ranking.traerMarcas(d.marcas); cobrarAMedias(); vestir(); }, marcas: () => Ranking.marcas, ocupado: () => pantalla === 'juego' || !!caja });
cobrarAMedias(); Partidas.sincronizar();
addEventListener('blur', () => pausar(true));

/* ---------- Bucle ---------- */
function pintar() {
  botones = [];
  pantallas[pantalla]();
  if (cortina > 0) for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) {
    if (ruido(x + y * 7) * 0.7 < 1 - Math.abs(cortina * 2 - 1)) pin.r(NEGRO, x, y, 16, 16);
  }
}
function avanzar(dt) {
  tiempo += dt;
  if (cortina > 0) {
    cortina -= dt * 2.6;
    if (cortina <= 0.5 && trasCortina) { const f = trasCortina; trasCortina = null; f(); }
  }
  if (pantalla === 'juego') { if (!pausado) { actualizar(dt); if (juego && (juego.apunte = (juego.apunte || 0) + dt) > 5) { juego.apunte = 0; apuntarPartida(); } } return; }
  if (pantalla === 'cajas') avanzarCaja(dt);
  if (pantalla === 'tienda') { // al probar un escape, la moto pega un acelerón para que se oiga
    if (acelera > 0) { acelera -= dt; Sonido.motor(acelera > 0 ? Math.sin((1.6 - acelera) / 1.6 * 3.14) * 0.95 : null, 1.3); }
  } else if (acelera > 0) { acelera = 0; Sonido.motor(null); }
  demo.pos += 20 * dt; demo.giro += curva(demo.pos) * 180 * dt;
  const falta = lateral(Math.floor((Math.sin(demo.pos / 37) * 0.499 + 0.5) * nv.carriles)) - demo.u;
  demo.u += falta * (1 - Math.exp(-dt * 7));
  demo.inclina += (Math.max(-1, Math.min(1, falta * 1.4)) - demo.inclina) * Math.min(1, dt * 12);
}
let ultimo = 0;
function cuadro(t) {
  // Pasos pequeños: en un móvil lento no se atraviesan los obstáculos
  for (let r = Math.min(0.1, (t - ultimo) / 1000); r > 0; r -= 1 / 60) avanzar(Math.min(r, 1 / 60));
  ultimo = t;
  if (medida !== medidaAhora()) { scrollTo(0, 0); ajustar(); } // algunos móviles no avisan bien al girarlos
  pintar();
  requestAnimationFrame(cuadro);
}
ajustar();
requestAnimationFrame(t => { ultimo = t; cuadro(t); });
