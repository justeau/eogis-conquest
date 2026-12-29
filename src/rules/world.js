import { FACTIONS, PLAYABLE, UNITS } from './armies.js';
import { act, advance, alive, cast, count, newBattle } from './engine.js';
import { options, pickSpell } from './ai.js';
import { MAP } from './map.js';
// The campaign: territories, gold, heroes and the rival powers. No display here.
//
// The whole campaign is plain JSON, saved as it is in the browser. So do not rename its fields: games already saved
// would no longer open. If the shape must change, raise `v` and convert the older saves in refresh().
//
// A campaign, made by newCampaign():
//   v        version of the format
//   me       faction of the player; level: index in LEVELS; seed: state of the random generator
//   turn     week number, from 1
//   terr     territories by key: o owner or null, guard [[unit, number], ...] of a free land,
//            loot: gold, or the key of an artefact
//   fac      realms by faction: gold, pool (recruits waiting, for each of the five units), works (levels), out, heroes
//   news     sentences to show at the end of the week
//   over     null, then { win: faction, or null when the player is beaten }
//
// A hero: id, f faction, name, at territory or null when not in play, army (number of each of the five units),
//   mv moves left, xp, lvl, due (skills to choose), sk { skill: level }, arts [artefact keys]
export const GROUPS = {
  iles: ['Îles du Couchant', 70],
  hispanies: ['Hispanies', 60],
  gaules: ['Gaules', 80],
  germanies: ['Germanies', 100],
  italies: ['Italies', 60],
  nord: ['Royaumes du Nord', 80],
  marches: ['Marches', 80],
  balkans: ['Balkans', 100],
  levant: ['Terres du Levant', 120],
  orient: ['Orient', 50],
};
export const GREAT = [
    'albion',
    'castille',
    'neustrie',
    'latium',
    'saxe',
    'alpes',
    'svealie',
    'dacie',
    'ruthenie',
    'moscovie',
    'bithynie',
  ],
  GOAL = 7;
export const HOME = {
  royaume: ['neustrie', 'flandre', 'aquitaine', 'bourgogne'],
  chaos: ['dacie', 'thrace'],
  elfes: ['svealie', 'fjords', 'millelacs'],
};
export const SEA = [
  'thule-caledonie',
  'thule-fjords',
  'erin-albion',
  'albion-neustrie',
  'albion-flandre',
  'caledonie-fjords',
  'jutland-fjords',
  'jutland-svealie',
  'svealie-ambre',
  'millelacs-ambre',
  'aragon-latium',
  'sicile-hellade',
  'latium-illyrie',
  'scythie-anatolie',
];
export const PASS = [
  'aquitaine-aragon',
  'bourgogne-lombardie',
  'alpes-bourgogne',
  'alpes-lombardie',
  'alpes-baviere',
  'dacie-pannonie',
  'boheme-ruthenie',
  'fjords-svealie',
  'illyrie-mesie',
];
const LAIR = {
  thule: 'troll',
  sicile: 'cyclope',
  hellade: 'cyclope',
  steppes: 'vouivre',
  caledonie: 'troll',
  anatolie: 'vouivre',
  novgorod: 'troll',
  castille: 'vouivre',
};
// Free guards are local people: riders of the plains and hills, war bears of the cold and wooded lands.
const RIDERS = ['hispanies', 'italies', 'marches', 'balkans', 'levant', 'orient'],
  BEARS = ['iles', 'gaules', 'germanies', 'nord', 'marches', 'levant'];
const locals = k => {
  const g = MAP.terr[k].group;
  return [
    'miliciens',
    'chasseurs',
    'mercenaires',
    ...(RIDERS.includes(g) ? ['cavaliers'] : []),
    ...(BEARS.includes(g) ? ['ours'] : []),
  ];
};
const levy = (campaign, k, strengthWanted, n) =>
  [...locals(k)]
    .sort(() => nextRandom(campaign) - 0.5)
    .slice(0, n)
    .map(u => [u, Math.max(2, Math.round(strengthWanted / n / UNITS[u].cost))]);
