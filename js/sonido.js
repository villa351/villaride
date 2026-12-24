/* Música y efectos de 8 bits hechos por código: no hay archivos ni licencias. */

/* Escapes de la tienda. giro = vueltas del ciclo por segundo (ralentí, a tope); golpes = cuándo explota
   cada cilindro dentro del ciclo; tonos = resonancias del tubo; seco = lo que dura cada explosión;
   petardos = si pega un petardazo al cambiar de marcha. */
const ESCAPES = {
  serie: { giro: [13, 44], golpes: [0, 0.5], tonos: [[88, 1], [210, 0.55], [430, 0.22]], seco: 0.016, aire: 0.25, brillo: 1500, vol: 0.2, petardos: true },
  deportivo: { giro: [16, 58], golpes: [0, 0.25, 0.5, 0.75], tonos: [[150, 0.9], [390, 0.7], [860, 0.4]], seco: 0.009, aire: 0.3, brillo: 3800, vol: 0.18, petardos: true },
  custom: { giro: [7, 23], golpes: [0, 0.4375], tonos: [[62, 1], [128, 0.8], [290, 0.35]], seco: 0.03, aire: 0.35, brillo: 1300, vol: 0.26, petardos: true },
  dostiempos: { giro: [26, 105], golpes: [0, 0.5], tonos: [[310, 0.8], [720, 0.7], [1350, 0.35]], seco: 0.006, aire: 0.45, brillo: 4200, vol: 0.15, petardos: true },
  lata: { giro: [10, 36], golpes: [0, 0.55], tonos: [[330, 0.6], [910, 0.6], [1730, 0.35]], seco: 0.012, aire: 0.5, brillo: 3400, vol: 0.16, petardos: true },
  tuberia: { giro: [12, 40], golpes: [0, 0.5], tonos: [[140, 1], [280, 0.6], [560, 0.35]], seco: 0.026, aire: 0.2, brillo: 1900, vol: 0.19, petardos: true },
  cinta: { giro: [11, 38], golpes: [0, 0.42, 0.55], tonos: [[78, 0.9], [190, 0.6]], seco: 0.018, aire: 1.2, brillo: 2600, vol: 0.18, petardos: true },
  trompeta: { giro: [18, 62], golpes: [0], puros: [[4, 0.3], [8, 0.3], [12, 0.25], [16, 0.15]], tonos: [[233, 0.5], [466, 0.4]], seco: 0.02, aire: 0.1, brillo: 3000, vol: 0.13, petardos: true },
  tractor: { giro: [4.5, 13], golpes: [0], tonos: [[52, 1], [104, 0.8], [230, 0.5]], seco: 0.034, aire: 0.5, brillo: 1100, vol: 0.27, petardos: true },
  cohete: { giro: [34, 130], golpes: [0, 0.33, 0.66], tonos: [[95, 0.35], [520, 0.25]], seco: 0.02, aire: 1.1, brillo: 5200, vol: 0.17, petardos: true },
  dragon: { giro: [8, 30], golpes: [0, 0.22, 0.5, 0.78], tonos: [[48, 1], [96, 0.9], [173, 0.6], [345, 0.25]], seco: 0.04, aire: 0.7, brillo: 1700, vol: 0.25, petardos: true },
  estela: { giro: [22, 88], golpes: [], puros: [[4, 0.5], [5, 0.4], [6, 0.4], [8, 0.3], [12, 0.15]], tonos: [], seco: 0.01, aire: 0.05, brillo: 4200, vol: 0.12, petardos: true },
  electrico: { giro: [30, 120], golpes: [], puros: [[4, 0.5], [8, 0.35], [11, 0.2]], tonos: [], seco: 0.01, aire: 0.05, brillo: 3500, vol: 0.1, petardos: false }
};
function bucleMotor(E, sr) {
  // Ciclos algo distintos entre sí para que no suene a máquina
  const ciclos = 24, T = Math.round(sr / E.giro[0]), n = T * ciclos, d = new Float32Array(n), rnd = azar(7);
  for (let c = 0; c < ciclos; c++) for (const [i, g] of E.golpes.entries()) {
    const ini = Math.round((c + g) * T + (rnd() - 0.5) * T * 0.012), amp = (i % 2 ? 0.86 : 1) * (0.88 + rnd() * 0.24), dura = Math.round(E.seco * 7 * sr);
    let v = 0;
    for (let k = 0; k < dura; k++) {
      const t = k / sr, env = Math.min(1, k / (sr * 0.0006)) * Math.exp(-t / E.seco);
      v += ((rnd() * 2 - 1) - v) * 0.35;
      let x = v * E.aire * 2;
      for (const [f, a] of E.tonos) x += Math.sin(6.2832 * f * t) * a;
      d[(ini + k + n) % n] += x * env * amp;
    }
  }
  for (const [m, a] of E.puros || []) for (let i = 0; i < n; i++) d[i] += Math.sin(6.2832 * m * i / T) * a;
  let s = 0;
  for (let i = 0; i < n; i++) { d[i] = Math.tanh(d[i] * 1.3); s += d[i] * d[i]; }
  const k = 0.3 / Math.sqrt(s / n);
  for (let i = 0; i < n; i++) d[i] *= k;
  return d;
}

