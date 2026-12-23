/* Motor del juego: carretera, partida y pantallas.
   Todo lo que cambia de un sitio a otro está en el archivo del nivel (carpeta niveles). */

const ROJO = '#ce211e', ROSA = '#f2b8b5', BLANCO = '#ffffff', NEGRO = '#111111', ORO = '#ffd23f';
const lienzo = document.getElementById('juego'), ctx = lienzo.getContext('2d'), pin = new Pincel(ctx);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nv = NIVEL;
let W, H, ESC, DPR, horizonte, suelo;

function ajustar() {
  DPR = window.devicePixelRatio || 1;
  const vw = Math.max(200, innerWidth) * DPR, vh = Math.max(240, innerHeight) * DPR;
  ESC = Math.max(1, Math.floor(Math.min(vw / 184, vh / (vh > vw ? 300 : 232))));
  W = Math.ceil(vw / ESC); H = Math.ceil(vh / ESC);
  lienzo.width = W; lienzo.height = H;
  lienzo.style.width = W * ESC / DPR + 'px'; lienzo.style.height = H * ESC / DPR + 'px';
  ctx.imageSmoothingEnabled = false;
  horizonte = Math.round(H * (H > W ? 0.36 : 0.42)); suelo = H - Math.min(34, Math.round(H * 0.09));
}
addEventListener('resize', ajustar);


/* ---------- Mundo en perspectiva ---------- */
const CERCA = 16, LEJOS = 170, MEDIA = 100; // MEDIA: media calzada en píxeles junto a la moto
let tiempo = 0;
const perspectiva = z => CERCA / (z + CERCA);
const curva = pos => nv.curvas * (0.019 * Math.sin(pos / 170) + 0.012 * Math.sin(pos / 63));
const lateral = carril => (carril + 0.5) / nv.carriles * 2 - 1;
const arco = arcoMeta(nv.arco);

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
function crearPaisaje(id) {
  const P = PAISAJES[id], C = nv.colores, [tc, k] = P.tinte || ['#000000', 0], m = (c, f = 1) => k ? mezcla(c, tc, k * f) : c;
  const R = { ...P, k, tc, sprites: new Map(), cielo: P.cielo || C.cielo, hierba: P.hierba || C.hierba.map(c => m(c)), arcen: P.arcen || m(C.arcen), asfalto: C.asfalto.map(c => m(c, 0.75)), linea: m(C.linea, 0.45), centro: m(C.centro, 0.35), polvo: m(C.polvo, 0.6) };
  // De noche, el suelo tiene varios grados de luz (cerca de las farolas y del faro)
  const grados = (base, luz) => base.map(c => Array.from({ length: NIVELES_LUZ }, (_, i) => mezcla(c, luz, i / (NIVELES_LUZ - 1) * 0.62)));
  if (P.farolas) { R.asfaltoLuz = grados(R.asfalto, '#b59a6c'); R.hierbaLuz = grados(R.hierba, '#7a8a4a'); }
  R.fondo = nuevoLienzo(640, 130);
  const x = R.fondo.getContext('2d');
  nv.fondo(new Pincel(x));
  if (k) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = k * 0.9; x.fillStyle = tc; x.fillRect(0, 0, 640, 130); }
  return R;
}
const paisajes = {};
const paisaje = () => paisajes[aspecto.paisaje] || (paisajes[aspecto.paisaje] = crearPaisaje(aspecto.paisaje));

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
    const sx = x + nv.sol[0], sy = h - 130 + nv.sol[1];
    if (!P.copos) pin.o(P.astro || '#fff6cf', sx, sy, 14, 14).o('#ffffff', sx - 2, sy - 2, 10, 10);
    if (P.estrellas) pin.o('#c6cde0', sx + 4, sy + 3, 3, 2.5).o('#c6cde0', sx - 5, sy - 3, 2, 2);
    ctx.drawImage(P.fondo, x, h - 130);
  }
}
function proyectar(m, u, z) {
  const p = perspectiva(z);
  return { p, x: W / 2 + curva(m.pos) * z * z / 2 * p + (u * MEDIA - m.camara) * p, y: m.hor + (suelo - m.hor) * p };
}
/* El tráfico se mueve: lo que viene de frente se acerca más deprisa que la carretera; lo que va contigo, más despacio */
const FRENTE = 1.6, IGUAL = 0.62, VISTA = 230;
const distancia = (o, m) => (o.z - m.pos) * (o.f || 1);
const PASO_FAROLA = 34;

