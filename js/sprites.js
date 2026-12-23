/* Catálogo de dibujos. Cada uno se puede usar por su nombre en cualquier nivel.
   Los obstáculos miden unos 40 px de ancho como mucho (un carril son ~56). */

const SPRITES = {};

/* ---------- Villa y la TRK, vistos desde atrás ---------- */
/* Cada color es [base, luz, sombra]. maleta puede ser null (sin maleta). escape: serie, deportivo, custom, dostiempos o electrico */
const dibujarMoto = ({ casco: [CA, CAL, CAS], moto: [MO, MOL, MOS], maleta, escape, carenado }) => sprite(46, 74, p => {
  const N = '#22222a', N2 = '#33333e', N3 = '#4a4a57', B = '#f4f2ec';
  // rueda trasera lisa y guardabarros
  p.r('#141418', 18, 54, 10, 19).r('#141418', 19, 73, 8, 1).r('#2c2c33', 20, 58, 3, 14).r('#3c3c45', 21, 60, 1, 10);
  // escapes
  if (escape === 'serie') p.r('#8f8f99', 29, 55, 6, 11).r('#d6d6dc', 30, 55, 2, 10).r('#2a2a30', 30, 64, 4, 2);
  if (escape === 'deportivo') p.p('#2a2a30', [[28, 52], [36, 50], [38, 63], [30, 65]]).p('#55555f', [[29, 53], [31, 52], [33, 63], [31, 64]]).r('#2b8fe0', 30, 62, 8, 2).r('#d6d6dc', 30, 64, 8, 2).r('#101014', 32, 64, 4, 2);
  if (escape === 'custom') for (const x of [10, 30]) p.r('#8f8f99', x, 56, 6, 12).r('#ffffff', x + 1, 56, 2, 12).r('#5a5a66', x + 5, 56, 1, 12).r('#101014', x + 1, 66, 4, 2);
  if (escape === 'dostiempos') p.p('#d9941a', [[29, 50], [35, 50], [36, 60], [33, 65], [30, 60]]).p('#ffd97a', [[30, 51], [32, 51], [32, 60], [31, 60]]).r('#8f8f99', 32, 64, 3, 5).r('#101014', 32, 68, 3, 1);
  if (escape === 'electrico') p.r(N2, 13, 55, 4, 10).r(N2, 29, 55, 4, 10).r('#5ff0ff', 14, 57, 1, 7).r('#5ff0ff', 31, 57, 1, 7);
  // los de la caja de herramientas
  if (escape === 'lata') p.r('#c4ccd8', 28, 52, 10, 14).r('#d8322c', 28, 54, 10, 9).r('#f4f2ec', 28, 57, 10, 3).r('#ff7a6b', 29, 54, 1, 9).r('#8f98a6', 28, 65, 10, 1).r('#101014', 30, 66, 6, 1);
  if (escape === 'tuberia') p.r('#c0703a', 30, 50, 5, 9).r('#c0703a', 30, 58, 10, 5).r('#f0b080', 31, 50, 1, 9).r('#f0b080', 34, 59, 6, 1).r('#7a3e18', 29, 54, 7, 2).r('#7a3e18', 39, 57, 2, 7).r('#101014', 41, 58, 1, 5);
  if (escape === 'cinta') p.r('#8f8f99', 29, 52, 7, 15).r('#d6d6dc', 30, 52, 2, 15).r('#d9c86a', 28, 54, 9, 3).r('#d9c86a', 28, 60, 9, 2).r('#a8953a', 28, 56, 9, 1).l('#d9c86a', 37, 61, 40, 65).r('#101014', 30, 66, 5, 1);
  if (escape === 'trompeta') p.r('#f0b429', 30, 48, 4, 13).r('#fff0a0', 31, 48, 1, 13).p('#f0b429', [[30, 58], [34, 58], [40, 69], [25, 69]]).l('#fff0a0', 30, 60, 27, 67).r('#a86a0c', 25, 67, 15, 2).r('#fff0a0', 35, 50, 3, 2).r('#fff0a0', 35, 54, 3, 2);
  if (escape === 'tractor') p.r('#8a3a1a', 30, 34, 5, 32).r('#c9703a', 31, 34, 1, 32).r('#5a2410', 29, 48, 7, 3).r('#5a2410', 29, 32, 7, 4).r('#101014', 31, 32, 3, 2);
  if (escape === 'cohete') p.p('#e4e9f0', [[28, 50], [38, 50], [39, 62], [27, 62]]).r('#ffffff', 30, 50, 2, 12).r('#d8231f', 28, 53, 10, 3).p('#d8231f', [[36, 54], [43, 63], [37, 63]]).p('#5d6573', [[29, 62], [37, 62], [39, 68], [27, 68]]).r('#5ff0ff', 30, 66, 6, 2);
  if (escape === 'dragon') p.p('#2a5a34', [[28, 50], [37, 48], [40, 60], [38, 67], [28, 66]]).p('#5aa860', [[30, 51], [34, 50], [35, 58], [30, 60]]).p('#f4f0e6', [[37, 49], [44, 43], [40, 54]]).r('#ffd23f', 36, 56, 3, 3).r('#101014', 37, 56, 1, 3).r('#101014', 29, 63, 8, 4).p('#f4f0e6', [[29, 63], [32, 63], [30, 66]]).p('#f4f0e6', [[34, 63], [37, 63], [36, 66]]);
  if (escape === 'estela') { p.r('#f4f2ec', 28, 50, 10, 17); ['#ff3a4a', '#ff9a1f', '#ffe14a', '#4ade5a', '#3aa0ff', '#b05aff'].forEach((c, i) => p.r(c, 28, 51 + i * 2, 10, 2)); p.r('#ffffff', 30, 50, 1, 14).r('#101014', 30, 65, 6, 2); }
  // piernas y botas
  p.p(N, [[9, 40], [17, 38], [17, 58], [11, 60], [7, 54]]).p(N, [[37, 40], [29, 38], [29, 56], [35, 58], [39, 52]]);
  p.r(N2, 9, 44, 3, 9).r(N2, 35, 44, 3, 9).r('#141418', 8, 58, 7, 5).r('#141418', 34, 57, 6, 5);
  // las motos de la caja llevan además carenado pintado a los lados
  if (carenado) p.p(MO, [[4, 40], [13, 43], [15, 60], [8, 56]]).p(MO, [[42, 40], [33, 43], [31, 60], [38, 56]]).l(MOL, 5, 41, 12, 44).l(MOL, 41, 41, 34, 44).p(MOS, [[8, 53], [14, 56], [15, 60], [8, 56]]).p(MOS, [[38, 53], [32, 56], [31, 60], [38, 56]]);
  // manillar, cubremanos y retrovisores del color de la moto
  p.l('#141418', 5, 32, 4, 25).l('#141418', 40, 32, 41, 25);
  p.r(MO, 0, 31, 8, 6).r(MOL, 0, 31, 8, 2).r(MOS, 0, 36, 8, 1).r(MO, 38, 31, 8, 6).r(MOL, 38, 31, 8, 2).r(MOS, 38, 36, 8, 1);
  p.r(MO, 0, 19, 8, 7).r('#6f86a6', 1, 21, 6, 4).r(MO, 38, 19, 8, 7).r('#6f86a6', 39, 21, 6, 4);
  // brazos
  p.p(N, [[12, 20], [17, 24], [10, 37], [5, 36], [5, 31]]).p(N, [[34, 20], [29, 24], [36, 37], [41, 36], [41, 31]]);
  p.l(B, 9, 25, 7, 31, 2).l(B, 36, 25, 38, 31, 2);
  // espalda con las franjas blancas de la chaqueta
  p.p(N, [[15, 17], [31, 17], [35, 23], [32, 46], [14, 46], [11, 23]]);
  p.r(N2, 17, 19, 12, 14).l(B, 14, 20, 16, 30, 1).l(B, 31, 20, 29, 30, 1);
  // casco liso
  p.r('#141418', 18, 14, 10, 4).o(CA, 23, 8, 8.4, 8.6).o(CAS, 26, 10, 5, 6).o(CA, 22, 7, 6.6, 7);
  p.r(CAL, 18, 3, 4, 2).r('#26262c', 19, 9, 8, 1).r('#26262c', 17, 14, 12, 2);
  if (maleta) {
    const [PL, LUZ, PL2] = maleta;
    p.r(PL, 11, 33, 24, 16).r(LUZ, 12, 36, 22, 2).r(PL2, 11, 45, 24, 4).r(N, 10, 31, 26, 4).r(N3, 12, 32, 22, 1);
    p.r(N, 14, 36, 3, 3).r(N, 29, 36, 3, 3).r(PL2, 22, 38, 2, 7);
  } else p.r('#141418', 14, 42, 18, 6).r(N3, 15, 42, 16, 1);
  // colín pintado, luces y matrícula
  p.p(MO, [[11, 48], [35, 48], [33, 57], [13, 57]]).r(MOL, 12, 48, 22, 1).p(MOS, [[14, 55], [32, 55], [31, 57], [15, 57]]);
  p.r(N, 16, 50, 14, 4).r('#ff2a26', 17, 50, 12, 3).r('#ff9a8a', 20, 50, 5, 1).r('#ffa21f', 12, 50, 3, 2).r('#ffa21f', 31, 50, 3, 2);
  p.r('#f4f2ec', 18, 57, 10, 4).r('#2b57c4', 18, 57, 2, 4);
});

