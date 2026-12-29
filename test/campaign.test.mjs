// The rules of the campaign.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYABLE, UNITS } from '../src/rules/armies.js';
import { MAP } from '../src/rules/map.js';
import * as W from '../src/rules/world.js';

test('a new campaign: every territory is there, and each power starts with one hero', () => {
  const c = W.newCampaign('royaume', 1, 5);
  assert.deepEqual(Object.keys(c.terr).sort(), Object.keys(MAP.terr).sort());
  for (const f of PLAYABLE) assert.equal(W.lords(c, f).length, 1);
});

test('every territory can be reached from every other', () => {
  const [start] = Object.keys(W.LINKS),
    seen = new Set([start]);
  for (const k of seen) for (const n in W.LINKS[k]) seen.add(n);
  assert.equal(seen.size, Object.keys(MAP.terr).length);
});

test('a saved campaign goes on exactly like the original', () => {
  const c = W.newCampaign('elfes', 2, 11),
    copy = W.refresh(JSON.parse(JSON.stringify(c)));
  for (const x of [c, copy]) {
    playWeeks(x, 2);
  }
  assert.deepEqual(copy, c);
});

test('recruits cost gold, and nobody can spend more than they have', () => {
  const c = W.newCampaign('royaume', 1, 5),
    [hero] = W.lords(c, 'royaume'),
    realm = c.fac.royaume,
    order = W.bestRecruits(c, hero),
    gold = realm.gold;
  W.recruit(c, hero, order);
  assert.equal(realm.gold, gold - W.price('royaume', order));
  assert.ok(realm.gold >= 0);
  assert.throws(() => W.recruit(c, hero, [999, 0, 0, 0, 0]), /cannot recruit/);
});

test('a won battle gives the territory and its gold', () => {
  const c = W.newCampaign('royaume', 0, 5),
    [hero] = W.lords(c, 'royaume');
  hero.army = [200, 0, 0, 0, 0];
  const [land] = [...W.moves(c, hero)].find(([k, m]) => m.attack && typeof c.terr[k].loot === 'number'),
    loot = c.terr[land].loot,
    gold = c.fac.royaume.gold;
  const plan = W.setBattle(c, hero, land),
    result = W.settle(c, plan, W.autoPlay(W.openBattle(c, plan)));
  assert.equal(result.won, true);
  assert.equal(c.terr[land].o, 'royaume');
  assert.equal(hero.at, land);
  assert.equal(c.fac.royaume.gold, gold + loot);
});

test('the units of each power exist and have a cost', () => {
  for (const f of PLAYABLE) for (const u of W.units(f)) assert.ok(UNITS[u.k].cost > 0, u.k);
});

function playWeeks(c, n) {
  for (let i = 0; i < n && !c.over; i++) {
    for (const f of PLAYABLE) {
      let a;
      while ((a = W.rival(c, f))) {
        const plan = W.setBattle(c, a.h, a.k);
        W.settle(c, plan, W.autoPlay(W.openBattle(c, plan)));
      }
    }
    W.newWeek(c);
  }
}