function pintarMundo(m) {
  m.hor = horizonte + Math.round(Math.sin(m.pos / 95) * 3);
  m.camara = m.u * MEDIA * 0.32;
  const C = paisaje(), hor = m.hor, c = curva(m.pos), N = nv.carriles;
  pintarCielo(m, C);
  const charcos = m.objetos.filter(o => o.s === 'aceite' && o.z - m.pos > -9 && o.z - m.pos < 130);

  for (let y = hor; y < H; y++) {
    const p = Math.max(0.03, (y - hor + 0.5) / (suelo - hor)), z = CERCA / p - CERCA, mundo = m.pos + z;
    const cx = W / 2 + c * z * z / 2 * p - m.camara * p, r = MEDIA * p, x0 = Math.round(cx - r), x1 = Math.round(cx + r);
    const b = z > LEJOS ? 0 : Math.floor(mundo / 9) & 1, borde = Math.max(1, Math.round(4 * p));
    let hierba = C.hierba[b], asfalto = C.asfalto[b];
    if (C.farolas) {
      const d = Math.abs(((mundo % PASO_FAROLA) + PASO_FAROLA) % PASO_FAROLA - PASO_FAROLA / 2) / (PASO_FAROLA / 2); // 1 junto a la farola
      const l = Math.round(d * d * (NIVELES_LUZ - 1) * (z > 120 ? 0.6 : 1));
      asfalto = C.asfaltoLuz[b][l]; hierba = C.hierbaLuz[b][Math.max(0, l - 2)];
    }
    pin.r(hierba, 0, y, W, 1);
    if ((y - hor + 0.5) / (suelo - hor) < 0.045) continue; // la carretera se pierde a lo lejos
    pin.r(C.arcen, x0 - 8 * p, y, 2 * r + 16 * p, 1).r(asfalto, x0, y, x1 - x0, 1);
    if (C.farolas && z > 2 && z < 60) { // haz del faro de la moto
      const w = (16 + z * 1.1) * p, xm = cx + m.u * MEDIA * p;
      pin.r(`rgba(255,240,190,${0.26 * (1 - z / 60)})`, xm - w, y, w * 2, 1);
    }
    if (p > 0.06) pin.r(C.linea, x0 + borde, y, borde, 1).r(C.linea, x1 - 2 * borde, y, borde, 1);
    // Doble línea central: a la izquierda vienen, a la derecha van
    const g = Math.max(1, Math.round(2.2 * p));
    pin.r(C.centro, cx - g * 1.5, y, g, 1); if (p > 0.12) pin.r(C.centro, cx + g * 0.8, y, g, 1);
    if (z < LEJOS && (((mundo % 12) + 12) % 12) < 5) for (let k = 1; k < N; k++) if (k !== N / 2) pin.r(C.linea, x0 + 2 * r * k / N - 1.2 * p, y, Math.max(1, 2.4 * p), 1);
    for (const o of charcos) pintarCharco(o, mundo, cx + lateral(o.carril) * r, y, p, C);
  }

  // Todo lo que está de pie, de lejos a cerca
  const cosas = [{ z: m.avance, moto: true }];
  for (let i = Math.floor((m.pos - 10) / 10); i < (m.pos + LEJOS) / 10; i++) for (const lado of [-1, 1]) {
    const n = i * 2 + (lado > 0 ? 1 : 0);
    if (ruido(n * 3.3) < 0.2) continue;
    const d = nv.decorado[Math.floor(ruido(n + 0.5) * nv.decorado.length)];
    cosas.push({ z: i * 10 + ruido(n) * 7 - m.pos, s: SPRITES[d.s], u: lado * (d.d[0] + ruido(n + 0.9) * (d.d[1] - d.d[0])) });
  }
  if (C.farolas) for (let z = Math.ceil((m.pos - 10) / PASO_FAROLA) * PASO_FAROLA; z < m.pos + LEJOS; z += PASO_FAROLA) for (const d of [0, 1]) cosas.push({ z: z - m.pos, s: SPRITES.farola[d], u: d ? 1.2 : -1.2, farola: d ? -1 : 1 });
  for (const o of m.objetos) {
    if (o.cogida || o.s === 'aceite') continue;
    const z = distancia(o, m);
    if (z < -11 || z > VISTA) continue;
    let s = o.dib || SPRITES[o.s];
    if (Array.isArray(s)) s = s[Math.floor(o.tipo === 'moneda' ? tiempo * 7 : tiempo * 8 + o.z) % s.length];
    const alto = o.salto ? Math.abs(Math.sin(tiempo * 6 + o.z)) * o.salto : o.tipo === 'moneda' ? 8 : o.tipo === 'ayuda' || o.tipo === 'gasolina' ? 11 + Math.sin(tiempo * 5) * 2 : 0;
    cosas.push({ z, s, u: o.lado || lateral(o.carril), sombra: !o.lado, alto, o });
  }
  if (m.meta) cosas.push({ z: m.meta - m.pos, s: arco, u: 0 });
  cosas.sort((a, b) => b.z - a.z);
  for (const q0 of cosas) {
    if (q0.z < -11 || q0.z > VISTA) continue;
    if (q0.moto) { if (!m.sinMoto) pintarMoto(m, C); continue; }
    const { o } = q0, q = proyectar(m, q0.u, q0.z), brilla = o && (o.tipo === 'moneda' || o.tipo === 'ayuda' || o.tipo === 'gasolina'), s = brilla ? q0.s : tenir(q0.s, C);
    const gr = o && o.tipo === 'gasolina' ? 1.45 : 1, w = Math.max(1, Math.round(s.width * q.p * gr)), h = Math.max(1, Math.round(s.height * q.p * gr)), x = Math.round(q.x - w / 2), y = Math.round(q.y - h - (q0.alto || 0) * q.p);
    if (q.x + w < 0 || q.x - w > W) continue;
    if (q0.sombra && q.p > 0.12) pin.o('rgba(10,8,14,.4)', q.x, q.y, w * 0.48, Math.max(1, (o.tipo === 'obstaculo' ? 4 : 2.5) * q.p));
    ctx.drawImage(s, x, y, w, h);
    if (q0.farola && q.p > 0.1) pintarLuzFarola(q, q0.farola);
    if (o && o.f) pintarLuces(o, C, q, x, y, w, h, q0.z);
  }
  if (C.copos) for (let i = 0; i < 34; i++) {
    const v = 0.6 + ruido(i) * 0.8, g = 1 + (i % 4 === 0);
    pin.r('#ffffff', ((ruido(i + 9) * W + Math.sin(tiempo + i) * 9 - m.u * 20) % W + W) % W, (ruido(i + 40) * H + tiempo * 70 * v) % H, g, g);
  }
  pintarEfectos(m);
}

