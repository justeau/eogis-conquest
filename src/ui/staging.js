// ---- Staging
// The sound of the weapon of each unit.
const WEAPON = {
  miliciens: 'spear',
  chasseurs: 'dagger',
  mercenaires: 'axe',
  cavaliers: 'sword',
  ours: 'claws',
  troll: 'mace',
  vouivre: 'claws',
  cyclope: 'mace',
  piquiers: 'spear',
  arbaletriers: 'dagger',
  gardes: 'sword',
  chevaliers: 'spear',
  griffons: 'claws',
  maraudeurs: 'axe',
  cracheurs: 'dagger',
  molosses: 'bite',
  maudits: 'mace',
  demon: 'mace',
  lanciers: 'spear',
  archers: 'dagger',
  danselames: 'sword',
  cerfs: 'spear',
  ancien: 'branches',
};
// The cry of each creature. The other units have the voice of their army.
const VOICE = {
    cavaliers: 'horse',
    ours: 'bear',
    troll: 'troll',
    vouivre: 'wyvern',
    cyclope: 'troll',
    chevaliers: 'horse',
    cerfs: 'horse',
    griffons: 'griffin',
    molosses: 'hound',
    demon: 'demon',
    ancien: 'tree',
  },
  voiceOf = unit =>
    VOICE[unit.T.k] || { royaume: 'man', chaos: 'brute', elfes: 'elf' }[factionOf(unit)] || 'man';
const MOUNTED = ['chevaliers', 'cerfs', 'molosses', 'cavaliers'];
const pointOf = unit => {
  const i = hexShown(unit);
  return [hexX(i), hexY(i)];
};
function shake(big) {
  if (calm) return;
  const b = $('stage');
  b.classList.remove('shake', 'quake');
  b.getBoundingClientRect();
  b.classList.add(big ? 'quake' : 'shake');
  setTimeout(() => b.classList.remove('shake', 'quake'), 420);
  navigator.vibrate?.(big ? 45 : 18);
}
const DUST = { snow: ['#ffffff', '#dfe9ee'], ash: ['#6a655c', '#8d877c'], desert: ['#e9d4a0', '#cdae72'] };
const dust = (x, y, n = 5) =>
  boardFx.burst(x, y + 16, {
    n,
    color: DUST[battleTheme()] || ['#cdbf8a', '#a99a68'],
    v: 34,
    life: 0.6,
    size: 5,
    up: 1,
    cone: 3,
    grow: 1,
    alpha: 0.55,
    w: 26,
  });
