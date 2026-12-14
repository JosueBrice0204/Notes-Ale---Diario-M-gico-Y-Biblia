/* ==========================================================================
   Notes Ale — Motor de Audio Fuerte (1+ min, Melodías HP y Canciones Propias)
   ========================================================================== */

const AleAudio = (() => {
  let ctx = null;
  let masterOut = null;
  let loopTimer = null;
  let progressTimer = null;
  let autoStopTimer = null;
  let activeHtmlAudio = null;
  let activeObjectUrl = null;
  let testStopTimer = null;

  const MELODY_CATALOG = [
    { id: 'hedwig', label: '🦉 Tema de Hedwig (Celesta Mágica)' },
    { id: 'hogwarts', label: '🏰 Himno de Hogwarts (Solemne)' },
    { id: 'lily', label: '🌸 Tema de Lily (Piano Dulce)' },
    { id: 'patronus', label: '🦌 Expecto Patronum (Arpa Celestial)' },
    { id: 'quidditch', label: '🧹 Quidditch & Torneo (Épico)' },
    { id: 'dobby', label: '🧦 Campanas de La Madriguera' },
    { id: 'other', label: '🎵 Otros (Subir mi propia canción / melodía)' }
  ];

  function getMaster() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-14, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(6, ctx.currentTime);
        compressor.attack.setValueAtTime(0.005, ctx.currentTime);
        compressor.release.setValueAtTime(0.15, ctx.currentTime);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(1.35, ctx.currentTime);

        compressor.connect(gain);
        gain.connect(ctx.destination);
        masterOut = compressor;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return { ctx, masterOut };
  }

  function playNote(freq, startTime, duration, type = 'triangle', gainVal = 0.58) {
    const { ctx: audio, masterOut: out } = getMaster();
    if (!audio || !out) return;

    // Oscilador principal + armónico suave para sonar mucho más fuerte y claro en parlantes pequeños
    const osc = audio.createOscillator();
    const osc2 = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    const subGain = audio.createGain();
    subGain.gain.setValueAtTime(0.25, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainVal, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    osc2.connect(subGain);
    subGain.connect(gain);
    gain.connect(out);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration + 0.03);
    osc2.stop(startTime + duration + 0.03);
  }

  function getSequence(soundName) {
    switch (soundName) {
      case 'hogwarts':
        return {
          wave: 'triangle',
          lenMs: 4200,
          notes: [
            [392.0, 0.0, 0.45],
            [523.25, 0.46, 0.45],
            [659.25, 0.92, 0.45],
            [587.33, 1.4, 0.35],
            [523.25, 1.78, 0.55],
            [783.99, 2.38, 0.72],
            [659.25, 3.15, 0.85]
          ]
        };
      case 'lily':
        return {
          wave: 'sine',
          lenMs: 4500,
          notes: [
            [440.0, 0.0, 0.55],
            [523.25, 0.55, 0.5],
            [659.25, 1.05, 0.65],
            [587.33, 1.72, 0.45],
            [523.25, 2.2, 0.55],
            [493.88, 2.78, 0.6],
            [440.0, 3.4, 0.9]
          ]
        };
      case 'patronus':
        return {
          wave: 'sine',
          lenMs: 3600,
          notes: [
            [523.25, 0.0, 0.32],
            [659.25, 0.24, 0.32],
            [783.99, 0.48, 0.32],
            [1046.5, 0.72, 0.52],
            [987.77, 1.28, 0.35],
            [783.99, 1.65, 0.35],
            [880.0, 2.02, 0.42],
            [1174.66, 2.48, 0.9]
          ]
        };
      case 'quidditch':
        return {
          wave: 'sawtooth',
          lenMs: 3400,
          notes: [
            [587.33, 0.0, 0.25],
            [587.33, 0.28, 0.25],
            [783.99, 0.56, 0.45],
            [880.0, 1.05, 0.28],
            [987.77, 1.35, 0.5],
            [880.0, 1.9, 0.28],
            [1174.66, 2.22, 0.85]
          ]
        };
      case 'dobby':
      case 'chime':
        return {
          wave: 'triangle',
          lenMs: 3200,
          notes: [
            [523.25, 0.0, 0.36],
            [659.25, 0.25, 0.36],
            [783.99, 0.5, 0.36],
            [1046.5, 0.78, 0.55],
            [783.99, 1.4, 0.32],
            [1046.5, 1.75, 0.95]
          ]
        };
      case 'hedwig':
      default:
        return {
          wave: 'triangle',
          lenMs: 4300,
          notes: [
            [493.88, 0.0, 0.36],
            [659.25, 0.38, 0.54],
            [783.99, 0.94, 0.28],
            [739.99, 1.24, 0.36],
            [659.25, 1.62, 0.62],
            [987.77, 2.28, 0.38],
            [880.0, 2.68, 0.68],
            [739.99, 3.4, 0.76]
          ]
        };
    }
  }

  function playPattern(soundName = 'hedwig') {
    const { ctx: audio } = getMaster();
    if (!audio) return 4000;
    const now = audio.currentTime + 0.04;
    const seq = getSequence(soundName);
    seq.notes.forEach(([f, off, dur]) => {
      playNote(f, now + off, dur, seq.wave, 0.62);
    });
    return seq.lenMs;
  }

  async function playCustomAudio(customAudioId, loop = false) {
    stopHtmlAudio();
    if (!customAudioId) return false;
    try {
      const rec = await AleDB.idbGet('customAudio', customAudioId);
      if (!rec) return false;
      const src = rec.blob ? (activeObjectUrl = URL.createObjectURL(rec.blob)) : rec.dataUrl;
      if (!src) return false;
      const audioEl = new Audio(src);
      audioEl.volume = 1.0;
      audioEl.loop = loop;
      activeHtmlAudio = audioEl;
      await audioEl.play();
      return true;
    } catch (err) {
      console.warn('No se pudo reproducir audio personalizado:', err);
      return false;
    }
  }

  function stopHtmlAudio() {
    if (activeHtmlAudio) {
      try {
        activeHtmlAudio.pause();
        activeHtmlAudio.currentTime = 0;
      } catch (_) {}
      activeHtmlAudio = null;
    }
    if (activeObjectUrl) {
      URL.revokeObjectURL(activeObjectUrl);
      activeObjectUrl = null;
    }
  }

  async function previewSound(soundName = 'hedwig', customAudioId = '') {
    stopAlarmLoop();
    if (soundName === 'other' && customAudioId) {
      const ok = await playCustomAudio(customAudioId, false);
      if (ok) {
        testStopTimer = setTimeout(() => stopHtmlAudio(), 8000);
        return;
      }
    }
    playPattern(soundName);
  }

  async function startAlarmLoop(soundName = 'hedwig', customAudioId = '', onTick = null) {
    stopAlarmLoop();
    const MIN_RING_SECONDS = 65; // Más de 1 minuto sonando fuerte
    let elapsed = 0;

    if (onTick) onTick(elapsed, MIN_RING_SECONDS);
    progressTimer = setInterval(() => {
      elapsed++;
      if (onTick) onTick(elapsed, MIN_RING_SECONDS);
    }, 1000);

    let playingCustom = false;
    if (soundName === 'other' && customAudioId) {
      playingCustom = await playCustomAudio(customAudioId, true);
    }

    if (!playingCustom) {
      const intervalMs = playPattern(soundName);
      loopTimer = setInterval(() => {
        playPattern(soundName);
      }, intervalMs);
    }

    // Seguridad: mantiene sonando fuerte por al menos 75 segundos si nadie la detiene
    autoStopTimer = setTimeout(() => {
      stopAlarmLoop();
    }, 75000);
  }

  function stopAlarmLoop() {
    if (loopTimer) { clearInterval(loopTimer); loopTimer = null; }
    if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
    if (autoStopTimer) { clearTimeout(autoStopTimer); autoStopTimer = null; }
    if (testStopTimer) { clearTimeout(testStopTimer); testStopTimer = null; }
    stopHtmlAudio();
  }

  return {
    MELODY_CATALOG,
    playPattern,
    previewSound,
    startAlarmLoop,
    stopAlarmLoop
  };
})();