/* ---------- Monedas ---------- */
SPRITES.moneda = [16, 11, 4, 11].map(w => sprite(16, 16, p => {
  const c = 8;
  p.o('#e08a12', c, 8, w / 2, 7.6).o('#ffd23f', c, 8, Math.max(1, w / 2 - 1.5), 6);
  if (w === 16) p.l('#b5640a', 5, 5, 7, 10, 1).l('#b5640a', 10, 5, 8, 10, 1).r('#fff3b0', 4, 3, 2, 2);
  else if (w === 11) p.r('#b5640a', 7, 5, 2, 6).r('#fff3b0', 5, 4, 1, 3);
}, '#4a2205'));
SPRITES.corazon = sprite(9, 8, p => {
  p.r('#ce211e', 0, 1, 9, 3).r('#ce211e', 1, 0, 3, 1).r('#ce211e', 5, 0, 3, 1).r('#ce211e', 1, 4, 7, 1).r('#ce211e', 2, 5, 5, 1).r('#ce211e', 3, 6, 3, 1).r('#ce211e', 4, 7, 1, 1).r('#ffb9b0', 1, 1, 2, 2);
});
SPRITES.vida = sprite(26, 24, p => {
  p.o('#ce211e', 7.5, 8, 7.5, 7.5).o('#ce211e', 18.5, 8, 7.5, 7.5).p('#ce211e', [[0.5, 10], [25.5, 10], [13, 24]]);
  p.o('#f0504a', 7.5, 7, 5.5, 5).o('#f0504a', 18, 7, 5, 4.5).p('#f0504a', [[3, 9], [22, 9], [12, 19]]).o('#ffd9d4', 6, 5, 2.5, 2);
});
SPRITES.corazonVacio = sprite(9, 8, p => {
  p.r('#4a3030', 0, 1, 9, 3).r('#4a3030', 1, 0, 3, 1).r('#4a3030', 5, 0, 3, 1).r('#4a3030', 1, 4, 7, 1).r('#4a3030', 2, 5, 5, 1).r('#4a3030', 3, 6, 3, 1).r('#4a3030', 4, 7, 1, 1);
});

