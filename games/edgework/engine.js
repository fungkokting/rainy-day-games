/* Edgework rules. No drawing and no DOM here, so the same file runs in the browser and in Node tests.
   A state is plain JSON. act() plays one turn on it and returns a list of events for the screen to animate. */
(function (root) {
'use strict';
const W = 7, H = 9, ICE = 0, ROCK = 1, THIN = 2;
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const AROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];

const FOES = {
  drifter:  { name: 'Drifter',   pts: 50,  say: 'Follows you and swings two cells ahead.' },
  lampman:  { name: 'Lampman',   pts: 80,  say: 'Burns its whole row or column, up to the first rock.' },
  pike:     { name: 'Pike',      pts: 80,  say: 'Charges down its marked line. Leave open water in its way.' },
  rake:     { name: 'Rake',      pts: 80,  say: 'Moves twice a turn and scrapes away any line it steps on.' },
  bell:     { name: 'Bell',      pts: 120, say: 'Too heavy to shove. Hits all eight cells around it.' },
  stitch:   { name: 'Stitch',    pts: 100, say: 'Freezes open water near it shut. Hits its four diagonals.' },
  ferryman: { name: 'The Ferryman', pts: 400, say: 'Sink it three times. It climbs back out after the first two.' }
};

const PERKS = {
  line:   { name: 'Longer blade',  max: 3, say: 'Your line lasts 6 cells longer.' },
  coat:   { name: 'Second coat',   max: 2, say: 'One more heart, and heal one now.' },
  shove:  { name: 'Hard shoulder', max: 1, say: 'Shoves send things two cells. Bells budge one.' },
  slow:   { name: 'Mild night',    max: 2, say: 'Broken ice stays open two turns longer.' },
  wide:   { name: 'Wide break',    max: 1, say: 'The ring itself breaks too, not just the inside.' },
  glide:  { name: 'Free glide',    max: 1, say: 'After you close a ring, take another move before anyone acts.' },
  shock:  { name: 'Shockwave',     max: 1, say: 'Breaking ice stuns everything next to the hole.' },
  ember:  { name: 'Ember flask',   max: 1, say: 'Sink two or more in one ring to heal a heart.' },
  spikes: { name: 'Spiked toes',   max: 1, say: 'Anything you shove is stunned for a turn.' },
  skim:   { name: 'Skim',          max: 1, say: 'Slide straight across open water.' },
  tether: { name: 'Sticky line',   max: 1, say: 'Things that step on your line lose their next turn.' },
  charm:  { name: 'Tin charm',     max: 1, say: 'The first hit on every rink does nothing.' },
  domino: { name: 'Domino',        max: 1, say: 'Something shoved into another shoves that one as well.' }
};

const SKATERS = {
  wren:  { name: 'Wren',  hp: 4, line: 20, perks: {},          say: 'Carries the winter post. Good at everything.' },
  odd:   { name: 'Odd',   hp: 5, line: 16, perks: { shove: 1 }, say: 'Shoves twice as far. Shorter line, five hearts.' },
  marta: { name: 'Marta', hp: 3, line: 20, perks: { glide: 1 }, say: 'Moves again after closing a ring. Three hearts.' },
  juno:  { name: 'Juno',  hp: 3, line: 24, perks: { skim: 1 },  say: 'Slides across open water. Three hearts.' }
};

const NIGHTS = [
  { name: 'Blue hour', rinks: [['drifter','drifter'], ['drifter','drifter','drifter'], ['drifter','lampman','drifter','drifter']] },
  { name: 'Rose ice',  rinks: [['pike','drifter','drifter','pike'], ['lampman','pike','drifter','pike','drifter'], ['rake','drifter','lampman','pike','drifter','rake']] },
  { name: 'Long dark', rinks: [['bell','drifter','pike','drifter','drifter'], ['stitch','lampman','drifter','pike','drifter','rake'], ['bell','rake','pike','lampman','stitch','drifter','drifter']] },
  { name: 'Black ice', rinks: [['bell','lampman','pike','stitch','drifter','rake','drifter'], ['bell','rake','pike','lampman','bell','pike','drifter','stitch'], ['ferryman','drifter','pike','drifter','lampman']] }
];
const CAPS = [2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 4];
const WINTERS = ['One more on every rink', 'Your line is 3 cells shorter', 'Dawn comes 6 turns sooner', 'You start with one heart fewer', 'Broken ice freezes a turn sooner'];

const id = (x, y) => y * W + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const clone = s => JSON.parse(JSON.stringify(s));
function rnd(S) { S.seed = (S.seed + 0x6D2B79F5) | 0; let t = S.seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const pick = (S, a) => a[Math.floor(rnd(S) * a.length)];
const has = (S, k) => S.perks[k] || 0;
const lineMax = S => S.line + 6 * has(S, 'line') - (S.winter >= 2 ? 3 : 0);
const openFor = S => 3 + 2 * has(S, 'slow') - (S.winter >= 5 ? 1 : 0);
const dawnAt = S => (S.rink === 11 ? 40 : 22 + S.rink) - (S.winter >= 3 ? 6 : 0);
const foeAt = (S, x, y) => S.foes.find(f => f.x === x && f.y === y);
const water = (S, x, y) => S.water[id(x, y)] > 0;
const walkable = (S, x, y) => inside(x, y) && S.cells[id(x, y)] === ICE && !water(S, x, y) && !foeAt(S, x, y) && !(S.x === x && S.y === y);

function newRun(o) {
  const k = SKATERS[o.skater] || SKATERS.wren;
  const S = { v: 1, seed: o.seed | 0, skater: o.skater, winter: o.winter || 0, daily: o.daily || 0, hp: k.hp, max: k.hp, line: k.line, perks: Object.assign({}, k.perks),
    score: 0, rink: 0, undo: 1, sunk: 0, shoved: 0, best: 0, turns: 0, over: 0, nid: 1 };
  if (S.winter >= 4) { S.hp--; S.max--; }
  setRink(S, 0);
  return S;
}

function blank(S) {
  S.cells = Array(W * H).fill(ICE); S.water = Array(W * H).fill(0); S.foes = []; S.marks = []; S.queue = []; S.trail = [];
  S.turn = 0; S.clear = 0; S.late = 0; S.free = 0; S.charm = has(S, 'charm'); S.undo = 1;
}

function connected(S) {
  const open = []; for (let i = 0; i < W * H; i++) if (S.cells[i] !== ROCK) open.push(i);
  const seen = new Set([open[0]]), q = [open[0]];
  while (q.length) { const c = q.pop(), x = c % W, y = c / W | 0; for (const [a, b] of DIRS) if (inside(x + a, y + b)) { const n = id(x + a, y + b); if (!seen.has(n) && S.cells[n] !== ROCK) { seen.add(n); q.push(n); } } }
  return seen.size === open.length;
}

function setRink(S, r) {
  S.rink = r; blank(S);
  S.x = 3; S.y = 7;
  const rocks = [2, 2, 3, 3, 4, 4, 5, 4, 5, 5, 4, 2][r], thin = [0, 2, 2, 3, 3, 4, 3, 4, 4, 5, 5, 4][r];
  do {
    S.cells.fill(ICE);
    for (const [n, kind] of [[rocks, ROCK], [thin, THIN]]) for (let i = 0; i < n; i++) {
      const x = Math.floor(rnd(S) * W), y = Math.floor(rnd(S) * H);
      if (Math.abs(x - S.x) + Math.abs(y - S.y) > 1 && S.cells[id(x, y)] === ICE) S.cells[id(x, y)] = kind;
    }
  } while (!connected(S));
  S.trail = [id(S.x, S.y)];
  S.queue = NIGHTS[r / 3 | 0].rinks[r % 3].slice();
  if (S.winter >= 1) S.queue.push(pick(S, ['drifter', 'pike', 'lampman']));
  const first = Math.min(2, S.queue.length);
  for (let i = 0; i < first; i++) { const c = spot(S, 4); addFoe(S, S.queue.shift(), c % W, c / W | 0); }
  S.foes.forEach(f => aim(S, f));
}

function spot(S, far) {
  for (; far >= 0; far--) {
    const a = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (walkable(S, x, y) && !S.marks.some(m => m.x === x && m.y === y) && Math.abs(x - S.x) + Math.abs(y - S.y) >= far) a.push(id(x, y));
    if (a.length) return pick(S, a);
  }
  return -1;
}
function addFoe(S, k, x, y) { const f = { id: S.nid++, k, x, y, d: 2, arm: 0, st: 0, n: 0 }; if (k === 'ferryman') f.lives = 3; S.foes.push(f); return f; }

/* Cells an armed foe will strike, from where it stands now. Shoving a foe therefore moves its attack. */
function reach(S, f) {
  if (!f.arm || f.st) return [];
  const out = [], put = (x, y) => { if (inside(x, y) && S.cells[id(x, y)] !== ROCK) { out.push(id(x, y)); return true; } return false; };
  const ray = (d, n) => { for (let i = 1; i <= n; i++) if (!put(f.x + DIRS[d][0] * i, f.y + DIRS[d][1] * i)) break; };
  if (f.k === 'drifter') ray(f.d, 2);
  else if (f.k === 'rake') ray(f.d, 1);
  else if (f.k === 'lampman' || f.k === 'pike') ray(f.d, 9);
  else if (f.k === 'bell') AROUND.forEach(([a, b]) => put(f.x + a, f.y + b));
  else if (f.k === 'stitch') [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => put(f.x + a, f.y + b));
  else if (f.k === 'ferryman') { if (f.n % 2) AROUND.forEach(([a, b]) => put(f.x + a, f.y + b)); else for (let d = 0; d < 4; d++) ray(d, 9); }
  return out;
}
function danger(S) { const m = {}; for (const f of S.foes) for (const c of reach(S, f)) m[c] = 1; return m; }

function toward(S, f) { const dx = S.x - f.x, dy = S.y - f.y; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); }
function aim(S, f) {
  f.arm = 0; if (f.st || S.calm) return;
  f.d = toward(S, f);
  if (f.k === 'pike' && f.x !== S.x && f.y !== S.y) return;
  f.arm = 1; if (f.k === 'ferryman') f.n++;
}

/* Cells whose centre lies inside a closed loop of cells. */
function enclosed(S, loop) {
  const on = new Set(loop), out = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = id(x, y); if (on.has(c)) continue;
    let hit = false;
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length], ax = a % W, ay = a / W | 0, bx = b % W, by = b / W | 0;
      if ((ay > y - .5) !== (by > y - .5) && x < ax + (y - .5 - ay) * (bx - ax) / (by - ay)) hit = !hit;
    }
    if (hit) out.push(c);
  }
  return out;
}

