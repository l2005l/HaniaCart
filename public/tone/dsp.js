// HaniaTone: the sound maths, kept apart from the page so it can be tested with made-up sounds.
export const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const SOLFEGE = ['דו', 'דו♯', 'רה', 'רה♯', 'מי', 'פה', 'פה♯', 'סול', 'סול♯', 'לה', 'לה♯', 'סי'];
export const midiToFreq = (m, a4 = 440) => a4 * Math.pow(2, (m - 69) / 12);
export function freqToNote(f, a4 = 440) {
  const x = 69 + 12 * Math.log2(f / a4), midi = Math.round(x), cents = Math.round((x - midi) * 100);
  return { midi, cents, name: NAMES[((midi % 12) + 12) % 12], solfege: SOLFEGE[((midi % 12) + 12) % 12], octave: Math.floor(midi / 12) - 1, freq: f };
}
export const noteLabel = (midi) => NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
// "E2" -> 40
export function parseNote(s) {
  const m = /^([A-G])([♯#b]?)(-?\d)$/.exec(s); if (!m) return null;
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === 'b' ? -1 : m[2] ? 1 : 0);
  return base + (+m[3] + 1) * 12;
}

// Pitch of a short piece of sound (YIN): returns Hz, or null when it is quiet or not a clear note.
export function detectPitch(buf, sr, opts = {}) {
  const N = buf.length, W = N >> 1, minF = opts.minF || 55, maxF = opts.maxF || 1300;
  let e = 0; for (let i = 0; i < N; i++) e += buf[i] * buf[i];
  if (Math.sqrt(e / N) < (opts.gate || 0.008)) return null;
  const tMin = Math.max(2, Math.floor(sr / maxF)), tMax = Math.min(W - 1, Math.floor(sr / minF));
  const d = new Float32Array(tMax + 2);
  for (let t = 1; t <= tMax + 1 && t < W; t++) { let s = 0; for (let j = 0; j < W; j++) { const x = buf[j] - buf[j + t]; s += x * x; } d[t] = s; }
  const dn = new Float32Array(tMax + 2); dn[0] = 1; let run = 0;
  for (let t = 1; t <= tMax + 1; t++) { run += d[t]; dn[t] = run ? d[t] * t / run : 1; }
  let best = -1;
  for (let t = tMin; t <= tMax; t++) {
    if (dn[t] < (opts.threshold || 0.15)) { while (t + 1 <= tMax && dn[t + 1] < dn[t]) t++; best = t; break; }
  }
  if (best < 0) return null;
  const a = dn[best - 1], b = dn[best], c = dn[best + 1], den = a - 2 * b + c, shift = den ? 0.5 * (a - c) / den : 0;
  return sr / (best + shift);
}

// Standard tunings, low string to high.
export const INSTRUMENTS = {
  guitar: { name: 'גיטרה', strings: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] },
  bass: { name: 'בס', strings: ['E1', 'A1', 'D2', 'G2'] },
  ukulele: { name: 'יוקלילי', strings: ['G4', 'C4', 'E4', 'A4'] },
  violin: { name: 'כינור', strings: ['G3', 'D4', 'A4', 'E5'] },
  viola: { name: 'ויולה', strings: ['C3', 'G3', 'D4', 'A4'] },
  cello: { name: 'צ׳לו', strings: ['C2', 'G2', 'D3', 'A3'] },
  mandolin: { name: 'מנדולינה', strings: ['G3', 'D4', 'A4', 'E5'] },
  banjo: { name: 'בנג׳ו', strings: ['G4', 'D3', 'G3', 'B3', 'D4'] },
};
// The string of an instrument that this pitch is closest to, and how far off it is in cents.
export function nearestString(freq, inst, a4 = 440) {
  const list = INSTRUMENTS[inst].strings.map(parseNote); let best = null;
  for (const m of list) { const c = 1200 * Math.log2(freq / midiToFreq(m, a4)); if (!best || Math.abs(c) < Math.abs(best.cents)) best = { midi: m, cents: Math.round(c) }; }
  return best;
}

// Metronome beats: which sound each beat gets (2 = the strong first beat).
export const SIGNATURES = { '2/4': { n: 2, sub: 1 }, '3/4': { n: 3, sub: 1 }, '4/4': { n: 4, sub: 1 }, '5/4': { n: 5, sub: 1 }, '6/8': { n: 6, sub: 1, group: 3 }, '7/8': { n: 7, sub: 1, group: 2 } };
export function beatAccent(sig, i, subdiv, k) {
  const s = SIGNATURES[sig] || SIGNATURES['4/4'];
  if (k > 0) return 0.35; // the small clicks between beats
  if (i === 0) return 2;
  if (s.group && i % s.group === 0) return 1.4;
  return 1;
}
// Speed trainer: +step BPM every `bars` bars up to a top speed.
export function trainerBpm(start, step, bars, top, barsPlayed) { return Math.min(top, start + step * Math.floor(barsPlayed / Math.max(1, bars))); }
