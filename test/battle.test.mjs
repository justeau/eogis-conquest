// The rules of a battle, on small boards made for each test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UNITS } from '../src/rules/armies.js';
import { act, advance, dist, hexAt, newBattle, profile, reachableHexes } from '../src/rules/engine.js';

// units: [side, key, column, row]. The board is empty except for `ground`, for example { hill: [[2, 2]] }.
function board(units, ground = {}) {
  return newBattle('royaume', 'chaos', 1, {
    mana: 0,
    w: 9,
    h: 5,
    terr: ground,
    units: units.map(([side, key, c, r]) => ({ side, T: UNITS[key], c, r })),
  });
}
const strikes = events => events.filter(e => e.e === 'strike');

test('distances on the hexagonal board', () => {
  assert.equal(dist(hexAt(0, 0), hexAt(4, 0)), 4);
  assert.equal(dist(hexAt(3, 2), hexAt(3, 2)), 0);
  assert.equal(dist(hexAt(0, 0), hexAt(0, 1)), 1);
});

test('a unit goes no further than its movement and stays off rocks and other units', () => {
  const b = board(
    [
      [0, 'gardes', 0, 2],
      [0, 'archers', 1, 2],
      [1, 'maraudeurs', 8, 2],
    ],
    { rock: [[0, 1]] },
  );
  const [guards] = b.units,
    reach = reachableHexes(b, guards);
  for (const hex of reach.keys()) assert.ok(dist(guards.pos, hex) <= guards.T.mv);
  assert.ok(!reach.has(hexAt(0, 1)), 'rock');
  assert.ok(!reach.has(hexAt(1, 2)), 'another unit');
});

test('a charge needs three hexes, and pikes stop it', () => {
  const b = board([
      [0, 'chevaliers', 0, 2],
      [1, 'maraudeurs', 5, 2],
      [0, 'piquiers', 8, 4],
    ]),
    [knights, raiders, pikes] = b.units;
  const walk = profile(b, knights, raiders, { steps: 2 }),
    charge = profile(b, knights, raiders, { steps: 3 });
  assert.equal(walk.charge, false);
  assert.equal(charge.charge, true);
  assert.ok(charge.n > walk.n, 'more dice');
  assert.equal(profile(b, knights, pikes, { steps: 3 }).charge, false);
});

test('pikes strike a charging unit first', () => {
  const b = board([
    [0, 'chevaliers', 0, 2],
    [1, 'piquiers', 5, 2],
  ]);
  advance(b);
  while (b.cur.side) act(b, { t: 'wait' });
  const [knights, pikes] = b.units,
    events = act(b, { t: 'attack', from: hexAt(4, 2), target: pikes.id });
  assert.equal(strikes(events)[0].a, pikes.id);
  assert.equal(strikes(events)[0].d, knights.id);
  assert.equal(strikes(events)[0].first, true);
});

test('higher ground makes it easier to hit', () => {
  const units = [
      [0, 'gardes', 3, 2],
      [1, 'maraudeurs', 4, 2],
    ],
    flat = board(units),
    high = board(units, { hill: [[3, 2]] });
  assert.equal(profile(high, ...high.units).hit, profile(flat, ...flat.units).hit - 1);
});

test('a target is easier to hit when another ally already touches it', () => {
  const b = board([
      [0, 'gardes', 3, 2],
      [1, 'maraudeurs', 4, 2],
      [0, 'gardes', 5, 2],
    ]),
    alone = board([
      [0, 'gardes', 3, 2],
      [1, 'maraudeurs', 4, 2],
    ]);
  assert.equal(profile(b, b.units[0], b.units[1]).hit, profile(alone, ...alone.units).hit - 1);
});

test('archers cannot shoot at a target out of range', () => {
  const b = board([
    [0, 'archers', 0, 0],
    [1, 'maraudeurs', 8, 4],
  ]);
  b.units[0].T = { ...b.units[0].T, r: { ...b.units[0].T.r, rng: 3 } };
  advance(b);
  if (b.cur.side) act(b, { t: 'defend' });
  assert.throws(() => act(b, { t: 'shoot', target: b.units[1].id }), /no shot/);
});

test('the battle ends when one side is gone', () => {
  const b = board([
    [0, 'chevaliers', 3, 2],
    [1, 'maraudeurs', 4, 2],
  ]);
  b.units[1].w = 0;
  advance(b);
  assert.deepEqual(b.over, { win: 0, time: false });
});
