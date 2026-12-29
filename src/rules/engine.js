import { FACTIONS, SPELLS } from './armies.js';
// The rules of a battle. No display here: every action changes the battle at once and returns a list of events,
// which the page then plays back (ui/playback.js). The same seed and the same orders always give the same battle.
//
// A battle, made by newBattle():
//   units    all units, the dead ones included
//   terr     ground of each hex: '' (plain), 'wood', 'hill', 'rock', or 'void' outside a small board
//   w, h     size of the board in hexes
//   round    current round, from 1 once the battle has started
//   cur      the unit whose turn it is
//   heroes   one per side: f faction, mana, max, cast (1 once a spell was cast this round), bonus
//   over     null, then { win: 0, 1 or -1 for a draw, time: true when the rounds ran out }
//   rand     the random generator, shared by everything that rolls dice
//
// A unit:
//   side     0 on the left (the player), 1 on the right
//   T        its type, from armies.js; T.k is its key, T.n its number of fighters at the start
//   w        hit points left for the whole unit, so w / T.hp fighters are standing
//   pos      hex number: row * COLS + column
//   done     has played this round; wait: chose to play later in the round
//   retal    strikes back left this round; def: defending; flee: running away; fails: failed rallies in a row
//   fx       spells in effect: { k: spell key, v: its effects, until: last round }
//   tie      random number that settles equal initiatives
//
// An order, given to act():
//   { t: 'move', to }   { t: 'attack', from, target }   { t: 'shoot', target }   { t: 'wait' }   { t: 'defend' }
//
// Events, in `e`: round, turn, move, strike, die, morale, flee, gone, heal, cast, wait, defend, over.
// `u`, `a` and `d` are unit ids: the unit concerned, the attacker and the defender.
export const COLS = 13,
  ROWS = 9,
  MANA = 12,
  LAST_ROUND = 15;
export const hexAt = (c, r) => r * COLS + c,
  col = i => i % COLS,
  row = i => (i / COLS) | 0;
// Odd rows are shifted half a hex to the right. Slanted coordinates make distances simple.
const cube = i => {
  const r = row(i),
    q = col(i) - ((r - (r & 1)) >> 1);
  return [q, r];
};
export const dist = (i, j) => {
  const [a, b] = cube(i),
    [c, d] = cube(j),
    x = a - c,
    y = b - d;
  return (Math.abs(x) + Math.abs(y) + Math.abs(x + y)) / 2;
};
export const NEIGHBOURS = Array.from({ length: COLS * ROWS }, (_, i) => {
  const c = col(i),
    r = row(i),
    o = r & 1;
  return [
    [c + 1, r],
    [c - 1, r],
    [c - 1 + o, r - 1],
    [c + o, r - 1],
    [c - 1 + o, r + 1],
    [c + o, r + 1],
  ]
    .filter(([x, y]) => x >= 0 && x < COLS && y >= 0 && y < ROWS)
    .map(([x, y]) => hexAt(x, y));
});
// A small random generator (mulberry32) that can be restarted from the same seed.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const d6 = battle => 1 + ((battle.rand() * 6) | 0);
export const hasTrait = (unit, t) => unit.T.tr.includes(t);
// Fighters still standing. One with a single hit point left still counts, and still strikes.
export const count = unit => Math.ceil(unit.w / unit.T.hp);
export const maxHp = unit => unit.T.n * unit.T.hp;
export const alive = (battle, side) =>
  battle.units.filter(unit => unit.w > 0 && (side == null || unit.side === side));
export const unitAt = (battle, i) => battle.units.find(unit => unit.w > 0 && unit.pos === i);
// What a unit is still worth, in points: it decides who wins when the rounds run out.
export const value = unit => (unit.w * unit.T.cost) / unit.T.hp;
// Total of one effect over all the spells on a unit: 'a' dice, 'hit', 'save', or 'root'.
export const effect = (unit, k) => unit.fx.reduce((s, f) => s + (f.v[k] || 0), 0);
export const blocked = (battle, i) => battle.terr[i] === 'rock' || battle.terr[i] === 'void';
const touchesEnemy = (battle, unit, i = unit.pos) =>
  alive(battle, 1 - unit.side).some(e => dist(e.pos, i) === 1);

