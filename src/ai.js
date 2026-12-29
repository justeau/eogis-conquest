import { FACTIONS, SPELLS } from './armies.js';
import { NB, act, alive, canShoot, castable, col, count, dist, full, fx, has, profile, reach, spellExp, spellTargets, value, W } from './engine.js';
// Looks at every action of the current unit, weighs expected losses on both sides and the danger of the hex it ends on.
export const per = u => u.T.cost / u.T.hp;
const gain = (d, exp) => Math.min(d.w, exp) * per(d) * (exp >= d.w ? 1.25 : 1) * (d.flee ? .8 : 1);
function threats(S, side) {
  return alive(S, 1 - side).filter(e => !e.flee).map(e => { const R = reach(S, e), z = new Set(); for (const i of R.keys()) for (const n of NB[i]) z.add(n); return { e, z, shoot: canShoot(S, e) }; });
}
function danger(S, u, i, T) {
  const old = u.pos; u.pos = i; let s = 0;
  for (const t of T) {
    if (t.shoot && dist(t.e.pos, i) <= t.e.T.r.rng) s += gain(u, profile(S, t.e, u, { ranged: true }).exp);
    else if (t.z.has(i)) s += gain(u, profile(S, t.e, u, { steps: dist(t.e.pos, i) - 1, from: i }).exp);
  }
  u.pos = old; return s;
}
export function options(S, u = S.cur) {
  const T = threats(S, u.side), R = reach(S, u), foes = alive(S, 1 - u.side), out = [], shoot = canShoot(S, u), dg = new Map();
  const D = i => { if (!dg.has(i)) dg.set(i, danger(S, u, i, T)); return dg.get(i); };
  if (shoot) for (const d of foes) if (dist(u.pos, d.pos) <= u.T.r.rng) out.push({ A: { t: 'shoot', target: d.id }, s: gain(d, profile(S, u, d, { ranged: true }).exp) * 1.1 - D(u.pos) * .15 });
  for (const d of foes) for (const n of NB[d.pos]) if (R.has(n)) {
    let steps = 0; for (let i = n; R.all?.get(i)?.from != null; i = R.all.get(i).from) steps++;
    const p = profile(S, u, d, { from: n, steps }), g = gain(d, p.exp), left = Math.max(0, d.w - p.exp);
    const pike = has(d, 'pikes') && has(u, 'charge') && steps >= 3, can = !d.flee && d.retal > 0;
    const back = can ? profile(S, d, u, { retal: true, count: pike ? count(d) : Math.ceil(left / d.T.hp) }).exp : 0;
    out.push({ A: { t: 'attack', from: n, target: d.id }, s: g - gain(u, back) * .8 - D(n) * .2 + (d.T.r ? g * .3 : 0) });
  }
  // Otherwise move towards the most rewarding enemy; patience runs out as the rounds go by.
  const push = 1.2 + S.round * .5, aim = i => Math.max(...foes.map(d => -dist(i, d.pos) * push * (d.T.r ? .85 : 1)));
  const here = aim(u.pos);
  for (const i of R.keys()) {
    if (i === u.pos) continue;
    const safe = u.T.r ? .3 : .16;
    out.push({ A: { t: 'move', to: i }, s: (aim(i) - here) * (u.T.r ? .5 : 1) - D(i) * safe + (S.terr[i] === 'hill' ? 1.5 : 0) - 1 });
  }
  out.push({ A: { t: 'defend' }, s: -D(u.pos) * (u.T.r ? .2 : .12) - 1.5 });
  return out.sort((a, b) => b.s - a.s);
}
export function pickSpell(S) {
  const u = S.cur, side = u.side, base = options(S)[0].s; let best = null;
  for (const k of FACTIONS[S.heroes[side].f].spells) if (castable(S, side, k)) for (const d of spellTargets(S, side, k)) {
    const s = SPELLS[k]; let g = 0;
    if (s.dice) for (const x of s.blast ? alive(S).filter(x => dist(x.pos, d.pos) <= 1) : [d]) g += gain(x, spellExp(x, s)) * (x.side === side ? -1.2 : 1);
    if (s.heal) g = Math.min(s.heal, full(d) - d.w) * per(d);
    if (s.fx) {
      if (d.fx.some(f => f.k === k)) continue;
      const T = s.on === 'ally' ? null : alive(S, side), f = { k, v: s.fx, until: S.round + 1 };
      if (s.on === 'ally') { if (d !== u) continue; const before = danger(S, u, u.pos, threats(S, side)); d.fx.push(f); g = Math.max(0, options(S)[0].s - base) * 1.6 + (s.fx.save ? before - danger(S, u, u.pos, threats(S, side)) : 0); d.fx.pop(); }
      else if (!d.done && !d.flee) { const v = Math.max(...T.map(x => gain(x, profile(S, d, x).exp))), close = Math.min(...T.map(x => dist(x.pos, d.pos))) <= d.T.mv + 1; g = close ? v * (s.fx.root ? (T.some(x => dist(x.pos, d.pos) === 1) ? 0 : .55) : .3) : 0; }
    }
    const r = g / s.mana; if (r > 4.5 && (!best || r > best.r)) best = { k, id: d.id, r };
  }
  return best;
}
export const pick = S => options(S)[0].A;
