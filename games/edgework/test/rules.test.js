const test = require('node:test'), assert = require('node:assert'), E = require('../engine.js');
function board(foes, o = {}) {
  const S = E.newRun({ skater: 'wren', seed: 1 }); S.tut = 1; E.blank(S); S.x = 1; S.y = 1; S.trail = [E.id(1, 1)]; S.still = 1; Object.assign(S.perks, o.perks);
  for (const [k, x, y] of foes) E.addFoe(S, k, x, y); return S;
}
const U = 0, R = 1, D = 2, L = 3;
test('closing a ring sinks what is inside and nothing outside', () => {
  const S = board([['bell', 2, 2], ['bell', 5, 7]]); E.act(S, R, 2); E.act(S, D, 2); E.act(S, L, 2); const ev = E.act(S, U, 2);
  assert.equal(ev.find(e => e.t === 'ring').n, 1); assert.equal(S.foes.length, 1); assert.ok(S.water[E.id(2, 2)] > 0); assert.equal(S.water[E.id(1, 2)], 0);
});
test('a loop with nothing inside just shortens the line', () => {
  const S = board([['bell', 5, 7]]); E.act(S, R, 1); E.act(S, D, 1); E.act(S, L, 1); const ev = E.act(S, U, 1);
  assert.ok(!ev.find(e => e.t === 'ring')); assert.deepEqual(S.trail, [E.id(1, 1)]);
});
test('a shove into thin ice sinks a drifter, and a bell does not move', () => {
  const S = board([['drifter', 2, 1], ['bell', 1, 2]]); S.cells[E.id(3, 1)] = E.THIN; E.act(S, R, 1); assert.equal(S.foes.length, 1); assert.equal(S.shoved, 1);
  E.act(S, D, 1); assert.deepEqual([S.foes[0].x, S.foes[0].y], [1, 2]);
});
test('a pike charges into open water', () => {
  const S = board([['pike', 5, 1], ['bell', 5, 7]]); E.aim(S, S.foes[0]); S.water[E.id(4, 1)] = 3; E.act(S, D, 1); assert.equal(S.foes.length, 1); assert.equal(S.hp, 4);
});
test('preview matches play and never changes the state', () => {
  const S = E.newRun({ skater: 'juno', seed: 5 });
  for (let i = 0; i < 60 && !S.over && !S.clear; i++) {
    const d = i * 7 % 4, r = E.range(S, d); if (!r) continue; const was = JSON.stringify(S), p = E.preview(S, d, r); assert.equal(JSON.stringify(S), was);
    const hp = S.hp; E.act(S, d, r); assert.deepEqual([S.x, S.y], [p.x, p.y]); assert.equal(S.hp < hp, p.hit);
  }
});
test('the ferryman comes back twice', () => {
  const S = board([['ferryman', 2, 2]]); let rings = 0;
  for (let i = 0; i < 3; i++) { S.foes[0].x = 2; S.foes[0].y = 2; S.x = 1; S.y = 1; S.water.fill(0); S.trail = [E.id(1, 1)]; S.hp = 9; S.marks = []; S.foes[0].st = 9;
    E.act(S, R, 2); E.act(S, D, 2); E.act(S, L, 2); if (E.act(S, U, 2).find(e => e.t === 'ring')) rings++; if (S.clear) break; E.act(S, U, 0); E.act(S, U, 0); }
  assert.equal(rings, 3); assert.ok(S.clear);
});