// Campaigns saved before the free lands had their own troops: same strength, new faces.
export function refresh(campaign) {
  const free = FACTIONS.neutre.units.map(u => u.k);
  for (const f of PLAYABLE)
    campaign.fac[f].heroes.forEach((hero, i) => {
      hero.name = LORDS[f][i];
    }); // names follow the language
  for (const k in campaign.terr) {
    const land = campaign.terr[k];
    if (land.o || land.guard.every(g => free.includes(g[0]))) continue;
    const big = land.guard.some(g => ['griffons', 'demon', 'ancien'].includes(g[0])) && LAIR[k],
      rest = land.guard.filter(g => !['griffons', 'demon', 'ancien'].includes(g[0]));
    land.guard = [
      ...(big ? [[big, 1]] : []),
      ...(rest.length ? levy(campaign, k, power(rest), rest.length) : []),
    ];
    if (!land.guard.length) land.guard = levy(campaign, k, 60, 1);
  }
  return campaign;
}
// The neighbours of each territory, by 'route' (road), 'col' (mountain pass) or 'mer' (sea).
export const LINKS = Object.fromEntries(Object.keys(MAP.terr).map(k => [k, {}]));
for (const e of Object.keys(MAP.adj)) {
  const [a, b] = e.split('-'),
    t = PASS.includes(e) ? 'col' : 'route';
  LINKS[a][b] = LINKS[b][a] = t;
}
for (const e of SEA) {
  const [a, b] = e.split('-');
  LINKS[a][b] = LINKS[b][a] = 'mer';
}
// Hero skills and artefacts share the same effects.
export const SKILLS = {
  armes: ['Maître d’armes', '10 % de dés en plus au corps à corps', { melee: 0.1 }],
  tir: ['Œil de faucon', '15 % de dés en plus au tir', { shot: 0.15 }],
  meneur: ['Meneur', '+1 au moral de l’armée', { ld: 1 }],
  sagesse: ['Sagesse', '4 points de magie en plus', { mana: 4 }],
  route: ['Éclaireur', '1 déplacement de plus par semaine', { move: 1 }],
  intendance: ['Intendance', '40 pièces d’or par semaine', { gold: 40 }],
};
export const ARTS = {
  epee: ['Épée de l’Aube', '15 % de dés en plus au corps à corps', { melee: 0.15 }],
  carquois: ['Carquois sans fond', '20 % de dés en plus au tir', { shot: 0.2 }],
  bottes: ['Bottes de sept lieues', '1 déplacement de plus', { move: 1 }],
  anneau: ['Anneau des marées', '5 points de magie en plus', { mana: 5 }],
  bourse: ['Bourse du dragon', '60 pièces d’or par semaine', { gold: 60 }],
  etendard: ['Étendard ancien', '+1 au moral', { ld: 1 }],
  heaume: ['Heaume du géant', '10 % de dés en plus au corps à corps', { melee: 0.1 }],
  grimoire: ['Grimoire oublié', '4 points de magie en plus', { mana: 4 }],
};
export const WORKS = {
    casernes: ['Casernes', '25 % de recrues en plus chaque semaine', 350],
    remparts: ['Remparts', 'Vos garnisons sont moitié plus fortes', 250],
    marche: ['Marché', '15 % d’or en plus', 300],
  },
  WORK_MAX = 3;
export const LORDS = {
  royaume: ['Aliénor de Hautegarde', 'Gautier Fer-de-Lys', 'Isaure la Grise'],
  chaos: ['Vharok le Sans-Aube', 'Morga Croc-Noir', 'Skael l’Écorché'],
  elfes: ['Ysaël Feuille-d’Argent', 'Thalior des Brumes', 'Nimuel Chant-d’Hiver'],
};
export const LEVELS = [
  ['Facile', 0.4],
  ['Normal', 0.7],
  ['Difficile', 1],
];
const GROWTH = [0.24, 0.24, 0.24, 0.22, 0.22],
  CAP = 5,
  HERO_COST = 350;

