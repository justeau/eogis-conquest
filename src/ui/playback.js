// ---- Playing back what the rules decided
// How each event of the rules is shown. `unit` is the unit concerned, if any.
// isStale() turns true when another battle was started meanwhile: the playback then stops.
const SHOW_EVENT = {
  round(event) {
    addLog('Tour ' + event.n, 'rd');
    battle.units.forEach(x => x.w > 0 && paintToken(x, tokenOf(x).querySelector('text').textContent));
  },
  // Also used when a unit flees: it walks its path, one hex after the other.
  async move(event, unit, isStale) {
    $('hl').innerHTML = '';
    dice = '';
    setTray(
      `<p><b>${unit.T.name}</b> : ${event.e === 'flee' ? 'l’unité prend la fuite' : 'déplacement'}</p>`,
    );
    tokenOf(unit).classList.add('walk');
    tokenOf(unit).style.setProperty('--step', (pace === 'step' ? 190 : 130 / speed()) + 'ms');
    if (event.e === 'flee') {
      addLog(`${unit.T.name} : l’unité prend la fuite !`);
      floatText(event.path[0], 'Fuite !');
    }
    for (const i of event.path.slice(1)) {
      const [px, py] = pointOf(unit);
      sfx(hasTrait(unit, 'fly') ? 'wings' : MOUNTED.includes(unit.T.k) ? 'gallop' : 'steps');
      if (!hasTrait(unit, 'fly')) dust(px, py, MOUNTED.includes(unit.T.k) ? 6 : 3);
      placeToken(unit, i);
      await sleep(pace === 'step' ? 190 : 130);
      if (isStale()) return;
    }
    tokenOf(unit).classList.remove('walk');
    keepTokenAs(unit);
  },
  // One roll of attack: the dice, the blow, then the losses. It comes from a unit or from a spell.
  async strike(event, unit, isStale) {
    const attacker = event.a != null ? unitById(event.a) : null,
      target = unitById(event.d),
      nameA = attacker ? attacker.T.name : SPELLS[event.spell].name;
    const { hits, fails, lost, killed } = event;
    let how = 'contre';
    if (event.retal) how = event.first ? 'frappent d’abord' : 'en riposte';
    let toll = 'aucun dégât';
    if (killed) toll = plural(killed, 'perte');
    else if (lost) toll = plural(lost, 'point') + ' de vie en moins';
    // Best dice first for the attack; for the saves, the failed ones first.
    const attackDice = diceRow(
      [...event.dice].sort((x, y) => y - x),
      v => (v >= event.hit ? '' : 'no'),
    );
    const saveDice = diceRow(
      [...event.saves].sort((x, y) => x - y),
      v => (v < event.save ? 'hurt' : 'no'),
    );
    const saveRow = `<div class="dice"><span>Sauvegarde ${saveText(event.save)}</span>${saveDice}</div>`;
    dice = `<p><b>${nameA}</b> ${how} ${event.retal ? 'contre ' : ''}${target.T.name} : ${toll}</p>
      <div class="dice"><span>Touche sur ${event.hit}+</span>${attackDice}</div>
      ${hits ? saveRow : ''}
      <p class="sub">${plural(event.dice.length, 'dé')}, ${plural(hits, 'touche')}, ${plural(hits - fails, 'touche')} parée${hits - fails > 1 ? 's' : ''}</p>`;
    setTray(dice);
    sfx('dice');
    await sleep(attacker ? 430 : 260);
    if (isStale()) return;
    if (attacker) {
      await animateStrike(event, attacker, target);
      if (isStale()) return;
    } else if (event.lost) {
      sfx('thud');
      sfx('hurt-' + voiceOf(target), 0.1, 2);
      boardFx.burst(...pointOf(target), {
        n: 16,
        kind: 'chip',
        color: ['#ffb347', '#a01c16', '#d8d2c4'],
        v: 140,
        life: 0.6,
        size: 3,
        grav: 400,
        up: 1,
        cone: 2.4,
      });
    }
    if (event.lost) flash(tokenOf(target), 'hit');
    floatText(hexShown(target), event.lost ? '−' + (event.killed || event.lost + ' PV') : 'Paré');
    keepTokenAs(target, event.left, event.w);
    addLog(
      `${nameA}${event.retal ? ' (riposte)' : ''} contre ${target.T.name} : ${event.killed ? plural(event.killed, 'perte') : event.lost ? '−' + event.lost + ' PV' : 'sans effet'}`,
    );
    await pauseAfterResult(950);
    if (isStale()) return;
  },
  // A unit destroyed, or gone from the field.
  async die(event, unit) {
    addLog(
      `${unit.T.name} : ${event.e === 'die' ? 'unité détruite' : 'l’unité quitte le champ de bataille'}`,
    );
    sfx(event.e === 'die' ? 'die-' + voiceOf(unit) : 'panic');
    boardFx.burst(...pointOf(unit), {
      n: 26,
      color: ['#8a8378', '#c9c1b0', '#5a534a'],
      v: 60,
      life: 1,
      size: 9,
      grow: 1,
      alpha: 0.5,
      w: 40,
    });
    tokenOf(unit).classList.add('dead');
    await sleep(450);
  },
  // After heavy losses, or when a fleeing unit tries to recover.
  async morale(event, unit, isStale) {
    addLog(
      `${unit.T.name} : ${event.rally ? 'ralliement' : 'moral'} ${event.r[0] + event.r[1]} contre ${event.ld}, ${event.ok ? (event.rally ? 'l’unité se reprend' : 'tient bon') : 'échec'}`,
    );
    if (event.ok) {
      if (event.rally) sfx('rally');
      floatText(hexShown(unit), event.rally ? 'Ralliés' : 'Tient bon', true);
      keepTokenAs(unit);
      await sleep(500);
    } else {
      sfx('panic');
      setTray(
        `<p><b>${unit.T.name}</b> : ${event.rally ? 'l’unité n’arrive pas à se reprendre' : 'l’unité panique et s’enfuit'}</p>
          <p class="sub">Trop de pertes d’un coup. Deux dés donnent ${event.r[0] + event.r[1]}, il fallait ${event.ld} ou moins.</p>`,
      );
      await pauseAfterResult(600);
      if (isStale()) return;
    }
  },
  async heal(event, unit) {
    boardFx.burst(...pointOf(unit), {
      n: 12,
      up: 1,
      cone: 0.8,
      color: ['#aaffc4', '#5fdc8c'],
      v: 80,
      life: 0.9,
      size: 3,
      w: 36,
    });
    floatText(hexShown(unit), '+' + event.v + ' PV', true);
    keepTokenAs(unit, event.left, event.w);
    await sleep(400);
  },
  // The dice of a damaging spell come next, as strikes.
  async cast(event, unit, isStale) {
    addLog(`${heroName(event.side)} lance ${SPELLS[event.k].name} sur ${unit.T.name}`);
    dice = `<p><b>${heroName(event.side)}</b> lance <b>${SPELLS[event.k].name}</b> sur ${unit.T.name}</p>
      <p class="sub">${SPELLS[event.k].text}</p>`;
    setTray(dice);
    await animateSpell(event.k, unit, event.side);
    if (isStale()) return;
    if (!SPELLS[event.k].dice) {
      floatText(hexShown(unit), SPELLS[event.k].name, SPELLS[event.k].on === 'ally');
      keepTokenAs(unit);
      if (event.side !== mySide) {
        await pauseAfterResult(800);
        if (isStale()) return;
        return;
      }
    }
    await sleep(800);
  },
  async defend(event, unit) {
    floatText(hexShown(unit), 'Défense', true);
    keepTokenAs(unit);
    await sleep(250);
  },
  async wait(event, unit) {
    floatText(hexShown(unit), 'Attend', true);
    await sleep(250);
  },
};
SHOW_EVENT.flee = SHOW_EVENT.move;
SHOW_EVENT.gone = SHOW_EVENT.die;

