/* LAGUNAS DE RUIDERA: agua turquesa junto a la carretera, saltos de agua, carrizo, encinas, sabinas y álamos.
   La carretera es inventada; el paisaje se inspira en el parque natural. Se retocará con las fotos y el vídeo de Juan.
   Para otro sitio se copia este archivo, se cambian los valores y se carga el nuevo en index.html. */

const NIVEL = {
  id: 'prueba', // solo por dentro: es como se llama este mapa en la base de datos del ranking. No cambiar sin cambiarlo allí
  nombre: 'RUIDERA',
  lugar: 'LAGUNAS DE RUIDERA',

  // El mapa no se acaba nunca: la puntuación son los metros recorridos
  velocidad: { salida: 38, tope: 96, acelera: 3260 }, // cuanto mayor es "acelera", más tarda en llegar al tope
  carriles: 4,             // los dos de la izquierda vienen de frente; los dos de la derecha van contigo
  curvas: 1,
  semilla: 0,              // 0 = recorrido distinto en cada partida; otro número = siempre el mismo
  animales: ['ciervo', 'cabra', 'jabali', 'patos'],
  parados: ['valla', 'conos', 'paja'],

  /* El recorrido se inventa sobre la marcha, distinto en cada partida, y siempre se puede pasar.
     desde = metros en los que empieza · segundos = tiempo entre fila y fila · largo = filas seguidas como mucho antes de un respiro
     respiro = lo que dura la pausa (en filas) · un / dos = probabilidad de que en una fila quede un solo hueco o dos (si no, tres)
     acoso = probabilidad de que haya algo justo en tu camino · mezcla = cuánto sale de cada cosa (obra es una probabilidad) */
  tramos: [
    { desde: 0, segundos: 1.3, largo: 2, respiro: 1, un: 0, dos: 0.1, acoso: 0.45, mezcla: { vehiculo: 3, parado: 3, animal: 2, arbol: 2.5, ciclista: 1.5, aceite: 0.4, obra: 0.3 } },
    { desde: 400, segundos: 1.12, largo: 3, respiro: 0.85, un: 0, dos: 0.35, acoso: 0.5, mezcla: { vehiculo: 5, camion: 0.5, parado: 3, animal: 2, arbol: 2.5, ciclista: 1.6, aceite: 0.5, obra: 0.3 } },
    { desde: 900, segundos: 0.96, largo: 3, respiro: 0.75, un: 0.02, dos: 0.6, acoso: 0.65, mezcla: { vehiculo: 7, camion: 1, parado: 2, animal: 1.5, arbol: 2, ciclista: 1.5, aceite: 0.5, obra: 0.25 } },
    { desde: 1700, segundos: 0.74, largo: 4, respiro: 0.6, un: 0.04, dos: 0.75, acoso: 0.78, mezcla: { vehiculo: 9, camion: 1.5, parado: 1.6, animal: 1.3, arbol: 1.8, ciclista: 1.4, aceite: 0.5, obra: 0.2 } },
    { desde: 2600, segundos: 0.62, largo: 4, respiro: 0.5, un: 0.05, dos: 0.8, acoso: 0.84, mezcla: { vehiculo: 10, camion: 2, parado: 1.4, animal: 1.2, arbol: 1.6, ciclista: 1.2, aceite: 0.6, obra: 0.2 } },
    { desde: 3600, segundos: 0.53, largo: 5, respiro: 0.45, un: 0.06, dos: 0.84, acoso: 0.88, mezcla: { vehiculo: 11, camion: 2.2, parado: 1.2, animal: 1, arbol: 1.5, ciclista: 1.1, aceite: 0.6, obra: 0.18 } },
    { desde: 4700, segundos: 0.46, largo: 6, respiro: 0.45, un: 0.07, dos: 0.86, acoso: 0.92, mezcla: { vehiculo: 12, camion: 2.4, parado: 1, animal: 0.9, arbol: 1.4, ciclista: 1, aceite: 0.6, obra: 0.15 } }
  ],
  especiales: 9,  // cuántos vehículos especiales distintos circulan en cada partida
  sorpresas: 0.6, // de cada 10 vehículos, cuántos son especiales (taxi, tractor, ambulancia...)
  // Desde el último tramo, cada kilómetro quita estos segundos entre filas, hasta el mínimo
  aprieta: { cadaKm: 0.012, minimo: 0.37 },

  /* De vez en cuando pasa algo especial: en qué orden y en qué metro es al azar.
     dura = metros, más o menos; ritmo = multiplica el tiempo entre filas; un, dos y mezcla cambian los del tramo */
  primerSuceso: [650, 1150],
  cadaSuceso: [450, 1100],   // metros desde que acaba uno hasta que empieza el siguiente
  sucesos: [
    { n: 'LLUVIA DE MONEDAS', dura: 230, ritmo: 1, monedas: true },
    { n: 'CRUCE DE ANIMALES', dura: 320, ritmo: 1.1, un: 0, dos: 0.6, mezcla: { animal: 9, arbol: 2, parado: 0.6 } },
    { n: 'NIEBLA', dura: 450, ritmo: 1.2, un: 0, niebla: true },
    { n: 'CARAVANA DE CAMIONES', dura: 350, ritmo: 1.05, un: 0.05, dos: 0.85, mezcla: { camion: 1 } },
    { n: 'SE VA LA LUZ', dura: 500, ritmo: 1, paisaje: 'noche' },
    { n: 'VUELTA CICLISTA', dura: 280, ritmo: 1, un: 0, dos: 0.6, mezcla: { ciclista: 8, vehiculo: 2 } },
    { n: 'ATASCO', dura: 300, ritmo: 1.15, un: 0.05, dos: 0.9, mezcla: { vehiculo: 8, camion: 2 } },
    { n: 'TEMPORAL', dura: 300, ritmo: 1.1, un: 0, dos: 0.6, mezcla: { arbol: 9, parado: 2, vehiculo: 3 } }
  ],
  vidaCada: 5000,          // metros para recuperar un corazón

  // Corazones que aparecen en la carretera: el primero, cada cuántos metros más o menos, y monedas que dan si no te falta ninguno
  corazones: { primero: 1200, cada: 1700, monedas: 10 },
  // Escenas graciosas del arcén y del cielo, cada tantos metros más o menos. No se chocan
  // foto = entre qué metros sale la Guardia Civil que te echa la foto (una sola vez por partida)
  escenas: { primera: 260, cada: 420, foto: [500, 1500], lista: ['averiado', 'heli', 'multa', 'motero'] },
  // Lo que ayuda sale en los respiros, cada tantos metros
  regalos: { cada: 900, lista: ['iman', 'doble', 'escudo'] },

  // d = distancia al centro (1 es el borde de la carretera)
  decorado: [{ s: 'encina', d: [1.9, 5] }, { s: 'encina', d: [1.9, 3.4] }, { s: 'sabina', d: [1.9, 4] }, { s: 'alamo', d: [2, 4] }, { s: 'piedra', d: [1.6, 3] }],
  // Lagunas a los lados de la carretera. cada = metros entre una y la siguiente del mismo lado; largo = lo que miden; orilla = qué crece en el borde
  agua: { cada: 1300, largo: 260, orilla: ['carrizo', 'carrizo', 'carrizo', 'piedra'] },
  sol: [235, 38],

  colores: {
    cielo: ['#3f8fd6', '#5aa5e2', '#7dbcec', '#a5d3f2', '#d0e8f4', '#f3ead2'],
    hierba: ['#8fa650', '#97ad56'], flor: '#d9cf6a', arcen: '#c9ab7c',
    agua: ['#7fd8d2', '#2fb6b8', '#128a9c'], espuma: '#d8f5ee', orilla: '#e6d9b4',
    asfalto: ['#4b4b56', '#4f4f5b'], linea: '#f4f2ec', centro: '#f5c33b', polvo: '#cdbb95'
  },

  // Horizonte: lienzo de 640x130 que se repite. Lomas suaves de La Mancha, el salto de agua, un castillo y una laguna al fondo
  fondo(p) {
    for (const [x, y, k] of [[60, 34, 1], [330, 24, 1.2], [510, 46, 0.9]]) p.o('#ffffff', x, y, 22 * k, 5).o('#ffffff', x - 6, y - 5, 10 * k, 6).o('#ffffff', x + 8, y - 3, 9 * k, 5).r('#d5e6f2', x - 17 * k, y + 3, 34 * k, 2);
    for (const [x, a, r] of [[40, 40, 130], [250, 48, 150], [455, 42, 140], [640, 40, 130], [0, 36, 60]]) p.o('#9fb0ae', x, 132, r, a).o('#aebdb6', x - r * 0.15, 132, r * 0.7, a - 5);
    for (const [x, a, r] of [[130, 32, 110], [360, 36, 120], [560, 30, 110]]) {
      p.o('#a59a5e', x, 132, r, a).o('#b5a868', x - r * 0.2, 132, r * 0.65, a - 4);
      for (let i = 0; i < 34; i++) { const q = ruido(i + x) * 2 - 1, y = 132 - a * Math.sqrt(1 - q * q) * (0.35 + ruido(i * 3 + x) * 0.6); p.o('#5b6e3a', x + q * r, y, 2.5 + ruido(i) * 2, 2).r('#71864a', x + q * r - 1, y - 2, 2, 1); }
    }
    // Castillo en lo alto de la loma
    p.r('#c9b48a', 548, 88, 34, 14).r('#a8946c', 570, 88, 12, 14).r('#c9b48a', 553, 76, 11, 26).r('#a8946c', 560, 76, 4, 26);
    for (const x of [548, 553, 558, 562, 567, 573, 579]) p.r('#c9b48a', x, x > 550 && x < 564 ? 73 : 85, 3, 3);
    p.r('#4a3f33', 556, 82, 2, 4).r('#4a3f33', 573, 93, 3, 9);
    // Salto de agua entre rocas claras de toba
    p.p('#d8c9a0', [[232, 130], [238, 96], [250, 88], [292, 86], [306, 95], [314, 130]]).p('#b9a77c', [[290, 130], [286, 90], [292, 86], [306, 95], [314, 130]]);
    for (const [x, y, w, h] of [[250, 90, 9, 36], [264, 89, 13, 37], [282, 91, 6, 35]]) { p.r('#ffffff', x, y, w, h).r('#bfeef0', x + w - 3, y + 2, 2, h - 2); for (let i = 0; i < 6; i++) p.r('#8fdfe2', x + 1 + ruido(i + x) * (w - 3), y + 4 + i * 5, 1, 4); }
    p.o('#4f7a3a', 236, 100, 7, 6).o('#5f8d45', 308, 98, 8, 6).o('#4f7a3a', 260, 88, 5, 3).o('#5f8d45', 279, 87, 4, 3);
    // Laguna al pie, con el reflejo del agua que cae
    p.r('#2fb6b8', 190, 121, 170, 9).r('#7fd8d2', 200, 121, 150, 2); for (let i = 0; i < 14; i++) p.r('#d8f5ee', 196 + ruido(i) * 150, 123 + i % 4 * 2, 9, 1);
    p.o('#ffffff', 270, 123, 24, 2.5);
    // Línea de encinas y álamos
    for (let i = 0; i < 72; i++) { const x = i * 9, l = x > 188 && x < 356; if (l && i % 3) continue; const c = i % 2 ? '#4d6b34' : '#5d7f3d';
      if (i % 9 === 4 && !l) p.o('#8fae3f', x, 116, 3.5, 13).o('#a9c653', x - 1, 112, 2, 8); else p.o(c, x, 128, 7, 5 + ruido(i) * 4); }
  },

  musica: {
    bpm: 132,
    acordes: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]],
    melodia: [76, 0, 0, 74, 0, 0, 72, 0, 69, 0, 0, 0, 72, 0, 74, 0, 77, 0, 0, 76, 0, 0, 72, 0, 69, 0, 0, 0, 0, 0, 0, 0,
      76, 0, 0, 79, 0, 0, 76, 0, 72, 0, 0, 0, 74, 0, 76, 0, 74, 0, 0, 71, 0, 0, 67, 0, 71, 0, 0, 0, 0, 0, 0, 0]
  }
};
