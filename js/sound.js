// Small synthesized sounds (no audio files). Muted state is remembered in this browser.
const KEY = "bookmoves:muted";
let ctx = null;
let muted = (() => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } })();

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem(KEY, m ? "1" : "0"); } catch { /* no storage */ }
}

function audio() {
  if (muted) return null;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch { return null; }
}

function tone(freq, start, dur, { type = "sine", gain = 0.18, slide = 0 } = {}) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// A wooden "tock" for a piece landing.
function knock(start = 0, pitch = 1) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const len = 0.06;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 900 * pitch;
  f.Q.value = 2.5;
  const g = a.createGain();
  g.gain.value = 0.9;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  move: () => knock(0, 1),
  opponent: () => knock(0, 0.8),
  correct: (combo = 0) => {
    knock(0, 1.1);
    const base = 660 * Math.pow(1.06, Math.min(combo, 12)); // rises as the streak grows
    tone(base, 0.03, 0.18, { gain: 0.12 });
    tone(base * 1.5, 0.09, 0.22, { gain: 0.09 });
  },
  wrong: () => { tone(180, 0, 0.22, { type: "square", gain: 0.06, slide: 0.7 }); },
  seal: () => {
    knock(0, 0.5); knock(0.02, 0.45);
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12 + i * 0.09, 0.35, { gain: 0.1 }));
  },
  tier: (n) => {
    const notes = [392, 523, 659, 784, 988, 1175].slice(0, 2 + n);
    notes.forEach((f, i) => tone(f, i * 0.06, 0.2, { type: "triangle", gain: 0.09 }));
  },
};