// Same generator as rng() in engine.js, but its state is saved with the campaign.
const nextRandom = campaign => {
  campaign.seed = (campaign.seed + 0x6d2b79f5) >>> 0;
  let t = campaign.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const units = f => FACTIONS[f].units;
// Value of a list of troops in points.
export const power = a => a.reduce((s, [k, n]) => s + UNITS[k].cost * n, 0);
export const lands = (campaign, faction) =>
    Object.keys(campaign.terr).filter(k => campaign.terr[k].o === faction),
  greats = (campaign, faction) => GREAT.filter(k => campaign.terr[k].o === faction);
export const lords = (campaign, faction) => campaign.fac[faction].heroes.filter(hero => hero.at),
  lordAt = (campaign, k) => {
    for (const f of PLAYABLE) for (const hero of campaign.fac[f].heroes) if (hero.at === k) return hero;
    return null;
  };
// The army of a hero as [unit key, number] pairs, without the empty ones.
export const list = hero => hero.army.map((n, i) => [units(hero.f)[i].k, n]).filter(x => x[1] > 0);
// All that the skills and artefacts of a hero add up to.
export const bonus = hero => {
  const total = { melee: 0, shot: 0, ld: 0, mana: 0, move: 0, gold: 0 };
  for (const [k, n] of Object.entries(hero.sk)) for (const e in SKILLS[k][2]) total[e] += SKILLS[k][2][e] * n;
  for (const k of hero.arts) for (const e in ARTS[k][2]) total[e] += ARTS[k][2][e];
  return total;
};
// An army with its hero, for the odds. The weights are rough estimates, checked with tools/campaign.mjs.
export const strength = hero => {
  const b = bonus(hero);
  return power(list(hero)) * (1 + b.melee * 0.6 + b.shot * 0.3 + b.ld * 0.05 + b.mana * 0.01);
};
export const speedOf = hero => 2 + bonus(hero).move;
// The garrison that every owned territory gets for nothing. It grows with the weeks and the ramparts.
export const militia = (campaign, k) => {
  const land = campaign.terr[k],
    m =
      (GREAT.includes(k) ? 2.6 : 1) *
      (1 + 0.5 * campaign.fac[land.o].works.remparts) *
      (1 + campaign.turn * 0.02);
  return units(land.o)
    .slice(0, 2)
    .map((u, i) => [u.k, Math.round([7, 4][i] * m)]);
};
// Everybody who fights for a territory: free guards, or the garrison and the hero standing there.
export function defenders(campaign, k) {
  const land = campaign.terr[k];
  if (!land.o) return land.guard;
  const hero = lordAt(campaign, k),
    sum = {};
  for (const [u, n] of [...militia(campaign, k), ...(hero ? list(hero) : [])]) sum[u] = (sum[u] || 0) + n;
  return units(land.o)
    .filter(u => sum[u.k])
    .map(u => [u.k, sum[u.k]]);
}
// Strength of everybody who defends a territory, comparable with strength().
export const defence = (campaign, k) => {
  const hero = lordAt(campaign, k);
  return power(defenders(campaign, k)) + (hero ? strength(hero) - power(list(hero)) : 0);
};

export function newCampaign(me, level, seed) {
  const campaign = { v: 1, me, level, seed: seed >>> 0, turn: 1, over: null, terr: {}, fac: {}, news: [] };
  const from = {},
    q = PLAYABLE.map(f => HOME[f][0]);
  q.forEach(k => {
    from[k] = 0;
  });
  for (let i = 0; i < q.length; i++)
    for (const n in LINKS[q[i]])
      if (!(n in from)) {
        from[n] = from[q[i]] + 1;
        q.push(n);
      }
  const arts = Object.keys(ARTS).sort(() => nextRandom(campaign) - 0.5);
  for (const k in MAP.terr) {
    let strengthWanted = 140 + 65 * from[k] + 50 * nextRandom(campaign);
    if (GREAT.includes(k)) strengthWanted *= 1.7;
    const guard = [];
    if (LAIR[k]) {
      guard.push([LAIR[k], 1]);
      strengthWanted = Math.max(strengthWanted * 0.8, 150);
    }
    guard.push(...levy(campaign, k, strengthWanted, strengthWanted > 260 ? 3 : 2));
    campaign.terr[k] = {
      o: null,
      guard,
      loot: LAIR[k] ? arts.pop() : 60 + 20 * Math.floor(nextRandom(campaign) * 5),
    };
  }
  for (const f of PLAYABLE) {
    HOME[f].forEach(k => {
      campaign.terr[k] = { o: f, guard: [], loot: 0 };
    });
    campaign.fac[f] = {
      gold: 300,
      pool: units(f).map(u => u.n * 0.3),
      works: { casernes: 0, remparts: 0, marche: 0 },
      out: false,
      heroes: LORDS[f].map((name, i) => ({
        id: f + i,
        f,
        name,
        at: null,
        army: [0, 0, 0, 0, 0],
        mv: 0,
        xp: 0,
        lvl: 1,
        due: 0,
        sk: {},
        arts: [],
      })),
    };
    // The kingdom sits in the middle of the map, so it starts with a larger army; the Legions grow fast, so with a smaller one.
    const hero = campaign.fac[f].heroes[0];
    hero.at = HOME[f][0];
    hero.army = units(f).map(u => Math.max(1, Math.round(u.n * { royaume: 1, chaos: 0.6, elfes: 0.7 }[f])));
    hero.mv = 2;
  }
  return campaign;
}
export const yields = k => (GREAT.includes(k) ? 110 : 35);
// Gold per week. Holding a whole group of territories pays extra; rivals earn less on the easier levels.
export function income(campaign, faction) {
  let gold = 0;
  for (const k of lands(campaign, faction)) gold += yields(k);
  for (const r in GROUPS)
    if (Object.keys(MAP.terr).every(k => MAP.terr[k].group !== r || campaign.terr[k].o === faction))
      gold += GROUPS[r][1];
  gold *= 1 + 0.15 * campaign.fac[faction].works.marche;
  for (const hero of lords(campaign, faction)) gold += bonus(hero).gold;
  return Math.round(gold * (faction === campaign.me ? 1 : LEVELS[campaign.level][1]));
}
// New recruits per week. Without a great city, there are none.
export const growth = (campaign, faction) => {
  const n = greats(campaign, faction).length,
    m = (n ? 1 + 0.4 * (n - 1) : 0) * (1 + 0.25 * campaign.fac[faction].works.casernes);
  return units(faction).map((u, i) => u.n * GROWTH[i] * m);
};
// Where a hero can go this week. Sea crossings and mountain passes use up all the movement left.
export function moves(campaign, hero) {
  const paths = new Map([[hero.at, { left: hero.mv, from: null }]]),
    q = [hero.at];
  while (q.length) {
    q.sort((a, b) => paths.get(a).left - paths.get(b).left);
    const k = q.pop(),
      { left, attack } = paths.get(k);
    if (left < 1 || attack) continue;
    for (const n in LINKS[k]) {
      const foe = campaign.terr[n].o !== hero.f,
        l = foe || LINKS[k][n] !== 'route' ? 0 : left - 1;
      if (paths.has(n) && paths.get(n).left >= l) continue;
      paths.set(n, { left: l, from: k, attack: foe });
      q.push(n);
    }
  }
  paths.delete(hero.at);
  for (const k of [...paths.keys()]) if (lordAt(campaign, k)?.f === hero.f) paths.delete(k);
  return paths;
}
export function go(campaign, hero, k) {
  const m = moves(campaign, hero).get(k);
  if (!m || m.attack) throw new Error('cannot go');
  hero.at = k;
  hero.mv = m.left;
}
export const canRecruit = (campaign, hero) => GREAT.includes(hero.at) && campaign.terr[hero.at].o === hero.f;
export const price = (f, n) => n.reduce((s, x, i) => s + x * units(f)[i].cost, 0);
export function recruit(campaign, hero, n) {
  const realm = campaign.fac[hero.f],
    p = price(hero.f, n);
  if (!canRecruit(campaign, hero) || p > realm.gold || n.some((x, i) => x > Math.floor(realm.pool[i])))
    throw new Error('cannot recruit');
  realm.gold -= p;
  n.forEach((x, i) => {
    realm.pool[i] -= x;
    hero.army[i] += x;
  });
}
// The best units first, as far as the gold and the recruits allow.
export function bestRecruits(campaign, hero) {
  let g = campaign.fac[hero.f].gold;
  const n = [0, 0, 0, 0, 0];
  for (const i of [4, 3, 2, 1, 0]) {
    n[i] = Math.min(Math.floor(campaign.fac[hero.f].pool[i]), Math.floor(g / units(hero.f)[i].cost));
    g -= n[i] * units(hero.f)[i].cost;
  }
  return n;
}
export const workCost = (campaign, faction, w) => WORKS[w][2] * (campaign.fac[faction].works[w] + 1);
export function build(campaign, faction, w) {
  const p = workCost(campaign, faction, w);
  if (campaign.fac[faction].gold < p || campaign.fac[faction].works[w] >= WORK_MAX)
    throw new Error('cannot build');
  campaign.fac[faction].gold -= p;
  campaign.fac[faction].works[w]++;
}
export const heroCost = (campaign, faction) => HERO_COST * lords(campaign, faction).length;
// Where a new hero can arrive: a great city without a hero.
export const heroSeat = (campaign, faction) => greats(campaign, faction).find(k => !lordAt(campaign, k));
export function hire(campaign, faction) {
  const hero = campaign.fac[faction].heroes.find(x => !x.at),
    k = heroSeat(campaign, faction),
    p = heroCost(campaign, faction);
  if (!hero || !k || campaign.fac[faction].gold < p) throw new Error('cannot hire');
  campaign.fac[faction].gold -= p;
  hero.at = k;
  hero.mv = 0;
  hero.army = [6, 3, 0, 0, 0];
  return hero;
}
export const xpFor = l => (35 * l * (l + 1)) / 2;
// Two skills to choose from when a hero gains a level.
export function choices(campaign, hero) {
  const k = Object.keys(SKILLS).filter(s => (hero.sk[s] || 0) < 3 && !(s === 'route' && hero.sk[s]));
  const a = k.splice(Math.floor(nextRandom(campaign) * k.length), 1)[0];
  return [a, k[Math.floor(nextRandom(campaign) * k.length)]].filter(Boolean);
}
export function learn(hero, s) {
  if (s) hero.sk[s] = (hero.sk[s] || 0) + 1;
  hero.due--;
}

// ---- Battles. The human player, when there is one, always takes the left side.
export function setBattle(campaign, hero, k) {
  const land = campaign.terr[k],
    defender = land.o && lordAt(campaign, k),
    flip = !!land.o && land.o === campaign.me,
    battlePlan = { h: hero.id, k, flip },
    make = l => l.map(([u, n]) => ({ ...UNITS[u], n }));
  const sides = [
    { f: hero.f, name: hero.name, mana: 10 + bonus(hero).mana, bonus: bonus(hero), army: make(list(hero)) },
    {
      f: land.o || 'neutre',
      name: defender ? defender.name : 'La garnison',
      mana: defender ? 10 + bonus(defender).mana : 0,
      bonus: defender ? bonus(defender) : {},
      army: make(defenders(campaign, k)),
    },
  ];
  if (flip) sides.reverse();
  battlePlan.f = sides.map(l => l.f);
  battlePlan.setup = { mana: 0, lords: sides, armies: sides.map(l => l.army) };
  return battlePlan;
}
export const openBattle = (campaign, battlePlan) =>
  newBattle(battlePlan.f[0], battlePlan.f[1], Math.floor(nextRandom(campaign) * 2 ** 32), battlePlan.setup);
// Plays a battle to its end without showing it: rivals between themselves, or at the player's request.
export function autoPlay(battle) {
  if (!battle.cur && !battle.over) advance(battle);
  while (!battle.over) {
    const s = pickSpell(battle);
    if (s) {
      cast(battle, battle.cur.side, s.k, s.id);
      if (battle.over) break;
    }
    act(battle, options(battle)[0].A);
  }
  return battle;
}
export const byId = (campaign, id) =>
  PLAYABLE.flatMap(f => campaign.fac[f].heroes).find(hero => hero.id === id);
// Brings the result of a battle back to the map, and tells what happened.
export function settle(campaign, battlePlan, battle) {
  const hero = byId(campaign, battlePlan.h),
    land = campaign.terr[battlePlan.k],
    defender = land.o && lordAt(campaign, battlePlan.k),
    attackerSide = battlePlan.flip ? 1 : 0,
    won = battle.over.win === attackerSide,
    was = land.o,
    name = MAP.terr[battlePlan.k].name,
    worth = [0, 1].map(s => power(battle.units.filter(u => u.side === s).map(u => [u.T.k, u.T.n])));
  // The winner gets a fifth of the fallen back.
  const left = side => {
    const o = {};
    for (const u of battle.units.filter(x => x.side === side)) {
      const c = u.w > 0 ? count(u) : 0;
      o[u.T.k] = battle.over.win === side ? c + Math.floor((u.T.n - c) * 0.2) : c;
    }
    return o;
  };
  const attackerLeft = left(attackerSide),
    defenderLeft = left(1 - attackerSide),
    result = { k: battlePlan.k, h: hero.id, f: hero.f, was, won, art: null, gold: 0, level: 0, text: '' };
  const earn = (x, v) => {
    x.xp += Math.round(v / 10);
    while (x.xp >= xpFor(x.lvl)) {
      x.lvl++;
      x.due++;
    }
  };
  const lose = x => {
    x.at = null;
    x.army = [0, 0, 0, 0, 0];
  };
  if (won) {
    hero.army = units(hero.f).map(u => attackerLeft[u.k] || 0);
    hero.at = battlePlan.k;
    hero.mv = 0;
    earn(hero, worth[1 - attackerSide]);
    if (defender) {
      hero.arts.push(...defender.arts.splice(0));
      lose(defender);
    }
    if (typeof land.loot === 'string') {
      hero.arts.push(land.loot);
      result.art = land.loot;
    } else {
      result.gold = land.loot;
      campaign.fac[hero.f].gold += land.loot;
    }
    land.o = hero.f;
    land.guard = [];
    land.loot = 0;
    result.text = `${hero.name} prend ${name}${was ? ` (${FACTIONS[was].short})` : ''}`;
  } else {
    if (battle.over.time && battle.units.some(u => u.side === attackerSide && u.w > 0)) {
      hero.army = units(hero.f).map(u => attackerLeft[u.k] || 0);
      hero.mv = 0;
      result.text = `${hero.name} se retire devant ${name}`;
    } else {
      if (defender) defender.arts.push(...hero.arts.splice(0));
      lose(hero);
      result.text = `${hero.name} est vaincu devant ${name}`;
    }
    if (defender) {
      defender.army = defender.army.map((n, i) => Math.min(n, defenderLeft[units(defender.f)[i].k] || 0));
      earn(defender, worth[attackerSide]);
    } else if (!was) land.guard = land.guard.map(([u]) => [u, defenderLeft[u] || 0]).filter(x => x[1]);
  }
  check(campaign);
  return result;
}
// Powers without hero nor great city collapse. Then looks for a winner.
export function check(campaign) {
  for (const f of PLAYABLE)
    if (!campaign.fac[f].out && !lords(campaign, f).length && !greats(campaign, f).length) {
      campaign.fac[f].out = true;
      for (const k of lands(campaign, f))
        campaign.terr[k] = { o: null, guard: levy(campaign, k, power(militia(campaign, k)), 2), loot: 0 };
      campaign.news.push(`${FACTIONS[f].name} : cette puissance s’effondre`);
    }
  const top = PLAYABLE.find(f => greats(campaign, f).length >= GOAL),
    left = PLAYABLE.filter(f => !campaign.fac[f].out);
  campaign.over ||= campaign.fac[campaign.me]?.out
    ? { win: null }
    : top
      ? { win: top }
      : left.length === 1
        ? { win: left[0] }
        : null;
}
// ---- Rival powers
const worth = (campaign, f, k) =>
  (GREAT.includes(k) ? 5 : 1) +
  (typeof campaign.terr[k].loot === 'string' ? 1 : 0) +
  (campaign.terr[k].o ? 0.5 : 0) +
  (Object.keys(MAP.terr).filter(x => MAP.terr[x].group === MAP.terr[k].group && campaign.terr[x].o !== f)
    .length === 1
    ? 1.5
    : 0);
function route(campaign, hero, want) {
  // first own territory on the way to the closest one that `want` accepts
  const from = { [hero.at]: null },
    q = [hero.at],
    paths = moves(campaign, hero);
  for (let i = 0; i < q.length; i++) {
    const k = q[i];
    if (k !== hero.at && want(k)) {
      let p = k;
      while (p && !(paths.has(p) && !paths.get(p).attack)) p = from[p];
      return p && p !== hero.at ? p : null;
    }
    if (campaign.terr[k].o === hero.f)
      for (const n in LINKS[k])
        if (!(n in from)) {
          from[n] = k;
          q.push(n);
        }
  }
  return null;
}
// What a hero should do now: attack, go somewhere, or stay.
export function counsel(campaign, hero, bold = 1.35) {
  const faction = hero.f,
    paths = moves(campaign, hero),
    me = strength(hero),
    realm = campaign.fac[faction];
  let best = null;
  for (const [k, m] of paths)
    if (m.attack) {
      const r = me / Math.max(1, defence(campaign, k));
      if (r < bold) continue;
      const s = worth(campaign, faction, k) + Math.min(r, 4) * 0.3;
      if (!best || s > best.s) best = { t: 'attack', k, s, r };
    }
  const ready = realm.pool.reduce((s, x, i) => s + Math.floor(x) * units(faction)[i].cost, 0),
    extra = Math.min(ready, realm.gold);
  const danger = PLAYABLE.filter(x => x !== faction)
      .flatMap(x => lords(campaign, x))
      .filter(e => strength(e) > me * 0.9),
    seat = greats(campaign, faction).find(
      k =>
        !lordAt(campaign, k) &&
        danger.some(e => LINKS[k][e.at] || Object.keys(LINKS[k]).some(n => LINKS[n][e.at])),
    );
  if (best && !(extra > me * 0.7 && best.s < 5)) return best;
  if (seat && lands(campaign, faction).length > 2) {
    const k = paths.has(seat) && !paths.get(seat).attack ? seat : route(campaign, hero, x => x === seat);
    if (k) return { t: 'go', k, why: 'garde' };
  }
  if (extra > me * 0.25 && !canRecruit(campaign, hero)) {
    const k = route(
      campaign,
      hero,
      x => GREAT.includes(x) && campaign.terr[x].o === faction && !lordAt(campaign, x),
    );
    if (k) return { t: 'go', k, why: 'recrues' };
  }
  if (best) return best;
  const k = route(campaign, hero, x => campaign.terr[x].o !== faction && me / defence(campaign, x) >= bold);
  return k ? { t: 'go', k, why: 'front' } : { t: 'stay' };
}
// Whether the realm is large and rich enough for one more hero.
export const needsHero = (campaign, faction) => {
  const n = lords(campaign, faction).length;
  return (
    n < Math.min(3, 1 + greats(campaign, faction).length) &&
    lands(campaign, faction).length > 4 * n &&
    campaign.fac[faction].gold >= heroCost(campaign, faction) &&
    !!heroSeat(campaign, faction)
  );
};
// Next move of a rival. Returns an attack to fight, or null once its week is over.
export function rival(campaign, faction) {
  const realm = campaign.fac[faction];
  if (realm.out || campaign.over) return null;
  if (!lords(campaign, faction).length) {
    if (!heroSeat(campaign, faction)) return null;
    hire(campaign, faction);
  }
  for (const hero of lords(campaign, faction)) {
    while (hero.due > 0) learn(hero, choices(campaign, hero)[0]);
    for (let i = 0; i < 4; i++) {
      if (canRecruit(campaign, hero)) {
        const n = bestRecruits(campaign, hero);
        if (n.some(Boolean)) recruit(campaign, hero, n);
      }
      if (hero.mv < 1) break;
      const a = counsel(campaign, hero);
      if (a.t === 'attack') return { h: hero, k: a.k };
      if (a.t === 'stay') break;
      go(campaign, hero, a.k);
    }
  }
  if (needsHero(campaign, faction)) {
    const hero = hire(campaign, faction),
      n = bestRecruits(campaign, hero);
    recruit(campaign, hero, n);
  } else {
    const w = Object.keys(WORKS)
      .filter(x => realm.works[x] < WORK_MAX)
      .sort((a, b) => workCost(campaign, faction, a) - workCost(campaign, faction, b))[0];
    if (w && realm.gold > workCost(campaign, faction, w) + 250) build(campaign, faction, w);
  }
  return null;
}
// The turn of the week: gold, recruits, moves of the heroes. Free guards grow every four weeks.
export function newWeek(campaign) {
  campaign.turn++;
  for (const f of PLAYABLE) {
    const realm = campaign.fac[f];
    if (realm.out) continue;
    realm.gold += income(campaign, f);
    const g = growth(campaign, f).map(x =>
      campaign.me && f !== campaign.me ? x * Math.min(1, LEVELS[campaign.level][1] + 0.1) : x,
    );
    realm.pool = realm.pool.map((x, i) =>
      Math.min(x + g[i], units(f)[i].n * GROWTH[i] * CAP * Math.max(1, greats(campaign, f).length)),
    );
    for (const hero of lords(campaign, f)) hero.mv = speedOf(hero);
  }
  for (const k in campaign.terr)
    if (!campaign.terr[k].o && campaign.turn % 4 === 0)
      campaign.terr[k].guard.forEach(g => {
        if (UNITS[g[0]].n > 2) g[1] = Math.ceil(g[1] * 1.08);
      });
  check(campaign);
}