/* Mancha de aceite: va pintada en el suelo, línea a línea, con el borde irregular y brillo de arcoíris */
const LARGO_CHARCO = 2.7;
function pintarCharco(o, mundo, x, y, p, C) {
  const t = (mundo - o.z) / LARGO_CHARCO; // de -1 a 1
  if (Math.abs(t) > 1.45) return;
  const s = o.z, banda = (k, dx) => { // media anchura de la mancha a escala k
    const q = t / k; if (Math.abs(q) >= 1) return 0;
    return Math.sqrt(1 - q * q) * (20 + 3 * Math.sin(q * 5 + s + dx) + 2 * Math.sin(q * 11 + s * 2 + dx)) * k * p;
  };
  const tira = (c, k, dx = 0) => { const a = banda(k, 0), b = banda(k, 2); if (a > 0.4) pin.r(c, x + dx * p - a, y, a + b, 1); };
  tira('#17161c', 1.12); tira('#08070b', 1);
  if (p > 0.14) {
    tira('#3a2147', 0.8, -2); tira('#1f4a63', 0.7, -2); tira('#2b6a58', 0.6, -2); tira('#6a5a26', 0.51, -2); tira('#0b0a0f', 0.43, -1);
    if (t > 0.42 && t < 0.62) pin.r('#c9dbe8', x - 9 * p, y, 9 * p, 1);
    if (t > 0.3 && t < 0.42) pin.r('#7f97aa', x - 11 * p, y, 5 * p, 1);
    // gotas sueltas alrededor
    for (const [gx, gt, r] of [[25, -0.6, 2.6], [-26, 0.35, 2], [17, 1.25, 2.4], [-14, -1.28, 2.6]]) { const d = 1 - ((t - gt) / 0.17) ** 2; if (d > 0) pin.r('#08070b', x + (gx - r * Math.sqrt(d)) * p, y, 2 * r * Math.sqrt(d) * p, 1); }
  }
}
function pintarLuzFarola(q, d) {
  const x = q.x + d * 14 * q.p, y = q.y - 142 * q.p, n = 5;
  for (let i = 0; i < n; i++) pin.p(`rgba(255,226,150,${0.035 + 0.012 * i})`, [[x - 6 * q.p, y], [x + 6 * q.p, y], [x + (34 - i * 5) * q.p, q.y], [x - (34 - i * 5) * q.p, q.y]]);
  pin.o('rgba(255,233,168,.35)', x, y, 12 * q.p, 9 * q.p);
}
/* Intermitentes, y de noche el resplandor de los faros */
function pintarLuces(o, C, q, x, y, w, h, z) {
  if (C.farolas) {
    const frente = o.f > 1;
    for (const d of [-1, 1]) pin.o(frente ? 'rgba(255,248,210,.28)' : 'rgba(255,50,40,.25)', q.x + d * w * 0.33, y + h * 0.6, Math.max(2, 11 * q.p), Math.max(2, 9 * q.p));
    if (q.p < 0.16) for (const d of [-1, 1]) pin.r(frente ? FARO : PILOTO, q.x + d * w * 0.33 - (d < 0), y + h * 0.55, 1, 1);
  }
  if (o.de !== undefined && z < 125 && z > -4 && Math.floor(tiempo * 5) % 2) {
    const d = Math.sign(o.a - o.de), g = Math.max(2, 9 * q.p), bx = d > 0 ? x + w - g : x;
    pin.o('rgba(255,170,30,.4)', bx + g / 2, y + h * 0.55, g * 1.3, g * 1.2).r('#ffb21f', bx, y + h * 0.42, g, g).r('#fff0b0', bx + g * 0.25, y + h * 0.42 + g * 0.25, g * 0.5, g * 0.5);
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
  for (const k of m.letreros || []) { texto(ctx, k.txt, k.x + 1, k.y + 1, NEGRO, { alinea: 0.5 }); texto(ctx, k.txt, k.x, k.y, k.c, { alinea: 0.5 }); }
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
function letrero(g, txt, c, x) { const m = anchoTexto(txt) / 2 + 5; g.letreros.push({ txt, c, x: Math.max(m, Math.min(W - m, x)), y: suelo - 92, v: 0.9 }); }

/* Petardazo del escape: llamarada, chispas y humo */
function petardear(g, x) {
  g.llama = 0.25;
  chispear(g, x + 10, suelo - 9, 7, [ORO, '#ff6a1f', BLANCO], 55);
  g.humo.push({ x: x + 11, y: suelo - 8, vx: 8 + Math.random() * 14, r: 3, v: 0.7 }, { x: x + 9, y: suelo - 6, vx: -6, r: 2, v: 0.5 });
  Sonido.toca('petardo');
}
/* Vueltas del motor: cada marcha sube y al cambiar cae un instante. El petardazo suena al coger gasolina */
const MARCHAS = [0, 11, 21, 31, 41, 52, 64, 74, 90];
function motorDeLaMoto(g, dt, x) {
  if (g.fin === 'averia') { Sonido.motor(null); return; }
  if (g.cuenta > 0) { // acelerones en la cuenta atrás
    Sonido.motor(Math.max(0, Math.sin(g.cuenta * 6.283)) * 0.6, 1);
    return;
  }
  const n = MARCHAS.findIndex((m, i) => g.vel >= m && g.vel < MARCHAS[i + 1]), r = (g.vel - MARCHAS[n]) / (MARCHAS[n + 1] - MARCHAS[n]);
  if (n > g.marcha) g.corte = 0.14;
  g.marcha = n; g.corte = Math.max(0, (g.corte || 0) - dt);
  Sonido.motor(0.42 + n * 0.018 + r * 0.42 + Math.sin(tiempo * 1.7) * 0.015, g.corte ? 0.35 : 1);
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
    pin.o('rgba(255,140,40,.35)', x, y2 + 4, r * 2.4, r * 1.7).o('#ce211e', x + 1, y2, r, r + 1).o('#ff8a1f', x, y2, r * 0.75, r * 0.8).o(ORO, x, y2, r * 0.5, r * 0.55).o(BLANCO, x, y2 - 1, r * 0.25, r * 0.3);
  }
}

/* ---------- Ayudas y trampas: segundos que duran y qué se lee al cogerlas ---------- */
const VIDAS = 3;
const AYUDAS = {
  iman: { t: 8, n: 'IMÁN', que: 'ATRAE LAS MONEDAS' },
  escudo: { t: 0, n: 'ESCUDO', que: 'AGUANTA UN GOLPE' },
  doble: { t: 10, n: 'X2', que: 'MONEDAS DOBLES' }
};
const TRAMPAS = { aceite: { t: 2.2, n: 'ACEITE', que: '¡LA MOTO PATINA!' } };
const tramoDe = av => { const i = nv.tramos.findIndex(t => av < t.hasta); return i < 0 ? nv.tramos.length - 1 : i; };

/* ---------- Cartera y tienda: todo es de aspecto, nada da ventaja ---------- */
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
    { id: 'electrico', n: 'ELÉCTRICO', precio: 900 }] },
  paisaje: { n: 'PAISAJE', cosas: [
    { id: 'dia', n: 'DE DÍA', precio: 0 },
    { id: 'tarde', n: 'ATARDECER', precio: 250 },
    { id: 'noche', n: 'NOCHE CON FAROLAS', precio: 400 },
    { id: 'nieve', n: 'NEVADA', precio: 600 }] }
};
const DE_SERIE = { casco: 'blanco', moto: 'negra', maleta: 'plata', escape: 'serie', paisaje: 'dia' };
let cartera = { monedas: 0, mias: {}, puesto: { ...DE_SERIE } };
try {
  const g = JSON.parse(localStorage.getItem('villaride-cartera'));
  if (g) {
    cartera.monedas = g.monedas || 0; cartera.mias = g.mias || {}; cartera.puesto = { ...DE_SERIE, ...g.puesto };
    if (g.maletas) { cartera.mias.maleta = g.maletas; cartera.puesto.maleta = g.maleta || 'plata'; }
    // Las mejoras de la versión anterior ya no existen: se devuelve lo que costaron
    const antes = { vida: [150, 400], iman: [80, 160, 300], doble: [80, 160, 300], ruedas: [120], salida: [350] };
    for (const k in g.mejoras || {}) for (const p of (antes[k] || []).slice(0, g.mejoras[k])) cartera.monedas += p;
    for (const k in TIENDA) if (!TIENDA[k].cosas.some(c => c.id === cartera.puesto[k])) cartera.puesto[k] = DE_SERIE[k];
    guardar();
  }
} catch (e) {}
function guardar() { try { localStorage.setItem('villaride-cartera', JSON.stringify(cartera)); } catch (e) {} }
let aspecto = { ...cartera.puesto }; // lo que se ve ahora: lo puesto o lo que se está probando
const motos = {};
const colorDe = (k, id) => TIENDA[k].cosas.find(c => c.id === id).c;
function motoDe(a) {
  const clave = a.casco + a.moto + a.maleta + a.escape;
  return motos[clave] || (motos[clave] = dibujarMoto({ casco: colorDe('casco', a.casco), moto: colorDe('moto', a.moto), maleta: colorDe('maleta', a.maleta), escape: a.escape }));
}
let seccion = 'casco', mensaje = null, acelera = 0;
const esMia = (k, c) => !c.precio || (cartera.mias[k] || []).includes(c.id);
const puesta = () => TIENDA[seccion].cosas.find(c => c.id === aspecto[seccion]);
function vestir() { aspecto = { ...cartera.puesto }; Sonido.escape(aspecto.escape); }
function verSeccion(k) { vestir(); seccion = k; mensaje = null; if (k === 'escape') acelera = 1.6; }
function pasarCosa(d) {
  const l = TIENDA[seccion].cosas, i = l.indexOf(puesta());
  aspecto[seccion] = l[(i + d + l.length) % l.length].id; mensaje = null;
  if (seccion === 'escape') { Sonido.escape(aspecto.escape); acelera = 1.6; }
}
function comprar() {
  const c = puesta();
  if (!esMia(seccion, c)) {
    if (cartera.monedas < c.precio) { mensaje = { txt: 'TE FALTAN ' + (c.precio - cartera.monedas), c: '#ff8f7a', hasta: tiempo + 2 }; Sonido.toca('trampa'); return; }
    cartera.monedas -= c.precio; (cartera.mias[seccion] = cartera.mias[seccion] || []).push(c.id);
    mensaje = { txt: '¡COMPRADO Y PUESTO!', c: '#7dff8a', hasta: tiempo + 2 }; Sonido.toca('vida');
  }
  cartera.puesto[seccion] = c.id; guardar();
}
Sonido.escape(aspecto.escape);
// Lo ganado hasta ahora: lo que hay en la cartera más lo ya gastado
Ranking.empezarCon(cartera.monedas + Object.entries(cartera.mias).reduce((s, [k, l]) => s + l.reduce((q, id) => q + ((TIENDA[k].cosas.find(c => c.id === id) || {}).precio || 0), 0), 0));

