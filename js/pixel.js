/* Herramientas de dibujo pixelado y letra propia (5x7), sin suavizado. */

function nuevoLienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

/* Números "al azar" que siempre salen igual con la misma semilla. */
function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ruido(n) {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
}

/* Pincel: rectángulos, óvalos y polígonos con bordes de píxel limpios. */
class Pincel {
  constructor(ctx) { this.c = ctx; this.f = 1; } // f: partes en que se divide cada punto (1 = puntos enteros)
  r(color, x, y, w, h) {
    this.c.fillStyle = color;
    const f = this.f;
    if (f > 1) { this.c.fillRect(Math.round(x * f) / f, Math.round(y * f) / f, Math.round(w * f) / f, Math.round(h * f) / f); return this; }
    this.c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    return this;
  }
  o(color, cx, cy, rx, ry) {
    this.c.fillStyle = color;
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++) {
      const k = 1 - ((y - cy) / ry) ** 2;
      if (k < 0) continue;
      const d = rx * Math.sqrt(k);
      const a = Math.round(cx - d), b = Math.round(cx + d);
      this.c.fillRect(a, y, Math.max(1, b - a), 1);
    }
    return this;
  }
  p(color, pts) {
    this.c.fillStyle = color;
    const ys = pts.map(q => q[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) {
      const xs = [], m = y + 0.5;
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= m) !== (y2 <= m)) xs.push(x1 + (m - y1) / (y2 - y1) * (x2 - x1));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const a = Math.round(xs[i]);
        this.c.fillRect(a, y, Math.max(1, Math.round(xs[i + 1]) - a), 1);
      }
    }
    return this;
  }
  l(color, x1, y1, x2, y2, g = 1) {
    const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
    this.c.fillStyle = color;
    for (let i = 0; i <= n; i++) {
      this.c.fillRect(Math.round(x1 + (x2 - x1) * i / n), Math.round(y1 + (y2 - y1) * i / n), g, g);
    }
    return this;
  }
}

/* Crea un sprite y le pone contorno oscuro para que se lea sobre cualquier fondo. */
function sprite(w, h, dibuja, contorno = '#17100f') {
  const c = nuevoLienzo(w + 2, h + 2), x = c.getContext('2d', { willReadFrequently: true });
  x.translate(1, 1);
  dibuja(new Pincel(x));
  if (contorno) {
    const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H).data;
    const lleno = (i, j) => i >= 0 && j >= 0 && i < W && j < H && d[(j * W + i) * 4 + 3] > 0;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = contorno;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (!lleno(i, j) && (lleno(i - 1, j) || lleno(i + 1, j) || lleno(i, j - 1) || lleno(i, j + 1))) x.fillRect(i, j, 1, 1);
    }
  }
  return c;
}

/* ---------- Letra 5x7: cada letra son 7 filas en hexadecimal ---------- */
const LETRA = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F',
  F: '1F10101E101010', G: '0E11101711110F', H: '1111111F111111', I: '0E04040404040E', J: '0702020202120C',
  K: '11121418141211', L: '1010101010101F', M: '111B1515111111', N: '11191513111111', O: '0E11111111110E',
  P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404',
  U: '1111111111110E', V: '11111111110A04', W: '1111111515150A', X: '11110A040A1111', Y: '1111110A040404',
  Z: '1F01020408101F', 0: '0E11131519110E', 1: '040C040404040E', 2: '0E11010204081F', 3: '1F02040201110E',
  4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204080808', 8: '0E11110E11110E',
  9: '0E11110F01020C', '.': '00000000000C0C', ',': '000000000C0408', ':': '000C0C000C0C00', '!': '04040404040004',
  '?': '0E110102040004', '¿': '0400040810110E', '¡': '04000404040404', '-': '0000001F000000', '+': '0004041F040400',
  '/': '01010204081010', '@': '0E11171517100E', "'": '0C040800000000', '"': '0A0A0A00000000', '%': '18190204081303',
  '(': '02040808080402', ')': '08040202020408', '>': '08040201020408', '<': '02040810080402', '·': '00000004000000'
};
const ACENTO = { Á: 'A', É: 'E', Í: 'I', Ó: 'O', Ú: 'U', Ü: 'U', Ñ: 'N' };
const cacheTexto = new Map();

function anchoTexto(t, k = 1) { return (String(t).length * 6 - 1) * k; }

function lienzoTexto(t, color) {
  const clave = color + t;
  let c = cacheTexto.get(clave);
  if (c) return c;
  if (cacheTexto.size > 400) cacheTexto.clear();
  c = nuevoLienzo(Math.max(1, t.length * 6), 10);
  const x = c.getContext('2d');
  x.fillStyle = color;
  [...t].forEach((l, n) => {
    const base = ACENTO[l] || l, filas = LETRA[base], ox = n * 6;
    if (!filas) return;
    for (let f = 0; f < 7; f++) {
      const v = parseInt(filas.substr(f * 2, 2), 16);
      for (let b = 0; b < 5; b++) if (v & (16 >> b)) x.fillRect(ox + b, f + 3, 1, 1);
    }
    if (l === 'Ñ') { x.fillRect(ox + 1, 0, 2, 1); x.fillRect(ox + 3, 1, 1, 1); x.fillRect(ox, 1, 1, 1); x.fillRect(ox + 4, 0, 1, 1); }
    else if (l === 'Ü') { x.fillRect(ox + 1, 1, 1, 1); x.fillRect(ox + 3, 1, 1, 1); }
    else if (base !== l) { x.fillRect(ox + 3, 0, 1, 1); x.fillRect(ox + 2, 1, 1, 1); }
  });
  cacheTexto.set(clave, c);
  return c;
}

/* alinea: 0 izquierda, 0.5 centro, 1 derecha. y = parte alta de la mayúscula. */
function texto(ctx, t, x, y, color = '#fff', o = {}) {
  t = String(t).toUpperCase();
  const k = o.k || 1, px = Math.round(x - anchoTexto(t, k) * (o.alinea || 0)), py = Math.round(y - 3 * k);
  if (o.sombra) {
    const s = lienzoTexto(t, o.sombra);
    ctx.drawImage(s, px + k, py + k, s.width * k, 10 * k);
  }
  const c = lienzoTexto(t, color);
  ctx.drawImage(c, px, py, c.width * k, 10 * k);
}

function partir(t, ancho) {
  const max = Math.max(8, Math.floor(ancho / 6)), out = [];
  let l = '';
  for (const p of t.split(' ')) {
    if (l && (l + ' ' + p).length > max) { out.push(l); l = p; } else l = l ? l + ' ' + p : p;
  }
  if (l) out.push(l);
  return out;
}
