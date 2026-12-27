// Small offline studio: everything RetroDeck plays is rendered here, 44.1 kHz stereo.
export const SR = 44100;
const TAU = Math.PI * 2;
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const NAMES = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
/** 'f#4' -> midi, c4 = 60 */
export const n = (s) => { const m = /^([a-g])([#b]?)(-?\d)$/.exec(s); return 12 * (+m[3] + 1) + NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
let seed = 7;
export const reseed = (s) => { seed = s >>> 0 || 1; };
export const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
const noise = () => rnd() * 2 - 1;

export const buf = (sec) => { const len = Math.ceil(sec * SR); return { l: new Float32Array(len), r: new Float32Array(len), len }; };
const blep = (t, dt) => { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; };

/** State variable filter, one per voice. */
const svf = () => { let a = 0, b = 0; return (x, fc, q, mode) => { const g = Math.tan(Math.PI * Math.min(fc, SR * 0.45) / SR), k = 1 / q, d = 1 / (1 + g * (g + k)); const v3 = x - b, v1 = d * (a + g * v3), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; return mode === 'hp' ? x - k * v1 - v2 : mode === 'bp' ? v1 : v2; }; };
const adsr = (t, dur, { a = 0.003, d = 0.1, s = 0.6, r = 0.08 }) => { const at = (x) => x < a ? x / a : s + (1 - s) * Math.exp(-(x - a) / d); return t < dur ? at(t) : at(dur) * Math.exp(-(t - dur) / (r / 4)); };

const put = (out, i, x, pan) => { if (i < 0 || i >= out.len) return; out.l[i] += x * Math.cos((pan + 1) * Math.PI / 4) * 1.414; out.r[i] += x * Math.sin((pan + 1) * Math.PI / 4) * 1.414; };

/** Subtractive voice: detuned saw/square/triangle through a filter with its own envelope. */
export function synth(out, at, midi, dur, o = {}) {
  const { wave = 'saw', gain = 0.3, pan = 0, detune = 0, voices = 1, sub = 0, pw = 0.5, cut = 1800, env = 0, envD = 0.12, q = 0.8, vib = 0, glide = 0, from = midi, drive = 0, key = 0 } = o;
  const f0 = hz(midi), len = Math.floor((dur + (o.r ?? 0.08) * 1.6) * SR), start = Math.round(at * SR);
  for (let v = 0; v < voices; v++) {
    const spread = voices > 1 ? (v / (voices - 1)) * 2 - 1 : 0; const flt = svf(); let ph = rnd(), ps = 0;
    for (let i = 0; i < len; i++) {
      const t = i / SR; const g = glide && t < glide ? (from - midi) * (1 - t / glide) : 0;
      const f = f0 * 2 ** ((g + spread * detune + vib * Math.sin(TAU * 5.2 * t) * Math.min(1, t * 3)) / 12), dt = f / SR;
      ph += dt; if (ph >= 1) ph -= 1; let x;
      if (wave === 'saw') x = 2 * ph - 1 - blep(ph, dt);
      else if (wave === 'sqr') { let p2 = ph + 1 - pw; if (p2 >= 1) p2 -= 1; x = (ph < pw ? 1 : -1) + blep(ph, dt) - blep(p2, dt); }
      else if (wave === 'tri') x = 4 * Math.abs(ph - 0.5) - 1; else x = Math.sin(TAU * ph);
      if (sub) { ps += dt / 2; if (ps >= 1) ps -= 1; x += sub * Math.sin(TAU * ps); }
      x = flt(x, cut + key * f + env * Math.exp(-t / envD), q);
      if (drive) x = Math.tanh(x * (1 + drive)) / Math.tanh(1 + drive);
      put(out, start + i, x * adsr(t, dur, o) * gain / Math.sqrt(voices), pan + spread * (o.width ?? 0.5));
    }
  }
}
/** Two operator FM: electric piano, bells, mallets. */
export function fm(out, at, midi, dur, o = {}) {
  const { ratio = 1, index = 2, decay = 0.4, gain = 0.3, pan = 0, tine = 0, trem = 0 } = o; const f = hz(midi), len = Math.floor((dur + (o.r ?? 0.2) * 1.6) * SR), start = Math.round(at * SR);
  for (let i = 0; i < len; i++) { const t = i / SR, m = Math.sin(TAU * f * ratio * t) * index * Math.exp(-t / decay); let x = Math.sin(TAU * f * t + m); if (tine) x += tine * Math.sin(TAU * f * 7.02 * t) * Math.exp(-t / 0.05); const w = trem * Math.sin(TAU * 3.1 * (at + t)); put(out, start + i, x * adsr(t, dur, { a: 0.002, d: 0.7, s: 0.25, r: 0.2, ...o }) * gain, pan + w); }
}
/** Sung vowel: a buzz through three formants. */
const VOWEL = { a: [760, 1220, 2600], o: [470, 880, 2500], e: [500, 1800, 2550], u: [330, 760, 2350], i: [300, 2200, 2950] };
export function voice(out, at, midi, dur, o = {}) {
  const { v = 'a', to = v, gain = 0.5, pan = 0, vib = 0.12, scoop = 1.5 } = o; const len = Math.floor((dur + 0.12) * SR), start = Math.round(at * SR), F = [svf(), svf(), svf()], G = [1, 0.7, 0.28]; let ph = 0;
  for (let i = 0; i < len; i++) { const t = i / SR, k = Math.min(1, t / Math.max(0.06, dur * 0.6)); const f = hz(midi - scoop * Math.exp(-t / 0.025) + vib * Math.sin(TAU * 5.5 * t) * Math.min(1, t * 4)), dt = f / SR; ph += dt; if (ph >= 1) ph -= 1; const src = (2 * ph - 1 - blep(ph, dt)) + noise() * 0.05; let x = 0; for (let j = 0; j < 3; j++) x += F[j](src, VOWEL[v][j] * (1 - k) + VOWEL[to][j] * k, 9, 'bp') * G[j]; put(out, start + i, x * 0.22 * adsr(t, dur, { a: 0.012, d: 0.2, s: 0.7, r: 0.09 }) * gain, pan); }
}
export function kick(out, at, o = {}) {
  const { f = 48, top = 190, bend = 0.035, d = 0.16, gain = 0.9, click = 0.3, drive = 1 } = o; const len = Math.floor(d * 6 * SR), start = Math.round(at * SR); let ph = 0; const lp = svf();
  for (let i = 0; i < len; i++) { const t = i / SR; ph += (f + top * Math.exp(-t / bend)) / SR; let x = Math.sin(TAU * ph) * Math.exp(-t / d) + click * lp(noise(), 3200, 0.7) * Math.exp(-t / 0.004); x = Math.tanh(x * (1 + drive)) / Math.tanh(1 + drive); put(out, start + i, x * gain * Math.min(1, t / 0.0008), 0); }
}
export function snare(out, at, o = {}) {
  const { f = 185, d = 0.11, gain = 0.5, tone = 0.6, hp = 900, bp = 2600, pan = 0, clap = false } = o; const len = Math.floor(d * 7 * SR), start = Math.round(at * SR), a = svf(), b = svf();
  for (let i = 0; i < len; i++) { const t = i / SR; let e = Math.exp(-t / d); if (clap) e = t < 0.03 ? Math.exp(-(t % 0.01) / 0.004) : Math.exp(-(t - 0.03) / d); const x = a(noise(), hp, 0.8, 'hp') * 0.5 + b(noise(), bp, 1.4, 'bp') * 0.9; const body = tone * Math.sin(TAU * (f + 90 * Math.exp(-t / 0.012)) * t) * Math.exp(-t / 0.06); put(out, start + i, Math.tanh((x * e + body) * 1.5) * 0.75 * gain, pan); }
}
export function hat(out, at, o = {}) {
  const { d = 0.025, gain = 0.18, f = 7500, pan = 0.2, metal = 0.4 } = o; const len = Math.floor(d * 7 * SR), start = Math.round(at * SR), a = svf(); const R = [2.0, 3.0, 4.16, 5.43, 6.79, 8.21];
  for (let i = 0; i < len; i++) { const t = i / SR; let m = 0; for (const r of R) m += Math.sin(TAU * 1180 * r * t) > 0 ? 1 : -1; const x = a(noise() * (1 - metal) + (m / 6) * metal, f, 0.9, 'hp'); put(out, start + i, x * Math.exp(-t / d) * gain, pan); }
}
/** Tuned tick: wood, rim or a key bottoming out. */
export function tick(out, at, o = {}) {
  const { f = 900, d = 0.012, gain = 0.4, pan = 0, thud = 0, snap = 0.5, q = 4 } = o; const len = Math.floor(Math.max(d * 9, thud ? 0.12 : 0) * SR), start = Math.round(at * SR), b = svf();
  for (let i = 0; i < len; i++) { const t = i / SR; let x = (Math.sin(TAU * f * t) + 0.45 * Math.sin(TAU * f * 2.71 * t) * Math.exp(-t / (d * 0.4))) * Math.exp(-t / d) + snap * b(noise(), f * 2.6, q, 'bp') * Math.exp(-t / 0.0035); if (thud) x += thud * Math.sin(TAU * (150 + 120 * Math.exp(-t / 0.01)) * t) * Math.exp(-t / 0.022); put(out, start + i, x * gain * Math.min(1, t / 0.0004), pan); }
}
/** Pitched noise fall, for bursts and engines. */
export function burst(out, at, dur, o = {}) {
  const { from = 4000, to = 200, gain = 0.6, q = 0.9, d = dur / 3 } = o; const len = Math.floor(dur * SR), start = Math.round(at * SR), a = svf(), b = svf();
  for (let i = 0; i < len; i++) { const t = i / SR, u = i / len, fc = from * (to / from) ** u, e = Math.exp(-t / d) * Math.min(1, (len - i) / 400) * Math.min(1, t / 0.001); put(out, start + i, a(noise(), fc, q) * e * gain, -0.35); put(out, start + i, b(noise(), fc, q) * e * gain, 0.35); }
}

// Effects work on whole buses.
export function add(dst, src, g = 1) { for (let i = 0; i < Math.min(dst.len, src.len); i++) { dst.l[i] += src.l[i] * g; dst.r[i] += src.r[i] * g; } return dst; }
export function echo(b, time, fb = 0.35, mix = 0.3, damp = 2600) {
  const D = Math.round(time * SR), dl = new Float32Array(b.len), dr = new Float32Array(b.len), fl = svf(), fr = svf();
  for (let i = 0; i < b.len; i++) { const pl = i >= D ? dl[i - D] : 0, pr = i >= D ? dr[i - D] : 0; dl[i] = fl((b.l[i] + b.r[i]) * 0.5 + pr * fb, damp, 0.6); dr[i] = fr(pl, damp, 0.6); b.l[i] += pl * mix; b.r[i] += pr * mix; } return b;
}
export function room(b, mix = 0.15, size = 1, fb = 0.78, damp = 3800) {
  const T = [1557, 1617, 1491, 1422, 1277, 1356].map((x) => Math.round(x * size)), L = b.len;
  for (const [ch, off] of [['l', 0], ['r', 37]]) { const src = b[ch], wet = new Float32Array(L); for (const d0 of T) { const D = d0 + off, line = new Float32Array(D), f = svf(); for (let i = 0, p = 0; i < L; i++) { const y = line[p]; line[p] = src[i] + f(y, damp, 0.6) * fb; wet[i] += y / 6; if (++p === D) p = 0; } } for (const D of [225 + off, 556 + off]) { const line = new Float32Array(D); for (let i = 0, p = 0; i < L; i++) { const y = line[p], x = wet[i]; line[p] = x + y * 0.5; wet[i] = y - x * 0.5; if (++p === D) p = 0; } } for (let i = 0; i < L; i++) src[i] += wet[i] * mix; } return b;
}
/** Tape: slow wow, quick flutter, soft saturation, rolled-off top. `period` keeps a loop seamless. */
export function tape(b, { wow = 0.0012, flutter = 0.00016, drive = 0.8, top = 7500, hiss = 0, period = 4 } = {}) {
  const w = Math.max(1, Math.round(0.55 * period)) / period, fl = Math.round(6.3 * period) / period;
  for (const ch of ['l', 'r']) { const s = b[ch], o = new Float32Array(b.len), f = svf(), h = svf(); for (let i = 0; i < b.len; i++) { const t = i / SR, p = i - (wow * (1 + Math.sin(TAU * w * t)) + flutter * (1 + Math.sin(TAU * fl * t))) * SR, k = Math.floor(p), fr = p - k; const x = k >= 0 ? s[k] * (1 - fr) + (s[k + 1] ?? 0) * fr : 0; o[i] = f(Math.tanh(x * (1 + drive)) / (1 + drive * 0.55), top, 0.62) + (hiss ? h(noise(), 4200, 0.6, 'hp') * hiss : 0); } s.set(o); } return b;
}
/** Early sampler: lower rate, twelve bits, no smoothing on the way out. */
export function crunch(b, rate = 26040, bits = 12, mix = 1) {
  const lv = 2 ** (bits - 1); for (const ch of ['l', 'r']) { const s = b[ch], f = svf(); let ph = 1, hold = 0; for (let i = 0; i < b.len; i++) { const x = f(s[i], rate * 0.46, 0.7); ph += rate / SR; if (ph >= 1) { ph -= 1; hold = Math.round(x * lv) / lv; } s[i] = s[i] * (1 - mix) + hold * mix; } } return b;
}
export function eq(b, mode, fc) { for (const ch of ['l', 'r']) { const f = svf(), s = b[ch]; if (b.loop) for (let i = 0; i < b.len; i++) f(s[i], fc, 0.707, mode); for (let i = 0; i < b.len; i++) s[i] = f(s[i], fc, 0.707, mode); } return b; }
/** Lets the kick breathe through a bus. */
export function duck(b, hits, depth = 0.5, rel = 0.11) { const e = new Float32Array(b.len).fill(1); for (const h of hits) { const s = Math.round(h * SR); for (let i = 0; i < rel * 5 * SR && s + i < b.len; i++) e[s + i] = Math.min(e[s + i], 1 - depth * Math.exp(-i / SR / rel)); } for (let i = 0; i < b.len; i++) { b.l[i] *= e[i]; b.r[i] *= e[i]; } return b; }
/** Glue and a fixed loudness: rms target with a soft ceiling. */
export function master(b, rms = 0.14, ceil = 0.92) {
  eq(b, 'hp', 32); let s = 0, c = 0, pk = 0; for (let i = 0; i < b.len; i++) { const x = Math.max(Math.abs(b.l[i]), Math.abs(b.r[i])); pk = Math.max(pk, x); if (x > 0.004) { s += (b.l[i] ** 2 + b.r[i] ** 2) / 2; c++; } }
  const g = rms ? rms / Math.sqrt(s / Math.max(1, c)) : ceil / pk; for (const ch of ['l', 'r']) for (let i = 0; i < b.len; i++) b[ch][i] = ceil * Math.tanh(b[ch][i] * g / ceil); return b;
}
/** Renders a loop twice over and keeps the last, so tails wrap round the seam. Filters run over a `loop` once before they count. */
export function loop(sec, draw) { const L = Math.round(sec * SR), b = buf(sec * 2 + 0.01); draw(b); return { l: b.l.slice(L, L * 2), r: b.r.slice(L, L * 2), len: L, loop: true }; }
export function wav(b) {
  const o = Buffer.alloc(44 + b.len * 4); o.write('RIFF', 0); o.writeUInt32LE(36 + b.len * 4, 4); o.write('WAVEfmt ', 8); o.writeUInt32LE(16, 16); o.writeUInt16LE(1, 20); o.writeUInt16LE(2, 22); o.writeUInt32LE(SR, 24); o.writeUInt32LE(SR * 4, 28); o.writeUInt16LE(4, 32); o.writeUInt16LE(16, 34); o.write('data', 36); o.writeUInt32LE(b.len * 4, 40);
  for (let i = 0; i < b.len; i++) { o.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(b.l[i] * 32767))), 44 + i * 4); o.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(b.r[i] * 32767))), 46 + i * 4); } return o;
}
/** Phone speakers drop the lows, so a mix that leans on them sounds empty: take some out. */
export function lean(b, fc = 210, amt = 0.6) { for (const ch of ['l', 'r']) { const f = svf(), s = b[ch]; if (b.loop) for (let i = 0; i < b.len; i++) f(s[i], fc, 0.6); for (let i = 0; i < b.len; i++) s[i] -= amt * f(s[i], fc, 0.6); } return b; }