/* ---------- Obstáculos ---------- */
SPRITES.roca = sprite(42, 36, p => {
  p.p('#8c8578', [[5, 36], [0, 24], [6, 9], [18, 0], [31, 4], [41, 18], [39, 36]]);
  p.p('#b8b1a1', [[6, 10], [18, 1], [29, 5], [21, 15], [9, 19]]).p('#625c52', [[39, 36], [41, 19], [30, 21], [25, 36]]);
  p.l('#4c473f', 21, 15, 25, 25).l('#4c473f', 25, 25, 20, 33).r('#6d9a3f', 8, 31, 9, 5).r('#8dbb50', 9, 31, 4, 2).r('#6d9a3f', 24, 3, 7, 3);
});
SPRITES.cono = sprite(28, 34, p => {
  p.r('#b8420c', 1, 29, 26, 5).r('#ff6a1f', 1, 29, 26, 2).p('#ff6a1f', [[12, 0], [16, 0], [24, 30], [4, 30]]).p('#d9500f', [[15, 0], [16, 0], [24, 30], [17, 30]]);
  p.p('#fff', [[10, 9], [18, 9], [20, 16], [8, 16]]).p('#fff', [[7, 21], [21, 21], [22, 25], [6, 25]]);
});
SPRITES.vaca = sprite(42, 46, p => {
  const B = '#f4f0e6', N = '#2b221f', C = '#e3d3ad';
  p.r(B, 10, 30, 7, 16).r(B, 26, 30, 7, 16).r(N, 10, 43, 7, 3).r(N, 26, 43, 7, 3);
  p.o(B, 21.5, 24, 17, 13).o(N, 32, 20, 7, 8).o(N, 9, 29, 4, 5).o('#f0a6a0', 21, 37, 5, 3);
  p.p(C, [[13, 9], [8, 6], [8, 0], [11, 4], [16, 6]]).p(C, [[29, 9], [34, 6], [34, 0], [31, 4], [26, 6]]);
  p.o(N, 6, 13, 5, 3).o(N, 36, 13, 5, 3);
  p.p(B, [[12, 7], [30, 7], [30, 21], [27, 32], [16, 32], [13, 21]]).p(N, [[12, 7], [19, 7], [18, 20], [13, 21]]);
  p.r('#fff', 14, 14, 4, 4).r('#17100f', 15, 15, 3, 3).r('#17100f', 25, 15, 3, 3);
  p.o('#f0a6a0', 21.5, 28, 7, 5).r('#8a4a46', 17, 27, 2, 2).r('#8a4a46', 24, 27, 2, 2).r('#ffd23f', 19, 34, 5, 5).r('#b5740f', 21, 37, 1, 2);
});

/* ---------- Tráfico ----------
   Colores cálidos y faros = viene hacia ti. Colores fríos y pilotos rojos = va en tu sentido.
   #fffbe0 (faros), #ff3a30 (pilotos) y #ffe9a8 (farola) no se oscurecen de noche. */
const FARO = '#fffbe0', PILOTO = '#ff3a30';
const COLOR = { rojo: ['#d8322c', '#ff7a6b', '#8f1613'], naranja: ['#f08a1d', '#ffc06a', '#a85509'], azul: ['#2f6fc9', '#7db4f5', '#1c4584'], verde: ['#2f8f86', '#73cdc0', '#1b5a55'], blanco: ['#e4e9f0', '#ffffff', '#a4afbe'] };
function coche([B, L, S], frente) {
  return sprite(42, 36, p => {
    p.r('#141418', 3, 27, 8, 9).r('#141418', 31, 27, 8, 9);
    p.p(B, [[7, 13], [11, 1], [31, 1], [35, 13]]).r(L, 12, 1, 18, 1);
    p.p('#26364a', [[10, 12], [13, 3], [29, 3], [32, 12]]).p('#5f7f9e', [[12, 11], [14, 4], [20, 4], [17, 11]]);
    p.r(B, 1, 13, 40, 16).r(L, 2, 13, 38, 2).r(S, 1, 25, 40, 4).r(S, 0, 9, 4, 4).r(S, 38, 9, 4, 4);
    if (frente) p.r('#1c1c24', 14, 19, 14, 5).r('#4a4a57', 15, 21, 12, 1).r(FARO, 3, 17, 8, 6).r(FARO, 31, 17, 8, 6).r('#f4f2ec', 16, 26, 10, 3);
    else p.r(PILOTO, 2, 17, 8, 5).r(PILOTO, 32, 17, 8, 5).r(S, 12, 17, 18, 1).r('#f4f2ec', 15, 20, 12, 4).r('#2b57c4', 15, 20, 2, 4);
  });
}
function furgoneta([B, L, S], frente) {
  return sprite(42, 48, p => {
    p.r('#141418', 3, 39, 8, 9).r('#141418', 31, 39, 8, 9).r(B, 2, 2, 38, 39).r(L, 3, 1, 36, 2).r(S, 2, 36, 38, 5);
    if (frente) p.r('#26364a', 5, 8, 32, 14).p('#5f7f9e', [[7, 21], [11, 9], [19, 9], [14, 21]]).r('#1c1c24', 13, 29, 16, 4).r(FARO, 4, 27, 7, 6).r(FARO, 31, 27, 7, 6).r('#f4f2ec', 16, 37, 10, 3);
    else p.r('#26364a', 5, 7, 14, 11).r('#26364a', 23, 7, 14, 11).r(S, 20, 4, 2, 32).r(PILOTO, 3, 24, 4, 9).r(PILOTO, 35, 24, 4, 9).r('#f4f2ec', 16, 34, 10, 3);
  });
}
function camion([B, L, S], frente) {
  return sprite(46, 66, p => {
    p.r('#141418', 3, 56, 10, 10).r('#141418', 33, 56, 10, 10);
    if (frente) {
      p.r('#c9ced8', 2, 0, 42, 20).r(B, 1, 14, 44, 44).r(L, 2, 14, 42, 2).r(S, 1, 51, 44, 7);
      p.r('#26364a', 5, 20, 36, 15).p('#5f7f9e', [[8, 34], [13, 21], [22, 21], [16, 34]]).r('#1c1c24', 13, 39, 20, 9).r('#4a4a57', 14, 41, 18, 1).r('#4a4a57', 14, 44, 18, 1).r(FARO, 4, 43, 8, 6).r(FARO, 34, 43, 8, 6);
    } else {
      p.r('#eceff4', 1, 0, 44, 54).r('#ffffff', 1, 0, 44, 2).r('#aab2c0', 1, 50, 44, 4).r('#aab2c0', 22, 3, 2, 46).r(B, 1, 14, 44, 14).r('#7a8392', 18, 22, 2, 20).r('#7a8392', 26, 22, 2, 20);
      p.r('#26262c', 2, 54, 42, 6).r(PILOTO, 4, 55, 8, 4).r(PILOTO, 34, 55, 8, 4).r('#f4f2ec', 18, 55, 10, 4);
    }
  });
}
const TRAFICO = {
  frente: [coche(COLOR.rojo, 1), coche(COLOR.naranja, 1), furgoneta(COLOR.naranja, 1)],
  igual: [coche(COLOR.azul), coche(COLOR.verde), coche(COLOR.blanco), furgoneta(COLOR.blanco)],
  camionFrente: [camion(COLOR.rojo, 1)], camionIgual: [camion(COLOR.azul)]
};

