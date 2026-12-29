import { FACTIONS, SPELLS } from './armies.js';
import {
  NEIGHBOURS,
  act,
  alive,
  canShoot,
  castable,
  col,
  count,
  dist,
  maxHp,
  effect,
  hasTrait,
  profile,
  reachableHexes,
  spellExp,
  spellTargets,
  value,
  COLS,
} from './engine.js';
// The computer player. It looks one action ahead: every action of the current unit gets a score, in points of army value,
// from the likely losses on both sides and the danger of the hex where it ends. The best score is played.
// The Advice button shows the same choice to the player. The factors were set by hand, with tools/simulate.mjs.
export const costPerHp = unit => unit.T.cost / unit.T.hp;
// Value of the damage done. Finishing a unit is worth more; one that already flees, less.
const gainFrom = (target, expected) =>
  Math.min(target.w, expected) *
  costPerHp(target) *
  (expected >= target.w ? 1.25 : 1) *
  (target.flee ? 0.8 : 1);
// For each enemy, the hexes that it could strike next turn.
function threats(battle, side) {
  return alive(battle, 1 - side)
    .filter(e => !e.flee)
    .map(e => {
      const paths = reachableHexes(battle, e),
        z = new Set();
      for (const i of paths.keys()) for (const n of NEIGHBOURS[i]) z.add(n);
      return { e, z, shoot: canShoot(battle, e) };
    });
}
// Value that the enemies could take from this unit if it stood on hex i.
function danger(battle, unit, i, threatList) {
  const old = unit.pos;
  unit.pos = i;
  let s = 0;
  for (const t of threatList) {
    if (t.shoot && dist(t.e.pos, i) <= t.e.T.r.rng)
      s += gainFrom(unit, profile(battle, t.e, unit, { ranged: true }).exp);
    else if (t.z.has(i))
      s += gainFrom(unit, profile(battle, t.e, unit, { steps: dist(t.e.pos, i) - 1, from: i }).exp);
  }
  unit.pos = old;
  return s;
}
// All the actions of a unit with their scores (s), best first.
export function options(battle, unit = battle.cur) {
  const threatList = threats(battle, unit.side),
    paths = reachableHexes(battle, unit),
    foes = alive(battle, 1 - unit.side),
    choices = [],
    shoot = canShoot(battle, unit),
    dangerCache = new Map();
  const dangerAt = i => {
    if (!dangerCache.has(i)) dangerCache.set(i, danger(battle, unit, i, threatList));
    return dangerCache.get(i);
  };
  if (shoot)
    for (const target of foes)
      if (dist(unit.pos, target.pos) <= unit.T.r.rng)
        choices.push({
          A: { t: 'shoot', target: target.id },
          s:
            gainFrom(target, profile(battle, unit, target, { ranged: true }).exp) * 1.1 -
            dangerAt(unit.pos) * 0.15,
        });
  for (const target of foes)
    for (const n of NEIGHBOURS[target.pos])
      if (paths.has(n)) {
        let steps = 0;
        for (let i = n; paths.all?.get(i)?.from != null; i = paths.all.get(i).from) steps++;
        const p = profile(battle, unit, target, { from: n, steps }),
          g = gainFrom(target, p.exp),
          left = Math.max(0, target.w - p.exp);
        const pike = hasTrait(target, 'pikes') && hasTrait(unit, 'charge') && steps >= 3,
          can = !target.flee && target.retal > 0;
        const back = can
          ? profile(battle, target, unit, {
              retal: true,
              count: pike ? count(target) : Math.ceil(left / target.T.hp),
            }).exp
          : 0;
        choices.push({
          A: { t: 'attack', from: n, target: target.id },
          s: g - gainFrom(unit, back) * 0.8 - dangerAt(n) * 0.2 + (target.T.r ? g * 0.3 : 0),
        });
      }
  // Otherwise move towards the most rewarding enemy; patience runs out as the rounds go by.
  const push = 1.2 + battle.round * 0.5,
    aim = i => Math.max(...foes.map(target => -dist(i, target.pos) * push * (target.T.r ? 0.85 : 1)));
  const here = aim(unit.pos);
  for (const i of paths.keys()) {
    if (i === unit.pos) continue;
    const safe = unit.T.r ? 0.3 : 0.16;
    choices.push({
      A: { t: 'move', to: i },
      s:
        (aim(i) - here) * (unit.T.r ? 0.5 : 1) -
        dangerAt(i) * safe +
        (battle.terr[i] === 'hill' ? 1.5 : 0) -
        1,
    });
  }
  choices.push({ A: { t: 'defend' }, s: -dangerAt(unit.pos) * (unit.T.r ? 0.2 : 0.12) - 1.5 });
  return choices.sort((a, b) => b.s - a.s);
}
// The best spell to cast now, or null when none is worth its mana.
export function pickSpell(battle) {
  const unit = battle.cur,
    side = unit.side,
    base = options(battle)[0].s;
  let best = null;
  for (const key of FACTIONS[battle.heroes[side].f].spells)
    if (castable(battle, side, key))
      for (const target of spellTargets(battle, side, key)) {
        const spell = SPELLS[key];
        let benefit = 0;
        if (spell.dice)
          for (const x of spell.blast ? alive(battle).filter(x => dist(x.pos, target.pos) <= 1) : [target])
            benefit += gainFrom(x, spellExp(x, spell)) * (x.side === side ? -1.2 : 1);
        if (spell.heal) benefit = Math.min(spell.heal, maxHp(target) - target.w) * costPerHp(target);
        if (spell.fx) {
          if (target.fx.some(f => f.k === key)) continue;
          const T = spell.on === 'ally' ? null : alive(battle, side),
            f = { k: key, v: spell.fx, until: battle.round + 1 };
          if (spell.on === 'ally') {
            if (target !== unit) continue;
            const before = danger(battle, unit, unit.pos, threats(battle, side));
            target.fx.push(f);
            benefit =
              Math.max(0, options(battle)[0].s - base) * 1.6 +
              (spell.fx.save ? before - danger(battle, unit, unit.pos, threats(battle, side)) : 0);
            target.fx.pop();
          } else if (!target.done && !target.flee) {
            const v = Math.max(...T.map(x => gainFrom(x, profile(battle, target, x).exp))),
              close = Math.min(...T.map(x => dist(x.pos, target.pos))) <= target.T.mv + 1;
            benefit = close
              ? v * (spell.fx.root ? (T.some(x => dist(x.pos, target.pos) === 1) ? 0 : 0.55) : 0.3)
              : 0;
          }
        }
        // Below this return, the mana is better kept for later.
        const ratio = benefit / spell.mana;
        if (ratio > 4.5 && (!best || ratio > best.r)) best = { k: key, id: target.id, r: ratio };
      }
  return best;
}
export const pick = battle => options(battle)[0].A;