function sink(S, f, ev, how) {
  S.foes.splice(S.foes.indexOf(f), 1);
  ev.push({ t: 'sink', id: f.id, k: f.k, x: f.x, y: f.y, how });
  if (f.lives > 1) { S.marks.push({ x: -1, y: -1, k: f.k, lives: f.lives - 1, wait: 1 }); return; }
  S.sunk++; if (how === 'shove') S.shoved++;
  S.score += FOES[f.k].pts;
}

function shove(S, f, d, ev, dist, depth) {
  const [dx, dy] = DIRS[d];
  if (f.k === 'ferryman') dist = Math.min(dist, 1);
  if (f.k === 'bell') dist = has(S, 'shove') && !depth ? 1 : 0;
  const x0 = f.x, y0 = f.y; let bump = null, wet = false;
  for (let i = 0; i < dist; i++) {
    const x = f.x + dx, y = f.y + dy;
    if (!inside(x, y) || S.cells[id(x, y)] === ROCK || (x === S.x && y === S.y)) { bump = 1; break; }
    const o = foeAt(S, x, y); if (o) { bump = o; break; }
    f.x = x; f.y = y;
    if (water(S, x, y) || S.cells[id(x, y)] === THIN) { wet = true; break; }
  }
  ev.push({ t: 'shove', id: f.id, x0, y0, x: f.x, y: f.y, d, bump: !!bump, firm: !dist });
  if (wet) { if (!water(S, f.x, f.y)) { S.water[id(f.x, f.y)] = openFor(S) + 1; ev.push({ t: 'crack', cells: [id(f.x, f.y)] }); } return sink(S, f, ev, 'shove'); }
  if (bump || (dist && has(S, 'spikes'))) { f.st = 1; ev.push({ t: 'stun', id: f.id }); }
  if (bump && bump.id) { bump.st = 1; ev.push({ t: 'stun', id: bump.id }); if (has(S, 'domino') && (depth || 0) < 4) shove(S, bump, d, ev, 1, (depth || 0) + 1); }
}