/* Obra: tapa dos carriles. Las señales avisan antes de llegar */
/* Cosas paradas que ocupan un solo carril */
SPRITES.valla = sprite(46, 36, p => {
  p.r('#8b8c9b', 7, 8, 4, 27).r('#8b8c9b', 35, 8, 4, 27).r('#5c5c6b', 10, 8, 1, 27).r('#5c5c6b', 38, 8, 1, 27).r('#5c5c6b', 3, 33, 12, 3).r('#5c5c6b', 31, 33, 12, 3);
  for (const y of [9, 21]) { p.r('#f4f2ec', 0, y, 46, 8); for (let x = 0; x < 46; x += 12) p.p('#d8231f', [[x, y], [x + 6, y], [x + 2, y + 8], [x - 4, y + 8]]); p.r('rgba(0,0,0,.2)', 0, y + 7, 46, 1); }
  p.o('#ffb52e', 9, 5, 4, 4).o('#ffb52e', 37, 5, 4, 4).r('#fff3b0', 7, 3, 2, 2).r('#fff3b0', 35, 3, 2, 2);
});
SPRITES.conos = sprite(46, 28, p => {
  for (const [x, y] of [[23, 0], [10, 4], [36, 4]]) p.p('#f0641e', [[x - 1, y], [x + 1, y], [x + 7, y + 20], [x - 7, y + 20]]).p('#ff8a45', [[x - 1, y], [x, y], [x - 2, y + 20], [x - 7, y + 20]]).p('#f4f2ec', [[x - 3, y + 7], [x + 3, y + 7], [x + 5, y + 13], [x - 5, y + 13]]).r('#b8430c', x - 9, y + 20, 18, 3);
});
SPRITES.paja = sprite(44, 34, p => {
  p.r('#d9a93a', 1, 6, 42, 27).r('#f0cb62', 1, 6, 42, 6).r('#b07f22', 1, 28, 42, 5);
  for (let i = 0; i < 34; i++) p.r(i % 2 ? '#f0cb62' : '#b98a2a', 2 + ruido(i) * 36, 13 + ruido(i + 40) * 15, 4, 1);
  p.r('#8a4b22', 11, 6, 2, 27).r('#8a4b22', 31, 6, 2, 27);
  for (const x of [4, 17, 24, 38]) p.r('#f0cb62', x, 3, 1, 4).r('#d9a93a', x + 2, 4, 1, 3);
});
SPRITES.tronco = sprite(48, 26, p => {
  p.r('#6b4426', 6, 6, 36, 18).r('#8a5a33', 6, 6, 36, 6).r('#4a2d17', 6, 20, 36, 4);
  for (let i = 0; i < 9; i++) p.r('#4a2d17', 9 + ruido(i + 7) * 26, 9 + i % 5 * 3, 5, 1);
  p.o('#6b4426', 6, 15, 5, 9).o('#d9b27a', 42, 15, 5, 9).o('#b98850', 42, 15, 3, 6).o('#e8cb98', 42, 15, 1.5, 3).r('#6b4426', 20, 1, 4, 7).o('#4c8a55', 20, 2, 5, 3);
});
SPRITES.obra = sprite(96, 40, p => {
  for (const x of [8, 46, 84]) p.r('#55585f', x, 8, 4, 32);
  for (const y of [8, 23]) {
    p.r('#f4f2ec', 0, y, 96, 11);
    for (let i = 0; i < 8; i++) p.p('#ce211e', [[i * 13 - 3, y + 11], [i * 13 + 4, y + 11], [i * 13 + 10, y], [i * 13 + 3, y]]);
  }
  for (const x of [10, 86]) p.o('#ffa21f', x, 4, 4.5, 4.5).o(FARO, x, 4, 2, 2);
});
const senal = dibujo => sprite(40, 72, p => {
  p.r('#8b8b95', 18, 34, 4, 38).p('#ce211e', [[20, 0], [40, 36], [0, 36]]).p('#ffd23f', [[20, 8], [33, 32], [7, 32]]);
  dibujo(p);
});
SPRITES.senalObra = senal(p => p.r('#17100f', 18, 16, 4, 9).r('#17100f', 18, 27, 4, 3));
SPRITES.senalAnimal = senal(p => p.o('#17100f', 19, 24, 6, 2.6).r('#17100f', 14, 25, 2, 6).r('#17100f', 22, 25, 2, 6).l('#17100f', 24, 22, 26, 17, 2).l('#17100f', 26, 17, 24, 14).l('#17100f', 27, 17, 29, 14));
/* Farola: solo sale de noche. El brazo mira a la carretera */
SPRITES.farola = [1, -1].map(d => sprite(44, 150, p => {
  const x = v => d > 0 ? v : 43 - v;
  p.r('#4a5160', d > 0 ? 4 : 36, 12, 4, 138).r('#737c8e', d > 0 ? 4 : 36, 12, 1, 138).r('#3a404d', d > 0 ? 2 : 34, 140, 8, 10);
  p.l('#4a5160', x(5), 12, x(14), 5, 3).l('#4a5160', x(14), 5, x(32), 5, 3).r('#3a404d', d > 0 ? 27 : 1, 3, 16, 5).r('#ffe9a8', d > 0 ? 28 : 2, 8, 14, 3);
}));
SPRITES.ciervo = [0, 1].map(f => sprite(38, 54, p => {
  const M = '#a5672f', O = '#7a4520', C = '#ead2a8';
  p.r(O, 11, 38, 5, f ? 12 : 16).r(O, 23, 38, 5, f ? 16 : 12).r('#17100f', 11, f ? 48 : 52, 5, 2).r('#17100f', 23, f ? 52 : 48, 5, 2);
  p.o(M, 19, 33, 11, 11).o(C, 19, 37, 6, 7);
  for (const d of [-1, 1]) p.l(C, 19 + d * 4, 14, 19 + d * 11, 5, 2).l(C, 19 + d * 11, 5, 19 + d * 10, 0, 2).l(C, 19 + d * 9, 8, 19 + d * 16, 4, 2).l(C, 19 + d * 7, 10, 19 + d * 5, 4, 2);
  p.o(O, 7, 18, 5, 2.5).o(O, 31, 18, 5, 2.5).p(M, [[12, 13], [26, 13], [25, 24], [22, 32], [16, 32], [13, 24]]).p(C, [[17, 21], [21, 21], [22, 31], [16, 31]]);
  p.r('#fff', 13, 18, 4, 4).r('#fff', 21, 18, 4, 4).r('#17100f', 14, 19, 3, 3).r('#17100f', 21, 19, 3, 3).r('#17100f', 17, 29, 4, 3);
}));
SPRITES.jabali = [0, 1].map(f => sprite(40, 34, p => {
  const N = '#4a3a34', L = '#6d564c';
  p.r('#2b211d', 8, 24, 6, f ? 7 : 10).r('#2b211d', 26, 24, 6, f ? 10 : 7);
  p.o(N, 20, 17, 18, 12).p('#2b211d', [[8, 8], [11, 1], [14, 6], [18, 0], [21, 5], [25, 0], [27, 6], [31, 2], [32, 8]]).o(L, 20, 19, 12, 9);
  p.p('#2b211d', [[7, 13], [6, 4], [14, 9]]).p('#2b211d', [[33, 13], [34, 4], [26, 9]]);
  p.o('#d99a8c', 20, 24, 6, 4.5).r('#5a2f28', 17, 23, 2, 3).r('#5a2f28', 22, 23, 2, 3).p('#fff', [[12, 27], [15, 27], [11, 19]]).p('#fff', [[28, 27], [25, 27], [29, 19]]);
  p.r('#ffde59', 11, 14, 4, 3).r('#ffde59', 25, 14, 4, 3).r('#ce211e', 13, 14, 2, 3).r('#ce211e', 25, 14, 2, 3);
}));

