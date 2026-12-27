// Plays whole runs to check balance: node test/bot.js [runs] [depth] [skater] [winter]
const E = require('../engine.js'), [, , N = 40, depth = 2, skater = 'wren', winter = 0] = process.argv;
const moves = S => { const a = []; for (let d = 0; d < 4; d++) for (let n = E.range(S, d); n > 0; n--) a.push([d, n]); return a; };
function worth(S) {
  if (S.over === 1) return -1e4; if (S.clear) return (S.late ? 0 : 5000) + S.hp * 300;
  let v = S.hp * 300 + S.score * 2 - S.foes.length * 60 - S.turn * 6 - S.queue.length * 60;
  // How much of a box around a foe the end of the line already covers.
  const t = S.trail; let top = 0;
  for (let x0 = 0; x0 < 5; x0++) for (let x1 = x0 + 2; x1 < 7 && x1 < x0 + 5; x1++) for (let y0 = 0; y0 < 7; y0++) for (let y1 = y0 + 2; y1 < 9 && y1 < y0 + 5; y1++) {
    let n = 0; for (const f of S.foes) if (f.x > x0 && f.x < x1 && f.y > y0 && f.y < y1) n++;
    if (!n) continue;
    let k = 0; for (let i = t.length - 1; i >= 0; i--) { const x = t[i] % 7, y = t[i] / 7 | 0; if (x < x0 || x > x1 || y < y0 || y > y1 || (x > x0 && x < x1 && y > y0 && y < y1)) break; k++; }
    top = Math.max(top, k / (2 * (x1 - x0 + y1 - y0)) * (120 + 60 * n));
  }
  v += top;
  return v;
}
function best(S, k) { let b = -1e9, m = [0, 0]; for (const a of [...moves(S), [0, 0]]) { const T = E.clone(S); if (!E.act(T, ...a)) continue; const v = k > 1 && !T.over && !T.clear ? best(T, k - 1)[0] : worth(T); if (v > b) { b = v; m = a; } } return [b, m]; }
const end = Array(13).fill(0); let late = 0, rinks = 0, lost = 0, turns = 0, wins = 0, sc = 0, long = 0;
for (let i = 0; i < +N; i++) {
  const S = E.newRun({ skater, seed: i * 977 + 3, winter: +winter });
  for (let g = 0; g < 900 && !S.over; g++) {
    if (S.clear) { rinks++; if (S.late) { late++; E.next(S); continue; } const o = E.offer(S); if (S.rink % 3 === 2 && S.hp < S.max) E.rest(S); else if (o.length) E.take(S, o[0]); E.next(S); continue; }
    const m = best(S, +depth)[1]; E.act(S, ...m); if (S.turn > 90) { long++; S.over = 1; }
  }
  if (S.over === 2) { wins++; end[12]++; } else end[S.rink]++; turns += S.turns; sc += S.score;
}
console.log(`${skater} winter ${winter} depth ${depth}: won ${wins}/${N}, ${Math.round(turns / N)} turns a run, score ${Math.round(sc / N)}, dawn ${late}/${rinks}, stuck ${long}, ended on rink`, end.join(' '));
