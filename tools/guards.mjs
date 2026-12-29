// Is each free unit worth its cost? Same attack against a garrison half made of that unit: node tools/guards.mjs [battles]
// Prints how much of the attacking army is lost, in percent, and how often the attack fails.
import { PLAYABLE, UNITS } from '../src/rules/armies.js';
import { autoPlay, list, lords, newCampaign, openBattle, power, setBattle } from '../src/rules/world.js';
import { count } from '../src/rules/engine.js';
const N = +process.argv[2] || 24,
  out = [];
for (const u of [
  'piquiers',
  'arbaletriers',
  'gardes',
  'maraudeurs',
  'molosses',
  'lanciers',
  'archers',
  'maudits',
  'cracheurs',
  'griffons',
  'demon',
  'ancien',
  '',
  'miliciens',
  'chasseurs',
  'mercenaires',
  'cavaliers',
  'ours',
  'troll',
  'vouivre',
  'cyclope',
]) {
  if (!u) {
    out.push('--');
    continue;
  }
  let lost = 0,
    fail = 0,
    m = 0;
  for (const f of PLAYABLE)
    for (let i = 0; i < N; i++) {
      const C = newCampaign(f, 1, 77 + i * 13),
        h = lords(C, f)[0],
        c = UNITS[u].cost,
        a = c > 70 ? 1 : Math.round(160 / c),
        k = { royaume: 'albion', chaos: 'mesie', elfes: 'jutland' }[f],
        P = power(list(h));
      C.terr[k] = {
        o: null,
        guard: [
          [u, a],
          ['piquiers', Math.round((320 - a * c) / 7)],
        ],
        loot: 0,
      };
      h.army = h.army.map(n => Math.max(n ? 1 : 0, Math.round((n * 480) / P)));
      const S = autoPlay(openBattle(C, setBattle(C, h, k))),
        left = S.units.filter(x => x.side === 0).reduce((s, x) => s + (x.w / x.T.hp) * x.T.cost, 0);
      lost += 1 - left / power(list(h));
      fail += S.over.win !== 0;
      m++;
    }
  out.push(`${u} ${Math.round((lost / m) * 100)}% (${Math.round((fail / m) * 100)}%)`);
}
console.log(out.join('\n'));
