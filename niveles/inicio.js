/* PAISAJE DEL INICIO: montañas nevadas y pinos. Es el del menú y no cambia nunca, aunque se añadan o cambien mapas.
   (Juan lo quiere siempre así.) Cada mapa lleva su propio paisaje en su archivo. */
const INICIO = {
  decorado: [{ s: 'pino', d: [1.9, 5] }, { s: 'pino', d: [1.9, 3.4] }, { s: 'piedra', d: [1.6, 3] }],
  sol: [235, 38],

  colores: {
    cielo: ['#3f8fd6', '#5aa5e2', '#7dbcec', '#a5d3f2', '#d0e8f4', '#f3ead2'],
    hierba: ['#62a64a', '#68ad4e'], flor: '#a5d36a', arcen: '#b9a27a',
    asfalto: ['#4b4b56', '#4f4f5b'], linea: '#f4f2ec', centro: '#f5c33b', polvo: '#cdbb95'
  },

  // Montañas del horizonte: lienzo de 640x130 que se repite
  fondo(p) {
    for (const [x, y, k] of [[60, 34, 1], [330, 24, 1.2], [510, 46, 0.9]]) p.o('#ffffff', x, y, 22 * k, 5).o('#ffffff', x - 6, y - 5, 10 * k, 6).o('#ffffff', x + 8, y - 3, 9 * k, 5).r('#d5e6f2', x - 17 * k, y + 3, 34 * k, 2);
    for (const [x, a, r] of [[90, 74, 92], [230, 62, 84], [370, 94, 112], [520, 80, 98]]) {
      const c = 130 - a;
      p.p('#7f93b8', [[x - r, 130], [x, c], [x + r, 130]]).p('#64789f', [[x, c], [x + r, 130], [x + 18, 130]]);
      p.p('#ffffff', [[x - 24, c + 19], [x, c], [x + 24, c + 19], [x + 12, c + 14], [x + 5, c + 25], [x - 4, c + 15], [x - 13, c + 24]]);
      p.p('#cfdcec', [[x, c], [x + 24, c + 19], [x + 12, c + 14], [x + 5, c + 25]]);
    }
    for (let i = 0; i <= 8; i++) p.o('#4c8a55', i * 80, 132, 58, 20 + ruido(i % 8) * 14);
    for (let i = 0; i < 64; i++) p.p(i % 2 ? '#2f6b3e' : '#3b7a48', [[i * 10 - 4, 130], [i * 10 + 1, 115 - ruido(i) * 8], [i * 10 + 6, 130]]);
  }
};
