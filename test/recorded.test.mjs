// Whole games played by the computer from fixed seeds, compared with the results kept in recorded.json.
// Any change to the rules shows up here. If you meant it, keep the new results with: npm run record
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { PLAYABLE } from '../src/rules/armies.js';
import { newBattle } from '../src/rules/engine.js';
import { LESSONS, lessonSetup } from '../src/rules/lessons.js';
import * as W from '../src/rules/world.js';

const file = new URL('./recorded.json', import.meta.url);
const summary = battle =>
  `winner ${battle.over.win}, round ${battle.round}, left ${battle.units.map(u => u.w).join(' ')}`;

function play() {
  const games = {};
  for (const a of PLAYABLE)
    for (const b of PLAYABLE)
      for (const seed of [1, 2])
        games[`${a} against ${b}, seed ${seed}`] = summary(W.autoPlay(newBattle(a, b, seed)));
  for (const lesson of LESSONS)
    games[`lesson "${lesson.name}"`] = summary(
      W.autoPlay(newBattle('royaume', lesson.foe, 3, lessonSetup(lesson))),
    );
  const c = W.newCampaign('royaume', 1, 42);
  while (c.turn < 9 && !c.over) {
    for (const f of PLAYABLE) {
      let a;
      while ((a = W.rival(c, f))) {
        const plan = W.setBattle(c, a.h, a.k);
        W.settle(c, plan, W.autoPlay(W.openBattle(c, plan)));
      }
    }
    W.newWeek(c);
  }
  games['campaign after eight weeks'] = PLAYABLE.map(
    f => `${f} ${W.lands(c, f).length} lands ${c.fac[f].gold} gold`,
  ).join(', ');
  return games;
}

if (process.argv.includes('--record')) writeFileSync(file, JSON.stringify(play(), null, 2) + '\n');
else
  test('the recorded games give the same results', () => {
    assert.deepEqual(play(), JSON.parse(readFileSync(file, 'utf8')));
  });
