// Checks that every canal can be steered: node games/paper-boat/bot.js
const B = require('./rules.js');
for (const [name, lag, noise] of [['careful', 0, 0], ['ordinary', .22, .8], ['sleepy', .5, 1.4], ['never steers', 9, 0]]) {
  const d = [], hits = [];
  for (let s = 1; s <= 60; s++) { const S = B.create(s); let h = 0, wait = 0, seen = null, off = 0; while (!S.over && S.d < 6000) { const p = S.path[0]; if (p !== seen) { seen = p; wait = lag * (.5 + S.r()); off = (S.r() - .5) * noise * 2; } wait -= 1 / 60; if (wait <= 0 && lag < 9 && p) S.tx = p.x + off; for (const e of B.step(S, 1 / 60)) if (e.t === 'hit') h++; } d.push(S.d); hits.push(h); }
  d.sort((a, b) => a - b); console.log(name, 'median', Math.round(d[30]), 'm, worst', Math.round(d[0]), 'm, best', Math.round(d[59]), 'm, reached the sea', d.filter(x => x >= B.SEA).length + '/60, hits', (hits.reduce((a, b) => a + b) / 60).toFixed(1));
}
