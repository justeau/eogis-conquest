import { FACTIONS, PLAYABLE, UNITS } from './armies.js';
import { act, advance, alive, cast, count, newBattle } from './engine.js';
import { options, pickSpell } from './ai.js';
import { MAP } from './map.js';
// The conquest: territories, gold, heroes and the rival powers. No display here. The whole state is plain JSON.
export const GROUPS = { iles: ['Îles du Couchant', 70], hispanies: ['Hispanies', 60], gaules: ['Gaules', 80], germanies: ['Germanies', 100], italies: ['Italies', 60], nord: ['Royaumes du Nord', 80], marches: ['Marches', 80], balkans: ['Balkans', 100], levant: ['Terres du Levant', 120], orient: ['Orient', 50] };
export const GREAT = ['albion', 'castille', 'neustrie', 'latium', 'saxe', 'alpes', 'svealie', 'dacie', 'ruthenie', 'moscovie', 'bithynie'], GOAL = 7;
export const HOME = { royaume: ['neustrie', 'flandre', 'aquitaine', 'bourgogne'], chaos: ['dacie', 'thrace'], elfes: ['svealie', 'fjords', 'millelacs'] };
export const SEA = ['thule-caledonie', 'thule-fjords', 'erin-albion', 'albion-neustrie', 'albion-flandre', 'caledonie-fjords', 'jutland-fjords', 'jutland-svealie', 'svealie-ambre', 'millelacs-ambre', 'aragon-latium', 'sicile-hellade', 'latium-illyrie', 'scythie-anatolie'];
export const PASS = ['aquitaine-aragon', 'bourgogne-lombardie', 'alpes-bourgogne', 'alpes-lombardie', 'alpes-baviere', 'dacie-pannonie', 'boheme-ruthenie', 'fjords-svealie', 'illyrie-mesie'];
const LAIR = { thule: 'troll', sicile: 'cyclope', hellade: 'cyclope', steppes: 'vouivre', caledonie: 'troll', anatolie: 'vouivre', novgorod: 'troll', castille: 'vouivre' };
// Free guards are local people: riders of the plains and hills, war bears of the cold and wooded lands.
const RIDERS = ['hispanies', 'italies', 'marches', 'balkans', 'levant', 'orient'], BEARS = ['iles', 'gaules', 'germanies', 'nord', 'marches', 'levant'];
const locals = k => { const g = MAP.terr[k].group; return ['miliciens', 'chasseurs', 'mercenaires', ...(RIDERS.includes(g) ? ['cavaliers'] : []), ...(BEARS.includes(g) ? ['ours'] : [])]; };
const levy = (C, k, P, n) => [...locals(k)].sort(() => rand(C) - .5).slice(0, n).map(u => [u, Math.max(2, Math.round(P / n / UNITS[u].cost))]);
// Campaigns saved before the free lands had their own troops: same strength, new faces.
export function refresh(C) {
  const free = FACTIONS.neutre.units.map(u => u.k);
  for (const f of PLAYABLE) C.fac[f].heroes.forEach((h, i) => { h.name = LORDS[f][i]; }); // names follow the language
  for (const k in C.terr) { const t = C.terr[k]; if (t.o || t.guard.every(g => free.includes(g[0]))) continue; const big = t.guard.some(g => ['griffons', 'demon', 'ancien'].includes(g[0])) && LAIR[k], rest = t.guard.filter(g => !['griffons', 'demon', 'ancien'].includes(g[0])); t.guard = [...(big ? [[big, 1]] : []), ...(rest.length ? levy(C, k, power(rest), rest.length) : [])]; if (!t.guard.length) t.guard = levy(C, k, 60, 1); }
  return C;
}
export const LINKS = Object.fromEntries(Object.keys(MAP.terr).map(k => [k, {}]));
for (const e of Object.keys(MAP.adj)) { const [a, b] = e.split('-'), t = PASS.includes(e) ? 'col' : 'route'; LINKS[a][b] = LINKS[b][a] = t; }
for (const e of SEA) { const [a, b] = e.split('-'); LINKS[a][b] = LINKS[b][a] = 'mer'; }
// Hero skills and artefacts share the same effects.
export const SKILLS = {
  armes: ['Maître d’armes', '10 % de dés en plus au corps à corps', { melee: .1 }], tir: ['Œil de faucon', '15 % de dés en plus au tir', { shot: .15 }], meneur: ['Meneur', '+1 au moral de l’armée', { ld: 1 }],
  sagesse: ['Sagesse', '4 points de magie en plus', { mana: 4 }], route: ['Éclaireur', '1 déplacement de plus par semaine', { move: 1 }], intendance: ['Intendance', '40 pièces d’or par semaine', { gold: 40 }],
};
export const ARTS = {
  epee: ['Épée de l’Aube', '15 % de dés en plus au corps à corps', { melee: .15 }], carquois: ['Carquois sans fond', '20 % de dés en plus au tir', { shot: .2 }], bottes: ['Bottes de sept lieues', '1 déplacement de plus', { move: 1 }], anneau: ['Anneau des marées', '5 points de magie en plus', { mana: 5 }],
  bourse: ['Bourse du dragon', '60 pièces d’or par semaine', { gold: 60 }], etendard: ['Étendard ancien', '+1 au moral', { ld: 1 }], heaume: ['Heaume du géant', '10 % de dés en plus au corps à corps', { melee: .1 }], grimoire: ['Grimoire oublié', '4 points de magie en plus', { mana: 4 }],
};
export const WORKS = { casernes: ['Casernes', '25 % de recrues en plus chaque semaine', 350], remparts: ['Remparts', 'Vos garnisons sont moitié plus fortes', 250], marche: ['Marché', '15 % d’or en plus', 300] }, WORK_MAX = 3;
export const LORDS = { royaume: ['Aliénor de Hautegarde', 'Gautier Fer-de-Lys', 'Isaure la Grise'], chaos: ['Vharok le Sans-Aube', 'Morga Croc-Noir', 'Skael l’Écorché'], elfes: ['Ysaël Feuille-d’Argent', 'Thalior des Brumes', 'Nimuel Chant-d’Hiver'] };
export const LEVELS = [['Facile', .4], ['Normal', .7], ['Difficile', 1]];
const GROWTH = [.24, .24, .24, .22, .22], CAP = 5, HERO_COST = 350;