/* Cabra montesa: cuernos grandes y curvos con anillos, perilla y patas oscuras */
SPRITES.cabra = [0, 1].map(f => sprite(44, 56, p => {
  const M = '#a9835a', L = '#c9a67a', O = '#6e5038', N = '#33251c', K = '#8f8371', KL = '#b9ac95';
  p.r(N, 14, 42, 5, f ? 10 : 14).r(N, 25, 42, 5, f ? 14 : 10).r('#d8c6a4', 14, f ? 46 : 50, 5, 1).r('#d8c6a4', 25, f ? 50 : 46, 5, 1);
  p.o(O, 22, 37, 12, 10.5).o(M, 21, 35, 11, 9.5).o('#e6d5b4', 22, 42, 6, 5).p(N, [[18, 29], [26, 29], [24, 38], [20, 38]]);
  // Cuernos: salen juntos, se abren hacia fuera y vuelven a meterse por arriba
  for (const d of [-1, 1]) {
    const c = [[2, 17], [5, 12], [10, 8], [14, 5], [16, 2], [15, 0]];
    for (let i = 0; i + 1 < c.length; i++) { const g = Math.max(2, 5 - i * 0.7); p.l(K, 22 + d * c[i][0] - g / 2, c[i][1], 22 + d * c[i + 1][0] - g / 2, c[i + 1][1], g).l(KL, 22 + d * c[i][0] - g / 2, c[i][1], 22 + d * c[i + 1][0] - g / 2, c[i + 1][1], 1); }
    for (const [x, y] of [[4, 14], [7, 11], [10, 9], [13, 7]]) p.r('#5d5345', 22 + d * x - 1, y, 2, 2);
    p.o(O, 22 + d * 10, 21, 5, 2.5).o(L, 22 + d * 10, 21, 3, 1.2);
  }
  p.p(M, [[15, 16], [29, 16], [28, 25], [25, 33], [19, 33], [16, 25]]).p(L, [[16, 17], [21, 17], [20, 30], [18, 27]]).p(O, [[20, 16], [24, 16], [23, 26], [21, 26]]);
  p.r('#ffd35a', 16, 21, 4, 3).r('#ffd35a', 24, 21, 4, 3).r('#17100f', 17, 22, 2, 1).r('#17100f', 25, 22, 2, 1);
  p.o('#e6d5b4', 22, 30, 4, 3).r('#17100f', 20, 29, 1, 1).r('#17100f', 23, 29, 1, 1).p(N, [[20, 33], [24, 33], [22, 39]]);
}));
/* Mamá pata y sus patitos, en fila */
SPRITES.patos = [0, 1].map(f => sprite(58, 30, p => {
  p.r('#ff8a1f', 9, 26, 3, f ? 2 : 4).r('#ff8a1f', 16, 26, 3, f ? 4 : 2);
  p.o('#8a6440', 15, 20, 12, 7.5).o('#b08a5c', 17, 19, 8, 5).r('#4a7fd0', 16, 20, 6, 3).r('#ffffff', 16, 23, 6, 1).p('#6b4a30', [[24, 16], [31, 12], [28, 20]]);
  p.r('#8a6440', 5, 9, 6, 9).o('#7a5534', 8, 6, 6, 5.5).r('#b08a5c', 4, 3, 7, 2).r('#ffc23b', 0, 6, 4, 3).r('#ffffff', 5, 4, 3, 3).r('#17100f', 5, 5, 2, 2);
  for (const [x, k] of [[37, f], [51, 1 - f]]) p.r('#ff8a1f', x - 2, 26, 2, 2 + k).r('#ff8a1f', x + 2, 26, 2, 3 - k).o('#ffd84a', x, 22, 6, 4.5).o('#ffe98a', x + 1, 21, 3, 2).o('#ffd84a', x - 3, 15 - k, 4.5, 4.5).r('#ff8a1f', x - 9, 15 - k, 3, 2).r('#17100f', x - 5, 13 - k, 2, 2);
}));
SPRITES.patosDer = SPRITES.patos.map(s => { const c = nuevoLienzo(s.width, s.height), x = c.getContext('2d', { willReadFrequently: true }); x.translate(s.width, 0); x.scale(-1, 1); x.drawImage(s, 0, 0); return c; }); // los que cruzan hacia la derecha

