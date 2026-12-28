// Tries many shots on every hole, to prove each can be finished and to set par: node games/kopi-putt/bot.js
const P = require('./rules.js'); const run = (C, b, a, p, T) => { b = { ...b }; P.shoot(b, a, p); let wet = 0; const ev = []; while (b.on) { P.step(C, b, 1 / 60, T, ev); T += 1 / 60; if (ev.some(e => e.out)) throw Error('left the table on hole ' + (C.i + 1)); if (ev.some(e => e.t === 'wet')) wet = 1; ev.length = 0; if (!isFinite(b.x)) throw Error('nan'); } return [b, T, wet]; };
let s = 9; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
P.HOLES.forEach((h, i) => {
  const C = P.course(i); // walking distance to the hole, cell by cell
  const D = {}, q = [[Math.floor(C.hole[0]), Math.floor(C.hole[1]), 0]]; while (q.length) { const [x, y, d] = q.shift(), k = x + ',' + y, c = C.at(x, y); if (k in D || c === '.' || c === 'w') continue; D[k] = d; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => q.push([x + a, y + b, d + 1])); }
  const val = b => b.in ? -1 : (D[Math.floor(b.x) + ',' + Math.floor(b.y)] ?? 99) + Math.hypot(b.x - C.hole[0], b.y - C.hole[1]) * .2;
  let pool = [[P.ball(C), 0]], best = 0, one = 0, tried = 0; for (let n = 1; n < 9 && !best; n++) { const nx = []; for (const [b, T] of pool) for (let a = 0; a < 90; a++) for (const p of [.2, .32, .45, .6, .78, 1]) { const [c, U] = run(C, b, a / 90 * Math.PI * 2, p, T); if (n === 1) { tried++; if (c.in) one++; } if (c.in) best = n; nx.push([c, U]); } nx.sort((a, b) => val(a[0]) - val(b[0])); pool = nx.slice(0, 5); }
  // an ordinary player: aims with some error at whichever of 24 tries looks best
  let tot = 0, bad = 0; for (let g = 0; g < 25; g++) { let b = P.ball(C), T = rnd() * 9, n = 0; while (!b.in && n < 12) { let top = null; for (let k = 0; k < 24; k++) { const a = rnd() * 6.283, p = .15 + rnd() * .85, v = val(run(C, b, a, p, T)[0]); if (!top || v < top[2]) top = [a, p, v]; } [b, T] = run(C, b, top[0] + (rnd() - .5) * .12, Math.min(1, top[1] * (.93 + rnd() * .14)), T); n++; } tot += n; if (!b.in) bad++; }
  console.log(String(i + 1).padStart(2), h.n.padEnd(17), 'fewest', best || 'NONE', '| holes in one', (one / tried * 100).toFixed(1) + '%', '| ordinary player', (tot / 25).toFixed(1), bad ? `(${bad} gave up)` : '', '| par', P.PAR[i]);
});