// One blow, from the swing or the shot to the impact. The tables above choose the sounds.
async function animateStrike(event, attacker, target) {
  const [x, y] = pointOf(attacker),
    [x2, y2] = pointOf(target),
    token = tokenOf(attacker),
    giant = GIANTS.includes(attacker.T.k),
    heavy = giant || event.killed >= 6 || event.why.includes('charge');
  if (event.ranged) {
    token.classList.add('swing');
    const f = attacker.T.k === 'cracheurs';
    sfx(
      f ? 'fire' : attacker.T.k === 'arbaletriers' ? 'bolt' : 'arrow',
      0,
      f ? 1 : count(attacker) > 6 ? 4 : 2,
    );
    await sleep(boardFx.volley(x, y, x2, y2, Math.min(14, Math.max(4, count(attacker))), { fire: f }));
    token.classList.remove('swing');
  } else {
    token.style.setProperty('--dx', (x2 - x) * 0.46 + 'px');
    token.style.setProperty('--dy', (y2 - y) * 0.46 + 'px');
    token.classList.add('lunge', 'swing');
    if (giant) sfx({ ancien: 'branches', vouivre: 'screech' }[attacker.T.k] || 'roar');
    else if (attacker.T.k === 'griffons') sfx('screech');
    else if (attacker.T.k === 'ours') sfx('hurt-bear');
    dust(x, y, event.why.includes('charge') ? 14 : 5);
    await sleep(210);
  }
  const mx = event.ranged ? x2 : (x + 2 * x2) / 3,
    my = (event.ranged ? y2 : (y + 2 * y2) / 3) - 12;
  if (!event.ranged) sfx(WEAPON[attacker.T.k] || 'sword', 0, giant ? 1 : count(attacker) > 5 ? 3 : 2);
  if (event.lost) {
    sfx('thud', 0.05);
    sfx('hurt-' + voiceOf(target), 0.12, event.killed > 5 ? 2 : 1);
  } else sfx('parry');
  boardFx.burst(mx, my, {
    n: event.lost ? 18 : 9,
    kind: 'spark',
    color: ['#fff6cf', '#ffd25a', '#ffffff'],
    v: 230,
    life: 0.32,
    size: 2,
    drag: 3,
  });
  if (event.lost)
    boardFx.burst(x2, y2 - 8, {
      n: Math.min(24, 5 + event.killed * 2),
      kind: 'chip',
      color:
        target.T.k === 'ancien'
          ? ['#6a4a2b', '#6f9f48']
          : [FACTIONS[factionOf(target)].color, '#a01c16', '#d8d2c4'],
      v: 150,
      life: 0.75,
      size: 3.2,
      grav: 420,
      up: 1,
      cone: 2.6,
    });
  if (heavy && event.lost) shake(giant || event.killed >= 10);
  setTimeout(() => token.classList.remove('lunge', 'swing'), 260 / speed());
}
// The picture and the sound of each spell, at the place x, y of its target.
// sparkle() throws light upwards from the target; `side` is the side of the caster.
const SHOW_SPELL = {
  benediction(x, y, sparkle) {
    sfx('bless');
    boardFx.add({ kind: 'beam', x, y: y + 16, color: '#ffd76a', size: 34, life: 0.9 });
    sparkle({ kind: 'star', color: ['#fff3b8', '#ffd24a'], size: 5 });
  },
  soin(x, y, sparkle) {
    sfx('heal');
    boardFx.add({ kind: 'ring', x, y: y + 12, r: 46, color: '#8dffb0', size: 6, life: 0.8 });
    sparkle({ color: ['#aaffc4', '#e8ffe9', '#5fdc8c'] });
  },
  async lumiere(x, y) {
    sfx('light');
    boardFx.add({ kind: 'beam', x, y: y + 16, color: '#bfe6ff', size: 24, life: 0.55 });
    await sleep(260);
    sfx('boom');
    shake();
    boardFx.burst(x, y, {
      n: 30,
      kind: 'spark',
      color: ['#ffffff', '#bfe6ff'],
      v: 320,
      life: 0.4,
      size: 2.6,
      drag: 3,
    });
  },
  rage(x, y, sparkle) {
    sfx('rage');
    boardFx.add({ kind: 'ring', x, y: y + 12, r: 50, color: '#ff4a2e', size: 8, life: 0.7 });
    sparkle({ color: ['#ff4a2e', '#ff9a4a', '#a3140f'], v: 130 });
    shake();
  },
  malediction(x, y) {
    sfx('curse');
    boardFx.burst(x, y - 6, {
      n: 26,
      color: ['#4b1f66', '#7a3a9a', '#1f1230'],
      v: 40,
      life: 1.3,
      size: 10,
      grow: 0.8,
      alpha: 0.5,
      w: 50,
      spread: 0.4,
    });
  },
  async brasier(x, y, sparkle, side) {
    sfx('fire');
    const w = +$('field').viewBox.baseVal.width;
    await sleep(boardFx.volley(side ? w : 0, -20, x, y, 5, { fire: true }) * 0.9);
    sfx('boom');
    shake(1);
    boardFx.add({ kind: 'ring', x, y, r: 95, color: '#ffb347', size: 12, life: 0.6 });
    boardFx.burst(x, y, {
      n: 60,
      color: ['#ff6a1f', '#ffb347', '#ffe58a', '#5a2a1a'],
      v: 190,
      life: 0.9,
      size: 8,
      drag: 2,
      grav: -60,
    });
  },
  ecorce(x, y, sparkle) {
    sfx('thorns');
    sfx('bless', 0.15);
    boardFx.add({ kind: 'ring', x, y: y + 12, r: 44, color: '#8fc46a', size: 7, life: 0.8 });
    sparkle({ kind: 'chip', color: ['#6b4729', '#7cc06a', '#4f9a4a'], size: 4 });
  },
  ronces(x, y) {
    sfx('thorns');
    for (let i = 0; i < 9; i++)
      boardFx.add({
        kind: 'vine',
        x: x - 26 + i * 6.5,
        y: y + 20,
        vx: (i % 2 ? 1 : -1) * (6 + i),
        color: i % 3 ? '#3f6b2f' : '#6b8f3a',
        life: 1.3,
        wait: i * 0.05,
      });
  },
  async fleches(x, y) {
    sfx('stars');
    for (let i = 0; i < 22; i++)
      boardFx.add({
        kind: 'spark',
        x: x - 150 + ((i * 53) % 90),
        y: y - 330 - ((i * 37) % 80),
        vx: 330,
        vy: 860,
        color: i % 2 ? '#e9fff2' : '#ffe9a0',
        size: 3,
        life: 0.38,
        wait: i * 0.025,
      });
    await sleep(620);
    sfx('thud');
    boardFx.burst(x, y, { n: 26, kind: 'star', color: ['#e9fff2', '#ffe9a0'], v: 130, life: 0.7, size: 6 });
  },
};
async function animateSpell(spellKey, unit, side) {
  const [x, y] = pointOf(unit),
    sparkle = options =>
      boardFx.burst(x, y + 6, {
        n: 26,
        up: 1,
        cone: 0.7,
        v: 95,
        life: 1.1,
        size: 3,
        w: 44,
        spread: 0.5,
        ...options,
      });
  await SHOW_SPELL[spellKey]?.(x, y, sparkle, side);
}
// The two heroes face each other before the first blow.
function versus() {
  setTray(`<p><b>${heroName(0)}</b> contre <b>${heroName(1)}</b></p>
    <p class="sub">Touchez l’écran pour passer.</p>`);
  const g = battleId,
    el = document.createElement('div'),
    say = f => CRIES[f][Math.floor(Math.random() * 3)];
  el.id = 'versus';
  el.innerHTML = [0, 1]
    .map(s => {
      const f = battle.heroes[s].f;
      return `<div style="${colors(f)}">
        <svg viewBox="-34 -66 72 70" aria-hidden="true">${lordFigure(f)}</svg>
        <strong>${heroName(s)}</strong><q>${say(f)}</q>
      </div>`;
    })
    .join('<b>contre</b>');
  $('stage').append(el);
  sfx('warhorn');
  return new Promise(r => {
    const end = () => {
      el.remove();
      r(g === battleId);
    };
    el.onclick = e => {
      e.stopPropagation();
      end();
    };
    setTimeout(end, 2600 / Math.min(2, speed()));
  });
}
// Every order of the player goes through here: the rules decide, then the events are played back.
function giveOrder(order) {
  pendingOrder = null;
  mustConfirm = magicOpen = false;
  dice = '';
  hover = null;
  playEvents(order.t === 'cast' ? cast(battle, mySide, order.k, order.target) : act(battle, order));
}
