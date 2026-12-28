/* Hornbill rules: steering, the trail of rings, the limestone islands and the clock. Forward is where yaw points. */
(function (root) {
'use strict';
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const RR = 5.4, HIGH = 46, LOW = 3;
function create(seed) { const S = { r: rng(seed), x: 0, y: 17, z: 0, yaw: 0, pitch: 0, roll: 0, v: 19, sx: 0, sy: 0, time: 30, score: 0, rings: 0, run: 0, best: 0, mid: 0, t: 0, over: 0, stun: 0, id: 1, ahead: [], rocks: [], head: 0, turn: 0, at: { x: 0, y: 17, z: 26 } }; S.ahead.push({ id: S.id++, x: 0, y: 17, z: 30, yaw: 0, n: 0 }); S.at = S.ahead[0]; for (let i = 0; i < 7; i++) lay(S); return S; }
/* Add the next ring, then islands to either side that keep clear of the way between rings. */
function lay(S) {
  const p = S.at, r = S.r, n = p.n + 1, hard = Math.min(1, n / 45); if (r() < .4) S.turn = (r() - .5) * 2; const yaw = p.yaw + S.turn * (.22 + hard * .36), gap = 34 + r() * 10, pitch = (r() - .5) * (.45 + hard * .5); let y = p.y + Math.sin(pitch) * gap; y = Math.max(LOW + 5, Math.min(HIGH - 6, y));
  const q = { id: S.id++, x: p.x + Math.sin(yaw) * gap, y, z: p.z + Math.cos(yaw) * gap, yaw, n, gold: n % 9 === 0 ? 1 : 0 }; S.ahead.push(q); S.at = q;
  for (let i = 0; i < 4; i++) { const sd = i % 2 ? 1 : -1, off = (i < 2 ? 13 + r() * 9 : 34 + r() * 38), k = r(), rad = i < 2 ? 3.6 + r() * 3.2 : 6 + r() * 7, x = p.x + (q.x - p.x) * k + Math.cos(yaw) * off * sd, z = p.z + (q.z - p.z) * k - Math.sin(yaw) * off * sd; S.rocks.push({ id: S.id++, x, z, r: rad, h: 13 + r() * (i < 2 ? 32 : 46), s: r(), n }); }
  // Nothing may stand on the flight path, including parts of it laid earlier or later.
  const pts = S.ahead.slice(); S.rocks = S.rocks.filter(o => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz, u = Math.max(0, Math.min(1, ((o.x - a.x) * dx + (o.z - a.z) * dz) / L)); if (Math.hypot(a.x + dx * u - o.x, a.z + dz * u - o.z) < o.r + 6.5) return false; } return Math.hypot(o.x, o.z) > o.r + 12; });
}
function step(S, dt) {
  const ev = []; if (S.over) return ev; S.t += dt; S.time -= dt; S.stun = Math.max(0, S.stun - dt); const c = S.stun ? .4 : 1, k = Math.min(1, dt * 6);
  S.roll += (S.sx * c - S.roll) * k; S.pitch += (S.sy * .72 * c - S.pitch) * Math.min(1, dt * 4.2); S.yaw += S.roll * 1.45 * dt; const top = 20 + Math.min(11, S.rings * .22) - S.pitch * 7; S.v += (top * (S.stun ? .6 : 1) - S.v) * Math.min(1, dt * 1.8);
  const px = S.x, py = S.y, pz = S.z, f = Math.cos(S.pitch) * S.v * dt; S.x += Math.sin(S.yaw) * f; S.z += Math.cos(S.yaw) * f; S.y += Math.sin(S.pitch) * S.v * dt; if (S.y < LOW) { S.y = LOW; if (S.pitch < 0) S.pitch *= .8; if (!S.skim) ev.push({ t: 'skim' }); S.skim = 1; } else if (S.y > LOW + 1) S.skim = 0; if (S.y > HIGH) S.y = HIGH;
  for (const o of S.rocks) { const dx = S.x - o.x, dz = S.z - o.z, d = Math.hypot(dx, dz), R = o.r * (1.02 - .3 * Math.min(1, S.y / o.h)) + .7; if (d < R && S.y < o.h) { S.x = o.x + dx / d * R; S.z = o.z + dz / d * R; if (!S.stun) { S.stun = .9; S.v *= .5; S.time -= 1.5; S.run = 0; ev.push({ t: 'bump' }); } const side = Math.sin(S.yaw) * dz - Math.cos(S.yaw) * dx; S.yaw += (side > 0 ? -1 : 1) * dt * 2.6; } }
  const g = S.ahead[0]; if (g) {
    const nx = Math.sin(g.yaw), nz = Math.cos(g.yaw), a = (px - g.x) * nx + (pz - g.z) * nz, b = (S.x - g.x) * nx + (S.z - g.z) * nz; let gone = 0;
    if (a < 0 && b >= 0) { const u = -a / (b - a || 1), hx = px + (S.x - px) * u - g.x, hy = py + (S.y - py) * u - g.y, hz = pz + (S.z - pz) * u - g.z, d = Math.hypot(hx, hy, hz); if (d < RR) { const mid = d < 1.9; S.rings++; S.run++; S.best = Math.max(S.best, S.run); if (mid) S.mid++; const pts = (mid ? 20 : 10) * Math.min(5, 1 + (S.run / 5 | 0)) + (g.gold ? 100 : 0), add = Math.max(1.1, 3.6 - S.rings * .028) + (mid ? .3 : 0) + (g.gold ? 3 : 0); S.score += pts; S.time = Math.min(40, S.time + add); ev.push({ t: 'ring', id: g.id, mid, pts, run: S.run, gold: g.gold }); gone = 1; } }
    if (!gone && b > 5) { S.run = 0; ev.push({ t: 'missed', id: g.id }); gone = 1; }
    if (gone) { S.ahead.shift(); lay(S); }
  }
  S.rocks = S.rocks.filter(o => { const dx = o.x - S.x, dz = o.z - S.z; return dx * Math.sin(S.yaw) + dz * Math.cos(S.yaw) > -60 || dx * dx + dz * dz < 900; });
  if (S.time <= 0) { S.time = 0; S.over = 1; ev.push({ t: 'end' }); } return ev;
}
root.Bird = { create, step, RR, HIGH, LOW };
if (typeof module !== 'undefined') module.exports = root.Bird;
})(typeof window !== 'undefined' ? window : globalThis);