const rand = C => { C.seed = (C.seed + 0x6d2b79f5) >>> 0; let t = C.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const units = f => FACTIONS[f].units;
export const power = a => a.reduce((s, [k, n]) => s + UNITS[k].cost * n, 0);
export const lands = (C, f) => Object.keys(C.terr).filter(k => C.terr[k].o === f), greats = (C, f) => GREAT.filter(k => C.terr[k].o === f);
export const lords = (C, f) => C.fac[f].heroes.filter(h => h.at), lordAt = (C, k) => { for (const f of PLAYABLE) for (const h of C.fac[f].heroes) if (h.at === k) return h; return null; };
export const list = h => h.army.map((n, i) => [units(h.f)[i].k, n]).filter(x => x[1] > 0);
export const bonus = h => { const b = { melee: 0, shot: 0, ld: 0, mana: 0, move: 0, gold: 0 }; for (const [k, n] of Object.entries(h.sk)) for (const e in SKILLS[k][2]) b[e] += SKILLS[k][2][e] * n; for (const k of h.arts) for (const e in ARTS[k][2]) b[e] += ARTS[k][2][e]; return b; };
export const strength = h => { const b = bonus(h); return power(list(h)) * (1 + b.melee * .6 + b.shot * .3 + b.ld * .05 + b.mana * .01); };
export const speedOf = h => 2 + bonus(h).move;
export const militia = (C, k) => { const t = C.terr[k], m = (GREAT.includes(k) ? 2.6 : 1) * (1 + .5 * C.fac[t.o].works.remparts) * (1 + C.turn * .02); return units(t.o).slice(0, 2).map((u, i) => [u.k, Math.round([7, 4][i] * m)]); };
// Everybody who fights for a territory: free guards, or the garrison and the hero standing there.
export function defenders(C, k) {
  const t = C.terr[k]; if (!t.o) return t.guard; const h = lordAt(C, k), sum = {};
  for (const [u, n] of [...militia(C, k), ...(h ? list(h) : [])]) sum[u] = (sum[u] || 0) + n;
  return units(t.o).filter(u => sum[u.k]).map(u => [u.k, sum[u.k]]);
}
export const defence = (C, k) => { const h = lordAt(C, k); return power(defenders(C, k)) + (h ? strength(h) - power(list(h)) : 0); };

export function newCampaign(me, level, seed) {
  const C = { v: 1, me, level, seed: seed >>> 0, turn: 1, over: null, terr: {}, fac: {}, news: [] };
  const from = {}, q = PLAYABLE.map(f => HOME[f][0]); q.forEach(k => { from[k] = 0; }); for (let i = 0; i < q.length; i++) for (const n in LINKS[q[i]]) if (!(n in from)) { from[n] = from[q[i]] + 1; q.push(n); }
  const arts = Object.keys(ARTS).sort(() => rand(C) - .5);
  for (const k in MAP.terr) {
    let P = 140 + 65 * from[k] + 50 * rand(C); if (GREAT.includes(k)) P *= 1.7; const guard = [];
    if (LAIR[k]) { guard.push([LAIR[k], 1]); P = Math.max(P * .8, 150); }
    guard.push(...levy(C, k, P, P > 260 ? 3 : 2));
    C.terr[k] = { o: null, guard, loot: LAIR[k] ? arts.pop() : 60 + 20 * Math.floor(rand(C) * 5) };
  }
  for (const f of PLAYABLE) {
    HOME[f].forEach(k => { C.terr[k] = { o: f, guard: [], loot: 0 }; });
    C.fac[f] = { gold: 300, pool: units(f).map(u => u.n * .3), works: { casernes: 0, remparts: 0, marche: 0 }, out: false, heroes: LORDS[f].map((name, i) => ({ id: f + i, f, name, at: null, army: [0, 0, 0, 0, 0], mv: 0, xp: 0, lvl: 1, due: 0, sk: {}, arts: [] })) };
    // The kingdom sits in the middle of the map, so it starts with a larger army; the Legions grow fast, so with a smaller one.
    const h = C.fac[f].heroes[0]; h.at = HOME[f][0]; h.army = units(f).map(u => Math.max(1, Math.round(u.n * ({ royaume: 1, chaos: .6, elfes: .7 })[f]))); h.mv = 2;
  }
  return C;
}
export const yields = k => GREAT.includes(k) ? 110 : 35;
export function income(C, f) {
  let g = 0; for (const k of lands(C, f)) g += yields(k);
  for (const r in GROUPS) if (Object.keys(MAP.terr).every(k => MAP.terr[k].group !== r || C.terr[k].o === f)) g += GROUPS[r][1];
  g *= 1 + .15 * C.fac[f].works.marche; for (const h of lords(C, f)) g += bonus(h).gold;
  return Math.round(g * (f === C.me ? 1 : LEVELS[C.level][1]));
}
export const growth = (C, f) => { const n = greats(C, f).length, m = (n ? 1 + .4 * (n - 1) : 0) * (1 + .25 * C.fac[f].works.casernes); return units(f).map((u, i) => u.n * GROWTH[i] * m); };
// Where a hero can go this week. Sea crossings and mountain passes use up all the movement left.
export function moves(C, h) {
  const R = new Map([[h.at, { left: h.mv, from: null }]]), q = [h.at];
  while (q.length) {
    q.sort((a, b) => R.get(a).left - R.get(b).left); const k = q.pop(), { left, attack } = R.get(k); if (left < 1 || attack) continue;
    for (const n in LINKS[k]) { const foe = C.terr[n].o !== h.f, l = foe || LINKS[k][n] !== 'route' ? 0 : left - 1; if (R.has(n) && R.get(n).left >= l) continue; R.set(n, { left: l, from: k, attack: foe }); q.push(n); }
  }
  R.delete(h.at); for (const k of [...R.keys()]) if (lordAt(C, k)?.f === h.f) R.delete(k);
  return R;
}
export function go(C, h, k) { const m = moves(C, h).get(k); if (!m || m.attack) throw new Error('cannot go'); h.at = k; h.mv = m.left; }
export const canRecruit = (C, h) => GREAT.includes(h.at) && C.terr[h.at].o === h.f;
export const price = (f, n) => n.reduce((s, x, i) => s + x * units(f)[i].cost, 0);
export function recruit(C, h, n) { const F = C.fac[h.f], p = price(h.f, n); if (!canRecruit(C, h) || p > F.gold || n.some((x, i) => x > Math.floor(F.pool[i]))) throw new Error('cannot recruit'); F.gold -= p; n.forEach((x, i) => { F.pool[i] -= x; h.army[i] += x; }); }
export function bestRecruits(C, h) { let g = C.fac[h.f].gold; const n = [0, 0, 0, 0, 0]; for (const i of [4, 3, 2, 1, 0]) { n[i] = Math.min(Math.floor(C.fac[h.f].pool[i]), Math.floor(g / units(h.f)[i].cost)); g -= n[i] * units(h.f)[i].cost; } return n; }
export const workCost = (C, f, w) => WORKS[w][2] * (C.fac[f].works[w] + 1);
export function build(C, f, w) { const p = workCost(C, f, w); if (C.fac[f].gold < p || C.fac[f].works[w] >= WORK_MAX) throw new Error('cannot build'); C.fac[f].gold -= p; C.fac[f].works[w]++; }
export const heroCost = (C, f) => HERO_COST * lords(C, f).length;
export const heroSeat = (C, f) => greats(C, f).find(k => !lordAt(C, k));
export function hire(C, f) { const h = C.fac[f].heroes.find(x => !x.at), k = heroSeat(C, f), p = heroCost(C, f); if (!h || !k || C.fac[f].gold < p) throw new Error('cannot hire'); C.fac[f].gold -= p; h.at = k; h.mv = 0; h.army = [6, 3, 0, 0, 0]; return h; }
export const xpFor = l => 35 * l * (l + 1) / 2;
export function choices(C, h) { const k = Object.keys(SKILLS).filter(s => (h.sk[s] || 0) < 3 && !(s === 'route' && h.sk[s])); const a = k.splice(Math.floor(rand(C) * k.length), 1)[0]; return [a, k[Math.floor(rand(C) * k.length)]].filter(Boolean); }
export function learn(h, s) { if (s) h.sk[s] = (h.sk[s] || 0) + 1; h.due--; }

// ---- Battles. The human player, when there is one, always takes the left side.
export function setBattle(C, h, k) {
  const t = C.terr[k], d = t.o && lordAt(C, k), flip = !!t.o && t.o === C.me, B = { h: h.id, k, flip }, make = l => l.map(([u, n]) => ({ ...UNITS[u], n }));
  const L = [{ f: h.f, name: h.name, mana: 10 + bonus(h).mana, bonus: bonus(h), army: make(list(h)) }, { f: t.o || 'neutre', name: d ? d.name : 'La garnison', mana: d ? 10 + bonus(d).mana : 0, bonus: d ? bonus(d) : {}, army: make(defenders(C, k)) }];
  if (flip) L.reverse(); B.f = L.map(l => l.f); B.setup = { mana: 0, lords: L, armies: L.map(l => l.army) }; return B;
}
export const openBattle = (C, B) => newBattle(B.f[0], B.f[1], Math.floor(rand(C) * 2 ** 32), B.setup);
export function autoPlay(S) { if (!S.cur && !S.over) advance(S); while (!S.over) { const s = pickSpell(S); if (s) { cast(S, S.cur.side, s.k, s.id); if (S.over) break; } act(S, options(S)[0].A); } return S; }
export const byId = (C, id) => PLAYABLE.flatMap(f => C.fac[f].heroes).find(h => h.id === id);
// Brings the result of a battle back to the map, and tells what happened.
export function settle(C, B, S) {
  const h = byId(C, B.h), t = C.terr[B.k], d = t.o && lordAt(C, B.k), a = B.flip ? 1 : 0, won = S.over.win === a, was = t.o, name = MAP.terr[B.k].name, worth = [0, 1].map(s => power(S.units.filter(u => u.side === s).map(u => [u.T.k, u.T.n])));
  // The winner gets a fifth of the fallen back.
  const left = side => { const o = {}; for (const u of S.units.filter(x => x.side === side)) { const c = u.w > 0 ? count(u) : 0; o[u.T.k] = S.over.win === side ? c + Math.floor((u.T.n - c) * .2) : c; } return o; };
  const L = left(a), D = left(1 - a), R = { k: B.k, h: h.id, f: h.f, was, won, art: null, gold: 0, level: 0, text: '' };
  const earn = (x, v) => { x.xp += Math.round(v / 10); while (x.xp >= xpFor(x.lvl)) { x.lvl++; x.due++; } };
  const lose = x => { x.at = null; x.army = [0, 0, 0, 0, 0]; };
  if (won) {
    h.army = units(h.f).map(u => L[u.k] || 0); h.at = B.k; h.mv = 0; earn(h, worth[1 - a]); if (d) { h.arts.push(...d.arts.splice(0)); lose(d); }
    if (typeof t.loot === 'string') { h.arts.push(t.loot); R.art = t.loot; } else { R.gold = t.loot; C.fac[h.f].gold += t.loot; }
    t.o = h.f; t.guard = []; t.loot = 0; R.text = `${h.name} prend ${name}${was ? ` (${FACTIONS[was].short})` : ''}`;
  } else {
    if (S.over.time && S.units.some(u => u.side === a && u.w > 0)) { h.army = units(h.f).map(u => L[u.k] || 0); h.mv = 0; R.text = `${h.name} se retire devant ${name}`; } else { if (d) d.arts.push(...h.arts.splice(0)); lose(h); R.text = `${h.name} est vaincu devant ${name}`; }
    if (d) { d.army = d.army.map((n, i) => Math.min(n, D[units(d.f)[i].k] || 0)); earn(d, worth[a]); } else if (!was) t.guard = t.guard.map(([u]) => [u, D[u] || 0]).filter(x => x[1]);
  }
  check(C); return R;
}
export function check(C) {
  for (const f of PLAYABLE) if (!C.fac[f].out && !lords(C, f).length && !greats(C, f).length) { C.fac[f].out = true; for (const k of lands(C, f)) C.terr[k] = { o: null, guard: levy(C, k, power(militia(C, k)), 2), loot: 0 }; C.news.push(`${FACTIONS[f].name} : cette puissance s’effondre`); }
  const top = PLAYABLE.find(f => greats(C, f).length >= GOAL), left = PLAYABLE.filter(f => !C.fac[f].out);
  C.over ||= C.fac[C.me]?.out ? { win: null } : top ? { win: top } : left.length === 1 ? { win: left[0] } : null;
}
// ---- Rival powers
const worth = (C, f, k) => (GREAT.includes(k) ? 5 : 1) + (typeof C.terr[k].loot === 'string' ? 1 : 0) + (C.terr[k].o ? .5 : 0) + (Object.keys(MAP.terr).filter(x => MAP.terr[x].group === MAP.terr[k].group && C.terr[x].o !== f).length === 1 ? 1.5 : 0);
function route(C, h, want) { // first own territory on the way to the closest one that `want` accepts
  const from = { [h.at]: null }, q = [h.at], R = moves(C, h);
  for (let i = 0; i < q.length; i++) { const k = q[i]; if (k !== h.at && want(k)) { let p = k; while (p && !(R.has(p) && !R.get(p).attack)) p = from[p]; return p && p !== h.at ? p : null; } if (C.terr[k].o === h.f) for (const n in LINKS[k]) if (!(n in from)) { from[n] = k; q.push(n); } }
  return null;
}
// What a hero should do now: attack, go somewhere, or stay.
export function counsel(C, h, bold = 1.35) {
  const f = h.f, R = moves(C, h), me = strength(h), F = C.fac[f]; let best = null;
  for (const [k, m] of R) if (m.attack) { const r = me / Math.max(1, defence(C, k)); if (r < bold) continue; const s = worth(C, f, k) + Math.min(r, 4) * .3; if (!best || s > best.s) best = { t: 'attack', k, s, r }; }
  const ready = F.pool.reduce((s, x, i) => s + Math.floor(x) * units(f)[i].cost, 0), extra = Math.min(ready, F.gold);
  const danger = PLAYABLE.filter(x => x !== f).flatMap(x => lords(C, x)).filter(e => strength(e) > me * .9), seat = greats(C, f).find(k => !lordAt(C, k) && danger.some(e => LINKS[k][e.at] || Object.keys(LINKS[k]).some(n => LINKS[n][e.at])));
  if (best && !(extra > me * .7 && best.s < 5)) return best;
  if (seat && lands(C, f).length > 2) { const k = R.has(seat) && !R.get(seat).attack ? seat : route(C, h, x => x === seat); if (k) return { t: 'go', k, why: 'garde' }; }
  if (extra > me * .25 && !canRecruit(C, h)) { const k = route(C, h, x => GREAT.includes(x) && C.terr[x].o === f && !lordAt(C, x)); if (k) return { t: 'go', k, why: 'recrues' }; }
  if (best) return best;
  const k = route(C, h, x => C.terr[x].o !== f && me / defence(C, x) >= bold); return k ? { t: 'go', k, why: 'front' } : { t: 'stay' };
}
export const needsHero = (C, f) => { const n = lords(C, f).length; return n < Math.min(3, 1 + greats(C, f).length) && lands(C, f).length > 4 * n && C.fac[f].gold >= heroCost(C, f) && !!heroSeat(C, f); };
// Next move of a rival. Returns an attack to fight, or null once its week is over.
export function rival(C, f) {
  const F = C.fac[f]; if (F.out || C.over) return null;
  if (!lords(C, f).length) { if (!heroSeat(C, f)) return null; hire(C, f); }
  for (const h of lords(C, f)) {
    while (h.due > 0) learn(h, choices(C, h)[0]);
    for (let i = 0; i < 4; i++) {
      if (canRecruit(C, h)) { const n = bestRecruits(C, h); if (n.some(Boolean)) recruit(C, h, n); }
      if (h.mv < 1) break; const a = counsel(C, h); if (a.t === 'attack') return { h, k: a.k }; if (a.t === 'stay') break; go(C, h, a.k);
    }
  }
  if (needsHero(C, f)) { const h = hire(C, f), n = bestRecruits(C, h); recruit(C, h, n); }
  else { const w = Object.keys(WORKS).filter(x => F.works[x] < WORK_MAX).sort((a, b) => workCost(C, f, a) - workCost(C, f, b))[0]; if (w && F.gold > workCost(C, f, w) + 250) build(C, f, w); }
  return null;
}
export function newWeek(C) {
  C.turn++;
  for (const f of PLAYABLE) { const F = C.fac[f]; if (F.out) continue; F.gold += income(C, f); const g = growth(C, f).map(x => C.me && f !== C.me ? x * Math.min(1, LEVELS[C.level][1] + .1) : x); F.pool = F.pool.map((x, i) => Math.min(x + g[i], units(f)[i].n * GROWTH[i] * CAP * Math.max(1, greats(C, f).length))); for (const h of lords(C, f)) h.mv = speedOf(h); }
  for (const k in C.terr) if (!C.terr[k].o && C.turn % 4 === 0) C.terr[k].guard.forEach(g => { if (UNITS[g[0]].n > 2) g[1] = Math.ceil(g[1] * 1.08); });
  check(C);
}