/* ---------- Recorrido: junta los trozos dibujados en el nivel ----------
   Un trozo solo entra si se puede pasar moviéndose dos carriles como mucho entre fila y fila,
   y si ningún coche atraviesa una obra a la vista. */
function crearRecorrido() {
  const rnd = azar(nv.semilla || Math.floor(Math.random() * 1e9)), N = nv.carriles, objetos = [], filas = [], fijos = [], elige = l => l[Math.floor(rnd() * l.length)];
  const regalos = nv.regalos.map(r => [...r]), velo = av => nv.velocidad[0] + (nv.velocidad[1] - nv.velocidad[0]) * av;
  let z = 125, monedas = 0, alcanza = [...Array(N).keys()], ultimo = null, na = 0, bidon = nv.gasolina.cada;
  const llegada = (letra, c) => letra === '<' ? c - 1 : letra === '>' ? c + 1 : c;
  const tapados = f => { const t = new Set(); [...f].forEach((l, c) => { if ('VB<>TA'.includes(l)) t.add(llegada(l, c)); if (l === 'T') t.add(c + 1); }); return t; };
  const tras = (de, f) => { const t = tapados(f); return [...Array(N).keys()].filter(c => !t.has(c) && de.some(a => Math.abs(a - c) <= 2)); };
  const choca = (trozo, z0, sep) => trozo.some((f, i) => [...f].some((l, c) => {
    const zf = z0 + i * sep;
    if ('VB<>'.includes(l)) return fijos.some(o => o.c.includes(llegada(l, c)) && c >= N / 2 && zf > o.z && (zf - o.z) * IGUAL / (1 - IGUAL) < 95);
    if (l === 'T') return filas.some(q => !q.bidon && zf > q.z && (zf - q.z) * FRENTE / (FRENTE - 1) * 0.6 < 95 && [c, c + 1].some(k => k < N / 2 && q.t.has(k)));
    return false;
  }));
  const pon = (tipo, s, zz, carril, mas) => objetos.push({ tipo, s, z: zz, carril, ...mas });
  const hilera = (zz, carril, n) => { for (let i = 0; i < n; i++) pon('moneda', 'moneda', zz + (i - (n - 1) / 2) * 4.5, carril); monedas += n; };
  while (true) {
    const av = z / nv.largo, T = nv.tramos[tramoDe(av)], sep = velo(av) * T.segundos;
    if (z + sep * 4 > nv.largo - 40) break;
    const l = T.trozos.map(q => [rnd(), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]).filter(q => q !== ultimo);
    const trozo = l.find(q => !choca(q, z, sep) && q.reduce(tras, alcanza).length);
    if (!trozo) { z += sep; alcanza = [...Array(N).keys()]; continue; }
    ultimo = trozo;
    if (/[TA]/.test(trozo.join(''))) pon('senal', /T/.test(trozo.join('')) ? 'senalObra' : 'senalAnimal', z - 75, 0, { lado: 1.32 });
    for (const f of trozo) {
      [...f].forEach((q, c) => {
        const frente = c < N / 2, k = frente ? FRENTE : IGUAL;
        if (q === 'V' || q === 'B') pon('obstaculo', 'coche', z, c, { f: k, dib: elige(TRAFICO[q === 'B' ? (frente ? 'camionFrente' : 'camionIgual') : frente ? 'frente' : 'igual']) });
        else if (q === '<' || q === '>') pon('obstaculo', 'coche', z, c, { f: k, dib: elige(TRAFICO.igual), de: c, a: llegada(q, c) });
        else if (q === 'T') { pon('obstaculo', 'obra', z, c + 0.5, { ancho: true }); fijos.push({ z, c: [c, c + 1] }); }
        else if (q === 'A') { const s = nv.animales[na++ % nv.animales.length]; pon('obstaculo', s, z, c, { salto: s === 'ciervo' ? 10 : 2, cruza: c < N / 2 ? 1 : -1, llega: c }); }
        else if (q === '~') pon('trampa', 'aceite', z, c);
        else if (q === '$') hilera(z, c, 4);
      });
      filas.push({ z, t: tapados(f) }); alcanza = tras(alcanza, f); z += sep;
    }
    // Respiro: carretera limpia, con un regalo o una hilera de monedas
    if (z > bidon) {
      // El bidón cae donde llegas, pero lo más lejos posible de donde estabas; luego hay tiempo para volver
      const lejos = c => Math.min(...alcanza.map(a => Math.abs(a - c)));
      const llega = [...Array(N).keys()].filter(c => lejos(c) <= 2), max = Math.max(...llega.map(lejos)), carril = elige(llega.filter(c => lejos(c) === max));
      pon('gasolina', 'gasolina', z, carril); filas.push({ z, bidon: true, t: new Set([...Array(N).keys()].filter(c => c !== carril)) });
      bidon += nv.gasolina.cada; alcanza = [carril]; z += sep * 1.1; continue;
    }
    if (regalos.length && z / nv.largo > regalos[0][0]) pon('ayuda', regalos.shift()[1], z, elige(alcanza));
    else if (rnd() < 0.5) hilera(z, Math.floor(rnd() * N), 6);
    alcanza = [...Array(N).keys()]; z += sep * T.respiro;
  }
  return { objetos, monedas, filas };
}

/* ---------- Partida ---------- */
let pantalla = Ranking.nombre ? 'portada' : 'nombre', juego = null, pausado = false, foco = 0, botones = [], cortina = 0, trasCortina = null, desde = 0;
const demo = { pos: 0, u: 0, vel: 0, giro: 0, inclina: 0, avance: 0, inmune: 0, objetos: [], chispas: [], efectos: {} };