function carve(S, x, y, ev) {
  const c = id(x, y), k = S.trail.indexOf(c);
  if (k < 0) { S.trail.push(c); while (S.trail.length > lineMax(S) + 1) S.trail.shift(); return; }
  const loop = S.trail.slice(k), inn = enclosed(S, loop).filter(i => S.cells[i] !== ROCK);
  if (!inn.length) { S.trail.length = k + 1; return; }
  const cells = has(S, 'wide') ? inn.concat(loop.filter(i => i !== c && S.cells[i] !== ROCK)) : inn;
  const down = S.foes.filter(f => cells.includes(id(f.x, f.y)));
  for (const i of cells) S.water[i] = Math.max(S.water[i], openFor(S) + 1);
  S.trail = [c];
  const bonus = down.length > 1 ? 100 * down.length * (down.length - 1) : 0;
  S.score += bonus; S.best = Math.max(S.best, down.length);
  ev.push({ t: 'ring', loop, cells, n: down.length, bonus, x, y });
  down.forEach(f => sink(S, f, ev, 'ring'));
  if (has(S, 'ember') && down.length > 1 && S.hp < S.max) { S.hp++; ev.push({ t: 'heal' }); }
  if (has(S, 'shock')) for (const f of S.foes) if (cells.some(i => Math.abs(i % W - f.x) < 2 && Math.abs((i / W | 0) - f.y) < 2)) { f.st = 1; ev.push({ t: 'stun', id: f.id }); }
  if (has(S, 'glide') && !S.wasFree) S.free = 1;
}

