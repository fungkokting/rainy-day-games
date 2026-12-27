/* Paper Boat rules: the canal ahead, steering, jumping, hits and how dry the boat is. No drawing here. */
(function (root) {
'use strict';
const LANES = [-4, -2, 0, 2, 4], STAGE = 600, SEA = 2400, STAGES = ['Monsoon canal', 'Under the expressway', 'Mangroves', 'River mouth'];
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function create(seed) { const S = { r: rng(seed), d: 0, x: 0, tx: 0, y: 0, vy: 0, v: 15, dry: 100, ducks: 0, score: 0, chain: 0, t: 0, safe: 2, next: 45, rows: 0, items: [], path: [], over: 0, inv: 0, sea: 0, id: 1, umb: 3 }; ahead(S); return S; }
const stage = d => (d / STAGE | 0) % 4, put = (S, k, x, z, o) => S.items.push(Object.assign({ id: S.id++, k, x, z, x0: x }, o));
/* Rows are laid so that one lane is always open and reachable from the last one. */
function ahead(S) {
  while (S.next < S.d + 170) {
    const z = S.next, R = S.r, hard = Math.min(1, z / 3000), from = S.safe, sp = 15 + S.rows * .02 + hard * 9, jump = S.rows > 5 && S.rows % 8 === 0;
    if (jump) {
      const a = Math.max(0, Math.min(4, from + (R() < .5 ? -1 : 1))), b = (a + 2 + (R() * 2 | 0)) % 5; S.safe = a; for (const l of [a, b]) put(S, 'ramp', LANES[l], z - 5); put(S, 'log', 0, z);
      for (let i = 0; i < 4; i++) put(S, 'duck', LANES[a], z - 2 + i * 3.4, { y: 1.5 + Math.sin((i + .6) / 4.2 * Math.PI) * 1.1 }); S.path.push({ z: z - 5, x: LANES[a] }); S.next = z + sp + 17; S.rows++; continue;
    }
    S.safe = Math.max(0, Math.min(4, from + [-2, -1, -1, 0, 1, 1, 2][R() * 7 | 0])); const s = S.safe, others = [0, 1, 2, 3, 4].filter(l => l !== s), n = 1 + (R() * (1.6 + hard * 1.7) | 0);
    for (let i = 0; i < n; i++) { const l = others.splice(R() * others.length | 0, 1)[0], far = Math.abs(l - s) >= 2, st = stage(z); const k = far && R() < (st === 2 ? .7 : .22) ? 'lizard' : st === 1 && R() < .6 ? 'pillar' : R() < .5 ? 'crate' : 'cone'; put(S, k, LANES[l], z, k === 'lizard' ? { amp: 1.2, w: 1.2 + R() * 1.2, ph: R() * 6 } : {}); }
    if (--S.umb <= 0) { const l = Math.max(0, Math.min(4, s + (R() < .5 ? -1 : 1))); put(S, 'umbrella', LANES[l], z + sp * .5); S.umb = 5 + (R() * 2 | 0); }
    else if (R() < .75) for (let i = 1; i < 4; i++) { const q = i / 4; put(S, 'duck', LANES[from] + (LANES[s] - LANES[from]) * q, z - sp * (1 - q) * .8 - 1, { y: .4 }); }
    S.path.push({ z, x: LANES[s] }); S.next = z + sp; S.rows++;
  }
}
const SIZE = { crate: [.95, .95, 1.1], cone: [.75, .75, 1.2], pillar: [.85, .9, 9], lizard: [1.05, .8, .8], log: [9, .6, .9], ramp: [1.05, 1.3, 9], duck: [1.05, 1, 9], umbrella: [1.3, 1.1, 9] };
/* One step of dt seconds. S.tx is where the player wants to be. Returns events for sound and drawing. */
function step(S, dt) {
  const ev = []; if (S.over) return ev; S.t += dt;
  const top = 17 + Math.min(15, S.d / 170); S.v += (top - S.v) * Math.min(1, dt * .9); S.d += S.v * dt; S.inv = Math.max(0, S.inv - dt);
  S.tx = Math.max(-4.4, Math.min(4.4, S.tx)); const want = (S.tx - S.x) * 11, cap = 13 + S.v * .22; S.vx = Math.max(-cap, Math.min(cap, want)); S.x += S.vx * dt;
  if (S.y > 0 || S.vy > 0) { S.y += S.vy * dt; S.vy -= 21 * dt; if (S.y <= 0) { S.y = 0; S.vy = 0; ev.push({ t: 'land' }); } }
  const roof = stage(S.d) === 1; if (!roof) S.dry -= dt * (2.1 + Math.min(1.9, S.d / 1900)); else S.dry = Math.min(100, S.dry + dt * .6);
  for (const o of S.items) {
    if (o.k === 'lizard') o.x = o.x0 + Math.sin(S.t * o.w + o.ph) * o.amp; if (o.hit) continue; const [w, l, h] = SIZE[o.k], dz = Math.abs(o.z - S.d);
    if (dz > l + S.v * dt * .5 || Math.abs(o.x - S.x) > w) continue;
    if (o.k === 'duck') { if (Math.abs(o.y - S.y - .4) > 1.3) continue; o.hit = 1; S.ducks++; S.chain++; S.score += 10 + Math.min(40, S.chain); ev.push({ t: 'duck', id: o.id, n: S.chain }); }
    else if (o.k === 'umbrella') { if (S.y > 1.6) continue; o.hit = 1; S.dry = Math.min(100, S.dry + 26); ev.push({ t: 'umbrella', id: o.id }); }
    else if (o.k === 'ramp') { if (S.y > .5) continue; o.hit = 1; S.vy = 9.6; S.y = .4; ev.push({ t: 'ramp' }); }
    else if (S.y < h && !S.inv) { o.hit = 1; S.inv = 1.3; S.dry -= 20; S.v *= .5; S.chain = 0; ev.push({ t: 'hit', id: o.id, k: o.k }); }
  }
  for (const o of S.items) if (!o.hit && o.k === 'duck' && o.z < S.d - 3) { o.hit = 1; S.chain = 0; }
  S.items = S.items.filter(o => o.z > S.d - 14); S.path = S.path.filter(p => p.z > S.d - 2); ahead(S);
  if (!S.sea && S.d >= SEA) { S.sea = 1; S.score += 1000; ev.push({ t: 'sea' }); }
  if (S.dry <= 0) { S.dry = 0; S.over = 1; ev.push({ t: 'sunk' }); } return ev;
}
const total = S => S.score + Math.floor(S.d);
root.Boat = { create, step, stage, total, STAGES, STAGE, SEA, LANES };
if (typeof module !== 'undefined') module.exports = root.Boat;
})(typeof window !== 'undefined' ? window : globalThis);
