import { FACTIONS, SPELLS } from './armies.js';
// Rules only: no display here. Every action returns a list of events that the page plays back.
export const W = 13, H = 9, MANA = 12, LAST_ROUND = 15;
export const at = (c, r) => r * W + c, col = i => i % W, row = i => (i / W) | 0;
const cube = i => { const r = row(i), q = col(i) - ((r - (r & 1)) >> 1); return [q, r]; };
export const dist = (i, j) => { const [a, b] = cube(i), [c, d] = cube(j), x = a - c, y = b - d; return (Math.abs(x) + Math.abs(y) + Math.abs(x + y)) / 2; };
export const NB = Array.from({ length: W * H }, (_, i) => {
  const c = col(i), r = row(i), o = r & 1;
  return [[c + 1, r], [c - 1, r], [c - 1 + o, r - 1], [c + o, r - 1], [c - 1 + o, r + 1], [c + o, r + 1]].filter(([x, y]) => x >= 0 && x < W && y >= 0 && y < H).map(([x, y]) => at(x, y));
});
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const d6 = S => 1 + ((S.rand() * 6) | 0);
export const has = (u, t) => u.T.tr.includes(t);
export const count = u => Math.ceil(u.w / u.T.hp);
export const full = u => u.T.n * u.T.hp;
export const alive = (S, side) => S.units.filter(u => u.w > 0 && (side == null || u.side === side));
export const unitAt = (S, i) => S.units.find(u => u.w > 0 && u.pos === i);
export const value = u => u.w * u.T.cost / u.T.hp;
export const fx = (u, k) => u.fx.reduce((s, f) => s + (f.v[k] || 0), 0);
export const blocked = (S, i) => S.terr[i] === 'rock' || S.terr[i] === 'void';
const near = (S, u, i = u.pos) => alive(S, 1 - u.side).some(e => dist(e.pos, i) === 1);

// `setup` describes a lesson: a smaller board with its own ground and units.
export function newBattle(f0, f1, seed, setup) {
  const max = setup ? setup.mana : MANA, S = { rand: rng(seed), units: [], round: 0, cur: null, over: null, w: setup?.w || W, h: setup?.h || H, heroes: [f0, f1].map((f, side) => ({ f, mana: setup && side ? 0 : max, max: setup && side ? 0 : max, cast: 0 })) };
  if (setup?.lords) setup.lords.forEach((l, side) => Object.assign(S.heroes[side], { name: l.name, mana: l.mana, max: l.mana, bonus: l.bonus }));
  const add = (side, i, T, pos) => S.units.push({ id: side * 10 + i, side, T, w: T.n * T.hp, pos, done: true, wait: false, retal: 1, def: false, flee: false, fx: [], tie: S.rand() });
  if (setup?.terr) {
    S.terr = Array.from({ length: W * H }, (_, i) => col(i) < S.w && row(i) < S.h ? '' : 'void');
    for (const k in setup.terr) for (const [c, r] of setup.terr[k]) S.terr[at(c, r)] = k;
    setup.units.forEach((u, i) => add(u.side, i, u.T, at(u.c, u.r))); return S;
  }
  S.terr = makeField(S.rand);
  const rows = [0, 2, 4, 6, 8], order = [1, 3, 2, 4, 0]; // archers and beasts apart, the solid line in the centre
  [f0, f1].forEach((f, side) => (setup?.armies[side] || FACTIONS[f].units).forEach((T, i) => {
    const r = T.r ? 1 : 0;
    add(side, i, T, at(side ? W - 1 - (r ? 0 : 1) : (r ? 0 : 1), rows[order[i]]));
  }));
  return S;
}
// Point symmetric, so that neither side gets the better ground.
function makeField(rand) {
  for (;;) {
    const t = Array(W * H).fill(''), put = (k, n) => { while (n) { const c = 3 + ((rand() * 7) | 0), r = (rand() * H) | 0, i = at(c, r), j = at(W - 1 - c, H - 1 - r); if (!t[i] && !t[j]) { t[i] = t[j] = k; n--; } } };
    put('rock', 2 + ((rand() * 2) | 0)); put('wood', 3 + ((rand() * 2) | 0)); put('hill', 2);
    const seen = new Set([0]), q = [0]; while (q.length) for (const n of NB[q.pop()]) if (t[n] !== 'rock' && !seen.has(n)) { seen.add(n); q.push(n); }
    if (seen.size === W * H - t.filter(x => x === 'rock').length) return t;
  }
}
// Cheapest paths. Walking next to an enemy ends the move, unless the unit flies.
export function reach(S, u, mv = u.T.mv) {
  const fly = has(u, 'fly'), R = new Map([[u.pos, { c: 0, from: null }]]);
  if (!fly && fx(u, 'root')) return R;
  const occ = new Set(alive(S).filter(x => x !== u).map(x => x.pos)), foes = alive(S, 1 - u.side).map(e => e.pos), q = [u.pos], ends = new Map(R);
  while (q.length) {
    q.sort((a, b) => R.get(b).c - R.get(a).c); const i = q.pop(), c = R.get(i).c;
    if (!fly && i !== u.pos && foes.some(e => dist(e, i) === 1)) continue;
    for (const n of NB[i]) {
      if (!fly && (blocked(S, n) || occ.has(n))) continue;
      const k = c + (!fly && S.terr[n] === 'wood' && !has(u, 'woods') ? 2 : 1);
      if (k > mv || (R.has(n) && R.get(n).c <= k)) continue;
      R.set(n, { c: k, from: i }); q.push(n);
      if (!blocked(S, n) && !occ.has(n)) ends.set(n, R.get(n));
    }
  }
  ends.all = R; return ends;
}
export function pathTo(R, to) { const p = []; for (let i = to; i != null; i = (R.all || R).get(i).from) p.unshift(i); return p; }

