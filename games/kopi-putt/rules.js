/* Kopi Putt rules: the ball, the walls and everything it can bump into. Seen from above, one cell is one unit.
   Floor: '#' felt, 'S' tee, 'O' hole, 's' sugar (slow), 'w' spilt kopi (back you go), '^v<>' slopes that push that way,
   'a b c d' cells with the top left, top right, bottom left or bottom right corner cut off, '.' nothing. */
(function (root) {
'use strict';
const HOLES = [
  { n: 'Morning kopi', m: ['#O#', '###', '###', '###', '###', '#S#'] },
  { n: 'Round the corner', m: ['a######', '#####O#', '#######', '###....', '###....', '#S#....'] },
  { n: 'Three cups', m: ['##O##', '#####', '#####', '#####', '#####', '#####', '##S##'], cups: [[2.5, 2.3], [1.1, 3.9], [3.9, 3.9]] },
  { n: 'Spilt some', m: ['a#O#b', '#####', '#www#', '#www#', '#####', '#####', '##S##'] },
  { n: 'Uphill', m: ['#O#', '###', '###', 'vvv', 'vvv', '###', '###', '#S#'] },
  { n: 'Chopstick', m: ['##O##', '#####', '#####', '#####', '#####', '#####', '#####', '##S##'], spin: [[2.5, 3.6, 1.75, 1.3]] },
  { n: 'Zigzag', m: ['...a###b', '...###O#', '...#####', 'a#####..', '#####d..', '###.....', '#S#.....'] },
  { n: 'Sugar first', m: ['a#O#b', '#####', 'sssss', 'sssss', 'sssss', '#####', '#####', 'c#S#d'], cups: [[2.5, 1.9]] },
  { n: 'Toast traffic', m: ['#O##', '####', '####', '####', '####', '####', '####', '##S#'], move: [[2, 2.6, 1.3, .5, .92, 1.5], [2, 4.7, 1.3, .5, .92, -1.15]] },
  { n: 'Causeway', m: ['##O##', '#####', '#####', 'ww#ww', 'ww#ww', 'ww#ww', '#####', '#####', '##S##'], cups: [[1, 1.7], [4, 1.7]] },
  { n: 'The long way', m: ['a####b', '######', '##..##', '##..##', '##..ss', '##..##', '#S..O#'], spin: [[3, 1, .55, -1.6]] },
  { n: 'Last orders', m: ['a##O##b', '#######', '#######', '#ww#ww#', '#ww#ww#', '#######', 'vvv#vvv', '#######', 'c##S##d'], spin: [[3.5, 2, 1.35, 1.1]], cups: [[1.2, 5.6], [5.8, 5.6]] }];
const R = .16, HR = .24, CUP = .42, BAR = .09, MAXV = 11;
const SLOPE = { '^': [0, -1], v: [0, 1], '<': [-1, 0], '>': [1, 0] };
function course(i) {
  const h = HOLES[i], m = h.m, H = m.length, W = m[0].length, C = { i, n: h.n, W, H, m, seg: [], cups: h.cups || [], spin: h.spin || [], move: h.move || [] };
  const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? '.' : m[y][x]; C.at = at;
  // Which sides of a cell have floor along them: 0 top, 1 right, 2 bottom, 3 left.
  const side = (c, s) => c !== '.' && !({ a: [0, 3], b: [0, 1], c: [2, 3], d: [1, 2] }[c] || []).includes(s);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = at(x, y); if (c === '.') continue; if (c === 'S') C.tee = [x + .5, y + .5]; if (c === 'O') C.hole = [x + .5, y + .5];
    [[0, 0, -1, x, y, x + 1, y], [1, 1, 0, x + 1, y, x + 1, y + 1], [2, 0, 1, x, y + 1, x + 1, y + 1], [3, -1, 0, x, y, x, y + 1]].forEach(([s, dx, dy, a, b, p, q]) => { if (side(c, s) && !side(at(x + dx, y + dy), (s + 2) % 4)) C.seg.push([a, b, p, q]); });
    if (c === 'a' || c === 'd') C.seg.push([x + 1, y, x, y + 1]); if (c === 'b' || c === 'c') C.seg.push([x, y, x + 1, y + 1]); }
  return C;
}
const ball = C => ({ x: C.tee[0], y: C.tee[1], vx: 0, vy: 0, on: 0, in: 0, t: 0, lx: C.tee[0], ly: C.tee[1] });
function shoot(b, a, p) { b.lx = b.x; b.ly = b.y; b.vx = Math.cos(a) * p * MAXV; b.vy = Math.sin(a) * p * MAXV; b.on = 1; b.t = 0; }
/* Push the ball out of a line of half-thickness r, which may itself be moving at (wx, wy). */
function bounce(b, ax, ay, bx, by, r, e, wx, wy, ev) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-9, u = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / L)), px = ax + dx * u, py = ay + dy * u; let nx = b.x - px, ny = b.y - py; const d = Math.hypot(nx, ny), m = r + R; if (d >= m) return false; if (d < 1e-6) { nx = -dy; ny = dx; const q = Math.hypot(nx, ny) || 1; nx /= q; ny /= q; } else { nx /= d; ny /= d; }
  b.x = px + nx * m; b.y = py + ny * m; const v = (b.vx - wx) * nx + (b.vy - wy) * ny; if (v < 0) { b.vx -= (1 + e) * v * nx; b.vy -= (1 + e) * v * ny; if (ev && v < -.5) ev.push({ t: 'bump', v: -v, x: px, y: py }); } return true;
}
const barAt = (s, T) => { const a = s[3] * T; return [Math.cos(a) * s[2], Math.sin(a) * s[2]]; }, moveAt = (m, T) => m[0] + Math.sin(T * m[5]) * m[4];
/* One small step. T is the time on the table, which keeps the moving parts going between shots. */
function sub(C, b, h, T, ev) {
  if (!b.on) { for (const s of C.spin) { const [c, d] = barAt(s, T), k = b.x, l = b.y; if (bounce(b, s[0] - c, s[1] - d, s[0] + c, s[1] + d, BAR, .4, -(b.y - s[1]) * s[3], (b.x - s[0]) * s[3], ev) && (k !== b.x || l !== b.y)) { b.on = 1; b.t = 0; } } for (const m of C.move) { const x = moveAt(m, T), w = m[2] / 2, q = m[3] / 2; if (Math.abs(b.x - x) < w + R && Math.abs(b.y - m[1]) < q + R) { b.on = 1; b.t = 0; } } if (!b.on) return; }
  b.t += h; const c = C.at(Math.floor(b.x), Math.floor(b.y)), sl = SLOPE[c], sp = Math.hypot(b.vx, b.vy), fr = c === 's' ? 9 : 1.9;
  if (sl) { b.vx += sl[0] * 6.5 * h; b.vy += sl[1] * 6.5 * h; } const drag = Math.max(0, 1 - (fr / Math.max(sp, .01) + .32) * h); b.vx *= drag; b.vy *= drag; b.x += b.vx * h; b.y += b.vy * h;
  for (const s of C.seg) bounce(b, s[0], s[1], s[2], s[3], 0, .74, 0, 0, ev);
  for (const q of C.cups) bounce(b, q[0], q[1], q[0], q[1], CUP, .88, 0, 0, ev);
  for (const s of C.spin) { const [p, q] = barAt(s, T); bounce(b, s[0] - p, s[1] - q, s[0] + p, s[1] + q, BAR, .6, -(b.y - s[1]) * s[3], (b.x - s[0]) * s[3], ev); }
  for (const m of C.move) { const x = moveAt(m, T), w = m[2] / 2, q = m[3] / 2, v = Math.cos(T * m[5]) * m[4] * m[5]; for (const [e, f, k, l] of [[x - w, m[1] - q, x + w, m[1] - q], [x - w, m[1] + q, x + w, m[1] + q], [x - w, m[1] - q, x - w, m[1] + q], [x + w, m[1] - q, x + w, m[1] + q]]) bounce(b, e, f, k, l, 0, .6, v, 0, ev); }
  const hx = C.hole[0] - b.x, hy = C.hole[1] - b.y, hd = Math.hypot(hx, hy), v = Math.hypot(b.vx, b.vy); if (hd < HR && v < 6.2) { if (hd < HR * .8 || v < 3) { b.in = 1; b.on = 0; b.vx = b.vy = 0; ev && ev.push({ t: 'in' }); return; } }  if (hd < HR * 1.5 && v < 3) { b.vx += hx * 26 * h; b.vy += hy * 26 * h; }
  const now = C.at(Math.floor(b.x), Math.floor(b.y)); if (now === 'w' || now === '.') { ev && ev.push({ t: 'wet', x: b.x, y: b.y, out: now === '.' }); b.x = b.lx; b.y = b.ly; b.vx = b.vy = 0; b.on = 0; return; }
  if ((v < .07 && !SLOPE[now]) || b.t > 14) { b.vx = b.vy = 0; b.on = 0; ev && ev.push({ t: 'stop' }); }
}
function step(C, b, dt, T, ev) { const n = 5; for (let i = 0; i < n; i++) sub(C, b, dt / n, T + dt * i / n, ev); }
root.Putt = { HOLES, R, HR, CUP, BAR, course, ball, shoot, step, barAt, moveAt, PAR: [2, 2, 2, 3, 2, 2, 2, 2, 3, 3, 3, 3] };
if (typeof module !== 'undefined') module.exports = root.Putt;
})(typeof window !== 'undefined' ? window : globalThis);