// The rules decide a whole action at once and return its events; this plays them one after the other.
async function playEvents(events) {
  const startedIn = battleId,
    isStale = () => startedIn !== battleId;
  busy = true;
  mustConfirm = magicOpen = false;
  drawActions();
  drawHighlights();
  for (const event of events) {
    await SHOW_EVENT[event.e]?.(event, event.u != null ? unitById(event.u) : null, isStale);
    if (isStale()) return;
  }
  // The rules are already at the end of these events: bring every token in line with them.
  battle.units.forEach(unit => {
    if (unit.w > 0) {
      placeToken(unit, unit.pos);
      paintToken(unit);
    } else tokenOf(unit).classList.add('dead');
  });
  sortUnits();
  busy = false;
  nextTurn();
}
// The hex where the token is drawn now, which lags behind unit.pos while events are played.
const hexShown = unit => {
  const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px/.exec(tokenOf(unit).style.transform),
    x = +m[1],
    y = +m[2];
  let b = 0,
    s = 1e9;
  for (let i = 0; i < COLS * ROWS; i++) {
    const k = Math.hypot(hexX(i) - x, hexY(i) - y);
    if (k < s) {
      s = k;
      b = i;
    }
  }
  return b;
};
// Redraws a token with the strength it shows now, or the one given: the rules are already further on.
function keepTokenAs(unit, n, w) {
  const t = tokenOf(unit);
  paintToken(
    unit,
    n ?? t.querySelector('text').textContent,
    w ?? (+t.querySelector('.bar').getAttribute('width') / 30) * maxHp(unit),
  );
}
function flash(t, c) {
  t.classList.remove(c);
  t.getBoundingClientRect();
  t.classList.add(c);
  setTimeout(() => t.classList.remove(c), 340);
}

// In step mode, waits for a tap so that every result can be read.
function pauseAfterResult(ms) {
  return pace === 'step' && !auto
    ? new Promise(r => {
        waiting = () => {
          waiting = null;
          drawActions();
          r();
        };
        drawActions();
      })
    : sleep(ms);
}
// Hands over to the player, or lets the computer play the current unit.
async function nextTurn() {
  if (battle.over) {
    phase = 'end';
    drawPanels();
    drawHighlights();
    finishBattle();
    return;
  }
  spell = pendingOrder = null;
  mustConfirm = magicOpen = false;
  reachable = reachableHexes(battle, battle.cur);
  if (currentLesson && battle.cur.side === mySide) {
    const hint = currentLesson.hints.find((x, i) => !hintsShown.has(i) && x[0](battle));
    if (hint) {
      hintsShown.add(currentLesson.hints.indexOf(hint));
      coachText = hint[1];
    }
  }
  drawPanels();
  drawHighlights();
  if (battle.cur.side === mySide && !auto) {
    sfx('myturn');
    return;
  }
  const startedIn = battleId;
  busy = true;
  drawActions();
  await sleep(350);
  if (startedIn !== battleId) return;
  if (battle.cur.side === mySide && !auto) {
    busy = false;
    nextTurn();
    return;
  }
  const spellChoice = pickSpell(battle);
  playEvents(
    spellChoice
      ? cast(battle, battle.cur.side, spellChoice.k, spellChoice.id)
      : act(battle, options(battle)[0].A),
  );
}