// `setup` describes a lesson: a smaller board with its own ground and units.
export function newBattle(f0, f1, seed, setup) {
  const max = setup ? setup.mana : MANA,
    battle = {
      rand: rng(seed),
      units: [],
      round: 0,
      cur: null,
      over: null,
      w: setup?.w || COLS,
      h: setup?.h || ROWS,
      heroes: [f0, f1].map((f, side) => ({
        f,
        mana: setup && side ? 0 : max,
        max: setup && side ? 0 : max,
        cast: 0,
      })),
    };
  if (setup?.lords)
    setup.lords.forEach((l, side) =>
      Object.assign(battle.heroes[side], { name: l.name, mana: l.mana, max: l.mana, bonus: l.bonus }),
    );
  const add = (side, i, T, pos) =>
    battle.units.push({
      id: side * 10 + i,
      side,
      T,
      w: T.n * T.hp,
      pos,
      done: true,
      wait: false,
      retal: 1,
      def: false,
      flee: false,
      fx: [],
      tie: battle.rand(),
    });
  if (setup?.terr) {
    battle.terr = Array.from({ length: COLS * ROWS }, (_, i) =>
      col(i) < battle.w && row(i) < battle.h ? '' : 'void',
    );
    for (const k in setup.terr) for (const [c, r] of setup.terr[k]) battle.terr[hexAt(c, r)] = k;
    setup.units.forEach((unit, i) => add(unit.side, i, unit.T, hexAt(unit.c, unit.r)));
    return battle;
  }
  battle.terr = makeField(battle.rand);
  const rows = [0, 2, 4, 6, 8],
    order = [1, 3, 2, 4, 0]; // archers and beasts apart, the solid line in the centre
  [f0, f1].forEach((f, side) =>
    (setup?.armies[side] || FACTIONS[f].units).forEach((T, i) => {
      const r = T.r ? 1 : 0;
      add(side, i, T, hexAt(side ? COLS - 1 - (r ? 0 : 1) : r ? 0 : 1, rows[order[i]]));
    }),
  );
  return battle;
}
// Point symmetric, so that neither side gets the better ground.
function makeField(rand) {
  for (;;) {
    const t = Array(COLS * ROWS).fill(''),
      put = (k, n) => {
        while (n) {
          const c = 3 + ((rand() * 7) | 0),
            r = (rand() * ROWS) | 0,
            i = hexAt(c, r),
            j = hexAt(COLS - 1 - c, ROWS - 1 - r);
          if (!t[i] && !t[j]) {
            t[i] = t[j] = k;
            n--;
          }
        }
      };
    put('rock', 2 + ((rand() * 2) | 0));
    put('wood', 3 + ((rand() * 2) | 0));
    put('hill', 2);
    const seen = new Set([0]),
      q = [0];
    while (q.length)
      for (const n of NEIGHBOURS[q.pop()])
        if (t[n] !== 'rock' && !seen.has(n)) {
          seen.add(n);
          q.push(n);
        }
    if (seen.size === COLS * ROWS - t.filter(x => x === 'rock').length) return t;
  }
}
// Cheapest paths. Walking next to an enemy ends the move, unless the unit flies.
export function reachableHexes(battle, unit, mv = unit.T.mv) {
  const fly = hasTrait(unit, 'fly'),
    paths = new Map([[unit.pos, { c: 0, from: null }]]);
  if (!fly && effect(unit, 'root')) return paths;
  const occ = new Set(
      alive(battle)
        .filter(x => x !== unit)
        .map(x => x.pos),
    ),
    foes = alive(battle, 1 - unit.side).map(e => e.pos),
    q = [unit.pos],
    ends = new Map(paths);
  while (q.length) {
    q.sort((a, b) => paths.get(b).c - paths.get(a).c);
    const i = q.pop(),
      c = paths.get(i).c;
    if (!fly && i !== unit.pos && foes.some(e => dist(e, i) === 1)) continue;
    for (const n of NEIGHBOURS[i]) {
      if (!fly && (blocked(battle, n) || occ.has(n))) continue;
      const k = c + (!fly && battle.terr[n] === 'wood' && !hasTrait(unit, 'woods') ? 2 : 1);
      if (k > mv || (paths.has(n) && paths.get(n).c <= k)) continue;
      paths.set(n, { c: k, from: i });
      q.push(n);
      if (!blocked(battle, n) && !occ.has(n)) ends.set(n, paths.get(n));
    }
  }
  ends.all = paths;
  return ends;
}
export function pathTo(paths, to) {
  const p = [];
  for (let i = to; i != null; i = (paths.all || paths).get(i).from) p.unshift(i);
  return p;
}

