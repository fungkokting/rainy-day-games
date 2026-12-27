/* Tin Roof songs. Each tune is written by rule from a seed, so there are no recordings. Times are in seconds. */
(function (root) {
'use strict';
const SONGS = [
  { id: 'drizzle', n: 'Drizzle', bpm: 84, root: 60, scale: [0, 2, 4, 7, 9], prog: [0, -3, -7, -5], seed: 11, drum: 0, say: 'Slow and easy' },
  { id: 'voiddeck', n: 'Void Deck', bpm: 102, root: 57, scale: [0, 3, 5, 7, 10], prog: [0, 3, -4, -2], seed: 25, drum: 1, say: 'Laid back' },
  { id: 'lastbus', n: 'Last Bus', bpm: 122, root: 62, scale: [0, 2, 4, 7, 9], prog: [0, -5, -3, -7], seed: 38, drum: 2, say: 'Bright and quick' },
  { id: 'squall', n: 'Squall', bpm: 144, root: 55, scale: [0, 2, 3, 7, 8], prog: [0, -4, 3, -2], seed: 53, drum: 3, say: 'Hold on' }];
const LEVELS = ['Easy', 'Medium', 'Hard'], BARS = 36;
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function phrase(R, busy) { // two bars of [sixteenth, scale step]
  const out = []; let p = 4 + (R() * 4 | 0); for (let i = 0; i < 32; i++) { const w = i % 8 === 0 ? 1 : i % 4 === 0 ? .82 : i % 2 === 0 ? .5 * busy + .1 : .2 * busy; if (R() < w && !(i > 28)) { p += [-2, -1, -1, 0, 1, 1, 2, 3][R() * 8 | 0]; if (p < 1) p = 2; if (p > 10) p = 8; out.push([i, p]); } } return out;
}
function make(song, level) {
  const R = rng(song.seed), A = phrase(R, .8), B = phrase(R, 1.1), C = phrase(R, 1.5), form = [A, A, B, A, C, C, B, A, A, B, C, C, B, A, A], s16 = 60 / song.bpm / 4, notes = [], back = [], bar = s16 * 16, midi = (p, r) => song.root + r + song.scale[(p % 5 + 5) % 5] + 12 * Math.floor(p / 5), hz = m => 440 * 2 ** ((m - 69) / 12);
  form.forEach((f, i) => f.forEach(([k, p], n) => {
    const at = (i * 32 + k) * s16 + bar * 2, strong = k % 4 === 0, mid = k % 2 === 0, keep = level === 2 || (level === 1 ? mid : strong), note = { t: at, hz: hz(midi(p, 0)), p };
    if (!keep) { back.push({ t: at, k: 'mel', hz: note.hz }); return; } notes.push(note);
  }));
  notes.sort((a, b) => a.t - b.t); const ps = notes.map(n => n.p).sort((a, b) => a - b), cut = [1, 2, 3].map(q => ps[ps.length * q >> 2]); notes.forEach(n => { n.lane = cut.filter(c => n.p >= c).length; });
  // Spread out runs that sit on one pad, and leave time to come back to the same pad.
  let same = 0; const lastT = [-9, -9, -9, -9]; notes.forEach((n, i) => { const q = notes[i - 1]; if (q && q.lane === n.lane) same++; else same = 0; if (same > 2 || (n.t - lastT[n.lane] < (level === 2 ? .2 : .24))) { const up = q && n.p >= q.p ? 1 : -1; let l = n.lane; for (let k = 0; k < 4; k++) { l = (l + up + 4) % 4; if (n.t - lastT[l] >= .24) break; } n.lane = l; same = 0; } lastT[n.lane] = n.t; });
  if (level) for (const n of notes.slice()) { const beat = Math.round((n.t - bar * 2) / s16) % 64; if (beat === 0 || (level === 2 && beat === 32)) { const l = (n.lane + 2) % 4; if (!notes.some(m => m !== n && m.lane === l && Math.abs(m.t - n.t) < .25)) notes.push({ t: n.t, hz: n.hz * 1.5, p: n.p, lane: l, two: 1 }); } }
  notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
  for (let b = 0; b < BARS - 4; b++) { const t = b * bar, r = song.prog[(b >> 1) % 4], on = (k, i, o) => back.push(Object.assign({ t: t + i * s16, k }, o)); if (b < 1) { [0, 4, 8, 12].forEach(i => on('tick', i)); continue; }
    [0, 6, 8, 14].forEach((i, n) => { if (song.drum || n % 2 === 0) on('bass', i, { hz: hz(song.root + r - 24 + (n === 3 ? 7 : 0)) }); }); [0, 2, 4].forEach(i => on('pad', 0, { hz: hz(song.root + r + [0, 3, 7][i / 2] + (song.scale[1] === 2 && i === 2 ? (r === 0 || r === -5 || r === -7 ? 1 : 0) : 0)), d: bar })); if (b < 2) continue;
    [0, 8].concat(song.drum > 1 ? [4, 12] : song.drum ? [10] : []).forEach(i => on('kick', i)); [4, 12].forEach(i => on('snare', i)); for (let i = 0; i < 16; i += song.drum > 2 ? 1 : 2) on('hat', i, { v: i % 4 === 2 ? 1 : .5 }); }
  back.sort((a, b) => a.t - b.t); return { notes, back, end: bar * 32 + .6, beat: s16 * 4 };
}
root.Song = { SONGS, LEVELS, make };
if (typeof module !== 'undefined') module.exports = root.Song;
})(typeof window !== 'undefined' ? window : globalThis);
