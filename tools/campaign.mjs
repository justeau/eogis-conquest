// Lets the three powers fight for Europe: node tools/campaign.mjs [campaigns per process]
import { PLAYABLE } from '../src/rules/armies.js';
import {
  autoPlay,
  greats,
  lands,
  lords,
  newCampaign,
  newWeek,
  openBattle,
  rival,
  setBattle,
  settle,
} from '../src/rules/world.js';
const N = +process.argv[2] || 10;
if (process.argv[3] == null) {
  const { spawn } = await import('node:child_process');
  for (let k = 0; k < 4; k++) spawn(process.execPath, [process.argv[1], N, k], { stdio: 'inherit' });
} else {
  const win = {},
    turns = [],
    t0 = Date.now();
  let fights = 0,
    heroFights = 0,
    mid = {};
  for (let i = 0; i < N; i++) {
    const C = newCampaign(null, 1, 5000 * +process.argv[3] + i),
      order = [0, 1, 2].map(j => PLAYABLE[(j + i) % 3]);
    while (!C.over && C.turn < 80) {
      for (const f of order) {
        let a,
          n = 0;
        while ((a = rival(C, f))) {
          if (++n > 20) throw new Error('endless week');
          if (C.terr[a.k].o && lords(C, C.terr[a.k].o).some(h => h.at === a.k)) heroFights++;
          fights++;
          const B = setBattle(C, a.h, a.k);
          settle(C, B, autoPlay(openBattle(C, B)));
        }
      }
      newWeek(C);
      if (C.turn === 15) for (const f of PLAYABLE) (mid[f] ||= []).push(lands(C, f).length);
      if (Object.values(C.fac).some(F => F.gold < 0 || F.pool.some(x => x < -1e-9))) throw new Error('debt');
      JSON.parse(JSON.stringify(C));
    }
    const w = C.over ? C.over.win || 'other' : 'none';
    win[w] = (win[w] || 0) + 1;
    turns.push(C.turn);
  }
  console.log(
    JSON.stringify(win),
    'weeks',
    turns.sort((a, b) => a - b).join(' '),
    '| lands at week 15',
    Object.entries(mid)
      .map(([f, a]) => f + ' ' + (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1))
      .join(', '),
    `| battles ${(fights / N).toFixed(0)}, hero duels ${(heroFights / N).toFixed(1)}, ${((Date.now() - t0) / N / 1000).toFixed(1)} s each`,
  );
}