// Dice needed for one attack. `from` is the attacker's hex.
export function profile(battle, attacker, target, opts = {}) {
  const weapon = opts.ranged ? attacker.T.r : attacker.T,
    from = opts.from ?? attacker.pos,
    why = [];
  let perFighter = weapon.a + (opts.ranged ? 0 : effect(attacker, 'a')),
    hit = weapon.hit,
    pierce = weapon.ap;
  if (!opts.ranged && hasTrait(attacker, 'frenzy') && attacker.w * 2 <= maxHp(attacker)) {
    perFighter++;
    why.push('frénésie');
  }
  const charge =
    !opts.ranged &&
    !opts.retal &&
    hasTrait(attacker, 'charge') &&
    (opts.steps || 0) >= 3 &&
    !(hasTrait(target, 'pikes') && !target.flee);
  if (charge) {
    perFighter++;
    pierce++;
    why.push('charge');
  }
  let diceCount = (opts.count ?? count(attacker)) * perFighter;
  if (attacker.T.n === 1 && attacker.w * 2 <= maxHp(attacker)) {
    diceCount = Math.ceil(diceCount / 2);
    why.push('blessé');
  }
  // Skills and artefacts of the hero, in a campaign.
  const extra = battle.heroes[attacker.side].bonus?.[opts.ranged ? 'shot' : 'melee'];
  if (extra) diceCount = Math.round(diceCount * (1 + extra));
  hit -= effect(attacker, 'hit');
  if (opts.retal && hasTrait(attacker, 'first')) hit--;
  if (
    !opts.ranged &&
    !opts.retal &&
    alive(battle, attacker.side).some(x => x !== attacker && !x.flee && dist(x.pos, target.pos) === 1)
  ) {
    hit--;
    why.push('tenaille');
  }
  if (opts.ranged && battle.terr[target.pos] === 'wood') {
    hit++;
    why.push('cible sous les arbres');
  }
  if (battle.terr[from] === 'hill' && battle.terr[target.pos] !== 'hill') {
    hit--;
    why.push('hauteur');
  }
  // A 1 always misses and a 6 always hits.
  hit = Math.max(2, Math.min(6, hit));
  // A save of 7 or more cannot be rolled. Units that dodge do not care about piercing.
  let save =
    target.T.save +
    (hasTrait(target, 'dodge') ? 0 : pierce) -
    effect(target, 'save') -
    (target.def ? 1 : 0) -
    (opts.ranged && hasTrait(target, 'shield') ? 1 : 0);
  save = Math.max(2, save);
  return {
    n: diceCount,
    hit,
    save,
    dmg: weapon.dmg,
    why,
    charge,
    exp: ((diceCount * (7 - hit)) / 6) * (save > 6 ? 1 : (save - 1) / 6) * weapon.dmg,
  };
}
// The attacker rolls to hit, then the target rolls one save per hit.
const roll = (battle, n, hit, save) => {
  const dice = Array.from({ length: n }, () => d6(battle)),
    hits = dice.filter(x => x >= hit).length,
    saves = Array.from({ length: hits }, () => d6(battle));
  return { dice, saves, hits, fails: saves.filter(x => x < save).length };
};