const Sonido = (() => {
  let ac = null, salida, musicaG, reloj = null, tema = null, paso = 0, cuando = 0, mudo = false;
  try { mudo = localStorage.getItem('villaride-mudo') === '1'; } catch (e) {}

  /* Al salir a otra aplicación, el iPhone corta el audio y a menudo lo deja mudo para siempre aunque diga que funciona.
     Por eso, en pantallas táctiles, el primer toque al volver monta un audio nuevo. */
  const tactil = navigator.maxTouchPoints > 0;
  let viejo = false, parado = false, dormido = false;
  function desmontar() {
    const a = ac; ac = null; viejo = false; mot = null; bufRuido = null; cuando = 0;
    for (const k in ESCAPES) ESCAPES[k].buf = null;
    try { a.close().catch(() => {}); } catch (e) {}
  }
  function dormir() { if (dormido) return; dormido = true; if (ac) { viejo = tactil; ac.suspend().catch(() => {}); } }
  function volver() { if (!dormido || document.hidden) return; dormido = false; if (ac && !parado) ac.resume().catch(() => {}); }
  document.addEventListener('visibilitychange', () => (document.hidden ? dormir() : volver()));
  addEventListener('pagehide', dormir); addEventListener('pageshow', volver);
  // Despierta con cualquier toque o tecla, no solo con los botones
  for (const e of ['touchend', 'click', 'keydown']) addEventListener(e, () => { if (ac && !parado && (viejo || ac.state !== 'running')) arrancar(); }, true);

  function arrancar() {
    if (ac && viejo) desmontar();
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      ac = new A();
      salida = ac.createGain(); salida.gain.value = mudo ? 0 : 0.5;
      const lim = ac.createDynamicsCompressor();
      salida.connect(lim); lim.connect(ac.destination);
      musicaG = ac.createGain(); musicaG.gain.value = 0.5; musicaG.connect(salida);
    }
    if (ac.state !== 'running') { // 'suspended', o 'interrupted' en el iPhone
      const a = ac;
      a.resume().catch(() => {});
      setTimeout(() => { if (a === ac && !parado && !dormido && a.state !== 'running') viejo = true; }, 700); // no despierta: el próximo toque monta otro
    }
  }
  const hz = n => 440 * 2 ** ((n - 69) / 12);

  function nota(f, t, dur, { onda = 'square', vol = 0.2, hasta = null, a = salida } = {}) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = onda; o.frequency.setValueAtTime(f, t);
    if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(a); o.start(t); o.stop(t + dur + 0.02);
  }
  let bufRuido;
  function golpeRuido(t, dur, vol, corte, a = salida) {
    if (!bufRuido) {
      bufRuido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = bufRuido.getChannelData(0);
      let v = 0;
      for (let i = 0; i < d.length; i++) { if (i % 4 === 0) v = Math.random() * 2 - 1; d[i] = v; }
    }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = bufRuido; f.type = 'lowpass'; f.frequency.value = corte;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(a); s.start(t, Math.random() * 0.5, dur + 0.02);
  }

  /* Motor: un bucle de explosiones del escape que gira más deprisa o más despacio.
     rpm va de 0 (ralentí) a 1 (a tope); null lo apaga. */
  let mot = null, tipo = 'serie';
  function motor(rpm, fuerza = 1) {
    if (!ac) return;
    const n = ac.currentTime;
    if (mot && (rpm === null || mot.tipo !== tipo)) {
      mot.g.gain.setTargetAtTime(0, n, 0.08); mot.s.stop(n + 0.6); mot = null;
    }
    if (rpm === null) return;
    const E = ESCAPES[tipo];
    if (!mot) {
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), alto = ac.createBiquadFilter(), g = ac.createGain();
      if (!E.buf) { const d = bucleMotor(E, ac.sampleRate); E.buf = ac.createBuffer(1, d.length, ac.sampleRate); E.buf.getChannelData(0).set(d); }
      s.buffer = E.buf; s.loop = true; f.type = 'lowpass'; f.Q.value = 0.6; alto.type = 'highpass'; alto.frequency.value = 55; g.gain.value = 0;
      s.connect(f); f.connect(alto); alto.connect(g); g.connect(salida); s.start();
      mot = { s, f, g, tipo };
    }
    rpm = Math.max(0, Math.min(1, rpm));
    mot.s.playbackRate.setTargetAtTime((E.giro[0] + (E.giro[1] - E.giro[0]) * rpm) / E.giro[0], n, 0.05);
    mot.f.frequency.setTargetAtTime(E.brillo * (0.45 + 0.55 * rpm), n, 0.06);
    mot.g.gain.setTargetAtTime(E.vol * fuerza * (0.75 + 0.25 * rpm), n, 0.05);
  }

  const efectos = {
    llave(t, n) { nota(520 + n * 70, t, 0.06, { onda: 'square', vol: 0.1 }); golpeRuido(t, 0.06, 0.3 + n * 0.04, 2600); nota(1500 + n * 120, t + 0.03, 0.09, { onda: 'triangle', vol: 0.09 }); },
    abre(t, n) { // cuanto más raro, más fanfarria
      golpeRuido(t, 0.35, 0.6, 2200); nota(110, t, 0.35, { onda: 'triangle', vol: 0.4, hasta: 45 });
      [[67, 72], [72, 76, 79], [72, 76, 79, 84, 88], [60, 67, 72, 76, 79, 84, 88, 91, 96]][n].forEach((k, i) => nota(hz(k), t + 0.12 + i * 0.075, 0.3, { vol: 0.15 }));
      if (n === 3) for (const k of [72, 76, 79, 84]) nota(hz(k), t + 0.85, 1.3, { vol: 0.11 });
    },
    petardo(t) { golpeRuido(t, 0.16, 0.55, 1500); nota(120, t, 0.14, { onda: 'triangle', vol: 0.4, hasta: 38 }); golpeRuido(t + 0.11, 0.08, 0.28, 2200); },
    pasa(t) { golpeRuido(t, 0.32, 0.16, 900); nota(210, t, 0.3, { onda: 'sawtooth', vol: 0.035, hasta: 120 }); },
    explosion(t) { golpeRuido(t, 0.9, 0.9, 900); golpeRuido(t, 0.25, 0.7, 4000); nota(120, t, 0.7, { onda: 'sawtooth', vol: 0.4, hasta: 28 }); },
    sirena(t) { for (let i = 0; i < 6; i++) nota(i % 2 ? 480 : 640, t + i * 0.32, 0.3, { onda: 'triangle', vol: 0.05 + 0.05 * Math.sin(Math.PI * i / 5) }); },
    foto(t) { golpeRuido(t, 0.05, 0.5, 6000); golpeRuido(t + 0.09, 0.07, 0.4, 3500); nota(1900, t + 0.18, 0.5, { onda: 'triangle', vol: 0.05, hasta: 3200 }); },
    heli(t) { for (let i = 0; i < 90; i++) golpeRuido(t + i * 0.085, 0.07, 0.14 * Math.sin(Math.PI * (i + 1) / 92), 420); },
    claxon(t) { for (const d of [0, 0.2]) { nota(392, t + d, 0.15, { vol: 0.12 }); nota(494, t + d, 0.15, { vol: 0.12 }); } },
    pelos(t) { nota(500, t, 0.18, { onda: 'triangle', vol: 0.25, hasta: 1500 }); },
    moneda(t, n) { const f = hz(83 + Math.min(n || 0, 9)); nota(f, t, 0.07, { vol: 0.13 }); nota(f * 1.335, t + 0.06, 0.2, { vol: 0.13 }); },
    carril(t) { nota(260, t, 0.08, { onda: 'triangle', vol: 0.16, hasta: 420 }); },
    golpe(t) { golpeRuido(t, 0.4, 0.6, 1400); nota(190, t, 0.35, { onda: 'sawtooth', vol: 0.28, hasta: 45 }); },
    vida(t) { [72, 76, 79, 84].forEach((n, i) => nota(hz(n), t + i * 0.07, 0.16, { vol: 0.16 })); },
    trampa(t) { [66, 65, 61, 58].forEach((n, i) => nota(hz(n), t + i * 0.09, 0.14, { onda: 'sawtooth', vol: 0.14 })); },
    ayuda(t) { [76, 81, 88].forEach((n, i) => nota(hz(n), t + i * 0.06, 0.18, { vol: 0.15 })); },
    objetivo(t) { [79, 83, 86, 91].forEach((n, i) => nota(hz(n), t + i * 0.08, 0.22, { vol: 0.15 })); },
    cuenta(t) { nota(hz(69), t, 0.14, { vol: 0.2 }); },
    ya(t) { nota(hz(81), t, 0.4, { vol: 0.2 }); golpeRuido(t, 0.3, 0.25, 700); },
    boton(t) { nota(hz(76), t, 0.06, { vol: 0.14 }); nota(hz(81), t + 0.05, 0.08, { vol: 0.14 }); },
    ganar(t) { [67, 72, 76, 79, 76, 79, 84].forEach((n, i) => nota(hz(n), t + i * 0.11, i === 6 ? 0.7 : 0.16, { vol: 0.18 })); },
    perder(t) { [67, 64, 60, 55].forEach((n, i) => nota(hz(n), t + i * 0.18, 0.3, { vol: 0.18 })); }
  };

  /* Cada compás: bajo, arpegio y melodía. El nivel solo da acordes, melodía y tempo. */
  function programar() {
    if (!ac || !tema) return;
    if (cuando < ac.currentTime - 0.3) cuando = ac.currentTime + 0.05;
    const dur = 60 / tema.bpm / 4;
    while (cuando < ac.currentTime + 0.2) {
      const compas = Math.floor(paso / 16), s = paso % 16;
      const ac0 = tema.acordes[compas % tema.acordes.length];
      if (s % 4 === 0 || s === 6 || s === 14) nota(hz(ac0[0] - 24 + (s === 14 ? 7 : 0)), cuando, dur * 1.8, { onda: 'triangle', vol: 0.55, a: musicaG });
      if (s % 2 === 0) nota(hz(ac0[(s / 2) % ac0.length]), cuando, dur * 0.9, { vol: 0.09, a: musicaG });
      const m = tema.melodia[paso % tema.melodia.length];
      if (m) nota(hz(m), cuando, dur * 2.6, { vol: 0.17, a: musicaG });
      if (s % 8 === 0) nota(130, cuando, 0.11, { onda: 'sine', vol: 0.8, hasta: 42, a: musicaG });
      if (s % 8 === 4) golpeRuido(cuando, 0.11, 0.3, 3800, musicaG);
      if (s % 2 === 0) golpeRuido(cuando, 0.03, 0.09, 9000, musicaG);
      cuando += dur; paso++;
    }
  }

  return {
    arrancar, motor, escape(id) { tipo = id; },
    toca(n, x) { if (ac && !mudo && ac.state === 'running') efectos[n](ac.currentTime + 0.005, x); },
    musica(t) {
      if (tema === t) return;
      tema = t; paso = 0; cuando = 0;
      if (reloj) clearInterval(reloj);
      reloj = t ? setInterval(programar, 50) : null;
    },
    pausa(si) { parado = si; if (!si && ac && viejo) arrancar(); if (ac) (si ? ac.suspend() : ac.resume()).catch(() => {}); },
    get mudo() { return mudo; },
    alternar() {
      mudo = !mudo;
      if (ac) salida.gain.value = mudo ? 0 : 0.5;
      try { localStorage.setItem('villaride-mudo', mudo ? '1' : '0'); } catch (e) {}
    }
  };
})();