/* Your half of the turn: slide up to n cells, shoving whatever stops you. n = 0 waits. */
function slide(S, d, n, ev) {
  S.wasFree = S.free; S.free = 0;
  const [dx, dy] = DIRS[d]; let moved = 0, did = n === 0;
  while (moved < n) {
    let x = S.x + dx, y = S.y + dy;
    if (!inside(x, y) || S.cells[id(x, y)] === ROCK) break;
    const f = foeAt(S, x, y);
    if (f) { shove(S, f, d, ev, has(S, 'shove') ? 2 : 1); did = true; break; }
    const over = [];
    if (water(S, x, y)) {
      if (!has(S, 'skim')) break;
      while (inside(x, y) && water(S, x, y)) { over.push([x, y]); x += dx; y += dy; }
      if (!inside(x, y) || S.cells[id(x, y)] === ROCK || foeAt(S, x, y)) break;
    }
    over.push([x, y]);
    S.x = x; S.y = y; did = true; moved += over.length;
    const go = { t: 'go', x, y, n: over.length }; ev.push(go);
    for (const [a, b] of over) carve(S, a, b, ev);
    go.trail = S.trail.slice();
  }
  return did;
}

function hurt(S, ev, by) {
  if (S.hitNow) return; S.hitNow = 1;
  if (S.charm) { S.charm = 0; ev.push({ t: 'charm' }); return; }
  S.hp--; ev.push({ t: 'hurt', by });
}

