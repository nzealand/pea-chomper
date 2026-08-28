// Small original WebAudio synth. No sampled or copied sound effects.
const GameAudio = (() => {
  let ctx = null;

  function ensureCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }

  function beep({ freq = 440, duration = 0.08, type = "square", gain = 0.05, slideTo = null }) {
    const ac = ensureCtx();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.linearRampToValueAtTime(slideTo, ac.currentTime + duration);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  }

  return {
    chomp() { beep({ freq: 220, duration: 0.05, type: "square", gain: 0.04 }); },
    pea() { beep({ freq: 660, duration: 0.05, type: "triangle", gain: 0.05 }); },
    powerPea() { beep({ freq: 300, duration: 0.25, type: "sawtooth", gain: 0.06, slideTo: 500 }); },
    eatGhost() { beep({ freq: 880, duration: 0.15, type: "square", gain: 0.06, slideTo: 220 }); },
    lifeLost() { beep({ freq: 300, duration: 0.4, type: "sawtooth", gain: 0.07, slideTo: 60 }); },
    win() { beep({ freq: 440, duration: 0.5, type: "triangle", gain: 0.06, slideTo: 880 }); },
    resume() { ensureCtx().resume(); }
  };
})();