// Dice needed for one attack. `from` is the attacker's hex.
export function profile(S, a, d, o = {}) {
  const w = o.ranged ? a.T.r : a.T, from = o.from ?? a.pos, why = [];
  let per = w.a + (o.ranged ? 0 : fx(a, 'a')), hit = w.hit, ap = w.ap;
  if (!o.ranged && has(a, 'frenzy') && a.w * 2 <= full(a)) { per++; why.push('frénésie'); }
  const charge = !o.ranged && !o.retal && has(a, 'charge') && (o.steps || 0) >= 3 && !(has(d, 'pikes') && !d.flee);
  if (charge) { per++; ap++; why.push('charge'); }
  let n = (o.count ?? count(a)) * per; if (a.T.n === 1 && a.w * 2 <= full(a)) { n = Math.ceil(n / 2); why.push('blessé'); }
  const extra = S.heroes[a.side].bonus?.[o.ranged ? 'shot' : 'melee']; if (extra) n = Math.round(n * (1 + extra));
  hit -= fx(a, 'hit');
  if (o.retal && has(a, 'first')) hit--;
  if (!o.ranged && !o.retal && alive(S, a.side).some(x => x !== a && !x.flee && dist(x.pos, d.pos) === 1)) { hit--; why.push('tenaille'); }
  if (o.ranged && S.terr[d.pos] === 'wood') { hit++; why.push('cible sous les arbres'); }
  if (S.terr[from] === 'hill' && S.terr[d.pos] !== 'hill') { hit--; why.push('hauteur'); }
  hit = Math.max(2, Math.min(6, hit));
  let save = d.T.save + (has(d, 'dodge') ? 0 : ap) - fx(d, 'save') - (d.def ? 1 : 0) - (o.ranged && has(d, 'shield') ? 1 : 0);
  save = Math.max(2, save);
  return { n, hit, save, dmg: w.dmg, why, charge, exp: n * (7 - hit) / 6 * (save > 6 ? 1 : (save - 1) / 6) * w.dmg };
}
const roll = (S, n, hit, save) => { const dice = Array.from({ length: n }, () => d6(S)), hits = dice.filter(x => x >= hit).length, saves = Array.from({ length: hits }, () => d6(S)); return { dice, saves, hits, fails: saves.filter(x => x < save).length }; };