/* Ocupan dos carriles */
SPRITES.arbol = sprite(100, 44, p => {
  p.l('#54331a', 10, 26, 1, 12, 3).l('#54331a', 10, 30, 0, 38, 3).l('#54331a', 12, 24, 9, 9, 3);
  p.r('#7a4d2a', 9, 20, 62, 18).r('#9c683c', 9, 21, 62, 5).r('#54331a', 9, 33, 62, 5).o('#54331a', 9, 29, 4, 9);
  for (let i = 0; i < 9; i++) p.r('#54331a', 16 + i * 6, 25 + ruido(i) * 7, 5, 1);
  p.l('#7a4d2a', 34, 20, 28, 8, 3).o('#4f9b54', 27, 7, 7, 5);
  p.o('#2f6b3e', 76, 26, 23, 17).o('#3f8a4c', 72, 20, 15, 12).o('#2f6b3e', 88, 14, 11, 10).o('#63ad5c', 68, 15, 8, 6).o('#4f9b54', 88, 11, 6, 5);
  for (let i = 0; i < 16; i++) p.r('#245531', 58 + ruido(i) * 36, 16 + ruido(i + 9) * 22, 4, 2);
});
/* ---------- Ayudas ---------- */
SPRITES.iman = sprite(24, 24, p => {
  p.o('#ce211e', 12, 12, 11.5, 11.5).r('#000', 0, 0, 0, 0);
  p.c.clearRect(7, 0, 10, 13); p.c.clearRect(8, 13, 8, 2); p.c.clearRect(0, 0, 24, 1);
  p.r('#ce211e', 1, 6, 6, 8).r('#ce211e', 17, 6, 6, 8).r('#f4f2ec', 1, 1, 6, 6).r('#f4f2ec', 17, 1, 6, 6).r('#f0706a', 2, 8, 2, 8);
});
SPRITES.escudo = sprite(22, 25, p => {
  p.p('#f4f2ec', [[0, 2], [11, 0], [22, 2], [21, 14], [11, 25], [1, 14]]).p('#2b8fe0', [[2, 4], [11, 2], [20, 4], [19, 13], [11, 22], [3, 13]]).p('#7cc4ff', [[2, 4], [11, 2], [11, 22], [3, 13]]);
  p.r('#fff', 10, 6, 3, 11).r('#fff', 6, 9, 11, 3);
});
SPRITES.doble = sprite(26, 24, p => {
  p.o('#e08a12', 13, 12, 12.5, 11.6).o('#ffd23f', 13, 12, 10.6, 9.8);
  texto(p.c, 'X2', 13.5, 9, '#7a3d04', { alinea: 0.5 });
}, '#4a2205');