function enemies(S, ev) {
  S.hitNow = 0;
  const live = f => S.foes.includes(f), acted = S.foes.filter(f => !f.st), struck = new Set();
  for (const f of acted) {
    const r = reach(S, f); if (!r.length || f.k === 'pike') continue;
    ev.push({ t: 'hit', id: f.id, k: f.k, cells: r });
    if (r.includes(id(S.x, S.y))) hurt(S, ev, f.k);
    for (const o of S.foes) if (o !== f && r.includes(id(o.x, o.y))) struck.add(o);
  }
  for (const f of acted) if (f.k === 'pike' && f.arm && live(f) && !struck.has(f)) {
    const [dx, dy] = DIRS[f.d], x0 = f.x, y0 = f.y; let wet = false, o = null, hit = false;
    for (;;) {
      const x = f.x + dx, y = f.y + dy;
      if (!inside(x, y) || S.cells[id(x, y)] === ROCK) break;
      if (S.x === x && S.y === y) { hit = true; break; }
      if ((o = foeAt(S, x, y))) break;
      f.x = x; f.y = y;
      if (water(S, x, y) || S.cells[id(x, y)] === THIN) { wet = true; break; }
    }
    ev.push({ t: 'charge', id: f.id, x0, y0, x: f.x, y: f.y });
    if (hit) hurt(S, ev, 'pike');
    if (o) struck.add(o);
    if (wet) { if (!water(S, f.x, f.y)) { S.water[id(f.x, f.y)] = openFor(S) + 1; ev.push({ t: 'crack', cells: [id(f.x, f.y)] }); } sink(S, f, ev, 'charge'); }
    else f.ran = 1;
  }
  for (const f of struck) if (live(f)) { f.st = 2; ev.push({ t: 'stun', id: f.id }); }
  if (S.hp <= 0) { S.over = 1; ev.push({ t: 'lose' }); return; }

  for (const f of S.foes) {
    if (f.st) { f.st--; f.arm = 0; f.skip = 1; continue; }
    if (f.ran) { delete f.ran; continue; }
    walk(S, f, ev);
  }
  const back = S.marks.filter(m => !m.wait); S.marks = S.marks.filter(m => m.wait);
  for (const m of back) {
    let { x, y } = m; if (!walkable(S, x, y)) { const c = spot(S, 2); if (c < 0) { S.queue.unshift(m.k); continue; } x = c % W; y = c / W | 0; }
    const f = addFoe(S, m.k, x, y); if (m.lives) { f.lives = m.lives; f.st = 1; } ev.push({ t: 'rise', id: f.id, k: f.k, x, y });
  }
  for (const m of S.marks) if (m.wait) { m.wait = 0; const c = spot(S, 3); if (c >= 0) { m.x = c % W; m.y = c / W | 0; } }
  const cap = CAPS[S.rink] + (S.winter >= 1 ? 1 : 0), up = S.foes.length + S.marks.length;
  if (S.queue.length && up < cap && (up < 2 || S.turn % 2 === 0)) { const c = spot(S, 2); if (c >= 0) S.marks.push({ x: c % W, y: c / W | 0, k: S.queue.shift() }); }
  for (const f of S.foes) if (f.skip) delete f.skip; else if (!f.st) aim(S, f);
  for (let i = 0; i < W * H; i++) if (S.water[i]) S.water[i]--;
  S.turn++; S.turns++;
  if (S.turn < dawnAt(S) || S.tut) return;
  if (!S.foes.concat(S.marks).some(f => f.k === 'ferryman')) { dawn(S, ev); return; }
  // The Ferryman does not leave at dawn, so staying out costs a heart every few turns.
  if ((S.turn - dawnAt(S)) % 5 === 0) { S.hp--; ev.push({ t: 'cold' }); if (S.hp <= 0) { S.over = 1; ev.push({ t: 'lose' }); } }
}

/* Dawn: whatever is left goes under by itself. It costs a heart, and the rink pays no upgrade. */
function dawn(S, ev) {
  S.late = 1; S.hp--; ev.push({ t: 'dawn', n: S.foes.length });
  S.foes = []; S.marks = []; S.queue = [];
  if (S.hp <= 0) { S.over = 1; ev.push({ t: 'lose' }); }
}

/* Steps from every cell to you, going round rocks and water. */
function steps(S) {
  const m = Array(W * H).fill(99), q = [id(S.x, S.y)]; m[q[0]] = 0;
  for (let i = 0; i < q.length; i++) { const x = q[i] % W, y = q[i] / W | 0; for (const [a, b] of DIRS) if (inside(x + a, y + b)) { const n = id(x + a, y + b); if (m[n] === 99 && S.cells[n] === ICE && !S.water[n]) { m[n] = m[q[i]] + 1; q.push(n); } } }
  return m;
}

function walk(S, f, ev) {
  const x0 = f.x, y0 = f.y; f.n = (f.n || 0) + (f.k === 'bell' ? 1 : 0); // the Ferryman counts in aim()
  if (S.still || ((f.k === 'bell' || f.k === 'ferryman') && f.n % 2)) return;
  const far = steps(S), near = (x, y) => Math.abs(x - S.x) + Math.abs(y - S.y);
  const cost = (x, y) => {
    if (f.k === 'lampman' || f.k === 'pike') return Math.min(Math.abs(x - S.x), Math.abs(y - S.y)) * 3 + Math.abs(near(x, y) - 4);
    if (f.k === 'stitch') {
      let w = 0; for (let i = 0; i < W * H; i++) if (S.water[i]) w = Math.max(w, 9 - Math.abs(i % W - x) - Math.abs((i / W | 0) - y));
      return w ? -w : Math.abs(near(x, y) - 2);
    }
    return far[id(x, y)] < 99 ? far[id(x, y)] : 20 + near(x, y);
  };
  for (let s = 0; s < (f.k === 'rake' ? 2 : 1); s++) {
    let best = cost(f.x, f.y), to = null;
    for (const [a, b] of DIRS) { const x = f.x + a, y = f.y + b; if (walkable(S, x, y)) { const c = cost(x, y) + rnd(S) * .4; if (c < best) { best = c; to = [x, y]; } } }
    if (!to) break;
    f.x = to[0]; f.y = to[1];
    const k = S.trail.indexOf(id(f.x, f.y));
    if (k >= 0 && k < S.trail.length - 1) {
      if (f.k === 'rake') { S.trail = S.trail.slice(k + 1); ev.push({ t: 'scrape', x: f.x, y: f.y, trail: S.trail.slice() }); }
      if (has(S, 'tether')) { f.st = 1; f.stuck = 1; ev.push({ t: 'stun', id: f.id }); break; }
    }
  }
  if (f.x !== x0 || f.y !== y0) ev.push({ t: 'walk', id: f.id, x0, y0, x: f.x, y: f.y });
  if (f.k === 'stitch') { const shut = []; for (let i = 0; i < W * H; i++) if (S.water[i] && Math.max(Math.abs(i % W - f.x), Math.abs((i / W | 0) - f.y)) < 3) { S.water[i] = 0; shut.push(i); } if (shut.length) ev.push({ t: 'mend', cells: shut }); }
}

