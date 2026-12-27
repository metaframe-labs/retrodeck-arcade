// Renders every RetroDeck sound into assets/sounds and writes src/audio/sounds.ts.
//   FFMPEG=/path/to/ffmpeg node scripts/sound/render.mjs [only-names...]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync, spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import * as S from './synth.mjs'; import { BASS, GROOVES, SCALES, SONGS } from './songs.mjs';
const { n, buf, synth, fm, kick, snare, hat, tick, burst, add, echo, room, duck, master, loop, lean, wav, rnd, reseed } = S;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(ROOT, 'assets/sounds'), FF = process.env.FFMPEG;
const ch = (x) => x.split(' ').map(n);

const LEADS = {
  sqr: (b, t, m, d, g = 1) => synth(b, t, m, d, { wave: 'sqr', pw: 0.42, cut: 1500, env: 3600, envD: 0.06, q: 1.5, gain: 0.17 * g, d: 0.09, s: 0.35, r: 0.1 }),
  pluck: (b, t, m, d, g = 1) => synth(b, t, m, Math.min(d, 0.12), { wave: 'saw', voices: 2, detune: 0.08, cut: 900, env: 5200, envD: 0.045, q: 1.8, gain: 0.23 * g, d: 0.07, s: 0.2, r: 0.16 }),
  saw: (b, t, m, d, g = 1) => synth(b, t, m, d, { wave: 'saw', voices: 2, detune: 0.13, cut: 1900, env: 2800, envD: 0.1, q: 1.3, gain: 0.17 * g, d: 0.14, s: 0.5, r: 0.08, drive: 0.6 }),
  tri: (b, t, m, d, g = 1) => { synth(b, t, m, d, { wave: 'tri', cut: 3200, gain: 0.25 * g, d: 0.2, s: 0.55, r: 0.1, vib: 0.1 }); fm(b, t, m, 0.03, { ratio: 3, index: 1, decay: 0.03, gain: 0.07 * g, r: 0.05 }); },
  duo: (b, t, m, d, g = 1) => { synth(b, t, m, d, { wave: 'sqr', pw: 0.3, cut: 2200, env: 2400, envD: 0.08, gain: 0.12 * g, d: 0.12, s: 0.45, r: 0.07, pan: -0.25 }); synth(b, t, m - 12, d, { wave: 'saw', cut: 1500, env: 2000, envD: 0.08, gain: 0.13 * g, d: 0.12, s: 0.45, r: 0.07, pan: 0.25 }); },
  mallet: (b, t, m, d, g = 1) => fm(b, t, m, 0.05, { ratio: 4, index: 1.3, decay: 0.03, gain: 0.29 * g, d: 0.1, s: 0.3, r: 0.32 }),
  bell: (b, t, m, d, g = 1) => fm(b, t, m, 0.1, { ratio: 3.5, index: 1.4, decay: 0.12, gain: 0.23 * g, d: 0.22, s: 0.3, r: 0.5 }),
};

