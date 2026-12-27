// Plays whole games to check the physics and the scoring: node games/durian-drop/bot.js
const F = require('./rules.js');
for (const [name, aim] of [['random', S => S.r() * F.W], ['matches fruit', S => { let b = null; for (const f of S.f) if (f.k === S.now && (!b || f.y < b.y)) b = f; if (b) return b.x; const c = S.f.filter(f => f.k === S.now + 1); return c.length ? c[0].x : 20 + S.now * 80; }]]) {
  const sc = [], tops = Array(10).fill(0); let drops = 0, deep = 0, secs = 0, ms = Date.now();
  for (let s = 1; s <= 30; s++) { const S = F.create(s); while (!S.over && S.drops < 900) { if (S.wait <= 0) F.drop(S, aim(S)); F.step(S, 1 / 60); if (S.warn > 1.2) F.shake(S); for (const f of S.f) if (!isFinite(f.x) || f.y > F.H + 1) throw Error('fruit escaped'); } for (let i = 0; i < S.f.length; i++) for (let j = 0; j < i; j++) { const a = S.f[i], b = S.f[j]; deep = Math.max(deep, a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y)); } sc.push(S.score); tops[S.top]++; drops += S.drops; secs += S.t; }
  sc.sort((a, b) => a - b); console.log(name, 'median score', sc[15], 'best', sc[29], '| drops', Math.round(drops / 30), '| seconds', Math.round(secs / 30), '| biggest made', tops.map((n, i) => n ? F.NAMES[i] + ' x' + n : '').filter(Boolean).join(', '), '| worst overlap', deep.toFixed(1), '| ms per second', ((Date.now() - ms) / secs).toFixed(2));
}