/* One full turn. Returns null when the move does nothing. */
function act(S, d, n) {
  if (S.over || S.clear) return null;
  const ev = []; if (!slide(S, d, n, ev)) return null;
  ev.push({ t: 'mine', hot: Object.keys(danger(S)).map(Number) });
  const done = () => !S.foes.length && !S.marks.length && !S.queue.length;
  if (!done() && !S.free) enemies(S, ev);
  if (S.free && !done()) ev.push({ t: 'free' });
  if (!S.over && done()) {
    S.clear = 1; const early = S.late ? 0 : Math.max(0, dawnAt(S) - S.turn) * 10; S.score += early;
    ev.push({ t: 'clear', early }); if (S.rink === 11 && !S.tut) { S.over = 2; ev.push({ t: 'win' }); }
  }
  return ev;
}

/* What your half of a move would do, without playing it. */
function preview(S, d, n) {
  const T = clone(S), ev = []; const ok = slide(T, d, n, ev), hot = danger(T), sunk = ev.filter(e => e.t === 'sink').map(e => e.id), ring = ev.find(e => e.t === 'ring');
  return { ok, x: T.x, y: T.y, ring, sunk, shove: ev.find(e => e.t === 'shove'), hit: ok && !T.free && !!hot[id(T.x, T.y)], ev };
}
/* How far a slide can go before something stops it (the last step may be a shove). */
function range(S, d) {
  let best = 0, key = S.x + ',' + S.y;
  for (let n = 1; n < 10; n++) { const p = preview(S, d, n), k = p.x + ',' + p.y + (p.shove ? 's' : ''); if (!p.ok || k === key) break; key = k; best = n; }
  return best;
}

function offer(S) {
  const a = Object.keys(PERKS).filter(k => has(S, k) < PERKS[k].max), out = [];
  while (out.length < 3 && a.length) out.push(a.splice(Math.floor(rnd(S) * a.length), 1)[0]);
  return out;
}
function take(S, k) { S.perks[k] = has(S, k) + 1; if (k === 'coat') { S.max++; S.hp++; } }
/* Three small boards that teach the rules. Nothing attacks on the first two. */
function lesson(n) {
  const S = newRun({ skater: 'wren', seed: 7 }); blank(S); S.tut = n + 1; S.still = 1; S.calm = n < 2 ? 1 : 0; S.undo = 99; S.hp = S.max = 4;
  S.x = 2; S.y = 6; S.trail = [id(2, 6)];
  if (n === 0) addFoe(S, 'drifter', 3, 4);
  if (n === 1) { S.cells[id(5, 6)] = THIN; addFoe(S, 'drifter', 4, 6); }
  if (n === 2) { S.still = 0; S.cells[id(5, 2)] = ROCK; addFoe(S, 'drifter', 2, 2); addFoe(S, 'lampman', 5, 5); S.foes.forEach(f => aim(S, f)); }
  return S;
}
function rest(S) { S.hp = S.max; }
function next(S) { setRink(S, S.rink + 1); }

root.Edge = { W, H, ICE, ROCK, THIN, DIRS, FOES, PERKS, SKATERS, NIGHTS, WINTERS, id, clone, newRun, blank, addFoe, aim, reach, danger, act, preview, range, offer, take, rest, lesson, next, lineMax, dawnAt, has, foeAt, enclosed };
if (typeof module !== 'undefined') module.exports = root.Edge;
})(typeof window !== 'undefined' ? window : globalThis);