/** Sixteen bars: tune, tune again with more going on, a middle part, then a thinner tune that builds back up. */
function song(id) {
  const c = SONGS[id], st = 60 / c.bpm / 4, bars = 16, sec = bars * 16 * st, scale = SCALES[c.scale], key = n(c.key);
  const deg = (d) => key + 12 * Math.floor((d - 1) / 7) + scale[(((d - 1) % 7) + 7) % 7];
  const DEG = (x) => (x === 'x' ? 10 : x === 'e' ? -2 : x === 'f' ? -1 : x === 'g' ? 0 : +x);
  const chord = (d) => [0, 2, 4, 6].map((k) => { let m = deg(d + k); while (m > 67) m -= 12; while (m < 53) m += 12; return m; }).sort((a, b) => a - b);
  // Chord tone nearest to a degree, so strong beats always sit well.
  const snap = (d, root) => { for (const k of [0, 1, -1, 2, -2]) if ([0, 2, 4].includes((((d + k - root) % 7) + 7) % 7)) return d + k; return d; };
  const G = GROOVES[c.groove], sw = c.swing ?? 0.07, lift = key < 53 ? 24 : key < 55 ? 12 : 12, idN = [...id].reduce((a, x) => a * 31 + x.charCodeAt(0) | 0, 7) >>> 0;
  return loop(sec, (out) => {
    const L = sec * 2, dr = buf(L), ba = buf(L), le = buf(L), co = buf(L), ks = [];
    for (let r = 0; r < 2; r++) for (let b = 0; b < bars; b++) {
      reseed(idN + b * 97); const part = b >> 2, bar = b % 4, t0 = (r * bars + b) * 16 * st, T = (s) => t0 + (s + (s % 2 ? sw : 0)) * st, root = (part === 2 ? c.B : c.A)[bar], last = bar === 3, thin = part === 3 && bar < 2;
      for (let s = 0; s < 16; s++) {
        const on = (x) => G[x]?.[s] ?? '.', g = (x) => (x === '.' ? 0 : x === 'o' ? 0.4 : 1);
        if (g(on('k')) && !(thin && s)) { ks.push(T(s)); kick(dr, T(s), { gain: (s ? 0.72 : 0.9) * g(on('k')), d: 0.13, click: 0.45 }); }
        if (g(on('c')) && !thin) { snare(dr, T(s), { clap: true, d: 0.08, gain: 0.48 * g(on('c')) }); }
        if (g(on('s')) && !thin) snare(dr, T(s), { gain: 0.46 * g(on('s')), d: 0.09, f: 200 });
        if (g(on('h')) && !(part === 0 && b === 0 && r < 0)) hat(dr, T(s), { gain: (on('h') === 'x' ? 0.17 : 0.075) * (0.85 + rnd() * 0.3), d: on('h') === 'x' && s % 4 === 2 ? 0.045 : 0.016 });
        if (on('p') !== '.') tick(dr, T(s), { f: on('p') === 'X' ? 980 : 660, gain: on('p') === 'o' ? 0.1 : 0.2, pan: on('p') === 'X' ? 0.45 : -0.45, d: 0.026, snap: 0.15 });
        const bn = BASS[c.bass][s]; if ('0578'.includes(bn) && !(thin && s > 7)) { let e = 1; while (BASS[c.bass][s + e] === '-') e++; let m = deg(root); while (m > 45) m -= 12; while (m < 33) m += 12; m += { 0: 0, 5: 7, 7: -2, 8: 12 }[bn]; if (bn === '5') { const f = deg(root + 4); m += ((f - m) % 12 + 18) % 12 - 6; } synth(ba, T(s), m, st * (e > 1 ? e * 0.92 : 0.85), { wave: 'saw', sub: 0.55, cut: 280, env: 2100, envD: 0.07, q: 1.9, gain: 0.4, drive: 1.5, r: 0.03 }); }
      }
      if (last) { const roll = part === 3 ? 8 : part === 2 ? 4 : 2; for (let k = 0; k < roll; k++) (c.groove === 'soft' || c.groove === 'tick' ? tick(dr, T(16 - roll + k), { f: 500 + k * 90, gain: 0.12 + k * 0.02, d: 0.03, pan: k % 2 ? 0.4 : -0.4 }) : snare(dr, T(16 - roll + k), { gain: 0.1 + 0.28 * k / roll, d: 0.045, f: 230 })); }
      const V = chord(root);
      if (c.comp === 'stab') for (const s of [[2, 5, 10], [3, 6, 11], [2, 7, 10, 13], [4, 12]][idN % 4]) V.forEach((m, i) => synth(co, T(s), m, st * 0.75, { wave: 'sqr', pw: 0.3, cut: 1300, env: 1900, envD: 0.05, gain: 0.08, pan: (i - 1.5) * 0.4, r: 0.05 }));
      if (c.comp === 'arp') for (let s = 0; s < 16; s++) if (s % 4 !== 3 || part % 2) { const up = [0, 1, 2, 3, 2, 1][(s + b * (idN % 3)) % 6]; synth(co, T(s), V[up] + (part === 1 && s % 8 > 3 ? 12 : 0), st * 0.6, { wave: 'sqr', pw: 0.25, cut: 900 + 900 * Math.sin(Math.PI * b / 16), env: 1900, envD: 0.04, q: 1.6, gain: 0.085, pan: s % 2 ? 0.5 : -0.5, r: 0.05 }); }
      if (c.comp === 'pad') V.forEach((m, i) => synth(co, T(0), m, st * 15, { wave: 'saw', voices: 3, detune: 0.1, cut: 700, env: 1300, envD: 0.5, gain: 0.052, a: 0.04, d: 0.8, s: 0.6, r: 0.35, pan: (i - 1.5) * 0.4 }));
      const line = (part === 2 ? c.b : c.a)[bar % 2]; let s = 0;
      while (s < 16) { const x = line[s]; if (x === '.' || x === '-') { s++; continue; } let e = s + 1; while (e < 16 && line[e] === '-') e++; const held = e > s + 1;
        let d = DEG(x); if (s % 4 === 0 || held) d = snap(d, root); if (last && part !== 2 && s >= 8 && e >= line.replace(/[.-]+$/, '').length) d = snap(d, root);
        let m = deg(d) + lift; while (m > 88) m -= 12; const w = st * (held ? (e - s) * 0.95 : 0.9);
        if (!(part === 3 && bar === 3 && s > 8)) { LEADS[c.lead](le, T(s), m, w); if (part === 1) LEADS[c.lead](le, T(s), deg(snap(d - 2, root)) + lift - (m > 86 ? 12 : 0), w, 0.4); if (part === 2 && s % 8 === 0) LEADS.bell(le, T(s), Math.min(96, m + 12), w, 0.35); }
        s = e; }
    }
    duck(ba, ks, 0.55, 0.07); duck(co, ks, 0.35, 0.09); echo(le, st * 3, 0.32, 0.22, 3000); echo(co, st * 2, 0.2, 0.12);
    add(out, dr, 0.92); add(out, ba, 0.9); add(out, le, 1.2); add(out, co, 1.05); room(out, 0.06, 0.55, 0.62, 5000);
  });
}

