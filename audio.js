// Moteur audio procédural (Web Audio API, zéro dépendance)
// Effets sonores expressifs avec variation de hauteur + douce boîte à musique hivernale.

const AudioFX = (() => {
  let ac = null;
  let master = null;
  let noiseBuf = null;
  let muted = localStorage.getItem("gingerbreadMuted") === "1";
  let coinCombo = 0;
  let lastCoinTime = 0;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (muted) return false;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.42;
      master.connect(ac.destination);
      // Bruit blanc court pré-généré pour neige / pas / impacts
      const len = Math.floor(ac.sampleRate * 0.5);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      startMusic();
    }
    if (ac.state === "suspended") ac.resume().catch(() => {});
    return true;
  }

  function unlock() {
    if (!muted) ensure();
  }

  function toggleMute() {
    muted = !muted;
    localStorage.setItem("gingerbreadMuted", muted ? "1" : "0");
    if (master && ac) {
      master.gain.setTargetAtTime(muted ? 0 : 0.42, ac.currentTime, 0.03);
    } else if (!muted) {
      ensure();
    }
    return muted;
  }

  function isMuted() { return muted; }

  function playTone(freq, freqEnd, dur, type = "sine", vol = 0.16, delay = 0) {
    if (!ensure()) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.012, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function playNoise(dur, filterFreq, q = 1.5, vol = 0.08, delay = 0) {
    if (!ensure() || !noiseBuf) return;
    const t0 = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const flt = ac.createBiquadFilter();
    flt.type = "bandpass";
    flt.frequency.setValueAtTime(filterFreq, t0);
    flt.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start(t0, Math.random() * 0.25, dur + 0.02);
  }

  function jump(isDouble = false) {
    const jitter = 0.96 + Math.random() * 0.08;
    if (!isDouble) {
      playTone(250 * jitter, 520 * jitter, 0.13, "triangle", 0.16);
      playNoise(0.07, 1400, 1.2, 0.04);
    } else {
      playTone(420 * jitter, 760 * jitter, 0.14, "sine", 0.15);
      playTone(840 * jitter, 1180 * jitter, 0.12, "triangle", 0.08, 0.03);
      playNoise(0.08, 2400, 2.0, 0.035);
    }
  }

  function land(impactSpeed = 400, onIce = false) {
    const k = Math.min(1, Math.max(0.25, impactSpeed / 800));
    playTone(115, 55, 0.09, "sine", 0.14 * k);
    playNoise(0.08, onIce ? 3400 : 950, onIce ? 3.2 : 1.4, 0.07 * k);
  }

  function step(onIce = false) {
    const pitch = (onIce ? 2900 : 880) * (0.88 + Math.random() * 0.24);
    playNoise(0.045, pitch, onIce ? 3.5 : 1.8, onIce ? 0.035 : 0.042);
  }

  function coin(isDiamond = false) {
    const now = performance.now();
    if (now - lastCoinTime < 900) coinCombo = Math.min(coinCombo + 1, 8);
    else coinCombo = 0;
    lastCoinTime = now;
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5, 1567.98];
    const base = pentatonic[coinCombo];
    if (isDiamond) {
      playTone(783.99, 783.99, 0.22, "sine", 0.14, 0);
      playTone(1046.5, 1046.5, 0.24, "sine", 0.14, 0.055);
      playTone(1318.5, 1318.5, 0.28, "triangle", 0.12, 0.11);
      playTone(1567.98, 1567.98, 0.38, "sine", 0.15, 0.165);
    } else {
      playTone(base, base * 1.01, 0.11, "sine", 0.13, 0);
      playTone(base * 1.5, base * 1.52, 0.16, "triangle", 0.09, 0.045);
    }
  }

  function spring() {
    playTone(190, 740, 0.24, "sine", 0.2);
    playTone(380, 960, 0.22, "triangle", 0.1, 0.03);
    playNoise(0.09, 2000, 1.5, 0.05);
  }

  function stomp(isGrinch = false) {
    if (isGrinch) {
      playTone(180, 480, 0.18, "triangle", 0.18);
      playTone(165, 88, 0.22, "sawtooth", 0.07, 0.04);
      playNoise(0.11, 700, 1.1, 0.08);
    } else {
      playTone(160, 62, 0.12, "sine", 0.2);
      playTone(460, 690, 0.12, "triangle", 0.11, 0.03);
      playNoise(0.12, 1300, 1.3, 0.09);
    }
  }

  function hurt() {
    playTone(300, 95, 0.26, "sawtooth", 0.11);
    playTone(210, 65, 0.30, "triangle", 0.14, 0.02);
    playNoise(0.18, 650, 1.0, 0.09);
  }

  function win() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.46, 0.56];
    const durs = [0.2, 0.2, 0.22, 0.26, 0.16, 0.55];
    for (let i = 0; i < notes.length; i++) {
      playTone(notes[i], notes[i], durs[i], "triangle", 0.15, times[i]);
      playTone(notes[i] * 2, notes[i] * 2, durs[i] * 0.7, "sine", 0.05, times[i]);
    }
  }

  function click() {
    playTone(680, 880, 0.055, "sine", 0.08);
  }

  // Douce mélodie hivernale en boîte à musique (très légère, chaleureuse)
  function startMusic() {
    if (musicTimer) return;
    // Motif cristallin en Fa majeur / Lydien (notes en Hz, 0 = silence)
    const melody = [
      698.46, 0, 880.0, 0, 1046.5, 0, 987.77, 880.0,
      783.99, 0, 659.25, 0, 587.33, 0, 698.46, 0,
      698.46, 0, 880.0, 0, 1174.66, 0, 1046.5, 880.0,
      783.99, 0, 880.0, 698.46, 659.25, 0, 0, 0,
    ];
    const bass = [
      174.61, 0, 0, 0, 261.63, 0, 0, 0,
      196.00, 0, 0, 0, 220.00, 0, 0, 0,
      174.61, 0, 0, 0, 233.08, 0, 0, 0,
      261.63, 0, 0, 0, 196.00, 0, 0, 0,
    ];
    musicTimer = setInterval(() => {
      if (muted || !ac || ac.state !== "running") return;
      const idx = musicStep % melody.length;
      const m = melody[idx];
      const b = bass[idx];
      if (m > 0) {
        playTone(m, m, 0.42, "sine", 0.028);
        playTone(m * 2, m * 2, 0.18, "sine", 0.009);
      }
      if (b > 0) {
        playTone(b, b, 0.72, "triangle", 0.022);
      }
      musicStep++;
    }, 340);
  }

  return { unlock, toggleMute, isMuted, jump, land, step, coin, spring, stomp, hurt, win, click };
})();
