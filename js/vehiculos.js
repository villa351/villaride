/* Todos los vehículos del tráfico. Para añadir otro se copia una línea.
     n = nombre en el álbum · va = dibujo de los que van contigo (de espaldas) · viene = de los que vienen de frente
     f = velocidad (va: 1 es parado, cuanto menor, más corre; viene: cuanto mayor, más corre) · peso = lo que sale (1 si no se pone; 0.2 es muy raro)
     luces = [x, y, color, en qué mitad del parpadeo] · grito = lo que te dice si le das (y no sale volando) · camion = sale en la caravana de camiones */
const VEHICULOS = (() => {
  Object.assign(COLOR, {
    negro: ['#33333e', '#6a6a78', '#17171d'], amarillo: ['#f2c22e', '#ffe583', '#b5860f'], gris: ['#8f98a6', '#c4ccd8', '#5d6573'], lima: ['#9ccc2e', '#d3f07a', '#658a12'],
    morado: ['#8a4fc7', '#c096f0', '#573083'], crema: ['#f0e2bf', '#fffbe8', '#bda87a'], rosa: ['#ff7fb4', '#ffc4dc', '#c24a80'], monte: ['#3f8f3a', '#86cf6c', '#235c20']
  });
  const AZUL = '60,140,255', AMBAR = '255,176,32', B = '#ffffff', N = '#17171d';
  const rotulo = (p, t, x, y, fondo, color = B) => { const w = anchoTexto(t) + 4; p.r(fondo, x - w / 2, y - 2, w, 11); texto(p.c, t, x + 0.5, y, color, { alinea: 0.5 }); };
  /* Coche con algo encima: alto = sitio que se deja por arriba */
  const con = (c, frente, alto, pinta, base = coche) => sprite(44, (base === coche ? 38 : 50) + alto, p => { pega(p, base(c, frente), 0, alto); pinta(p, alto, frente); });
  const doble = (c, alto, pinta, base) => ({ va: con(c, 0, alto, pinta, base), viene: con(c, 1, alto, pinta, base) });
  const sirena = (x, y) => [[x - 7, y, AZUL, 0], [x + 6, y, AZUL, 1]];
  const barra = (p, y) => p.r('#26262c', 11, y + 3, 22, 3).r('#1d56c9', 12, y, 8, 4).r('#1d56c9', 24, y, 8, 4);
  /* Caja de camión vista por detrás: lo que lleva se pinta encima */
  const caja = (h, pinta) => sprite(46, h, p => {
    p.r(N, 3, h - 10, 10, 10).r(N, 33, h - 10, 10, 10); pinta(p, h - 12);
    p.r('#26262c', 2, h - 12, 42, 6).r(PILOTO, 4, h - 11, 8, 4).r(PILOTO, 34, h - 11, 8, 4).r('#f4f2ec', 18, h - 11, 10, 4);
  });
  const lisos = (n, colores, base, mas) => colores.map(c => ({ n, va: base(COLOR[c]), viene: base(COLOR[c], 1), ...mas }));

  const normales = [
    { n: 'COCHE', colores: ['azul', 'verde', 'blanco', 'rojo', 'naranja', 'negro', 'gris', 'amarillo', 'morado', 'lima'], base: coche },
    { n: 'FURGONETA', colores: ['blanco', 'naranja', 'gris', 'azul'], base: furgoneta },
    { n: 'CAMIÓN', colores: ['azul', 'rojo', 'monte'], base: camion, camion: true }
  ].map(q => ({ n: q.n, camion: q.camion, modelos: lisos(q.n, q.colores, q.base) }));

  const especiales = [
    { n: 'TAXI', ...doble(COLOR.blanco, 11, (p, a) => { rotulo(p, 'TAXI', 20, a - 9, '#1b5a2c'); p.r('#3fdc5a', 34, a - 7, 5, 5); p.p('#d8231f', [[3, a + 26], [9, a + 26], [15, a + 15], [11, a + 15]]); }) },
    { n: 'AUTOESCUELA', f: 0.8, ...doble(COLOR.rojo, 11, (p, a) => { p.r(B, 14, a - 11, 17, 13).r('#1f4fa3', 15, a - 10, 15, 11); texto(p.c, 'L', 23, a - 8, B, { alinea: 0.5 }); }) },
    { n: 'POLICÍA LOCAL', luces: sirena(22, 2), ...doble(COLOR.blanco, 5, (p, a) => { barra(p, a - 5); p.r('#1d3f8f', 2, a + 24, 40, 4); }) },
    { n: 'AMBULANCIA', f: 0.5, luces: sirena(22, 2), sirena: true, ...doble(COLOR.blanco, 5, (p, a) => { barra(p, a - 5); p.r('#ff7a1f', 3, a + 35, 38, 4).r('#d8231f', 19, a + 22, 6, 14).r('#d8231f', 15, a + 26, 14, 6); }, furgoneta) },
    { n: 'BOMBEROS', f: 0.55, luces: sirena(23, 2), sirena: true, camion: true, va: caja(66, (p, h) => {
      p.r('#d8231f', 1, 6, 44, h - 6).r('#ff6a60', 1, 6, 44, 2).r('#8f1210', 1, h - 5, 44, 5); barra(p, 0); p.r('#c4ccd8', 7, 12, 32, 26); for (let i = 0; i < 6; i++) p.r('#5d6573', 7, 15 + i * 4, 32, 1);
      p.r('#ffd23f', 1, 41, 44, 4); for (let i = 0; i < 6; i++) p.r('#d8231f', 3 + i * 8, 41, 4, 4);
    }) },
    { n: 'TRACTOR', f: 0.86, grito: '¡CUIDADO, ZAGAL!', va: sprite(46, 54, p => {
      p.r('#5c5c6b', 32, 0, 3, 16).r('#3f8f3a', 11, 4, 24, 4).r('#26364a', 13, 8, 20, 14).r('#7dbcec', 14, 9, 6, 6).r('#3f8f3a', 11, 8, 2, 24).r('#3f8f3a', 33, 8, 2, 24);
      p.o('#d8a878', 23, 14, 3, 3).r('#d9a93a', 18, 10, 10, 2).r('#2f6fc9', 19, 17, 8, 5).r('#3f8f3a', 13, 22, 20, 18).r('#235c20', 13, 36, 20, 4).r(PILOTO, 14, 25, 3, 4).r(PILOTO, 29, 25, 3, 4);
      for (const x of [0, 34]) { p.r(N, x, 20, 12, 34); for (let i = 0; i < 8; i++) p.r('#4a4a56', x + (i % 2) * 5, 22 + i * 4, 7, 2); }
      for (const x of [0, 32]) p.r('#3f8f3a', x, 15, 14, 7).r('#86cf6c', x, 15, 14, 2).r('#235c20', x, 21, 14, 1).r('#3f8f3a', x ? 32 : 12, 21, 2, 12); // guardabarros
      p.r('#f4f2ec', 18, 30, 10, 4);
    }), viene: sprite(46, 54, p => {
      p.r('#5c5c6b', 11, 4, 3, 22).r('#d8231f', 13, 2, 21, 4).r('#26364a', 15, 6, 17, 14).p('#7dbcec', [[16, 19], [19, 7], [24, 7], [21, 19]]);
      for (const x of [0, 35]) p.r(N, x, 18, 11, 34).r('#4a4a56', x + 2, 22, 7, 2).r('#4a4a56', x + 2, 30, 7, 2).r('#4a4a56', x + 2, 38, 7, 2);
      for (const x of [0, 33]) p.r('#d8231f', x, 14, 13, 6).r('#ff6a60', x, 14, 13, 2);
      p.r('#d8231f', 14, 20, 18, 26).r('#ff6a60', 14, 20, 18, 2).r(N, 17, 25, 12, 15).r('#5c5c6b', 17, 29, 12, 1).r('#5c5c6b', 17, 34, 12, 1).r(FARO, 11, 27, 4, 5).r(FARO, 31, 27, 4, 5).r(N, 11, 44, 6, 10).r(N, 29, 44, 6, 10);
    }) },
    { n: 'AUTOBÚS', camion: true, va: caja(70, (p, h) => {
      p.r('#d8231f', 1, 0, 44, h).r('#ff6a60', 1, 0, 44, 2).r('#26364a', 5, 14, 36, 18).p('#5f7f9e', [[7, 31], [13, 15], [21, 15], [15, 31]]); rotulo(p, '27', 23, 3, N, '#ffb21f'); p.r('#8f1210', 8, 39, 30, 12).r('#5d0a08', 10, 42, 26, 1).r('#5d0a08', 10, 46, 26, 1);
    }), viene: sprite(46, 70, p => {
      p.r(N, 3, 60, 10, 10).r(N, 33, 60, 10, 10).r('#2f6fc9', 1, 0, 44, 63).r('#7db4f5', 1, 0, 44, 2); rotulo(p, 'PLAYA', 23, 4, N, '#ffb21f');
      p.r('#26364a', 4, 17, 38, 25).p('#5f7f9e', [[7, 41], [15, 18], [24, 18], [16, 41]]).r('#1c4584', 1, 55, 44, 6).r(FARO, 4, 47, 8, 6).r(FARO, 34, 47, 8, 6).r('#f4f2ec', 18, 56, 10, 4);
    }) },
    { n: 'DE VACACIONES', ...doble(COLOR.amarillo, 22, (p, a) => {
      p.r('#8a4b22', 9, a - 8, 14, 10).r('#c98a55', 9, a - 8, 14, 2).r('#2f8f86', 23, a - 11, 12, 13).r('#73cdc0', 23, a - 11, 12, 2).o('#ff7fb4', 16, a - 13, 7, 6).o('#ffc4dc', 16, a - 13, 3, 2.5);
      p.r('#f4f2ec', 28, a - 20, 2, 10).p('#d8231f', [[20, a - 14], [29, a - 22], [38, a - 14]]).p('#f4f2ec', [[26, a - 14], [29, a - 22], [32, a - 14]]);
    }) },
    { n: 'RECIÉN CASADOS', va: sprite(44, 52, p => {
      pega(p, coche(COLOR.crema), 0, 8); p.o('#d8231f', 18, 5, 5, 4.5).o('#d8231f', 26, 5, 5, 4.5).p('#d8231f', [[13, 6], [31, 6], [22, 15]]); texto(p.c, '¡SÍ!', 22.5, 4, B, { alinea: 0.5 });
      for (const [x, y] of [[9, 47], [17, 49], [26, 47], [34, 49]]) p.l('#c4ccd8', 22, 40, x + 1, y).r('#8f98a6', x - 1, y, 5, 3);
    }) },
    { n: 'MUDANZA', va: caja(62, (p, h) => {
      p.r('#2f8f86', 1, h - 18, 44, 18).r('#73cdc0', 1, h - 18, 44, 2).r('#8a4fc7', 4, 14, 28, 18).r('#c096f0', 4, 14, 28, 4).r('#573083', 4, 24, 28, 2).r('#8a4fc7', 2, 18, 5, 14).r('#8a4fc7', 29, 18, 5, 14);
      p.r('#c4ccd8', 38, 10, 2, 22).p('#ffe583', [[34, 11], [44, 11], [41, 2], [37, 2]]).r('#8a4b22', 14, 7, 7, 7).o('#3f8f3a', 14, 4, 4, 4).o('#86cf6c', 20, 3, 4, 3.5);
    }) },
    { n: 'HELADERO', f: 0.75, ...doble(COLOR.rosa, 20, (p, a, frente) => {
      p.p('#d9a35a', [[16, a - 9], [28, a - 9], [22, a + 3]]).o('#ffc4dc', 22, a - 11, 7, 5).o(B, 22, a - 15, 5, 4).o('#d8231f', 22, a - 19, 2, 2); if (!frente) rotulo(p, 'POLO', 22, a + 21, B, '#c24a80');
    }, furgoneta) },
    { n: 'PANADERO', ...doble(COLOR.crema, 8, (p, a, frente) => { for (let i = 0; i < 4; i++) p.l('#b5762a', 8 + i * 7, a + 1, 13 + i * 7, a - 6, 4).l('#e8b45e', 8 + i * 7, a, 13 + i * 7, a - 6, 1); if (!frente) rotulo(p, 'PAN', 22, a + 21, '#8a4b22'); }, furgoneta) },
    { n: 'FURGO HIPPIE', f: 0.78, ...doble(COLOR.blanco, 7, (p, a, frente) => {
      p.o('#2f8f86', 22, a - 3, 20, 3).o('#ffd23f', 22, a - 4, 17, 1.5).r('#ff8a3c', 3, a + 24, 38, 13).r('#ffb87a', 3, a + 24, 38, 2);
      for (let i = 0; i < 5; i++) p.o(B, 22 + Math.cos(i * 1.257) * 4, a + 30 + Math.sin(i * 1.257) * 4, 2.2, 2.2); p.o('#ffd23f', 22, a + 30, 2, 2);
      if (frente) p.r(FARO, 5, a + 27, 7, 6).r(FARO, 32, a + 27, 7, 6); else p.r(PILOTO, 4, a + 26, 4, 8).r(PILOTO, 36, a + 26, 4, 8);
    }, furgoneta) },
    { n: 'CARAVANA', f: 0.76, va: sprite(46, 60, p => {
      p.r(N, 5, 51, 7, 9).r(N, 34, 51, 7, 9).r('#f0e2bf', 1, 4, 44, 48).r('#fffbe8', 3, 1, 40, 4).r('#8a4b22', 1, 34, 44, 3).r('#d98a3c', 1, 38, 44, 3).r('#26364a', 8, 9, 30, 13).p('#5f7f9e', [[10, 21], [15, 10], [22, 10], [17, 21]]).r('#d8231f', 8, 9, 30, 3).r(PILOTO, 3, 44, 6, 5).r(PILOTO, 37, 44, 6, 5);
      for (const x of [15, 31]) p.o('#26262c', x, 42, 7, 7).o('#f0e2bf', x, 42, 5, 5); p.l('#2f6fc9', 15, 42, 22, 32, 2).l('#2f6fc9', 22, 32, 31, 42, 2).l('#2f6fc9', 20, 42, 30, 32, 2).r(N, 27, 30, 6, 2);
    }) },
    { n: 'CAMIÓN DE PAJA', f: 0.72, camion: true, va: caja(72, (p, h) => {
      p.r('#8a4b22', 1, h - 6, 44, 6); for (const [x, y, w] of [[1, 36, 22], [23, 36, 22], [1, 18, 22], [23, 18, 22], [10, 0, 26]]) { p.r('#d9a93a', x, y, w, 18).r('#f0cb62', x, y, w, 4).r('#b07f22', x, y + 16, w, 2).r('#8a4b22', x + 5, y, 1, 18).r('#8a4b22', x + w - 6, y, 1, 18); for (let i = 0; i < 9; i++) p.r(i % 2 ? '#f0cb62' : '#b98a2a', x + 1 + ruido(i + x + y) * (w - 5), y + 5 + ruido(i + 30 + x) * 10, 3, 1); }
    }) },
    { n: 'CISTERNA DE LECHE', camion: true, va: caja(62, p => { p.o('#8f98a6', 23, 25, 22, 25).o('#e4e9f0', 22, 24, 20, 23).o(B, 16, 15, 8, 8); p.o('#26262c', 34, 36, 6, 5).o('#26262c', 11, 34, 4, 6); rotulo(p, 'LECHE', 23, 21, '#2f6fc9'); }) },
    { n: 'CAMIÓN DE CERDOS', f: 0.7, camion: true, va: caja(66, (p, h) => {
      p.r('#8a4b22', 1, 0, 44, h).r('#3a2010', 4, 4, 38, h - 8);
      for (const [x, y] of [[13, 15], [32, 17], [22, 38]]) p.p('#e88aa0', [[x - 9, y - 9], [x - 3, y - 7], [x - 8, y - 2]]).p('#e88aa0', [[x + 9, y - 9], [x + 3, y - 7], [x + 8, y - 2]]).o('#ffb0c0', x, y, 9, 8).o('#e88aa0', x, y + 2, 4.5, 3.5).r('#8a3a50', x - 2, y + 1, 1, 3).r('#8a3a50', x + 2, y + 1, 1, 3).r(N, x - 5, y - 4, 2, 2).r(N, x + 4, y - 4, 2, 2);
      for (const y of [2, 25, h - 4]) p.r('#b5762a', 1, y, 44, 3);
    }) },
    { n: 'HORMIGONERA', f: 0.72, camion: true, va: caja(66, (p, h) => { p.r('#f2c22e', 4, h - 12, 38, 12).p('#c4ccd8', [[12, 2], [34, 2], [44, 30], [36, 44], [10, 44], [2, 30]]).p('#d8231f', [[10, 6], [16, 2], [44, 26], [41, 34]]).p('#d8231f', [[3, 26], [8, 14], [36, 44], [22, 44]]).o('#5d6573', 23, 8, 9, 6).o('#26262c', 23, 8, 6, 4); }) },
    { n: 'GRÚA CON COCHE', f: 0.7, camion: true, luces: [[8, 3, AMBAR, 0], [39, 3, AMBAR, 1]], va: caja(64, (p, h) => { p.r('#ffb52e', 6, 2, 5, 4).r('#ffb52e', 37, 2, 5, 4).r('#f2c22e', 2, 6, 44, 5); pega(p, coche(COLOR.morado, 1), 1, 7); p.r('#f2c22e', 1, h - 8, 44, 8); for (let i = 0; i < 6; i++) p.p(N, [[2 + i * 8, h], [6 + i * 8, h], [9 + i * 8, h - 8], [5 + i * 8, h - 8]]); }) },
    { n: 'CAMIÓN DE LA BASURA', f: 0.82, camion: true, grito: '¡QUE ESTOY TRABAJANDO!', luces: [[23, 2, AMBAR, 0]], va: caja(66, (p, h) => {
      p.r('#ffb52e', 20, 0, 6, 4).r('#3f8f3a', 1, 4, 44, h - 4).r('#86cf6c', 1, 4, 44, 2).r('#17171d', 6, 22, 34, 22).r('#5d6573', 6, 40, 34, 5).o('#33333e', 15, 38, 6, 5).o('#4a4a56', 26, 37, 7, 6).p('#d9a93a', [[20, 34], [24, 28], [26, 35]]); rotulo(p, 'BASURA', 23, 8, '#235c20');
      persona(p, 32, 19, { torso: '#d9ee2a', faja: B, pierna: '#235c20', pelo: '#3a2415', gorra: '#3f8f3a' });
    }) },
    { n: 'REPARTIDOR DE PIZZA', f: 0.7, grito: '¡LA PIZZA!', va: sprite(34, 58, p => {
      p.r(N, 14, 44, 6, 14).r('#d8231f', 9, 36, 16, 12).r(PILOTO, 13, 41, 8, 3).r('#f4f2ec', 12, 46, 10, 4).r('#8f1210', 9, 47, 16, 1);
      p.o('#f4f2ec', 17, 7, 7, 7).r('#d8231f', 15, 0, 4, 8).r('#26262c', 9, 13, 16, 8).l('#26262c', 9, 15, 2, 28, 3).l('#26262c', 24, 15, 31, 28, 3).r('#d8231f', 1, 19, 32, 18).r('#ff6a60', 1, 19, 32, 2); texto(p.c, 'PIZZA', 17.5, 25, B, { alinea: 0.5 });
    }), viene: sprite(34, 54, p => {
      p.r(N, 14, 38, 6, 16).p('#2f8f86', [[9, 26], [25, 26], [22, 44], [12, 44]]).r('#73cdc0', 10, 26, 14, 2).o(FARO, 17, 30, 4, 4).l('#5c5c6b', 3, 22, 31, 22, 2).r('#26262c', 9, 13, 16, 12).l('#26262c', 9, 15, 4, 22, 3).l('#26262c', 24, 15, 30, 22, 3).o('#d8231f', 17, 7, 7, 7).r('#26364a', 12, 6, 10, 5).r('#7dbcec', 13, 6, 4, 2);
    }) },
    { n: 'CARRO CON BURRO', f: 0.88, grito: '¡IIIAAAA!', va: sprite(46, 50, p => {
      p.p('#8f98a6', [[16, 12], [14, 0], [19, 8]]).p('#8f98a6', [[29, 12], [31, 0], [26, 8]]).o('#8f98a6', 22.5, 13, 7, 6); p.o('#f0cb62', 23, 19, 17, 9).o('#d9a93a', 23, 22, 18, 7);
      for (let i = 0; i < 12; i++) p.r(i % 2 ? '#f0cb62' : '#b98a2a', 8 + ruido(i) * 28, 13 + ruido(i + 5) * 9, 4, 1);
      p.r('#8a4b22', 6, 23, 34, 14).r('#b5762a', 6, 23, 34, 3).r('#5e3216', 6, 30, 34, 1); for (const x of [4, 41]) p.o('#5e3216', x, 38, 4, 12).o('#b5762a', x, 38, 2, 9).r('#5e3216', x - 2, 37, 4, 2); p.r('#5e3216', 8, 36, 30, 3).p('#ff3a30', [[23, 25], [28, 34], [18, 34]]);
    }) },
    { n: 'DEPORTIVO', f: 0.42, va: sprite(46, 30, p => {
      p.r(N, 2, 18, 11, 12).r(N, 33, 18, 11, 12).p('#f2c22e', [[11, 12], [16, 3], [30, 3], [35, 12]]).p('#26364a', [[14, 11], [18, 5], [28, 5], [32, 11]]).r('#f2c22e', 1, 11, 44, 13).r('#ffe583', 1, 11, 44, 2).r(N, 4, 14, 38, 5).r(PILOTO, 6, 15, 11, 3).r(PILOTO, 29, 15, 11, 3).r(N, 0, 5, 46, 3).r(N, 7, 7, 3, 5).r(N, 36, 7, 3, 5).r('#5d6573', 14, 21, 6, 4).r('#5d6573', 26, 21, 6, 4);
    }), viene: sprite(46, 28, p => { p.r(N, 2, 17, 10, 11).r(N, 34, 17, 10, 11).p('#d8231f', [[10, 11], [16, 2], [30, 2], [36, 11]]).p('#26364a', [[13, 10], [18, 4], [28, 4], [33, 10]]).p('#d8231f', [[0, 21], [4, 10], [42, 10], [46, 21], [44, 24], [2, 24]]).r('#ff6a60', 4, 10, 38, 1).r(B, 20, 2, 2, 20).r(B, 24, 2, 2, 20).p(FARO, [[4, 13], [13, 16], [12, 18], [3, 17]]).p(FARO, [[42, 13], [33, 16], [34, 18], [43, 17]]).r(N, 12, 20, 22, 3); }) },
    { n: 'COCHE DE CHOQUE', peso: 0.5, f: 0.6, grito: '¡EH, SIN EMPUJAR!', va: sprite(42, 60, p => {
      p.l('#8f98a6', 21, 32, 21, 2, 2).r('#ffd23f', 17, 0, 9, 3).r(N, 0, 44, 42, 14).p('#2f6fc9', [[4, 46], [8, 32], [34, 32], [38, 46]]).r('#7db4f5', 8, 32, 26, 2).r('#4a4a56', 0, 44, 42, 2).r(PILOTO, 6, 38, 5, 4).r(PILOTO, 31, 38, 5, 4); p.o('#e8b48c', 21, 22, 5, 6).o('#5a3a1e', 21, 19, 6, 5).r('#d8231f', 14, 27, 14, 7); texto(p.c, '7', 21.5, 36, '#ffd23f', { alinea: 0.5 });
    }) },
    { n: 'PAPÁ NOEL', peso: 0.25, f: 0.5, grito: '¡JO, JO, JO!', va: sprite(46, 60, p => {
      p.o('#8a4b22', 31, 24, 12, 13).o('#b5762a', 28, 20, 6, 7).r('#ffd23f', 27, 10, 9, 3).r('#2f8f86', 30, 4, 9, 8).r('#ffd23f', 34, 4, 1, 8).o('#d8231f', 15, 28, 9, 10).o('#e8b48c', 15, 16, 5, 5).p('#d8231f', [[9, 15], [21, 15], [17, 4], [13, 5]]).o(B, 13, 4, 2.5, 2.5).r(B, 9, 13, 13, 3).p('#d8231f', [[2, 32], [44, 32], [40, 52], [6, 52]]).r('#ffd23f', 2, 32, 42, 3).o('#ffd23f', 23, 43, 4, 4).r('#c4ccd8', 4, 56, 4, 3).r('#c4ccd8', 38, 56, 4, 3).r('#5d6573', 5, 51, 2, 6).r('#5d6573', 39, 51, 2, 6);
    }) },
    { n: 'OVNI', peso: 0.2, f: 0.55, vuela: true, luces: [[8, 24, '125,255,138', 0], [23, 27, '125,255,138', 1], [38, 24, '125,255,138', 0]], va: sprite(46, 34, p => {
      p.o('#7dbcec', 23, 12, 12, 11).o('#c9ecff', 19, 8, 4, 4).o('#6fdc6a', 23, 14, 5, 6).r(N, 20, 12, 2, 3).r(N, 25, 12, 2, 3).o('#8f98a6', 23, 22, 23, 8).o('#c4ccd8', 23, 20, 21, 5).o('#5d6573', 23, 27, 12, 4); for (const x of [8, 23, 38]) p.o('#ffd23f', x, x === 23 ? 26 : 23, 2.5, 2);
    }) },
    { n: 'BAÑERA CON RUEDAS', peso: 0.4, f: 0.68, grito: '¡MI PATITO!', va: sprite(44, 48, p => {
      p.o('#e8b48c', 20, 9, 6, 7).r('#d8231f', 14, 2, 12, 4).o('#ff6a60', 20, 3, 6, 3).r('#e8b48c', 13, 16, 15, 8); for (const [x, y, k] of [[8, 21, 5], [15, 22, 5], [25, 21, 6], [34, 21, 5]]) p.o('#e6f6ff', x, y, k, k); p.o('#ffd23f', 35, 13, 5, 4).o('#ffd23f', 37, 9, 3, 3).r('#ff7a1f', 40, 9, 3, 2);
      p.p(B, [[1, 23], [43, 23], [37, 40], [7, 40]]).r('#c4ccd8', 1, 23, 42, 3).r('#c4ccd8', 9, 36, 26, 4).r(N, 6, 39, 7, 9).r(N, 31, 39, 7, 9).r(PILOTO, 7, 30, 5, 4).r(PILOTO, 32, 30, 5, 4);
    }) }
  ].map(q => ({ ...q, modelos: [{ va: q.va, viene: q.viene }] }));
  return [...normales, ...especiales, { n: 'CICLISTA', bici: true, f: 0.84, grito: '¡OYE!', modelos: SPRITES.ciclistas.map(va => ({ va })) }];
})();
