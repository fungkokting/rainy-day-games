/* Lapis rules: each layer slides across the last one. What hangs over is cut off. */
(function (root) {
'use strict';
const SIZE = 3, TH = .42, SNAP = .1, STREAK = 5;
function create(mode) { const S = { mode: mode || 0, stack: [{ x: 0, z: 0, w: SIZE, d: SIZE }], n: 0, run: 0, best: 0, perfect: 0, over: 0, cur: null }; next(S); return S; }
const speed = S => S.mode ? 4.4 + Math.min(4.6, S.n * .1) : 2.9 + Math.min(3.1, S.n * .045);
/* Every so often the layer changes how it moves: some start from the far side, some slow in the middle. */
function next(S) { const t = S.stack[S.stack.length - 1], ax = S.n % 2 ? 'x' : 'z', from = (S.n >> 1) % 2 ? 1 : -1; S.cur = { ax, x: t.x, z: t.z, w: t.w, d: t.d, p: 0, dir: -from, side: from, reach: 4.1, way: S.n > 14 && S.n % 7 === 3 ? 1 : 0 }; S.cur[ax] = t[ax] + from * 4.1; }
function step(S, dt) { const c = S.cur; if (S.over || !c) return; const t = S.stack[S.stack.length - 1], o = c[c.ax] - t[c.ax], k = c.way ? .55 + Math.abs(o) / c.reach * .95 : 1; c[c.ax] += c.dir * speed(S) * k * dt; const q = c[c.ax] - t[c.ax]; if (q > c.reach) { c[c.ax] = t[c.ax] + c.reach; c.dir = -1; } if (q < -c.reach) { c[c.ax] = t[c.ax] - c.reach; c.dir = 1; } }
/* Returns what happened: a perfect layer, a cut with the piece that falls, or a miss. */
function place(S) {
  if (S.over) return null; const c = S.cur, t = S.stack[S.stack.length - 1], ax = c.ax, sz = ax === 'x' ? 'w' : 'd', off = c[ax] - t[ax], a = Math.abs(off);
  if (a >= t[sz]) { S.over = 1; S.cur = null; return { t: 'miss', piece: { x: c.x, z: c.z, w: c.w, d: c.d }, ax, off }; }
  const L = { x: c.x, z: c.z, w: c.w, d: c.d }; let out; S.n++;
  if (a <= SNAP) { L[ax] = t[ax]; S.run++; S.perfect++; S.best = Math.max(S.best, S.run); out = { t: 'perfect', run: S.run, grew: 0 }; if (S.run % STREAK === 0) { const w = Math.min(SIZE, L.w + .45), d = Math.min(SIZE, L.d + .45); out.grew = w > L.w || d > L.d ? 1 : 0; L.w = w; L.d = d; L.x *= .8; L.z *= .8; } }
  else { S.run = 0; const keep = t[sz] - a, s = Math.sign(off), P = { x: c.x, z: c.z, w: c.w, d: c.d }; L[sz] = keep; L[ax] = t[ax] + off / 2; P[sz] = a; P[ax] = t[ax] + s * (t[sz] / 2 + a / 2); out = { t: 'cut', piece: P, ax, off }; }
  S.stack.push(L); out.layer = L; next(S); return out;
}
root.Kueh = { SIZE, TH, SNAP, STREAK, create, step, place, speed };
if (typeof module !== 'undefined') module.exports = root.Kueh;
})(typeof window !== 'undefined' ? window : globalThis);