/* ---------- Decorado de los lados ---------- */
SPRITES.pino = sprite(46, 76, p => {
  p.r('#6b4a30', 20, 44, 6, 32).r('#8a6440', 21, 46, 2, 28);
  p.o('#2f6b3e', 23, 26, 22, 18).o('#3f8a4c', 19, 20, 16, 13).o('#63ad5c', 15, 14, 8, 6).o('#2f6b3e', 23, 8, 12, 8).o('#4f9b54', 20, 6, 7, 4);
  for (let i = 0; i < 14; i++) p.r('#245531', 6 + ruido(i) * 34, 16 + ruido(i + 9) * 24, 4, 2);
});
SPRITES.encina = sprite(64, 58, p => {
  p.p('#5a4634', [[27, 58], [29, 34], [36, 34], [38, 58]]).r('#7a6249', 30, 36, 2, 22).l('#5a4634', 32, 42, 20, 32, 3).l('#5a4634', 33, 42, 45, 32, 3);
  p.o('#3c5228', 32, 24, 31, 16).o('#4d6b34', 28, 20, 27, 15).o('#4d6b34', 47, 22, 14, 10).o('#64853f', 22, 14, 14, 9).o('#64853f', 43, 14, 10, 7).o('#829f52', 18, 10, 7, 4);
  for (let i = 0; i < 24; i++) p.r(i % 3 ? '#2f4220' : '#829f52', 5 + ruido(i) * 52, 9 + ruido(i + 9) * 27, 4, 2);
});
SPRITES.sabina = sprite(36, 70, p => {
  p.r('#6b5138', 15, 54, 6, 16).r('#8a6c4c', 16, 56, 2, 14);
  p.p('#35502f', [[1, 58], [5, 34], [12, 12], [18, 0], [24, 12], [31, 34], [35, 58], [26, 62], [9, 62]]).p('#456a3b', [[5, 56], [8, 34], [14, 13], [18, 3], [21, 20], [20, 44], [14, 59]]).p('#5c8550', [[8, 46], [11, 30], [16, 12], [17, 28], [13, 46]]);
  for (let i = 0; i < 20; i++) { const y = 14 + ruido(i) * 42; p.r(i % 3 ? '#28401f' : '#6d9760', 18 + (ruido(i + 5) - 0.5) * y * 0.5, y, 2, 4); }
});
SPRITES.alamo = sprite(30, 96, p => {
  p.r('#b9ab94', 12, 40, 5, 56).r('#dcd2bd', 13, 42, 2, 54); for (let i = 0; i < 5; i++) p.r('#6f6455', 12, 60 + i * 7, 3, 1);
  p.o('#7d9a35', 15, 40, 13, 34).o('#93b341', 13, 34, 10, 28).o('#adca57', 11, 24, 6, 16).o('#93b341', 17, 12, 7, 11).o('#c5dc74', 13, 11, 3, 7);
  for (let i = 0; i < 26; i++) p.r(i % 3 ? '#66802a' : '#cfe386', 5 + ruido(i) * 19, 8 + ruido(i + 9) * 60, 3, 2);
});
/* Carrizo de la orilla, con sus penachos */
SPRITES.carrizo = sprite(48, 44, p => {
  for (let i = 0; i < 22; i++) { const x = 5 + i * 1.75, y = 8 + ruido(i) * 16, d = (ruido(i + 7) - 0.5) * 9; p.l(i % 3 ? '#7f9a3c' : '#a8b453', x, 44, x + d, y, 2); if (i % 2) p.o('#c9a56a', x + d, y - 2, 1.8, 5).r('#e5cb96', x + d - 1, y - 5, 1, 5); }
}, '#3d4a1c');
SPRITES.piedra = sprite(28, 18, p => {
  p.p('#8c8578', [[2, 18], [0, 10], [8, 1], [20, 0], [28, 10], [26, 18]]).p('#b8b1a1', [[3, 9], [9, 2], [18, 1], [14, 8]]);
});
/* Ciclistas de espaldas: dos dibujos para el pedaleo, un maillot distinto cada uno */
SPRITES.ciclistas = [['#ffd23f', '#e0a800', '#d8231f'], ['#ff5fae', '#c93a83', '#f4f2ec'], ['#2fa7e0', '#1b75a3', '#ffd23f']].map(([M, S, K]) => [0, 1].map(f => sprite(26, 48, p => {
  p.r('#17171d', 11, 30, 4, 18).r('#5c5c6b', 12, 31, 1, 16).r('#ff3a30', 11, 27, 4, 3); // rueda y piloto
  const a = f ? 0 : 4, b = 4 - a;
  p.r('#23232b', 6, 25, 5, 10 - a).r('#e8b48c', 6, 33 - a, 4, 6).r('#f4f2ec', 6, 38 - a, 4, 3).r('#17171d', 5, 41 - a, 5, 3);
  p.r('#23232b', 15, 25, 5, 10 - b).r('#e8b48c', 16, 33 - b, 4, 6).r('#f4f2ec', 16, 38 - b, 4, 3).r('#17171d', 16, 41 - b, 5, 3);
  p.o('#23232b', 13, 25, 8, 5).p(M, [[5, 12], [21, 12], [19, 25], [7, 25]]).r(S, 7, 22, 12, 3).r(S, 12, 13, 2, 9);
  p.l(M, 5, 13, 2, 20, 3).l(M, 20, 13, 23, 20, 3).r('#e8b48c', 1, 20, 3, 4).r('#e8b48c', 22, 20, 3, 4).r('#26262c', 0, 23, 5, 2).r('#26262c', 21, 23, 5, 2);
  p.r('#e8b48c', 10, 8, 6, 4).o(K, 13, 5, 6, 5).r('#26262c', 10, 2, 1, 6).r('#26262c', 13, 1, 1, 7).r('#26262c', 16, 2, 1, 6);
})));
/* Árbol partido: el tocón queda en la hierba y la copa tapa el carril de fuera. [0] cae desde la izquierda, [1] desde la derecha */
SPRITES.arbolCaido = (() => {
  const der = sprite(132, 66, p => {
    // Tocón astillado y raíces, en la hierba
    p.p('#4a2d17', [[108, 66], [112, 56], [128, 56], [132, 66]]).p('#6b4a30', [[112, 64], [112, 32], [115, 37], [117, 26], [120, 35], [123, 28], [125, 38], [128, 33], [128, 64]]).r('#8a6440', 114, 38, 3, 26).r('#4a2d17', 125, 38, 3, 26);
    p.p('#e0bb84', [[112, 40], [113, 33], [115, 37], [117, 27], [120, 36], [123, 29], [125, 39], [128, 34], [128, 41]]);
    // Tronco vencido hasta el asfalto
    p.p('#6b4a30', [[116, 30], [119, 40], [44, 62], [40, 50]]).p('#8a6440', [[116, 30], [117, 34], [42, 55], [40, 50]]).p('#4a2d17', [[118, 37], [119, 40], [44, 62], [43, 58]]);
    p.p('#e0bb84', [[113, 30], [121, 28], [117, 33], [123, 35], [117, 37], [121, 41], [115, 41]]);
    for (const [x, y] of [[98, 40], [84, 45], [70, 50]]) p.r('#4a2d17', x, y, 6, 1);
    p.l('#6b4a30', 88, 40, 82, 26, 2).o('#3f8a4c', 81, 25, 6, 5).o('#63ad5c', 80, 23, 3, 2); // rama
    // Copa
    p.o('#245531', 30, 48, 29, 18).o('#2f6b3e', 28, 44, 27, 19).o('#3f8a4c', 20, 38, 17, 13).o('#3f8a4c', 42, 42, 14, 12).o('#63ad5c', 17, 33, 9, 6).o('#4f9b54', 40, 36, 8, 5);
    for (let i = 0; i < 22; i++) p.r(i % 3 ? '#245531' : '#63ad5c', 5 + ruido(i) * 46, 30 + ruido(i + 9) * 28, 4, 2);
    for (const [x, y] of [[60, 63], [70, 62], [3, 63]]) p.r('#3f8a4c', x, y, 4, 2); // hojas sueltas
  });
  const izq = nuevoLienzo(der.width, der.height), x = izq.getContext('2d', { willReadFrequently: true });
  x.translate(der.width, 0); x.scale(-1, 1); x.drawImage(der, 0, 0);
  return [izq, der];
})();
/* ---------- Escenas del arcén y del cielo: solo decoran, no se chocan ---------- */
const COCHE_GC = ['#f4f6f8', '#ffffff', '#b9c1cc'];
const pega = (p, s, x, y) => p.c.drawImage(s, x, y);
function patrulla(p, x, y) {
  pega(p, coche(COCHE_GC), x, y);
  p.r('#12683a', x + 2, y + 24, 40, 3).r('#12683a', x + 12, y + 15, 20, 9); texto(p.c, 'GC', x + 16.5, y + 16, '#ffffff');
  p.r('#26262c', x + 12, y - 2, 20, 4).r('#1d56c9', x + 13, y - 3, 7, 4).r('#1d56c9', x + 24, y - 3, 7, 4);
}
/* Persona de pie, de espaldas o de lado. brazo: 'camara', 'libreta', 'cabeza' o 'saludo' */
function persona(p, x, y, { torso, faja, pierna, pelo, gorra, brazo }) {
  const piel = '#e8b48c';
  p.r(pierna, x + 3, y + 22, 4, 13).r(pierna, x + 8, y + 22, 4, 13).r('#17171d', x + 2, y + 34, 5, 3).r('#17171d', x + 8, y + 34, 5, 3);
  p.r(torso, x + 2, y + 10, 11, 13).r(faja, x + 2, y + 15, 11, 2).r(faja, x + 2, y + 19, 11, 1).r(piel, x + 4, y + 2, 7, 8).r(pelo, x + 4, y + 1, 7, 3);
  if (gorra) p.r(gorra, x + 3, y, 9, 4).r('#0c4526', x + 1, y + 3, 5, 1);
  if (brazo === 'camara') p.r(torso, x - 4, y + 11, 7, 3).r(piel, x - 6, y + 11, 2, 3).r('#26262c', x - 11, y + 6, 8, 7).r('#7cc4ff', x - 12, y + 8, 2, 3);
  else if (brazo === 'libreta') p.r(torso, x - 2, y + 13, 5, 3).r(piel, x - 4, y + 13, 2, 3).r('#ffffff', x - 7, y + 9, 5, 7).r('#8b8c9b', x - 6, y + 11, 3, 1).r('#8b8c9b', x - 6, y + 13, 3, 1);
  else if (brazo === 'cabeza') p.l(torso, x + 1, y + 12, x - 2, y + 6, 3).l(torso, x + 12, y + 12, x + 15, y + 6, 3).r(piel, x - 1, y + 3, 5, 3).r(piel, x + 11, y + 3, 5, 3);
  else if (brazo === 'saludo') p.r(torso, x + 12, y + 3, 3, 10).r(piel, x + 12, y - 1, 3, 4).l(piel, x + 12, y - 1, x + 10, y - 6).l(piel, x + 14, y - 1, x + 16, y - 6).r(torso, x - 1, y + 11, 3, 9);
}
const GUARDIA = { torso: '#d9ee2a', faja: '#e9edf2', pierna: '#1d4a33', pelo: '#3a2415', gorra: '#12683a' };
const CHALECO = { torso: '#ff7a1f', faja: '#f4f2ec', pierna: '#33507d', pelo: '#5a3a1e' };
const ESCENAS = {
  // luces: x, y, color, en qué mitad del parpadeo se enciende
  radar: { dib: sprite(66, 44, p => { patrulla(p, 0, 6); persona(p, 51, 5, { ...GUARDIA, brazo: 'camara' }); }), luces: [[17, 5, '60,140,255', 0], [28, 5, '60,140,255', 1]] },
  averiado: { dib: sprite(66, 44, p => {
    pega(p, coche(COLOR.rojo), 0, 6); p.r('#ffb52e', 19, 2, 6, 5).r('#fff3b0', 20, 3, 2, 2);
    persona(p, 48, 5, { ...CHALECO, brazo: 'cabeza' });
  }), luces: [[22, 4, '255,176,32', 0]], triangulo: true },
  // La patrulla, detrás del coche al que han parado
  multa: { dib: sprite(44, 44, p => patrulla(p, 0, 6)), luces: [[17, 5, '60,140,255', 0], [28, 5, '60,140,255', 1]],
    delante: sprite(66, 44, p => { pega(p, coche(COLOR.naranja), 0, 6); persona(p, 51, 5, { ...GUARDIA, brazo: 'libreta' }); }) },
  motero: { izquierda: true, dib: sprite(62, 46, p => {
    // Moto aparcada de lado
    p.o('#17171d', 12, 36, 9, 9).o('#8b8c9b', 12, 36, 4, 4).o('#17171d', 38, 36, 9, 9).o('#8b8c9b', 38, 36, 4, 4);
    p.p('#d8231f', [[14, 24], [28, 20], [36, 26], [30, 34], [16, 32]]).r('#ff7a6b', 17, 24, 11, 2).r('#26262c', 28, 21, 15, 4).r('#5c5c6b', 19, 31, 13, 6).r('#d3d4dd', 32, 36, 14, 3).l('#5c5c6b', 13, 35, 17, 19, 2).r('#26262c', 14, 17, 7, 2);
    persona(p, 46, 8, { torso: '#26262c', faja: '#d8231f', pierna: '#33333e', pelo: '#ffffff', brazo: 'saludo' });
  }) }
};
SPRITES.triangulo = sprite(24, 22, p => p.p('#ff3a30', [[12, 0], [24, 20], [0, 20]]).p('#f4f2ec', [[12, 7], [18, 17], [6, 17]]).r('#5c5c6b', 3, 20, 18, 2));
/* Helicóptero de la DGT: dos dibujos para que giren las palas */
SPRITES.heli = [0, 1].map(f => sprite(42, 19, p => {
  p.r('#26262c', 25, 2, 2, 3).r('#5c5c6b', f ? 17 : 9, 1, f ? 18 : 34, 1).r('#5c5c6b', f ? 2 : 0, f ? 4 : 6, f ? 1 : 5, f ? 5 : 1);
  p.p('#1f4fa3', [[1, 5], [3, 5], [5, 8], [18, 7], [18, 11], [3, 10]]);
  p.p('#f4f6f8', [[17, 7], [21, 4], [31, 4], [37, 8], [40, 11], [38, 15], [21, 15], [17, 11]]).p('#1f4fa3', [[17, 11], [40, 11], [38, 15], [21, 15]]).r('#ffd23f', 18, 10, 22, 1);
  p.p('#26364a', [[31, 5], [34, 5], [38, 10], [31, 10]]).r('#7dbcec', 32, 6, 2, 2);
  p.r('#26262c', 23, 15, 1, 2).r('#26262c', 33, 15, 1, 2).r('#26262c', 20, 17, 18, 1);
}));
/* ---------- Pórtico de autovía española para cada kilómetro y tu récord: panel azul con letras blancas ---------- */
const AZUL_AUTOVIA = '#0b4ea2';
function portico(txt, sub) {
  return sprite(250, 230, p => {
    const G = '#9aa1ab', L = '#d3d8df', S = '#666d78';
    // Postes y viga de celosía
    for (const x of [4, 238]) p.r(G, x, 14, 8, 216).r(L, x + 1, 14, 2, 216).r(S, x + 6, 14, 2, 216).r(S, x - 4, 224, 16, 6).r(L, x - 4, 224, 16, 1);
    for (let i = 0; i < 14; i++) p.l(S, 12 + i * 16, i % 2 ? 22 : 40, 28 + i * 16, i % 2 ? 40 : 22, 2);
    p.r(G, 4, 18, 242, 5).r(L, 4, 18, 242, 1).r(G, 4, 38, 242, 5).r(S, 4, 42, 242, 1);
    // Panel: esquinas redondeadas y filo blanco
    p.r('#ffffff', 37, 2, 176, 58).r('#ffffff', 35, 4, 180, 54).r(AZUL_AUTOVIA, 38, 5, 174, 52).r(AZUL_AUTOVIA, 40, 4, 170, 54);
    texto(p.c, txt, 126, 17, '#ffffff', { k: 2, alinea: 0.5 });
    if (sub) texto(p.c, sub, 126, 41, '#ffffff', { k: 2, alinea: 0.5 });
    else for (const x of [72, 125, 178]) p.r('#ffffff', x - 2, 35, 4, 10).p('#ffffff', [[x - 8, 44], [x + 8, 44], [x, 53]]); // flechas de carril
  });
}
