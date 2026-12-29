// Plays armies against each other without display: node tools/simulate.mjs [battles per pairing]
import { PLAYABLE } from '../src/rules/armies.js';
import { act, advance, alive, cast, dist, newBattle } from '../src/rules/engine.js';
import { LESSONS, lessonSetup } from '../src/rules/lessons.js';
import { options, pick, pickSpell } from '../src/rules/ai.js';
const N = +process.argv[2] || 200,
  F = PLAYABLE;
const naive = S => {
  const o = options(S),
    foes = alive(S, 1 - S.cur.side);
  return (
    o.find(x => x.A.t === 'shoot') ||
    o.find(x => x.A.t === 'attack') ||
    o
      .filter(x => x.A.t === 'move')
      .sort(
        (a, b) =>
          Math.min(...foes.map(f => dist(a.A.to, f.pos))) - Math.min(...foes.map(f => dist(b.A.to, f.pos))),
      )[0] || { A: { t: 'defend' } }
  ).A;
};
export function play(f0, f1, seed, dumb = -1, setup) {
  const S = newBattle(f0, f1, seed, setup);
  advance(S);
  let steps = 0;
  while (!S.over) {
    if (++steps > 2000) throw new Error('endless');
    if (S.cur.side === dumb) act(S, naive(S));
    else {
      const s = pickSpell(S);
      if (s) {
        cast(S, S.cur.side, s.k, s.id);
        if (S.over) break;
      }
      act(S, pick(S));
    }
    const p = alive(S).map(u => u.pos);
    if (new Set(p).size !== p.length) throw new Error('two units on one hex');
    if (p.some(i => S.terr[i] === 'rock')) throw new Error('unit on a rock');
  }
  return S;
}
const PAIRS = [
    [0, 1],
    [0, 2],
    [1, 2],
  ],
  job = process.argv[3];
if (job == null) {
  // one process per series
  const { spawn } = await import('node:child_process');
  for (const k of [0, 1, 2, 3, 4]) spawn(process.execPath, [process.argv[1], N, k], { stdio: 'inherit' });
} else if (job < 3) {
  const [i, j] = PAIRS[job],
    left = {};
  let w = 0,
    r = 0,
    time = 0,
    first = 0;
  for (let k = 0; k < N; k++) {
    const sw = k & 1,
      S = play(sw ? F[j] : F[i], sw ? F[i] : F[j], 1000 + k);
    if (S.over.win === (sw ? 1 : 0)) w++;
    if (S.over.win === 0) first++;
    r += S.round;
    time += S.over.time;
    for (const u of S.units) left[u.T.k] = (left[u.T.k] || 0) + u.w / (u.T.n * u.T.hp) / N;
  }
  console.log(
    `${F[i]} v ${F[j]}: ${((w / N) * 100).toFixed(0)}% | left side wins ${((first / N) * 100).toFixed(0)}% | rounds ${(r / N).toFixed(1)} | out of time ${time}`,
    Object.entries(left)
      .map(([k, v]) => k + ' ' + Math.round(v * 100))
      .join(', '),
  );
} else if (job == 4) {
  // Lessons: played by the computer's own judgement, then by rushing at the nearest enemy.
  LESSONS.forEach((L, i) => {
    const w = [-1, 0].map(d => {
      let n = 0;
      for (let k = 0; k < N; k++) n += play('royaume', L.foe, k, d, lessonSetup(L)).over.win === 0;
      return Math.round((n / N) * 100);
    });
    console.log(`lesson ${i + 1} ${L.name}: careful ${w[0]}%, careless ${w[1]}%`);
  });
} else {
  let w = 0;
  for (let k = 0; k < N; k++) {
    const f = F[k % 3],
      g = F[(k + 1) % 3];
    w += k & 1 ? play(f, g, k, 1).over.win === 0 : play(g, f, k, 0).over.win === 1;
  }
  console.log(`computer v naive player: ${((w / N) * 100).toFixed(0)}%`);
}