function hurt(S, d, dmg, ev) {
  const before = d.w, n = count(d); d.w = Math.max(0, d.w - dmg);
  Object.assign(ev, { lost: before - d.w, killed: n - count(d), left: count(d), w: d.w });
  return (before - d.w) / before;
}
function strike(S, E, a, d, o) {
  const p = profile(S, a, d, o), ev = { e: 'strike', a: a.id, d: d.id, ranged: !!o.ranged, retal: !!o.retal, first: !!o.first, hit: p.hit, save: p.save, why: p.why, ...roll(S, p.n, p.hit, p.save) };
  const share = hurt(S, d, ev.fails * p.dmg, ev); E.push(ev);
  if (!d.w) { E.push({ e: 'die', u: d.id }); return; }
  if (share >= .25) morale(S, E, d, has(a, 'fear') ? 1 : 0);
}
const resolve = (S, u) => Math.min(11, u.T.ld + (S.heroes[u.side].bonus?.ld || 0));
function morale(S, E, u, malus) {
  if (has(u, 'brave') || u.flee) return;
  const r = [d6(S), d6(S)], ld = resolve(S, u) - malus, ok = r[0] + r[1] <= ld;
  E.push({ e: 'morale', u: u.id, r, ld, ok });
  if (!ok) { u.flee = true; run(S, E, u); }
}
function run(S, E, u) {
  const edge = u.side ? S.w - 1 : 0, R = reach(S, { ...u, fx: [] , T: { ...u.T, tr: [...u.T.tr, 'woods'] } }, 4);
  let best = u.pos, bs = 1e9;
  for (const i of R.keys()) { const s = Math.abs(col(i) - edge) * 3 + (near(S, u, i) ? 4 : 0) + R.get(i).c * .1; if (s < bs) { bs = s; best = i; } }
  const path = pathTo(R, best); u.pos = best; E.push({ e: 'flee', u: u.id, path });
}
function checkOver(S, E) {
  if (S.over) return true;
  const a = alive(S, 0).length, b = alive(S, 1).length;
  if (a && b && S.round <= LAST_ROUND) return false;
  const v = [0, 1].map(s => alive(S, s).reduce((t, u) => t + value(u), 0));
  S.over = { win: v[0] === v[1] ? -1 : v[0] > v[1] ? 0 : 1, time: !!(a && b) }; S.cur = null; E.push({ e: 'over', ...S.over }); return true;
}
export function queue(S) {
  const u = alive(S).filter(x => !x.done);
  return [...u.filter(x => !x.wait).sort((a, b) => b.T.init - a.T.init || a.tie - b.tie), ...u.filter(x => x.wait).sort((a, b) => a.T.init - b.T.init || a.tie - b.tie)];
}
// Moves on to the next unit able to act.
export function advance(S, E = []) {
  for (;;) {
    if (checkOver(S, E)) return E;
    let u = queue(S)[0];
    if (!u) {
      S.round++; if (checkOver(S, E)) return E;
      for (const x of alive(S)) { x.done = x.wait = false; x.retal = 1; x.fx = x.fx.filter(f => f.until >= S.round); }
      S.heroes.forEach(h => { h.cast = 0; if (S.round > 1) h.mana = Math.min(h.max, h.mana + 1); });
      E.push({ e: 'round', n: S.round }); u = queue(S)[0];
    }
    if (!u.wait) {
      u.def = false;
      if (has(u, 'regen') && u.w < full(u)) { const b = u.w; u.w = Math.min(full(u), u.w + 2); E.push({ e: 'heal', u: u.id, v: u.w - b, left: count(u), w: u.w }); }
    }
    if (u.flee) {
      const r = [d6(S), d6(S)], ld = resolve(S, u), ok = r[0] + r[1] <= ld; E.push({ e: 'morale', u: u.id, r, ld, ok, rally: true });
      if (ok) { u.flee = false; u.fails = 0; }
      else { u.done = true; u.fails = (u.fails || 0) + 1; if (u.fails > 1 && col(u.pos) === (u.side ? S.w - 1 : 0)) { u.w = 0; E.push({ e: 'gone', u: u.id }); } else run(S, E, u); continue; }
    }
    S.cur = u; E.push({ e: 'turn', u: u.id }); return E;
  }
}
export const canShoot = (S, u) => !!u.T.r && !near(S, u);
export function act(S, A) {
  const E = [], u = S.cur; let R;
  const go = to => { R = reach(S, u); if (!R.has(to)) throw new Error('unreachable'); const path = pathTo(R, to); u.pos = to; if (path.length > 1) E.push({ e: 'move', u: u.id, path }); return path.length - 1; };
  if (A.t === 'wait') { if (u.wait) throw new Error('already waited'); u.wait = true; E.push({ e: 'wait', u: u.id }); return advance(S, E); }
  u.done = true;
  if (A.t === 'defend') { u.def = true; E.push({ e: 'defend', u: u.id }); }
  if (A.t === 'move') go(A.to);
  if (A.t === 'shoot') { const d = S.units.find(x => x.id === A.target); if (!canShoot(S, u) || dist(u.pos, d.pos) > u.T.r.rng) throw new Error('no shot'); strike(S, E, u, d, { ranged: true }); }
  if (A.t === 'attack') {
    const d = S.units.find(x => x.id === A.target); if (dist(A.from, d.pos) !== 1) throw new Error('too far');
    const steps = go(A.from), back = () => { if (u.w > 0 && d.w > 0 && !d.flee && d.retal > 0 && dist(u.pos, d.pos) === 1) { d.retal--; return true; } };
    if (has(d, 'pikes') && has(u, 'charge') && steps >= 3 && back()) strike(S, E, d, u, { retal: true, first: true });
    if (u.w > 0 && !u.flee) { strike(S, E, u, d, { steps }); if (back()) strike(S, E, d, u, { retal: true }); }
  }
  return advance(S, E);
}
export function castable(S, side, k) { const h = S.heroes[side], s = SPELLS[k]; return !S.over && S.cur?.side === side && !h.cast && h.mana >= s.mana; }
export const spellTargets = (S, side, k) => { const s = SPELLS[k]; return alive(S, s.on === 'ally' ? side : 1 - side).filter(u => !(s.heal && u.w >= full(u)) && !(s.fx?.root && has(u, 'fly'))); };
export function cast(S, side, k, id) {
  const h = S.heroes[side], s = SPELLS[k], d = S.units.find(x => x.id === id), E = [];
  if (!castable(S, side, k) || !spellTargets(S, side, k).includes(d)) throw new Error('cannot cast');
  h.mana -= s.mana; h.cast = 1; E.push({ e: 'cast', side, k, u: id, mana: h.mana });
  if (s.fx) { d.fx = d.fx.filter(f => f.k !== k); d.fx.push({ k, v: s.fx, until: S.round + 1 }); }
  if (s.heal) { const b = d.w; d.w = Math.min(full(d), d.w + s.heal); E.push({ e: 'heal', u: id, v: d.w - b, left: count(d), w: d.w }); }
  if (s.dice) for (const x of s.blast ? alive(S).filter(x => dist(x.pos, d.pos) <= 1).sort((a, b) => dist(a.pos, d.pos) - dist(b.pos, d.pos)) : [d]) {
    const save = spellSave(x, s), ev = { e: 'strike', spell: k, d: x.id, hit: s.hit, save, why: [], ...roll(S, s.dice, s.hit, save) }, share = hurt(S, x, ev.fails, ev); E.push(ev);
    if (!x.w) E.push({ e: 'die', u: x.id }); else if (share >= .25) morale(S, E, x, 0);
  }
  // The caster's own unit may have died or fled in the blast.
  if (!checkOver(S, E) && (S.cur.w <= 0 || S.cur.flee)) { S.cur.done = true; advance(S, E); }
  return E;
}
export const spellSave = (x, s) => Math.max(2, x.T.save + (has(x, 'dodge') ? 0 : s.ap) - fx(x, 'save') - (x.def ? 1 : 0));
export const spellExp = (x, s) => s.dice * (7 - s.hit) / 6 * (q => q > 6 ? 1 : (q - 1) / 6)(spellSave(x, s));