// Takes the damage, writes the losses into the event and returns the share of strength lost.
function wound(battle, target, dmg, event) {
  const before = target.w,
    n = count(target);
  target.w = Math.max(0, target.w - dmg);
  Object.assign(event, {
    lost: before - target.w,
    killed: n - count(target),
    left: count(target),
    w: target.w,
  });
  return (before - target.w) / before;
}
// One side strikes the other. Losing a quarter of its present strength tests a unit's morale.
function strike(battle, events, attacker, target, opts) {
  const p = profile(battle, attacker, target, opts),
    event = {
      e: 'strike',
      a: attacker.id,
      d: target.id,
      ranged: !!opts.ranged,
      retal: !!opts.retal,
      first: !!opts.first,
      hit: p.hit,
      save: p.save,
      why: p.why,
      ...roll(battle, p.n, p.hit, p.save),
    };
  const share = wound(battle, target, event.fails * p.dmg, event);
  events.push(event);
  if (!target.w) {
    events.push({ e: 'die', u: target.id });
    return;
  }
  if (share >= 0.25) morale(battle, events, target, hasTrait(attacker, 'fear') ? 1 : 0);
}
const courage = (battle, unit) => Math.min(11, unit.T.ld + (battle.heroes[unit.side].bonus?.ld || 0));
// Two dice must not exceed the morale of the unit, else it runs away.
function morale(battle, events, unit, malus) {
  if (hasTrait(unit, 'brave') || unit.flee) return;
  const roll2d6 = [d6(battle), d6(battle)],
    needed = courage(battle, unit) - malus,
    ok = roll2d6[0] + roll2d6[1] <= needed;
  events.push({ e: 'morale', u: unit.id, r: roll2d6, ld: needed, ok });
  if (!ok) {
    unit.flee = true;
    runAway(battle, events, unit);
  }
}
// Up to four hexes towards its own edge, away from enemies if possible.
function runAway(battle, events, unit) {
  const edge = unit.side ? battle.w - 1 : 0,
    paths = reachableHexes(battle, { ...unit, fx: [], T: { ...unit.T, tr: [...unit.T.tr, 'woods'] } }, 4);
  let best = unit.pos,
    bestScore = 1e9;
  for (const i of paths.keys()) {
    const score =
      Math.abs(col(i) - edge) * 3 + (touchesEnemy(battle, unit, i) ? 4 : 0) + paths.get(i).c * 0.1;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  const path = pathTo(paths, best);
  unit.pos = best;
  events.push({ e: 'flee', u: unit.id, path });
}
// The battle ends when one side is gone or when the rounds run out.
function checkOver(battle, events) {
  if (battle.over) return true;
  const a = alive(battle, 0).length,
    b = alive(battle, 1).length;
  if (a && b && battle.round <= LAST_ROUND) return false;
  const v = [0, 1].map(s => alive(battle, s).reduce((t, unit) => t + value(unit), 0));
  battle.over = { win: v[0] === v[1] ? -1 : v[0] > v[1] ? 0 : 1, time: !!(a && b) };
  battle.cur = null;
  events.push({ e: 'over', ...battle.over });
  return true;
}
// Order of play: best initiative first; those who waited come last, the slowest of them first.
export function queue(battle) {
  const unit = alive(battle).filter(x => !x.done);
  return [
    ...unit.filter(x => !x.wait).sort((a, b) => b.T.init - a.T.init || a.tie - b.tie),
    ...unit.filter(x => x.wait).sort((a, b) => a.T.init - b.T.init || a.tie - b.tie),
  ];
}
// Moves on to the next unit able to act.
export function advance(battle, events = []) {
  for (;;) {
    if (checkOver(battle, events)) return events;
    let unit = queue(battle)[0];
    if (!unit) {
      battle.round++;
      if (checkOver(battle, events)) return events;
      for (const x of alive(battle)) {
        x.done = x.wait = false;
        x.retal = 1;
        x.fx = x.fx.filter(f => f.until >= battle.round);
      }
      battle.heroes.forEach(h => {
        h.cast = 0;
        if (battle.round > 1) h.mana = Math.min(h.max, h.mana + 1);
      });
      events.push({ e: 'round', n: battle.round });
      unit = queue(battle)[0];
    }
    if (!unit.wait) {
      unit.def = false;
      if (hasTrait(unit, 'regen') && unit.w < maxHp(unit)) {
        const b = unit.w;
        unit.w = Math.min(maxHp(unit), unit.w + 2);
        events.push({ e: 'heal', u: unit.id, v: unit.w - b, left: count(unit), w: unit.w });
      }
    }
    if (unit.flee) {
      const r = [d6(battle), d6(battle)],
        ld = courage(battle, unit),
        ok = r[0] + r[1] <= ld;
      events.push({ e: 'morale', u: unit.id, r, ld, ok, rally: true });
      if (ok) {
        unit.flee = false;
        unit.fails = 0;
      } else {
        unit.done = true;
        unit.fails = (unit.fails || 0) + 1;
        if (unit.fails > 1 && col(unit.pos) === (unit.side ? battle.w - 1 : 0)) {
          unit.w = 0;
          events.push({ e: 'gone', u: unit.id });
        } else runAway(battle, events, unit);
        continue;
      }
    }
    battle.cur = unit;
    events.push({ e: 'turn', u: unit.id });
    return events;
  }
}
export const canShoot = (battle, unit) => !!unit.T.r && !touchesEnemy(battle, unit);
// Carries out the order of the current unit, then moves on to the next one.
export function act(battle, order) {
  const events = [],
    unit = battle.cur;
  let paths;
  const go = to => {
    paths = reachableHexes(battle, unit);
    if (!paths.has(to)) throw new Error('unreachable');
    const path = pathTo(paths, to);
    unit.pos = to;
    if (path.length > 1) events.push({ e: 'move', u: unit.id, path });
    return path.length - 1;
  };
  if (order.t === 'wait') {
    if (unit.wait) throw new Error('already waited');
    unit.wait = true;
    events.push({ e: 'wait', u: unit.id });
    return advance(battle, events);
  }
  unit.done = true;
  if (order.t === 'defend') {
    unit.def = true;
    events.push({ e: 'defend', u: unit.id });
  }
  if (order.t === 'move') go(order.to);
  if (order.t === 'shoot') {
    const target = battle.units.find(x => x.id === order.target);
    if (!canShoot(battle, unit) || dist(unit.pos, target.pos) > unit.T.r.rng) throw new Error('no shot');
    strike(battle, events, unit, target, { ranged: true });
  }
  if (order.t === 'attack') {
    const target = battle.units.find(x => x.id === order.target);
    if (dist(order.from, target.pos) !== 1) throw new Error('too far');
    // back() tells whether the target can strike back, and uses up its strike.
    const steps = go(order.from),
      back = () => {
        if (
          unit.w > 0 &&
          target.w > 0 &&
          !target.flee &&
          target.retal > 0 &&
          dist(unit.pos, target.pos) === 1
        ) {
          target.retal--;
          return true;
        }
      };
    // Pikes strike a charging enemy before it reaches them.
    if (hasTrait(target, 'pikes') && hasTrait(unit, 'charge') && steps >= 3 && back())
      strike(battle, events, target, unit, { retal: true, first: true });
    if (unit.w > 0 && !unit.flee) {
      strike(battle, events, unit, target, { steps });
      if (back()) strike(battle, events, target, unit, { retal: true });
    }
  }
  return advance(battle, events);
}
// One spell per round and per hero, during the turn of one of its units.
export function castable(battle, side, key) {
  const hero = battle.heroes[side],
    spell = SPELLS[key];
  return !battle.over && battle.cur?.side === side && !hero.cast && hero.mana >= spell.mana;
}
export const spellTargets = (battle, side, key) => {
  const spell = SPELLS[key];
  return alive(battle, spell.on === 'ally' ? side : 1 - side).filter(
    unit => !(spell.heal && unit.w >= maxHp(unit)) && !(spell.fx?.root && hasTrait(unit, 'fly')),
  );
};
export function cast(battle, side, key, id) {
  const hero = battle.heroes[side],
    spell = SPELLS[key],
    target = battle.units.find(x => x.id === id),
    events = [];
  if (!castable(battle, side, key) || !spellTargets(battle, side, key).includes(target))
    throw new Error('cannot cast');
  hero.mana -= spell.mana;
  hero.cast = 1;
  events.push({ e: 'cast', side, k: key, u: id, mana: hero.mana });
  if (spell.fx) {
    target.fx = target.fx.filter(f => f.k !== key);
    target.fx.push({ k: key, v: spell.fx, until: battle.round + 1 });
  }
  if (spell.heal) {
    const b = target.w;
    target.w = Math.min(maxHp(target), target.w + spell.heal);
    events.push({ e: 'heal', u: id, v: target.w - b, left: count(target), w: target.w });
  }
  if (spell.dice)
    for (const x of spell.blast
      ? alive(battle)
          .filter(x => dist(x.pos, target.pos) <= 1)
          .sort((a, b) => dist(a.pos, target.pos) - dist(b.pos, target.pos))
      : [target]) {
      const save = spellSave(x, spell),
        event = {
          e: 'strike',
          spell: key,
          d: x.id,
          hit: spell.hit,
          save,
          why: [],
          ...roll(battle, spell.dice, spell.hit, save),
        },
        share = wound(battle, x, event.fails, event);
      events.push(event);
      if (!x.w) events.push({ e: 'die', u: x.id });
      else if (share >= 0.25) morale(battle, events, x, 0);
    }
  // The caster's own unit may have died or fled in the blast.
  if (!checkOver(battle, events) && (battle.cur.w <= 0 || battle.cur.flee)) {
    battle.cur.done = true;
    advance(battle, events);
  }
  return events;
}
export const spellSave = (unit, spell) =>
  Math.max(
    2,
    unit.T.save + (hasTrait(unit, 'dodge') ? 0 : spell.ap) - effect(unit, 'save') - (unit.def ? 1 : 0),
  );
// Expected damage of a spell, used by the forecast and by the computer player.
export const spellExp = (unit, spell) =>
  ((spell.dice * (7 - spell.hit)) / 6) * (q => (q > 6 ? 1 : (q - 1) / 6))(spellSave(unit, spell));
