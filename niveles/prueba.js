/* NIVEL DE PRUEBA: una carretera de montaña inventada, no es ningún sitio real.
   Para otro sitio se copia este archivo, se cambian los valores y se carga el nuevo en index.html. */

const NIVEL = {
  id: 'prueba',
  nombre: 'NIVEL DE PRUEBA',
  lugar: 'CARRETERA DE MONTAÑA',

  largo: 4200,             // metros hasta la meta
  velocidad: [38, 80],     // al salir y al llegar
  premio: 40,              // monedas extra por llegar a la meta
  carriles: 4,             // los dos de la izquierda vienen de frente; los dos de la derecha van contigo
  curvas: 1,
  semilla: 0,              // 0 = recorrido distinto en cada partida; otro número = siempre el mismo
  animales: ['ciervo', 'vaca', 'jabali'],

  /* El recorrido se arma con trozos dibujados a mano, con un respiro entre uno y otro.
     Cada texto es una fila (la primera es la que llega antes) y cada letra, un carril:
       V vehículo   B camión   < > coche que pone el intermitente y se cambia a ese lado
       T- obra de dos carriles   A animal que cruza y llega a ese carril
       ~ aceite   $ monedas   . libre */
  // segundos = tiempo entre fila y fila; respiro = pausa entre trozos (en filas)
  tramos: [
    { hasta: 0.12, segundos: 0.9, respiro: 0.8, trozos: [
      ['..VV', '.$..', 'VV.V'], ['V.V.', '...$', '.VVV'], ['V.B.', '$...', 'VV.V'], ['..V<', '..$.', 'V.VV']] },
    { hasta: 0.35, segundos: 0.72, respiro: 0.6, aviso: 'OJO A LOS INTERMITENTES', trozos: [
      ['VV.<', '.$..', 'V.VV'], ['VV>.', '...$', 'V.VV', '.VVB'], ['.VVV', 'V.VV', '$...', 'VV.V'], ['..T-', '$...', 'V.VV', 'VVV.'], ['V~VV', '..$.', 'VVV.'], ['VVV.', 'V.VV', 'VVV.']] },
    { hasta: 0.6, segundos: 0.62, respiro: 0.5, aviso: 'ANIMALES SUELTOS', trozos: [
      ['VA.V', '...$', 'VVV.', 'V.VB'], ['V.AV', '$...', '.VVV', 'VV.V'], ['VV.<', 'V.VV', 'VVV.', '.$..'], ['T-.V', '..$.', 'V.VV', '.VVV'], ['.VVV', 'VV.V', 'V.VV', 'VVV.'], ['V~.V', 'V.VV', 'VVB.']] },
    { hasta: 0.82, segundos: 0.55, respiro: 0.45, aviso: 'HORA PUNTA', trozos: [
      ['VVV.', 'V.VV', 'VV.V', '.VVV'], ['.VVV', 'VV.V', '.VVB', 'VV.<'], ['VV>.', 'V.VV', 'VVV.', 'V.VV'], ['BV.V', '.VVV', 'VV.V', '$...'], ['VAV.', 'V.VV', 'VVV.', 'V.VB'], ['T-V.', '.VVV', 'VV.V']] },
    { hasta: 1, segundos: 0.49, respiro: 0.45, aviso: '¡ÚLTIMO TRAMO!', trozos: [
      ['VVV.', 'V.VV', 'VVV.', 'V.VV', '.VVV'], ['.VVV', 'VV.V', '.VVV', 'VV.V', 'VVV.'], ['VV.<', '.VVV', 'VV>.', 'V.VV'], ['V.VB', 'VVB.', 'V.VV', 'VV.V', '.VVV'], ['BV.V', 'V.VV', 'VVV.', 'VV.V', '.VVV']] }
  ],
  // Gasolina: metros que dura el depósito lleno, cada cuántos metros sale un bidón, cuánto llena (de 0 a 1)
  // y cuánto más se gasta al final que al principio
  gasolina: { deposito: 950, cada: 380, llena: 0.5, gastoFinal: 1.35 },
  // Lo que ayuda sale una sola vez, en los respiros
  regalos: [[0.17, 'iman'], [0.55, 'doble'], [0.76, 'escudo']],

  // d = distancia al centro (1 es el borde de la carretera)
  decorado: [{ s: 'pino', d: [1.9, 5] }, { s: 'pino', d: [1.9, 3.4] }, { s: 'piedra', d: [1.6, 3] }],
  sol: [235, 38],

  colores: {
    cielo: ['#3f8fd6', '#5aa5e2', '#7dbcec', '#a5d3f2', '#d0e8f4', '#f3ead2'],
    hierba: ['#62a64a', '#68ad4e'], flor: '#a5d36a', arcen: '#b9a27a',
    asfalto: ['#4b4b56', '#4f4f5b'], linea: '#f4f2ec', centro: '#f5c33b', polvo: '#cdbb95'
  },
  arco: { piedra: '#a59c8c', luz: '#c9c1b0', sombra: '#7a7265', junta: '#857c6e' },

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
  },

  musica: {
    bpm: 132,
    acordes: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]],
    melodia: [76, 0, 0, 74, 0, 0, 72, 0, 69, 0, 0, 0, 72, 0, 74, 0, 77, 0, 0, 76, 0, 0, 72, 0, 69, 0, 0, 0, 0, 0, 0, 0,
      76, 0, 0, 79, 0, 0, 76, 0, 72, 0, 0, 0, 74, 0, 76, 0, 74, 0, 0, 71, 0, 0, 67, 0, 71, 0, 0, 0, 0, 0, 0, 0]
  }
};
