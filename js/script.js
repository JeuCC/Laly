(() => {
  'use strict';

  /* =====================================================
     Configuración rápida
     - nombre: escribe aquí el nombre de la persona (opcional)
     - la canción se cambia en index.html (etiqueta <source>)
     ===================================================== */
  const CONFIG = {
    nombre: ''
  };

  const $ = (selector, contexto = document) => contexto.querySelector(selector);

  const reproductor = $('#tocadiscos');
  const btnPlay = $('#btn-play');
  const audio = $('#cancion');
  const volumen = $('#volumen');
  const estado = $('#estado-audio');
  const pista = $('#pista-audio');
  const fondo = $('#fondo');
  const sobre = $('#sobre');
  const velo = $('#velo');
  const btnCerrar = $('#cerrar');
  const confeti = $('#confeti');

  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BEAT = 0.52;
  const RUTA_CANCION = 'musica/jose-jose.mp3';

  /* =====================================================
     Nombre opcional en la carta
     ===================================================== */
  if (CONFIG.nombre.trim()) {
    $('#carta-para').textContent = 'Para ' + CONFIG.nombre.trim();
  }

  /* =====================================================
     Decoración flotante
     ===================================================== */
  function crearFlotantes() {
    if (reducido) return;

    const simbolos = ['♪', '♫', '♡', '✦', '♪', '♫'];
    const fragmento = document.createDocumentFragment();

    for (let i = 0; i < 18; i++) {
      const el = document.createElement('span');
      el.className = 'flotante';
      el.textContent = simbolos[Math.floor(Math.random() * simbolos.length)];
      el.style.left = (Math.random() * 100).toFixed(2) + '%';
      el.style.fontSize = (13 + Math.random() * 20).toFixed(1) + 'px';
      el.style.animationDuration = (18 + Math.random() * 20).toFixed(1) + 's';
      el.style.animationDelay = (-Math.random() * 30).toFixed(1) + 's';
      el.style.setProperty('--deriva', Math.round(Math.random() * 80 - 40) + 'px');
      el.style.setProperty('--op', (0.22 + Math.random() * 0.35).toFixed(2));
      fragmento.appendChild(el);
    }

    fondo.appendChild(fragmento);
  }

  crearFlotantes();

  /* =====================================================
     Volumen
     ===================================================== */
  let valorVolumen = Number(volumen.value) / 100;
  let ctxAudio = null;
  let gananciaMaestra = null;

  function aplicarVolumen() {
    valorVolumen = Number(volumen.value) / 100;
    volumen.style.setProperty('--val', volumen.value + '%');
    audio.volume = valorVolumen;

    if (ctxAudio && gananciaMaestra) {
      gananciaMaestra.gain.setTargetAtTime(valorVolumen * 0.9, ctxAudio.currentTime, 0.05);
    }
  }

  volumen.addEventListener('input', aplicarVolumen);
  aplicarVolumen();

  /* =====================================================
     Reproductor de audio
     ===================================================== */
  let sonando = false;
  let respaldo = false;
  let iniciando = false;
  let temporizadorMelodia = null;
  let notasProgramadas = [];

  function marcarSonando(activo, mensaje) {
    sonando = activo;
    reproductor.classList.toggle('sonando', activo);
    btnPlay.setAttribute('aria-pressed', String(activo));
    btnPlay.setAttribute('aria-label', activo ? 'Pausar música' : 'Reproducir música');
    if (mensaje) estado.textContent = mensaje;
  }

  function crearContextoAudio() {
    if (ctxAudio) return;

    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;

    ctxAudio = new Ctor();

    gananciaMaestra = ctxAudio.createGain();
    gananciaMaestra.gain.value = valorVolumen * 0.9;

    const filtro = ctxAudio.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 3400;
    filtro.Q.value = 0.4;

    gananciaMaestra.connect(filtro);
    filtro.connect(ctxAudio.destination);

    // Pequeña reverberación para que suene cálido
    const delay = ctxAudio.createDelay(1);
    delay.delayTime.value = 0.29;

    const feedback = ctxAudio.createGain();
    feedback.gain.value = 0.24;

    const mezcla = ctxAudio.createGain();
    mezcla.gain.value = 0.16;

    filtro.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(mezcla);
    mezcla.connect(ctxAudio.destination);
  }

  function reproducirGrabacion() {
    if (iniciando) return;

    // Desbloquea el audio en móviles dentro del gesto del usuario
    crearContextoAudio();
    if (ctxAudio && ctxAudio.state === 'suspended') {
      ctxAudio.resume().catch(() => {});
    }

    // Sin archivo disponible (error o NETWORK_NO_SOURCE = 3)
    const sinFuente =
      audio.error ||
      audio.networkState === HTMLMediaElement.NETWORK_NO_SOURCE ||
      audio.networkState === HTMLMediaElement.NETWORK_EMPTY;

    if (sinFuente) {
      iniciarRespaldo();
      return;
    }

    iniciando = true;
    btnPlay.disabled = true;

    let resuelto = false;

    const pasarARespaldo = () => {
      if (resuelto) return;
      resuelto = true;
      window.clearTimeout(limite);
      iniciando = false;
      btnPlay.disabled = false;
      audio.pause();
      iniciarRespaldo();
    };

    const limite = window.setTimeout(() => {
      if (!resuelto && audio.readyState < 2) {
        pasarARespaldo();
      }
    }, 2500);

    audio.play()
      .then(() => {
        if (resuelto) {
          audio.pause();
          return;
        }
        resuelto = true;
        window.clearTimeout(limite);
        iniciando = false;
        btnPlay.disabled = false;
        respaldo = false;
        pista.hidden = true;
        marcarSonando(true, 'Sonando: José José');
      })
      .catch(() => {
        pasarARespaldo();
      });
  }

  function iniciarRespaldo() {
    respaldo = true;
    pista.hidden = false;
    pista.textContent = 'Aún no está la canción de José José (' + RUTA_CANCION +
      '). Mientras tanto suena una melodía de cumpleaños.';

    crearContextoAudio();

    if (!ctxAudio) {
      marcarSonando(false, 'Tu navegador no permite reproducir audio');
      return;
    }

    ctxAudio.resume()
      .then(() => {
        detenerMelodia();
        programarMelodia(ctxAudio.currentTime + 0.15);
        marcarSonando(true, 'Melodía de cumpleaños');
      })
      .catch(() => {
        marcarSonando(false, 'Pulsa de nuevo para escuchar la melodía');
      });
  }

  function reanudarRespaldo() {
    if (!ctxAudio) {
      iniciarRespaldo();
      return;
    }

    ctxAudio.resume()
      .then(() => {
        detenerMelodia();
        programarMelodia(ctxAudio.currentTime + 0.12);
        marcarSonando(true, 'Melodía de cumpleaños');
      })
      .catch(() => {});
  }

  function pausarTodo() {
    audio.pause();
    detenerMelodia();

    marcarSonando(
      false,
      respaldo
        ? 'Melodía en pausa · pulsa play para continuar'
        : 'En pausa · pulsa play para continuar'
    );
  }

  btnPlay.addEventListener('click', () => {
    if (sonando) {
      pausarTodo();
      return;
    }

    if (respaldo) {
      reanudarRespaldo();
      return;
    }

    reproducirGrabacion();
  });

  /* =====================================================
     Melodía de respaldo (caja de música)
     ===================================================== */
  const MELODIA = [
    [67, 0, 0.55], [67, 0.5, 0.55], [69, 1, 1.1], [67, 2, 1.1], [72, 3, 1.1], [71, 4, 2],
    [67, 6, 0.55], [67, 6.5, 0.55], [69, 7, 1.1], [67, 8, 1.1], [74, 9, 1.1], [72, 10, 2],
    [67, 12, 0.55], [67, 12.5, 0.55], [79, 13, 1.1], [76, 14, 1.1], [72, 15, 1.1], [71, 16, 1.1], [69, 17, 1.1],
    [77, 18, 0.55], [77, 18.5, 0.55], [76, 19, 1.1], [72, 20, 1.1], [74, 21, 1.1], [72, 22, 2]
  ];

  const ACORDES = [
    [48, 55, 0, 3], [55, 62, 3, 3],
    [48, 55, 6, 3], [55, 62, 9, 3],
    [48, 55, 12, 3], [53, 60, 15, 3],
    [53, 60, 18, 3], [55, 62, 21, 1.5],
    [48, 55, 22.5, 1.5]
  ];

  function midiAFrecuencia(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function tocarNota(midi, cuando, duracion, volumenNota) {
    if (!ctxAudio) return;

    const frecuencia = midiAFrecuencia(midi);
    const ganancia = ctxAudio.createGain();
    const osc = ctxAudio.createOscillator();
    const armonico = ctxAudio.createOscillator();
    const gananciaArmonico = ctxAudio.createGain();

    osc.type = 'sine';
    osc.frequency.value = frecuencia;
    armonico.type = 'triangle';
    armonico.frequency.value = frecuencia * 2;
    gananciaArmonico.gain.value = 0.16;

    ganancia.gain.setValueAtTime(0.0001, cuando);
    ganancia.gain.exponentialRampToValueAtTime(volumenNota, cuando + 0.02);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion);

    osc.connect(ganancia);
    armonico.connect(gananciaArmonico);
    gananciaArmonico.connect(ganancia);
    ganancia.connect(gananciaMaestra);

    osc.start(cuando);
    armonico.start(cuando);
    osc.stop(cuando + duracion + 0.1);
    armonico.stop(cuando + duracion + 0.1);

    notasProgramadas.push(osc, armonico);
  }

  function tocarPad(midi, cuando, duracion, volumenNota) {
    if (!ctxAudio) return;

    const osc = ctxAudio.createOscillator();
    const ganancia = ctxAudio.createGain();

    osc.type = 'sine';
    osc.frequency.value = midiAFrecuencia(midi);

    ganancia.gain.setValueAtTime(0.0001, cuando);
    ganancia.gain.linearRampToValueAtTime(volumenNota, cuando + 0.6);
    ganancia.gain.setValueAtTime(volumenNota, cuando + Math.max(0.6, duracion - 0.8));
    ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + duracion);

    osc.connect(ganancia);
    ganancia.connect(gananciaMaestra);
    osc.start(cuando);
    osc.stop(cuando + duracion + 0.05);

    notasProgramadas.push(osc);
  }

  function programarMelodia(inicio) {
    const t0 = inicio;

    MELODIA.forEach(([midi, beat, duracion]) => {
      tocarNota(midi, t0 + beat * BEAT, duracion * BEAT + 0.35, 0.13);
    });

    ACORDES.forEach(([raiz, quinta, beat, duracion]) => {
      const t = t0 + beat * BEAT;
      const d = duracion * BEAT + 0.2;
      tocarPad(raiz, t, d, 0.035);
      tocarPad(quinta, t, d, 0.022);
    });

    const total = 24 * BEAT;
    const espera = Math.max(200, (t0 + total - ctxAudio.currentTime - 0.25) * 1000);

    temporizadorMelodia = window.setTimeout(() => {
      if (!sonando || !respaldo || !ctxAudio) return;
      programarMelodia(ctxAudio.currentTime + 0.05);
    }, espera);
  }

  function detenerMelodia() {
    if (temporizadorMelodia) {
      window.clearTimeout(temporizadorMelodia);
      temporizadorMelodia = null;
    }

    if (!ctxAudio) return;

    notasProgramadas.forEach((nodo) => {
      try {
        nodo.stop(ctxAudio.currentTime);
      } catch (error) {
        /* el nodo ya terminó */
      }
      try {
        nodo.disconnect();
      } catch (error) {
        /* sin conexiones pendientes */
      }
    });

    notasProgramadas = [];
  }

  /* =====================================================
     Carta
     ===================================================== */
  let abriendo = false;
  let temporizadorConfeti = null;

  function lanzarConfeti() {
    if (reducido) return;

    const colores = ['#d8ac63', '#f0d29b', '#a9454c', '#fdf6e9', '#c98b8f', '#7a2e35'];
    window.clearTimeout(temporizadorConfeti);
    confeti.innerHTML = '';

    for (let i = 0; i < 46; i++) {
      const pieza = document.createElement('span');
      pieza.className = 'confeti-pieza';
      pieza.style.left = (Math.random() * 100).toFixed(2) + '%';
      pieza.style.width = (5 + Math.random() * 7).toFixed(1) + 'px';
      pieza.style.height = (8 + Math.random() * 10).toFixed(1) + 'px';
      pieza.style.background = colores[Math.floor(Math.random() * colores.length)];
      pieza.style.animationDuration = (2.6 + Math.random() * 2.4).toFixed(2) + 's';
      pieza.style.animationDelay = (Math.random() * 0.9).toFixed(2) + 's';
      pieza.style.setProperty('--deriva', Math.round(Math.random() * 160 - 80) + 'px');
      pieza.style.setProperty('--giro', Math.round(Math.random() * 900 - 450) + 'deg');

      if (Math.random() > 0.6) {
        pieza.style.borderRadius = '50%';
      }

      confeti.appendChild(pieza);
    }

    temporizadorConfeti = window.setTimeout(() => {
      confeti.innerHTML = '';
    }, 7000);
  }

  function abrirCarta() {
    if (abriendo || velo.classList.contains('abierto')) return;

    abriendo = true;
    sobre.classList.add('abierto');
    sobre.setAttribute('aria-expanded', 'true');

    window.setTimeout(() => {
      velo.removeAttribute('inert');
      velo.classList.add('abierto');
      velo.setAttribute('aria-hidden', 'false');
      document.body.classList.add('sin-scroll');
      lanzarConfeti();
      abriendo = false;
      window.setTimeout(() => btnCerrar.focus(), 380);
    }, reducido ? 30 : 520);
  }

  function cerrarCarta() {
    if (!velo.classList.contains('abierto')) return;

    velo.classList.remove('abierto');
    velo.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('sin-scroll');
    sobre.setAttribute('aria-expanded', 'false');
    confeti.innerHTML = '';

    window.setTimeout(() => {
      if (!velo.classList.contains('abierto')) {
        velo.setAttribute('inert', '');
        sobre.classList.remove('abierto');
      }
    }, reducido ? 30 : 500);

    sobre.focus({ preventScroll: true });
  }

  sobre.addEventListener('click', abrirCarta);
  btnCerrar.addEventListener('click', cerrarCarta);

  velo.addEventListener('click', (evento) => {
    if (evento.target === velo) cerrarCarta();
  });

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && velo.classList.contains('abierto')) {
      cerrarCarta();
      return;
    }

    if (evento.key !== 'Tab' || !velo.classList.contains('abierto')) return;

    const enfocables = velo.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    if (!enfocables.length) return;

    const primero = enfocables[0];
    const ultimo = enfocables[enfocables.length - 1];

    if (evento.shiftKey && document.activeElement === primero) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primero.focus();
    }
  });
})();
