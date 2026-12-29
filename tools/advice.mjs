// How often does a player who simply follows the advice win? node tools/advice.mjs [campaigns] ; one process per difficulty
import { PLAYABLE } from '../src/rules/armies.js';
import {
  LEVELS,
  autoPlay,
  newCampaign,
  newWeek,
  openBattle,
  rival,
  setBattle,
  settle,
} from '../src/rules/world.js';
const N = +process.argv[2] || 25;
if (process.argv[3] == null) {
  const { spawn } = await import('node:child_process');
  for (let k = 0; k < 3; k++) spawn(process.execPath, [process.argv[1], N, k], { stdio: 'inherit' });
} else
  for (const me of PLAYABLE) {
    let won = 0,
      lost = 0;
    const at = [];
    for (let i = 0; i < N; i++) {
      const C = newCampaign(me, +process.argv[3], 900 + i * 31),
        order = [me, ...PLAYABLE.filter(f => f !== me)];
      while (!C.over && !C.fac[me].out && C.turn < 80) {
        for (const f of order) {
          let a;
          while (!C.over && (a = rival(C, f))) {
            const B = setBattle(C, a.h, a.k);
            settle(C, B, autoPlay(openBattle(C, B)));
          }
        }
        newWeek(C);
      }
      if (C.over?.win === me) won++;
      else if (C.over || C.fac[me].out) {
        lost++;
        at.push(C.turn);
      }
    }
    console.log(
      LEVELS[+process.argv[3]][0],
      me,
      `won ${won}, lost ${lost} of ${N}`,
      'lost at week',
      at.sort((a, b) => a - b).join(' '),
    );
  }