/** Ringtones and jukebox tunes, played by the same little machine. Same notation as in the app. */
function tune(notes, bpm) {
  const beat = 60 / bpm, ev = []; let t = 0;
  for (const tok of notes.split(/\s+/)) { const m = /^(1|2|4|8|16|32)(\.)?(-|[a-g]#?)([1-3])?$/.exec(tok); if (!m) continue; const d = (4 / +m[1]) * beat * (m[2] ? 1.5 : 1); if (m[3] !== '-') ev.push([t, n(m[3] + '4') + 12 * (m[4] ? +m[4] - 1 : 0), d]); t += d; }
  const b = buf(t + 0.7), dr = buf(t + 0.7), hi = Math.max(...ev.map((e) => e[1])) > 88 ? -12 : 0;
  for (const [s, m, d] of ev) { LEADS.sqr(b, s + 0.002, m + hi, d * 0.8, 1.5); LEADS.mallet(b, s + 0.002, m + hi, d, 0.45); if (d >= beat * 0.45) synth(b, s + 0.002, m + hi - 12, d * 0.6, { wave: 'saw', cut: 500, env: 1400, envD: 0.08, gain: 0.13, r: 0.06 }); }
  echo(b, beat * 0.75 > 0.4 ? beat * 0.375 : beat * 0.75, 0.28, 0.18, 2800);
  if (t > 3) for (let k = 0; k * beat < t - 0.05; k++) { kick(dr, k * beat, { gain: k % 2 ? 0.28 : 0.42, d: 0.1 }); if (k % 2) snare(dr, k * beat, { clap: true, gain: 0.22, d: 0.07 }); hat(dr, (k + 0.5) * beat, { gain: 0.1, d: 0.03 }); }
  add(b, dr); return room(b, 0.07, 0.6);
}

const pl = (b, t, m, o = {}) => synth(b, t, n(m), 0.05, { wave: 'sqr', pw: 0.42, cut: 1500, env: 4200, envD: 0.05, q: 1.5, gain: 0.4, d: 0.07, s: 0.25, r: 0.14, ...o });
const wet = (b) => room(echo(b, 0.11, 0.25, 0.14, 3200), 0.05, 0.4, 0.6);
const key = (f, o) => [0.13, (b) => tick(b, 0.001, { f, d: 0.018, thud: 0.5, snap: 0.6, ...o }), null, 0.5];
/** id: [seconds, draw, effect, peak] */
const SHOTS = {
  key1: key(620, { pan: -0.1 }), key2: key(700), key3: key(560, { pan: 0.1 }),
  // The other key sounds in the settings.
  key_classic: [0.12, (b) => { tick(b, 0.001, { f: 420, d: 0.02, thud: 0.3, snap: 0.3 }); pl(b, 0.001, 'a4', { gain: 0.2, r: 0.04 }); }, null, 0.45],
  key_thock: [0.16, (b) => { tick(b, 0.001, { f: 290, d: 0.02, thud: 1.2, snap: 0.5 }); tick(b, 0.05, { f: 900, d: 0.005, gain: 0.08 }); }, null, 0.55],
  key_gameboy: [0.14, (b) => { pl(b, 0.001, 'e5', { gain: 0.3, r: 0.03 }); pl(b, 0.03, 'a5', { gain: 0.3, r: 0.06 }); }, null, 0.4],
  key_nokia: [0.1, (b) => fm(b, 0.001, n('b5'), 0.02, { ratio: 2, index: 0.5, decay: 0.03, gain: 0.4, d: 0.04, r: 0.05 }), null, 0.4],
  key_bubble: [0.12, (b) => synth(b, 0.001, n('a5'), 0.03, { wave: 'sin', glide: 0.04, from: n('a4'), cut: 6000, gain: 0.5, d: 0.04, s: 0.3, r: 0.05 }), null, 0.45],
  ok: [0.4, (b) => { tick(b, 0.001, { f: 900, thud: 0.6 }); pl(b, 0.002, 'a4'); pl(b, 0.062, 'e5'); }, wet, 0.62],
  back: [0.4, (b) => { tick(b, 0.001, { f: 700, thud: 0.6 }); pl(b, 0.002, 'e5', { gain: 0.3 }); pl(b, 0.062, 'a4'); }, wet, 0.55],
  no: [0.36, (b) => { for (const t of [0.001, 0.1]) { tick(b, t, { f: 300, d: 0.02, thud: 1 }); synth(b, t, n('d3'), 0.05, { wave: 'sqr', pw: 0.3, cut: 700, env: 1200, gain: 0.4, r: 0.05 }); } }, null, 0.55],
  hit: [0.12, (b) => { tick(b, 0.001, { f: 1050, d: 0.016, thud: 0.35, snap: 0.3 }); }, null, 0.4],
  score: [0.45, (b) => { pl(b, 0.002, 'e5'); pl(b, 0.055, 'a5'); hat(b, 0.055, { gain: 0.12, d: 0.04 }); }, wet, 0.68],
  powerup: [0.8, (b) => { ch('a4 c5 e5 g5 a5 c6').forEach((m, i) => synth(b, 0.002 + i * 0.058, m, 0.05, { wave: 'sqr', pw: 0.4, cut: 1500 + i * 300, env: 4000, envD: 0.05, gain: 0.35, r: 0.16 })); kick(b, 0.29, { gain: 0.4 }); snare(b, 0.29, { clap: true, gain: 0.2 }); }, wet, 0.7],
  shoot: [0.22, (b) => { synth(b, 0.002, n('e4'), 0.06, { wave: 'saw', glide: 0.07, from: n('e6'), cut: 5200, q: 1.2, gain: 0.35, r: 0.05 }); hat(b, 0.001, { gain: 0.25, f: 5000, d: 0.012 }); }, null, 0.45],
  explode: [0.75, (b) => { kick(b, 0.002, { f: 42, top: 260, bend: 0.06, d: 0.13, drive: 2 }); burst(b, 0.002, 0.6, { from: 5200, to: 240, gain: 0.6, d: 0.13 }); }, (b) => room(b, 0.1, 0.7), 0.8],
  bomb: [1.1, (b) => { kick(b, 0.002, { f: 36, top: 320, bend: 0.09, d: 0.2, drive: 3 }); burst(b, 0.002, 1, { from: 6500, to: 150, gain: 0.7, d: 0.22 }); burst(b, 0.09, 0.7, { from: 2500, to: 120, gain: 0.5, d: 0.2 }); }, (b) => room(b, 0.14, 0.9), 0.85],
  die: [0.6, (b) => { synth(b, 0.002, n('a3'), 0.24, { wave: 'sqr', pw: 0.42, glide: 0.24, from: n('e5'), cut: 2600, q: 1.4, gain: 0.35, r: 0.12 }); kick(b, 0.24, { gain: 0.6 }); }, wet, 0.7],
  gameover: [1.5, (b) => { ch('e5 c5 a4 e4').forEach((m, i) => synth(b, 0.002 + i * 0.15, m, 0.1, { wave: 'sqr', pw: 0.42, cut: 1400, env: 2600, envD: 0.08, gain: 0.35, r: 0.2 })); synth(b, 0.6, n('a2'), 0.4, { sub: 0.5, cut: 300, env: 1500, envD: 0.16, q: 1.8, gain: 0.5, drive: 1, r: 0.3 }); kick(b, 0.6, { gain: 0.7 }); }, wet, 0.72],
  levelclear: [1.4, (b) => { 'a4 . e5 a5 . b5 . c6'.split(' ').forEach((m, i) => { if (m !== '.') pl(b, 0.002 + i * 0.09, m); }); [0, 0.27, 0.63].forEach((t) => kick(b, t, { gain: 0.5 })); snare(b, 0.36, { clap: true, gain: 0.3 }); ch('a3 e4 g4 c5').forEach((m, i) => synth(b, 0.632, m, 0.25, { cut: 900, env: 2600, envD: 0.15, gain: 0.12, r: 0.35, pan: (i - 1.5) * 0.4 })); }, wet, 0.75],
  boot: [2.6, (b) => { const s = 0.125; [0, 3, 6, 12].forEach((k) => kick(b, k * s, { gain: 0.75 })); [4, 12].forEach((k) => snare(b, k * s, { clap: true, gain: 0.4, d: 0.09 })); for (let i = 0; i < 12; i++) hat(b, i * s, { gain: i % 4 === 2 ? 0.17 : 0.07 }); 'a4 . e5 . . a5 . g5 . e5 . . a5'.split(' ').forEach((m, i) => { if (m !== '.') pl(b, i * s + 0.002, m); }); ch('a3 e4 g4 b4 c5').forEach((m, i) => synth(b, 12 * s, m, 0.35, { cut: 900, env: 2600, envD: 0.2, gain: 0.12, r: 0.5, pan: (i - 2) * 0.3 })); synth(b, 12 * s, n('a2'), 0.35, { sub: 0.6, cut: 500, env: 1500, gain: 0.4, r: 0.3 }); }, (b) => room(echo(b, 0.1875, 0.35, 0.2), 0.08, 0.7), 0.8],
};

/** Tunes the app itself knows by heart, read from its own source. */
function tunes() {
  const found = new Map(), put = (notes, bpm) => { if (notes && !found.has(notes)) found.set(notes, +bpm); };
  const data = fs.readFileSync(path.join(ROOT, 'src/os/retroOsData.ts'), 'utf8'); for (const m of data.matchAll(/bpm: (\d+),\s*notes: '([^']+)'/g)) put(m[2], m[1]);
  const fmt = fs.readFileSync(path.join(ROOT, 'src/os/engine/formatSimEngine.ts'), 'utf8'); for (const m of fmt.matchAll(/playNokiaMelody\('([^']+)', (\d+)\)/g)) put(m[1], m[2]);
  return [...found].map(([notes, bpm], i) => ({ id: `tune${String(i + 1).padStart(2, '0')}`, notes, bpm }));
}

const T = tunes(), all = [...Object.keys(SHOTS), ...T.map((x) => x.id), ...Object.keys(SONGS)];
function make(id) {
  let b, mp3 = true;
  if (SHOTS[id]) { const [sec, draw, fx, peak] = SHOTS[id]; reseed(id.length * 77 + 5); b = buf(sec); draw(b); fx?.(b); if (/boot|explode|bomb|gameover|powerup|levelclear/.test(id)) lean(b, 200, 0.5); master(b, 0, peak); mp3 = false; }
  else if (SONGS[id]) b = master(lean(song(id), 230, 0.62), 0.13);
  else { const x = T.find((y) => y.id === id); reseed(9); b = master(lean(tune(x.notes, x.bpm), 200, 0.4), 0.15, 0.9); }
  if (!b.loop) for (let i = 0, f = Math.min(400, b.len >> 2); i < f; i++) { b.l[b.len - 1 - i] *= i / f; b.r[b.len - 1 - i] *= i / f; }
  const w = path.join(mp3 ? os.tmpdir() : OUT, `${mp3 ? 'rd-' : ''}${id}.wav`); fs.writeFileSync(w, wav(b));
  if (mp3) { execFileSync(FF, ['-y', '-loglevel', 'error', '-i', w, '-codec:a', 'libmp3lame', '-q:a', '7', path.join(OUT, `${id}.mp3`)]); fs.unlinkSync(w); }
}
if (process.argv[2] === '--worker') process.argv.slice(3).forEach(make);
else {
  if (!FF) throw new Error('Set FFMPEG to an ffmpeg binary'); fs.mkdirSync(OUT, { recursive: true });
  const want = process.argv.length > 2 ? all.filter((x) => process.argv.includes(x)) : all, N = Math.max(1, Math.min(6, os.cpus().length >> 1)), jobs = Array.from({ length: N }, () => []); [...want].reverse().forEach((x, i) => jobs[i % N].push(x));
  await Promise.all(jobs.filter((j) => j.length).map((j) => new Promise((ok, no) => spawn(process.execPath, [fileURLToPath(import.meta.url), '--worker', ...j], { stdio: 'inherit' }).on('exit', (c) => (c ? no(new Error('render failed: ' + j)) : ok())))));
  const line = (id, ext) => `  '${id}': require('../../assets/sounds/${id}.${ext}'),`;
  fs.writeFileSync(path.join(ROOT, 'src/audio/sounds.ts'), `// Written by scripts/sound/render.mjs. Change the sounds there.\n/* eslint-disable @typescript-eslint/no-var-requires */\n\nexport const SHOTS: Record<string, number> = {\n${Object.keys(SHOTS).map((x) => line(x, 'wav')).join('\n')}\n};\n\n/** Game music, one seamless loop per cartridge. */\nexport const MUSIC: Record<string, number> = {\n${Object.keys(SONGS).map((x) => line(x, 'mp3')).join('\n')}\n};\n\n/** Ringtones and message tones, by their notation and tempo. */\nexport const TUNES: Record<string, number> = {\n${T.map((x) => `  '${x.notes}|${x.bpm}': require('../../assets/sounds/${x.id}.mp3'),`).join('\n')}\n};\n`);
  console.log(want.length, 'sounds');
}
