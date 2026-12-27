/* Durian Drop rules: round fruit in a box. Two of a kind that touch become the next one up. */
(function (root) {
'use strict';
const W = 360, H = 470, LINE = 78, RAD = [14, 19, 26, 33, 41, 50, 60, 72, 86, 103];
const NAMES = ['longan', 'lychee', 'rambutan', 'mangosteen', 'mandarin', 'guava', 'dragon fruit', 'coconut', 'pomelo', 'durian'];
const rng = s => { const f = () => { f.s = (f.s + 0x6D2B79F5) | 0; let t = Math.imul(f.s ^ f.s >>> 15, f.s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.s = s; return f; };
const draw = S => { const r = S.r(); return r < .3 ? 0 : r < .56 ? 1 : r < .78 ? 2 : r < .92 ? 3 : 4; };
function order(S) { const lo = Math.min(5, 3 + (S.orders / 3 | 0)), k = lo + (S.r() * 3 | 0); S.order = Math.min(9, k); }
function create(seed) { const S = { r: rng(seed), f: [], id: 1, score: 0, top: 0, chain: 0, chainT: 0, orders: 0, shakes: 1, t: 0, wait: 0, over: 0, drops: 0, merges: 0 }; S.now = draw(S); S.next = draw(S); order(S); return S; }
function add(S, k, x, y, small) { const f = { id: S.id++, k, x, y, px: x, py: y, r: small ? RAD[k] * .7 : RAD[k], a: S.r() * 6, w: 0, age: 0, hi: 0 }; S.f.push(f); return f; }
function drop(S, x) { if (S.over || S.wait > 0) return null; const r = RAD[S.now]; x = Math.max(r + 1, Math.min(W - r - 1, x)); const f = add(S, S.now, x, LINE - 22 - r * .3); S.now = S.next; S.next = draw(S); S.wait = .48; S.drops++; return f; }
function shake(S) { if (!S.shakes || S.over) return false; S.shakes--; for (const f of S.f) { f.px = f.x - (S.r() - .5) * 5.5; f.py = f.y + 1.5 + S.r() * 3.2; f.hi = 0; } return true; }
function sub(S, h, ev) {
  const F = S.f, n = F.length;
  for (const f of F) { const vx = (f.x - f.px) * .9985, vy = (f.y - f.py) * .9985; f.px = f.x; f.py = f.y; const m = Math.hypot(vx, vy), q = m > 7 ? 7 / m : 1; f.x += vx * q; f.y += vy * q + 1500 * h * h; f.r += (RAD[f.k] - f.r) * Math.min(1, h * 16); f.age += h; }
  for (let it = 0; it < 4; it++) {
    for (let i = 0; i < n; i++) { const a = F[i]; if (a.dead) continue; for (let j = i + 1; j < n; j++) {
      const b = F[j]; if (b.dead || a.dead) continue; const dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= R * R) continue;
      if (a.k === b.k) { a.dead = b.dead = 1; S.pair.push([a, b]); continue; }
      const d = Math.sqrt(d2) || .01, nx = dx / d, ny = dy / d, ma = a.r * a.r, mb = b.r * b.r, p = (R - d) * .8, ka = mb / (ma + mb), kb = 1 - ka; a.x -= nx * p * ka; a.y -= ny * p * ka; b.x += nx * p * kb; b.y += ny * p * kb;
      const tx = -ny, ty = nx, rv = ((b.x - b.px) - (a.x - a.px)) * tx + ((b.y - b.py) - (a.y - a.py)) * ty, fr = rv * .06; a.px -= tx * fr * ka; a.py -= ty * fr * ka; b.px += tx * fr * kb; b.py += ty * fr * kb; a.w = b.w = 0; a.w -= rv * .3 / a.r; b.w -= rv * .3 / b.r;
    } }
    for (const f of F) { if (f.x < f.r) f.x = f.r; if (f.x > W - f.r) f.x = W - f.r; if (f.y > H - f.r) { f.y = H - f.r; f.px += (f.x - f.px) * .05; f.w = (f.x - f.px) / f.r; } }
  }
  for (const f of F) f.a += f.w;
  for (const [a, b] of S.pair.splice(0)) {
    const k = a.k + 1, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; S.merges++; S.chain = S.chainT > 0 ? S.chain + 1 : 1; S.chainT = .9; let pts = (a.k + 1) * (a.k + 2) / 2 * 2 * Math.min(5, S.chain);
    if (k > 9) { pts = 1000; ev.push({ t: 'burst', x, y, pts }); for (const f of F) { const dx = f.x - x, dy = f.y - y, d = Math.hypot(dx, dy) || 1; if (d < 220) { f.px = f.x - dx / d * 4; f.py = f.y - dy / d * 4; } } }
    else { const f = add(S, k, x, y, 1); f.px = x - ((a.x - a.px) + (b.x - b.px)) * .3; f.py = y - ((a.y - a.py) + (b.y - b.py)) * .3; f.age = 1; S.top = Math.max(S.top, k); ev.push({ t: 'merge', k, x, y, pts, chain: S.chain }); }
    S.score += pts; if (k === S.order) { S.orders++; const o = k * 30; S.score += o; S.shakes = Math.min(3, S.shakes + 1); ev.push({ t: 'order', k, pts: o, x, y }); order(S); }
  }
  S.f = S.f.filter(f => !f.dead);
}
function step(S, dt) {
  const ev = []; if (S.over) return ev; S.pair ||= []; S.t += dt; S.wait = Math.max(0, S.wait - dt); S.chainT -= dt; for (let i = 0; i < 4; i++) sub(S, dt / 4, ev);
  S.warn = 0; for (const f of S.f) { if (f.age > .9 && f.y - f.r < LINE) f.hi += dt; else f.hi = Math.max(0, f.hi - dt * 2); S.warn = Math.max(S.warn, f.hi); } if (S.warn > 2.2) { S.over = 1; ev.push({ t: 'over' }); } return ev;
}
root.Fruit = { W, H, LINE, RAD, NAMES, create, drop, step, shake, add };
if (typeof module !== 'undefined') module.exports = root.Fruit;
})(typeof window !== 'undefined' ? window : globalThis);
