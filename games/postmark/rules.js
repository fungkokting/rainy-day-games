/* Postmark rules: a cube rolls over a board, picks up ink on whichever face is down, and stamps letters.
   Board characters: '.' gap, '#' desk, 'R' 'B' 'G' ink pads, 'r' 'b' 'g' letters, '~' puddle, 'S' start. */
(function (root) {
'use strict';
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]], INK = { R: 1, B: 2, G: 3 }, LET = { r: 1, b: 2, g: 3 };
// Faces: 0 top, 1 bottom, 2 north, 3 east, 4 south, 5 west. For each direction, where each new face comes from.
const ROLL = [[4, 2, 0, 3, 1, 5], [5, 3, 2, 0, 4, 1], [2, 4, 1, 3, 0, 5], [3, 5, 2, 1, 4, 0]];
function parse(rows) {
  const L = { w: rows[0].length, h: rows.length, t: [], letters: [], x: 0, y: 0 };
  rows.forEach((r, y) => [...r].forEach((c, x) => { const i = y * L.w + x; if (c === 'S') { L.x = x; L.y = y; c = '#'; } if (LET[c]) L.letters.push(i); L.t[i] = c; }));
  return L;
}
const start = L => ({ x: L.x, y: L.y, f: [0, 0, 0, 0, 0, 0], done: 0 });
function roll(L, s, d) {
  const x = s.x + DIR[d][0], y = s.y + DIR[d][1]; if (x < 0 || y < 0 || x >= L.w || y >= L.h) return null;
  const i = y * L.w + x, c = L.t[i]; if (c === '.') return null;
  const f = ROLL[d].map(k => s.f[k]), n = { x, y, f, done: s.done, ev: '' };
  if (INK[c]) { if (f[1] !== INK[c]) n.ev = 'ink'; f[1] = INK[c]; }
  else if (c === '~') { if (f[1]) n.ev = 'wash'; f[1] = 0; }
  else if (LET[c]) { const b = 1 << L.letters.indexOf(i); if (!(s.done & b) && f[1] === LET[c]) { n.done |= b; f[1] = 0; n.ev = 'stamp'; n.at = i; } }
  return n;
}
const won = (L, s) => s.done === (1 << L.letters.length) - 1;
const key = (L, s) => (s.y * L.w + s.x) + s.f[0] * 64 + s.f[1] * 256 + s.f[2] * 1024 + s.f[3] * 4096 + s.f[4] * 16384 + s.f[5] * 65536 + s.done * 262144;
/* Shortest solution from any position, as a list of directions, or null. */
function solve(L, from, cap) {
  const q = [from], par = [-1], mv = [-1], seen = new Set([key(L, from)]); if (won(L, from)) return [];
  for (let i = 0; i < q.length && i < (cap || 400000); i++) for (let d = 0; d < 4; d++) {
    const n = roll(L, q[i], d); if (!n) continue; const k = key(L, n); if (seen.has(k)) continue; seen.add(k); q.push(n); par.push(i); mv.push(d);
    if (won(L, n)) { const out = []; for (let j = q.length - 1; j > 0; j = par[j]) out.unshift(mv[j]); return out; }
  }
  return null;
}
root.Post = { DIR, INK, LET, ROLL, parse, start, roll, won, solve };
if (typeof module !== 'undefined') module.exports = root.Post;
})(typeof window !== 'undefined' ? window : globalThis);