function ir(p, antes) {
  if (trasCortina) return;
  cortina = 1;
  trasCortina = () => { if (antes) antes(); pantalla = p; foco = 0; desde = tiempo; pausado = false; };
}
function empezar() {
  const carril = Math.floor(nv.carriles / 2);
  juego = {
    ...crearRecorrido(), pos: 0, giro: 0, carril, u: lateral(carril), inclina: 0, vel: 0, freno: 0, vidas: VIDAS, gasolina: 1, reserva: false, golpes: 0,
    cogidas: 0, racha: 0, inmune: 0, cuenta: 3, meta: nv.largo, avance: 0, fin: null, finT: 0, chispas: [], aviso: null, temblor: 0, tramo: 0, humo: [], restos: [], letreros: [], boom: null, destello: 0, llama: 0, marcha: 0, cambio: { t: -9, de: 0 }, efectos: {}
  };
  Sonido.pausa(false); Sonido.musica(nv.musica); Sonido.toca('cuenta');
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
  let s = o.dib || SPRITES[o.s]; if (Array.isArray(s)) s = s[0];
  const lado = o.carril > (g.u + 1) / 2 * nv.carriles - 0.5 ? 1 : o.carril === g.carril ? (Math.random() < 0.5 ? -1 : 1) : -1;
  g.restos.push({ s, x: x + lado * 10, y: suelo - 10, vx: lado * (90 + Math.random() * 60), vy: -210, v: 1.3 });
}

function actualizar(dt) {
  const g = juego, N = nv.carriles;
  if (g.cuenta > 0) {
    const a = Math.ceil(g.cuenta); g.cuenta -= dt; const b = Math.ceil(g.cuenta);
    if (a !== b) Sonido.toca(b <= 0 ? 'ya' : 'cuenta');
  }
  const av = Math.min(1, g.pos / nv.largo), tope = nv.velocidad[0] + (nv.velocidad[1] - nv.velocidad[0]) * av;
  if (g.fin === 'averia') g.vel *= 1 - Math.min(1, dt * (g.seco ? 1.3 : 3));
  else if (g.cuenta <= 0) g.vel += (tope * (1 - g.freno) - g.vel) * Math.min(1, dt * 3);
  g.freno = Math.max(0, g.freno - dt * 0.6);
  g.pos += g.vel * dt;
  if (!g.fin && g.cuenta <= 0) {
    g.gasolina -= g.vel * dt / nv.gasolina.deposito * (1 + (nv.gasolina.gastoFinal - 1) * av);
    if (g.gasolina < 0.28 && !g.reserva) { g.reserva = true; g.aviso = { txt: '¡RESERVA! BUSCA GASOLINA', c: '#ff8f7a', t: 1.6 }; Sonido.toca('trampa'); }
    if (g.gasolina > 0.35) g.reserva = false;
    if (g.gasolina <= 0) { g.gasolina = 0; g.fin = 'averia'; g.seco = true; g.finT = 2.4; g.aviso = null; Sonido.toca('perder'); }
  }
  g.giro += curva(g.pos) * g.vel * dt * 9;
  g.inmune = Math.max(0, g.inmune - dt); g.temblor = Math.max(0, g.temblor - dt);
  if (g.aviso && (g.aviso.t -= dt) <= 0) g.aviso = null;

  for (const e in g.efectos) if (e !== 'escudo' && (g.efectos[e] -= dt) <= 0) delete g.efectos[e];
  const tr = tramoDe(av);
  if (tr !== g.tramo) { g.tramo = tr; if (!g.fin) { g.aviso = { txt: nv.tramos[tr].aviso, c: ORO, t: 2 }; Sonido.toca('cuenta'); } }

  const falta = lateral(g.carril) - g.u;
  g.u += falta * (1 - Math.exp(-dt * (g.efectos.aceite ? 4.5 : 15)));
  g.inclina += (Math.max(-1, Math.min(1, falta * N / 2 * 1.3)) - g.inclina) * Math.min(1, dt * 20);
  for (const k of g.chispas) { k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 230 * dt; k.v -= dt; }
  g.chispas = g.chispas.filter(k => k.v > 0);
  const moto = proyectar({ ...g, hor: horizonte, camara: g.u * MEDIA * 0.32 }, g.u, 0);
  moverEfectos(g, dt); motorDeLaMoto(g, dt, moto.x);
  if (!g.fin && g.vel > 5 && Math.random() < dt * 4) chispear(g, moto.x, suelo - 1, 1, [paisaje().polvo], 14);

  const mio = (g.u + 1) / 2 * N - 0.5;
  for (const o of g.objetos) {
    const z = o.z - g.pos, d = z * (o.f || 1);
    // El que cambia de carril avisa con el intermitente y termina antes de llegar a ti
    if (o.de !== undefined) { const t = Math.max(0, Math.min(1, (78 - d) / 40)); o.carril = o.de + (o.a - o.de) * t * t * (3 - 2 * t); }
    if (o.cruza) o.carril = o.llega - o.cruza * d * 0.035;
    if (o.f > 1 && !o.pito && d < 60 && d > 0 && !g.fin && Math.abs(o.carril - mio) < 0.5) { o.pito = true; if (g.pos - (g.claxon || -200) > 130) { g.claxon = g.pos; Sonido.toca('claxon'); } }
    if (o.f && !o.paso && z < 0) { o.paso = true; if (!g.fin && Math.abs(o.carril - mio) < 1.6) Sonido.toca('pasa'); }
    // Te apartas en el último momento: premio
    if (o.tipo === 'obstaculo' && !o.pasado && z < -2) {
      o.pasado = true;
      if (!o.dado && !g.fin && tiempo - g.cambio.t < 0.42 && Math.abs(o.carril - g.cambio.de) < (o.ancho ? 1 : 0.5)) {
        g.cogidas += 2; letrero(g, '¡UY! +2', '#7cf0ff', moto.x); Sonido.toca('pelos');
      }
    }
    if (g.efectos.iman && o.tipo === 'moneda' && !o.cogida && z > 0 && z < 26) o.carril += (mio - o.carril) * Math.min(1, dt * 9);
    const dx = Math.max(0, Math.abs(o.carril - mio) - (o.ancho ? 0.5 : 0));
    if (g.fin || o.cogida || o.dado || o.lado || z > (o.s === 'aceite' ? 4 : 1.6) || z < -2) continue;
    if (o.tipo === 'obstaculo') {
      if (dx > 0.58 || g.inmune > 0) continue;
      if (g.efectos.escudo) {
        delete g.efectos.escudo; o.dado = o.cogida = true; lanzar(g, o, moto.x); g.inmune = 1; g.temblor = 0.2;
        g.aviso = { txt: '¡TE SALVA EL ESCUDO!', c: '#7cc4ff', t: 1.4 };
        chispear(g, moto.x, suelo - 24, 18, ['#7cc4ff', BLANCO], 95); Sonido.toca('golpe'); continue;
      }
      o.dado = o.cogida = true; lanzar(g, o, moto.x); g.vidas--; g.golpes++; g.racha = 0; g.inmune = 1.5; g.freno = 0.5; g.temblor = 0.35;
      chispear(g, moto.x, suelo - 24, 22, [ROJO, ORO, BLANCO, '#55555f'], 95);
      const ultima = g.vidas <= 0, d = ultima ? 0.9 : 0.5;
      g.boom = { x: moto.x, y: suelo - 26, r: ultima ? 62 : 38, t: d, d }; g.destello = 0.12;
      for (let i = 0; i < 6; i++) g.humo.push({ x: moto.x + (Math.random() - 0.5) * 30, y: suelo - 20 - Math.random() * 20, vx: (Math.random() - 0.5) * 40, r: 5, v: 0.9 });
      Sonido.toca('explosion');
      if (g.vidas <= 0) { g.fin = 'averia'; g.finT = 1.5; g.inmune = 0; g.aviso = null; }
      else g.aviso = { txt: '-1 ¡CUIDADO!', c: ROSA, t: 1.1 };
    } else if (dx < 0.6) {
      o[o.s === 'aceite' ? 'dado' : 'cogida'] = true;
      if (o.tipo === 'moneda') {
        g.cogidas += g.efectos.doble ? 2 : 1; g.racha++;
        chispear(g, moto.x, suelo - 22, 3, [ORO, '#fff3b0'], 40);
        Sonido.toca('moneda', g.racha);
        if (g.racha % 25 === 0) letrero(g, '¡RACHA DE ' + g.racha + '!', ORO, moto.x);
      } else if (o.tipo !== 'gasolina') {
        const ayuda = o.tipo === 'ayuda', d = (ayuda ? AYUDAS : TRAMPAS)[o.s];
        g.efectos[o.s] = d.t || 1;
        g.aviso = { txt: d.n + ': ' + d.que, c: ayuda ? '#7dff8a' : '#ff8f7a', t: 1.8 };
        Sonido.toca(ayuda ? 'ayuda' : 'trampa');
      } else {
        g.gasolina = Math.min(1, g.gasolina + nv.gasolina.llena); letrero(g, '+GASOLINA', '#7dff8a', moto.x); Sonido.toca('ayuda');
        if (ESCAPES[aspecto.escape].petardos) petardear(g, moto.x);
      }
    }
  }
  if (!g.fin && g.pos >= nv.largo) { g.fin = 'superado'; g.finT = 1.7; g.aviso = null; Sonido.toca('objetivo'); }
  if (g.fin) {
    if (g.fin !== 'averia') g.avance += dt * (10 + g.avance * 1.6); // la moto se aleja tras la meta
    else if (!g.seco && Math.random() < dt * 30) g.chispas.push({ x: moto.x + (Math.random() - 0.5) * 16, y: suelo - 40, vx: (Math.random() - 0.5) * 20, vy: -70, v: 0.6, g: 3, c: '#8b8b95' });
    g.finT -= dt;
    if (g.finT <= 0 && !g.cerrado) {
      g.cerrado = true;
      // Las monedas se quedan aunque te estrelles; llegar da un premio
      g.premio = g.fin === 'superado' ? nv.premio : 0;
      cartera.monedas += g.cogidas + g.premio; guardar(); Ranking.sumar(g.cogidas + g.premio);
      ir('fin', () => { Sonido.motor(null); Sonido.musica(null); Sonido.toca(g.fin === 'superado' ? 'ganar' : 'perder'); });
    }
  }
}

