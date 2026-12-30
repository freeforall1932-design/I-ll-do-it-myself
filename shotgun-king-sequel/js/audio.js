/* Tiny Web Audio synth for shotgun blasts and UI feedback */
(function (global) {
  'use strict';

  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function noise(duration, gainVal, filterFreq, type) {
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * duration);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filt = c.createBiquadFilter();
    filt.type = type || 'lowpass';
    filt.frequency.value = filterFreq || 1400;
    const gain = c.createGain();
    gain.gain.setValueAtTime(gainVal, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    src.connect(filt).connect(gain).connect(c.destination);
    src.start();
  }

  function tone(freq, endFreq, duration, gainVal, type) {
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), c.currentTime + duration);
    gain.gain.setValueAtTime(gainVal, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + duration + 0.02);
  }

  const Sfx = {
    isMuted: () => muted,
    toggle: function () { muted = !muted; return muted; },
    blast: function () {
      noise(0.26, 0.35, 1900, 'lowpass');
      tone(140, 38, 0.22, 0.18, 'sawtooth');
    },
    reload: function () {
      tone(620, 880, 0.06, 0.08, 'square');
      setTimeout(function () { tone(880, 1180, 0.07, 0.08, 'square'); }, 75);
    },
    empty: function () { tone(160, 120, 0.07, 0.07, 'square'); },
    hit: function () { noise(0.1, 0.16, 900); tone(220, 90, 0.1, 0.1, 'triangle'); },
    kill: function () {
      noise(0.18, 0.2, 1200);
      tone(520, 140, 0.18, 0.12, 'square');
    },
    hurt: function () {
      noise(0.2, 0.24, 600);
      tone(180, 55, 0.25, 0.16, 'sawtooth');
    },
    move: function () { tone(240, 300, 0.05, 0.05, 'triangle'); },
    step: function () {
      tone(320, 700, 0.1, 0.07, 'sine');
      setTimeout(function () { tone(500, 900, 0.12, 0.06, 'sine'); }, 70);
    },
    level: function () {
      [392, 523, 659, 784].forEach(function (f, i) {
        setTimeout(function () { tone(f, f * 1.02, 0.18, 0.09, 'square'); }, i * 90);
      });
    },
    card: function () { tone(440, 660, 0.1, 0.08, 'triangle'); },
    over: function () {
      [330, 262, 196, 131].forEach(function (f, i) {
        setTimeout(function () { tone(f, f * 0.9, 0.28, 0.1, 'sawtooth'); }, i * 160);
      });
    },
    ui: function () { tone(500, 560, 0.04, 0.04, 'square'); }
  };

  global.Sfx = Sfx;
})(window);
