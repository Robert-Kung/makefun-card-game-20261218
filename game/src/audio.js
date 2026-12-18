// audio.js — procedural Web Audio synthesiser: every sound is generated, no audio files.
// The context is created lazily on the first user gesture so browsers never block it.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let seed = 12345;
    for (let i = 0; i < data.length; i += 1) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      data[i] = (seed / 0x7fffffff) * 2 - 1;
    }
    return ctx;
  }

  function envelope(node, at, attack, hold, release, peak) {
    node.gain.setValueAtTime(0.0001, at);
    node.gain.exponentialRampToValueAtTime(peak, at + attack);
    node.gain.setValueAtTime(peak, at + attack + hold);
    node.gain.exponentialRampToValueAtTime(0.0001, at + attack + hold + release);
  }

  function tone({ freq, type = 'sine', at = 0, dur = 0.2, peak = 0.3, slideTo = null, attack = 0.005 }) {
    const c = ctx;
    const start = c.currentTime + at;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    envelope(amp, start, attack, dur * 0.25, dur * 0.75, peak);
    osc.connect(amp).connect(master);
    osc.start(start);
    osc.stop(start + attack + dur + 0.05);
  }

  function noise({ at = 0, dur = 0.15, peak = 0.3, freq = 1800, sweepTo = null, q = 1.2, type = 'bandpass' }) {
    const c = ctx;
    const start = c.currentTime + at;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = c.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, start);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, start + dur);
    const amp = c.createGain();
    envelope(amp, start, 0.004, dur * 0.2, dur * 0.8, peak);
    src.connect(filter).connect(amp).connect(master);
    src.start(start, Math.random() * 0.5);
    src.stop(start + dur + 0.05);
  }

  const SOUNDS = {
    deal: () => noise({ dur: 0.16, peak: 0.35, freq: 900, sweepTo: 4200, q: 0.9 }),
    hover: () => tone({ freq: 1900, type: 'triangle', dur: 0.04, peak: 0.06 }),
    select: () => {
      tone({ freq: 660, type: 'triangle', dur: 0.08, peak: 0.14 });
      tone({ freq: 990, type: 'triangle', at: 0.04, dur: 0.08, peak: 0.1 });
    },
    snap: () => {
      tone({ freq: 160, type: 'sine', dur: 0.14, peak: 0.5, slideTo: 60 });
      noise({ dur: 0.05, peak: 0.3, freq: 3200, q: 2 });
    },
    flip: () => {
      noise({ dur: 0.06, peak: 0.25, freq: 2600, q: 3 });
      noise({ at: 0.07, dur: 0.05, peak: 0.2, freq: 3800, q: 3 });
    },
    chime: () => {
      tone({ freq: 1318.5, dur: 0.5, peak: 0.16 });
      tone({ freq: 1975.5, at: 0.06, dur: 0.6, peak: 0.12 });
    },
    combo: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ freq: f, type: 'triangle', at: i * 0.05, dur: 0.6, peak: 0.13 })),
    hit: () => {
      tone({ freq: 110, type: 'square', dur: 0.18, peak: 0.12, slideTo: 55 });
      noise({ dur: 0.2, peak: 0.35, freq: 600, sweepTo: 200, type: 'lowpass', q: 0.7 });
    },
    error: () => tone({ freq: 180, type: 'sawtooth', dur: 0.14, peak: 0.08, slideTo: 140 }),
    victory: () => {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      notes.forEach((f, i) => tone({ freq: f, type: 'triangle', at: i * 0.12, dur: i === notes.length - 1 ? 1.2 : 0.22, peak: 0.16 }));
      [261.63, 329.63, 392].forEach((f) => tone({ freq: f, type: 'sine', at: 0.84, dur: 1.4, peak: 0.1 }));
    },
    defeat: () => {
      tone({ freq: 196, type: 'sawtooth', dur: 1.1, peak: 0.09, slideTo: 130, attack: 0.08 });
      tone({ freq: 146.8, type: 'sawtooth', at: 0.35, dur: 1.4, peak: 0.08, slideTo: 98, attack: 0.1 });
      noise({ at: 0.1, dur: 1.4, peak: 0.08, freq: 300, type: 'lowpass', q: 0.5 });
    },
  };

  return {
    /** Call from a user gesture: creates/resumes the audio context. */
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },
    play(name) {
      if (muted || !ctx || ctx.state !== 'running' || !SOUNDS[name]) return;
      SOUNDS[name]();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.02);
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