/* ---------- Pantallas ---------- */
function boton(txt, x, y, w, fn, flojo) {
  const h = 24, activo = botones.length === foco;
  x = Math.round(x); y = Math.round(y);
  botones.push({ x, y, w, h, fn });
  pin.r(flojo ? NEGRO : '#6d0b0a', x + 2, y + 2, w, h).r(activo ? BLANCO : ROSA, x, y, w, h);
  pin.r(flojo ? '#241314' : ROJO, x + 1 + activo, y + 1 + activo, w - 2 - 2 * activo, h - 2 - 2 * activo);
  texto(ctx, txt, x + w / 2, y + 9, BLANCO, { alinea: 0.5 });
}
function panel(x, y, w, h) { pin.r(ROJO, x + 2, y + 2, w, h).r(BLANCO, x, y, w, h).r(NEGRO, x + 1, y + 1, w - 2, h - 2); }
function oscurecer() { pin.r('rgba(17,8,8,.7)', 0, 0, W, H); }
function titulo(t, y, k) {
  const d = Math.ceil(k / 2);
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [d + 1, d], [d, d + 1]]) texto(ctx, t, W / 2 + a, y + b, '#2a0506', { k, alinea: 0.5 });
  for (let i = d; i > 0; i--) texto(ctx, t, W / 2 + i, y + i, ROJO, { k, alinea: 0.5 });
  texto(ctx, t, W / 2, y, ROSA, { k, alinea: 0.5 });
}
function centrado(t, y, c = BLANCO) { texto(ctx, t, W / 2, y, c, { alinea: 0.5 }); }
function chipMonedas(nombre) {
  const t = String(cartera.monedas);
  pin.r(NEGRO, 4, 5, 24 + anchoTexto(t), 20); ctx.drawImage(SPRITES.moneda[0], 5, 6); texto(ctx, t, 25, 12, ORO);
  if (nombre) texto(ctx, nombre, 34 + anchoTexto(t), 12, BLANCO, { sombra: NEGRO });
}
function botonSonido() {
  const x = W - 25, y = 5;
  botones.push({ x, y, w: 20, h: 20, fn: () => Sonido.alternar(), extra: true });
  pin.r(NEGRO, x, y, 20, 20).r(BLANCO, x + 4, y + 8, 3, 5).p(BLANCO, [[x + 6, y + 10], [x + 11, y + 5], [x + 11, y + 16]]);
  if (Sonido.mudo) pin.l(ROJO, x + 13, y + 7, x + 17, y + 13).l(ROJO, x + 17, y + 7, x + 13, y + 13);
  else pin.r(BLANCO, x + 13, y + 8, 1, 5).r(BLANCO, x + 15, y + 6, 1, 9);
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

const pantallas = {
  portada() {
    pintarMundo(demo);
    const ancho = W > 270, y = Math.max(ancho ? 20 : 31, Math.round(horizonte * 0.18));
    if (ancho) titulo('VILLA RIDE', y + 6, 4); else { titulo('VILLA', y, 5); titulo('RIDE', y + 41, 5); }
    const y0 = horizonte + 18, abrir = () => verSeccion('casco');
    if (ancho) { boton('JUGAR', W / 2 - 130, y0, 84, () => ir('intro')); boton('TIENDA', W / 2 - 42, y0, 84, () => ir('tienda', abrir), true); boton('RANKING', W / 2 + 46, y0, 84, () => ir('ranking', Ranking.refrescar), true); }
    else { boton('JUGAR', W / 2 - 50, y0, 100, () => ir('intro')); boton('TIENDA', W / 2 - 50, y0 + 30, 100, () => ir('tienda', abrir), true); boton('RANKING', W / 2 - 50, y0 + 60, 100, () => ir('ranking', Ranking.refrescar), true); }
    chipMonedas(Ranking.nombre);
    botonSonido();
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
    const m = comprobando ? ['COMPROBANDO...', BLANCO] : avisoNombre ? [avisoNombre, '#ff8f7a'] : [nombreDado ? 'LA DE ' + nombreDado : 'SERÁ TUYO PARA SIEMPRE', '#cdb9b7'];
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
    titulo('RANKING', 12, 3); centrado('MONEDAS GANADAS EN TOTAL', 42);
    const l = Ranking.lista, w = 172, x = Math.round((W - w) / 2), alto = 15, caben = Math.min(10, Math.floor((H - 118) / alto)), mio = l.findIndex(q => q.yo);
    panel(x, 55, w, caben * alto + 9);
    const fila = (i, y) => {
      const q = l[i], c = q.yo ? ORO : i < 3 ? BLANCO : '#cdb9b7';
      if (q.yo) pin.r('#3a1a1a', x + 2, y - 4, w - 4, 14);
      texto(ctx, q.puesto, x + 20 + (q.puesto > 99 ? 8 : 0), y, c, { alinea: 1 }); texto(ctx, q.nombre, x + (q.puesto > 99 ? 36 : 30), y, c); texto(ctx, q.monedas, x + w - 8, y, c, { alinea: 1 });
    };
    // Si no estás entre los primeros, tu puesto sale en la última fila
    for (let k = 0; k < Math.min(caben, l.length); k++) fila(k === caben - 1 && mio >= caben ? mio : k, 63 + k * alto);
    if (Ranking.estado !== 'linea') centrado(Ranking.estado === 'local' ? 'SIN CONEXIÓN: SOLO TE VES TÚ' : 'CONECTANDO...', 55 + caben * alto + 14, '#ff8f7a');
    else if (Ranking.clave) centrado('TU CLAVE: ' + Ranking.clave, 55 + caben * alto + 14, '#cdb9b7');
    boton('VOLVER', W / 2 - 50, H - 32, 100, () => ir('portada'));
  },
  intro() {
    pintarMundo(demo); oscurecer();
    titulo(nv.nombre, 14, 2); centrado(nv.lugar, 35);
    const ancho = W > 300, w = 172, grupos = [
      ['EL TRÁFICO', '#ffffff', ancho ? 124 : 72, [[TRAFICO.frente[0], 'VIENEN DE FRENTE', 'POR LA IZQUIERDA'], [TRAFICO.igual[0], 'VAN CONTIGO', 'ATENTO AL INTERMITENTE']]],
      ['EN LA CARRETERA', '#7dff8a', 124, [[SPRITES.gasolina, 'GASOLINA', 'SI SE ACABA, PIERDES'], ...Object.entries(AYUDAS).map(([s, d]) => [SPRITES[s], d.n, d.que])]]];
    grupos.forEach(([t, color, h, lista], k) => {
      const x = Math.round(ancho ? W / 2 + (k ? 5 : -w - 5) : (W - w) / 2), y = 50 + (ancho ? 0 : k * 78), alto = (h - 18) / lista.length;
      panel(x, y, w, h); texto(ctx, t, x + 8, y + 6, color);
      lista.forEach(([s, a, b], i) => {
        const yf = y + 17 + i * alto + (alto - 26) / 2, e = Math.min(1, 24 / s.height);
        ctx.drawImage(s, Math.round(x + 20 - s.width * e / 2), Math.round(yf + 12 - s.height * e / 2), Math.round(s.width * e), Math.round(s.height * e));
        texto(ctx, a, x + 38, yf + 4, BLANCO); texto(ctx, b, x + 38, yf + 15, '#cdb9b7');
      });
    });
    centrado('LLEGA A LA META PARA PASAR', H - 45, ORO);
    boton('ARRANCAR', W / 2 - 55, H - 32, 110, () => ir('juego', empezar));
  },
  /* El paisaje y la moto de fondo son los de verdad: lo que pruebas se ve tal cual */
  tienda() {
    demo.sinMoto = true; pintarMundo(demo); demo.sinMoto = false;
    const vertical = H > W, S = TIENDA[seccion], c = puesta(), mia = esMia(seccion, c), usada = cartera.puesto[seccion] === c.id, alto = 92, yp = H - alto;
    const k = vertical ? 2 : 1, s = tenir(motoDe(aspecto), paisaje(), 0.35), y = yp - 8, cx = Math.round(W / 2);
    pin.o('rgba(10,8,14,.4)', cx, y, 19 * k, 4 * k);
    ctx.drawImage(s, Math.round(cx - s.width * k / 2), y - s.height * k + (acelera > 0 ? Math.floor(tiempo * 30) % 2 : 0), s.width * k, s.height * k);
    pin.r(NEGRO, 0, yp, W, alto).r(ROJO, 0, yp, W, 2);
    const w = Math.min(W - 12, 260), x = Math.round((W - w) / 2);
    // Primero los dos botones, para que el teclado compre con Intro
    foco = Math.min(foco, 1);
    boton(mia ? (usada ? 'PUESTO' : 'PONER') : 'COMPRAR', x, H - 31, w - 70, comprar, usada);
    boton('VOLVER', x + w - 64, H - 31, 62, () => ir('portada', vestir), true);
    texto(ctx, c.n, W / 2, yp + 12, BLANCO, { alinea: 0.5 });
    S.cosas.forEach((q, i) => pin.r(q === c ? BLANCO : esMia(seccion, q) ? '#7dff8a' : '#5a3a3a', W / 2 - S.cosas.length * 4 + i * 8 + 1, yp + 26, 5, 3));
    if (mensaje && mensaje.hasta > tiempo) centrado(mensaje.txt, yp + 40, mensaje.c);
    else if (mia) centrado(usada ? 'LO LLEVAS PUESTO' : 'YA ES TUYO', yp + 40, '#7dff8a');
    else { const t = String(c.precio); texto(ctx, t, W / 2 + 9, yp + 40, cartera.monedas >= c.precio ? ORO : '#ff8f7a', { alinea: 0.5 }); ctx.drawImage(SPRITES.moneda[0], Math.round(W / 2 - anchoTexto(t) / 2 - 12), yp + 34); }
    for (const d of [-1, 1]) {
      const bx = d < 0 ? x : x + w - 30, by = yp + 10, mx = bx + 15;
      botones.push({ x: bx, y: by, w: 30, h: 38, fn: () => pasarCosa(d), extra: true });
      pin.r(ROSA, bx, by, 30, 38).r('#241314', bx + 1, by + 1, 28, 36).p(BLANCO, [[mx - d * 4, by + 10], [mx + d * 6, by + 19], [mx - d * 4, by + 28]]);
    }
    // Pestañas: en vertical, dos filas
    const claves = Object.keys(TIENDA), filas = vertical ? [claves.slice(0, 3), claves.slice(3)] : [claves];
    filas.forEach((f, j) => f.forEach((q, i) => {
      const tw = Math.floor((W - 12 - (f.length - 1) * 3) / f.length), tx = 6 + i * (tw + 3), ty = 30 + j * 25, on = q === seccion;
      botones.push({ x: tx, y: ty, w: tw, h: 22, fn: () => verSeccion(q), extra: true });
      pin.r(on ? BLANCO : '#5a3a3a', tx, ty, tw, 22).r(on ? ROJO : NEGRO, tx + 1, ty + 1, tw - 2, 20); texto(ctx, TIENDA[q].n, tx + tw / 2, ty + 8, BLANCO, { alinea: 0.5 });
    }));
    chipMonedas(); botonSonido();
  },
  juego() {
    const g = juego;
    ctx.save();
    if (g.temblor > 0 && !quieto) ctx.translate(Math.round((Math.random() - 0.5) * 6), Math.round((Math.random() - 0.5) * 6));
    pintarMundo(g);
    ctx.restore();
    // Arriba solo lo justo: vidas, monedas y cuánto queda
    const t = String(g.cogidas), av = Math.min(1, g.pos / nv.largo), bw = Math.min(W - 124, 150), bx = Math.round((W - bw) / 2);
    for (let i = 0; i < VIDAS; i++) ctx.drawImage(i < g.vidas ? SPRITES.corazon : SPRITES.corazonVacio, 6 + i * 11, 7);
    ctx.drawImage(SPRITES.moneda[0], 3, 18); texto(ctx, t, 22, 24, BLANCO, { sombra: NEGRO });
    pin.r(NEGRO, bx - 1, 9, bw + 2, 5).r('#5a4a4a', bx, 10, bw, 3).r(ROJO, bx, 10, bw * av, 3).r(BLANCO, bx - 1 + bw * av, 8, 3, 7);
    // Depósito: verde, naranja y rojo parpadeando
    const gas = g.gasolina, bajo = gas < 0.28, cg = bajo ? (Math.floor(tiempo * 6) % 2 ? '#ff3a30' : BLANCO) : gas < 0.55 ? '#ffa21f' : '#6fdc6a';
    ctx.drawImage(SPRITES.gasolina, 0, 0, 24, 28, bx - 14, 16, 12, 14);
    pin.r(NEGRO, bx - 1, 19, bw + 2, 8).r('#5a4a4a', bx, 20, bw, 6).r(cg, bx, 20, bw * gas, 6);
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
    if (g.fin === 'averia') titulo(g.seco ? '¡SIN GASOLINA!' : '¡AVERÍA!', yc, g.seco ? 2 : 3);
    if (g.aviso) { const w = anchoTexto(g.aviso.txt) + 14; pin.r(NEGRO, (W - w) / 2, 36, w, 17); centrado(g.aviso.txt, 41, g.aviso.c); }
    if (pausado) {
      oscurecer(); titulo('PAUSA', H / 2 - 62, 4);
      boton('SEGUIR', W / 2 - 57, H / 2 - 16, 114, () => pausar(false));
      boton('EMPEZAR DE NUEVO', W / 2 - 57, H / 2 + 14, 114, () => ir('juego', empezar), true);
      botonSonido();
    }
  },
  fin() {
    const g = juego, ok = g.fin === 'superado', w = Math.min(W - 16, 220), x = (W - w) / 2;
    pintarMundo(demo); oscurecer();
    titulo(ok ? '¡SUPERADO!' : 'SE ACABÓ', 20, 3);
    const sube = n => Math.min(n, Math.floor((tiempo - desde) * 90));
    const t = ok ? (g.golpes ? 'HAS LLEGADO CON ' + g.golpes + (g.golpes > 1 ? ' GOLPES.' : ' GOLPE.') : 'HAS LLEGADO SIN UN SOLO GOLPE.')
      : (g.seco ? 'TE QUEDAS SIN GASOLINA EN EL ' : 'LA MOTO DICE BASTA EN EL ') + Math.floor(g.pos / nv.largo * 100) + '% DEL CAMINO. LAS MONEDAS TE LAS QUEDAS.';
    const l = partir(t, w - 20), filas = [['RECOGIDAS', g.cogidas], ...(ok ? [['PREMIO POR LLEGAR', g.premio]] : []), ...(Ranking.estado === 'linea' && Ranking.lista.some(q => q.yo) ? [['PUESTO EN EL RANKING', Ranking.lista.find(q => q.yo).puesto]] : []), ['EN TU CARTERA', cartera.monedas]];
    panel(x, 54, w, 20 + l.length * 12 + filas.length * 15);
    l.forEach((f, i) => texto(ctx, f, x + 10, 63 + i * 12, BLANCO));
    filas.forEach(([n, v], i) => {
      const y = 70 + l.length * 12 + i * 15, ultima = i === filas.length - 1;
      texto(ctx, n, x + 10, y, ultima ? ORO : ROSA); texto(ctx, ultima ? v : sube(v), x + w - 10, y, ultima ? ORO : BLANCO, { alinea: 1 });
    });
    boton(ok ? 'JUGAR OTRA VEZ' : 'REINTENTAR', W / 2 - 62, H - 62, 124, () => ir('juego', empezar));
    boton('TIENDA', W / 2 - 62, H - 32, 59, () => ir('tienda', () => { verSeccion('casco'); Sonido.musica(nv.musica); }), true);
    boton('PORTADA', W / 2 + 3, H - 32, 59, () => ir('portada', () => Sonido.musica(nv.musica)), true);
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
  comprobando = false;
  if (r === 'ok') { Sonido.toca('vida'); ir('portada'); }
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
  if (pantalla === 'nombre' && Ranking.nombre && !comprobando) ir('portada');
  else if (pantalla === 'portada' && !Ranking.nombre) { avisoNombre = 'ELIGE OTRO NOMBRE'; ir('nombre'); }
});

/* ---------- Mandos: teclado, ratón y dedo ---------- */
let tactil = matchMedia('(pointer: coarse)').matches, dedo = null;
const bajo = e => { const x = e.clientX * DPR / ESC, y = e.clientY * DPR / ESC; return [...botones].reverse().find(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); };
function pulsar(b) {
  if (trasCortina) return;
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
    if (pantalla === 'tienda') {
      const s = Object.keys(TIENDA), i = s.indexOf(seccion);
      if (izq || der) { pasarCosa(der ? 1 : -1); Sonido.toca('boton'); return; }
      if (k === 'arrowup' || k === 'arrowdown') { verSeccion(s[(i + (k === 'arrowdown' ? 1 : s.length - 1)) % s.length]); Sonido.toca('boton'); return; }
      if (k === 'escape') { pulsar(l[1]); return; }
      foco = 0;
    }
    if (izq || k === 'arrowup') foco = (foco + n - 1) % n;
    else if (der || k === 'arrowdown') foco = (foco + 1) % n;
    else if (k === 'enter' || k === ' ') pulsar(l[foco]);
  }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(true); });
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
  if (pantalla === 'juego') { if (!pausado) actualizar(dt); return; }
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
  pintar();
  requestAnimationFrame(cuadro);
}
ajustar();
requestAnimationFrame(t => { ultimo = t; cuadro(t); });
